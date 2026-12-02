#!/usr/bin/env python3
"""
Collect stormwater CAD details from the sources in data/details/sources.json.

Run from the repository root on a machine that can reach the agencies' sites:
    python3 scripts/details/collect.py [source-id ...]

Rules this script follows (see data/details/sources.json for the license levels):
  * It identifies itself honestly (User-Agent below), honors robots.txt, waits
    between requests, and never retries a refused request (401/403/429) with
    other headers. A refused source is reported as needing manual collection.
  * Originals go to data/details/originals/<source>/ (gitignored), with a
    SHA-256 and retrieval date.
  * Previews are made only for license levels 1 and 2, only from PDFs (DWG and
    DGN need a converter this script does not have), and go to
    public/details/previews/<id>.webp.
  * The text on the drawing is used only to extract parameters and keywords;
    the full text is not published.
  * Level 3 sources (manufacturers, copyrighted agency files) are cataloged as
    links only: nothing is downloaded.
Writes data/details/catalog.json.
"""
import datetime, hashlib, html, io, json, os, re, subprocess, sys, tempfile, time, urllib.parse, urllib.request, urllib.robotparser

UA = "StormwaterAtlas-research/0.1 (+https://github.com/scott-jeffers/usa-stormwater)"
ROOT = os.getcwd()
SRC = json.load(open(os.path.join(ROOT, "data/details/sources.json")))
SOURCES = {s["id"]: s for s in SRC["sources"]}
ORIG = os.path.join(ROOT, "data/details/originals")
PREV = os.path.join(ROOT, "public/details/previews")
CATALOG = os.path.join(ROOT, "data/details/catalog.json")
TODAY = datetime.date.today().isoformat()
DELAY = 1.5
BUDGET = float(os.environ.get("DETAILS_BUDGET", "0"))  # seconds; 0 = no limit
START = time.time()
_robots: dict = {}
refused: dict = {}


class Refused(Exception):
    pass


def allowed(url: str) -> bool:
    p = urllib.parse.urlparse(url)
    base = f"{p.scheme}://{p.netloc}"
    if base not in _robots:
        rp = urllib.robotparser.RobotFileParser()
        try:
            req = urllib.request.Request(base + "/robots.txt", headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=20) as r:
                rp.parse(r.read().decode("utf-8", "ignore").splitlines())
        except Exception:
            rp.parse([])
        _robots[base] = rp
    return _robots[base].can_fetch(UA, url)


def fetch(url: str) -> bytes:
    host = urllib.parse.urlparse(url).netloc
    if host in refused:
        raise Refused(f"{host} refused earlier ({refused[host]})")
    if not allowed(url):
        refused[host] = "robots.txt"
        raise Refused(f"robots.txt disallows {url}")
    time.sleep(DELAY)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.read()
    except urllib.error.HTTPError as e:
        if e.code in (401, 403, 429):
            refused[host] = f"HTTP {e.code}"
            raise Refused(f"{url}: HTTP {e.code}")
        raise


def text_of(b: bytes) -> str:
    return b.decode("utf-8", "ignore")


# ---------------- Classification and parameters ----------------

# Ordered rules: the first match wins. Reviewed by hand against the pilot catalog (2026-12-02).
TYPES = [
    ("other", r"fresh air inlet"),
    ("manhole", r"\bstep\b|ladder rung"),
    ("pretreatment", r"sedimentation (maintenance hole|manhole)|forebay|pretreatment"),
    ("sand_filter", r"sand filter|media filter"),
    ("disconnection", r"downspout"),
    ("bioretention", r"bioretention|bioinfiltration|bio-?swale|rain garden|planter|biofilt|plant spacing|planting template|facility configuration|configuration cross section|curtain liner|full liner|site configuration|\bbasin (un)?lined|sloped basin|check dam (infiltration|lined|partial)|basin check dam"),
    ("green_street", r"curb extension|street tree|green street|bumpout|carriage walk"),
    ("permeable_pavement", r"permeable|porous|pervious pav|driveway center strip"),
    ("green_roof", r"green roof|ecoroof|blue-green roof"),
    ("swale", r"filter strip|swale|valley gutter|flume|ditch(?!.*inlet)"),
    ("energy_dissipation", r"energy dissipat|riprap|rip rap|outlet protection|dissipator"),
    ("end_section", r"end section|endwall|headwall|end treatment|wingwall|end support wall|apron|outlet screen|inlet protection for (metal|structural)"),
    ("outlet_structure", r"outlet control|riser|orifice|overflow|weir|flow restrictor|skimmer"),
    ("subsurface_infiltration", r"subsurface infiltration|soakage trench|drywell|drainage well|infiltration trench|pipe in stone|chamber"),
    ("underdrain", r"underdrain|subsurface drain|subgrade drain|french drain|subdrain|edge drain|pavement subdrainage"),
    ("frame_grate", r"casting|adjusting ring|\bframe\b(?!.*inlet$)|grates? for|vaned grate|herringbone grate|circular grate|ada grates|welded grates|inlet frame and grate"),
    ("curb_inlet", r"curb inlet|curb opening|curb box|combination inlet|curb and gutter barrier inlet|\bco[gs]\b|c o [gs]|rolled curb drain"),
    ("catch_basin", r"catch basin"),
    ("grate_inlet", r"grate inlet|gutter inlet|ditch bottom inlet|drop inlet|barrier inlet|yard inlet|trench drain|slotted (vane )?drain|back of sidewalk drainage|barrier drainage|\binlet"),
    ("manhole", r"manhole|maintenance hole|junction box|structure bottom|drainage structure|ladder rung|manhole step"),
    ("culvert", r"culvert|pipe|structural plate"),
    ("erosion_control", r"silt|sediment|erosion|check dam|inlet protection|diversion|slope drain|berm|stabilization matting"),
    ("cleanout_observation", r"cleanout|observation well|inspection port|inspection box"),
]


def clean_title(title: str) -> str:
    return re.sub(r"\s+", " ", title or "").strip()


def classify(title: str) -> str:
    t = clean_title(title).lower()
    for name, pat in TYPES:
        if re.search(pat, t):
            return name
    return "other"


NUM = r"(\d+(?:\.\d+)?|\d+\s+\d/\d|\d/\d)"
PARAMS = {
    "ponding_depth_in": [rf"ponding\s+depth[^.\n]{{0,30}}?{NUM}\s*(?:in|inch|\")", rf"max(?:imum)?\.?\s+ponding[^.\n]{{0,30}}?{NUM}\s*(?:in|inch|\")"],
    "freeboard_in": [rf"freeboard[^.\n]{{0,20}}?{NUM}\s*(?:in|inch|\")"],
    "underdrain_dia_in": [rf"{NUM}\s*(?:-|\s)?(?:in|inch|\")\.?\s*(?:dia\.?\s*)?(?:min\.?\s*)?(?:single-walled,?\s*)?(?:corrugated,?\s*)?(?:perforated|slotted)[^.\n]{{0,40}}?(?:underdrain|pipe)", rf"underdrain(?: pipe)?:?\s*{NUM}\s*(?:-|\s)?(?:in|inch|\")"],
    "media_depth_in": [rf"(?:blended soil|bioretention soil|planting soil|soil media|filter media|engineered soil|growing medium)[^.\n]{{0,40}}?{NUM}\s*(?:in|inch|\")", rf"minimum\s+{NUM}\s*inches of [^.\n]{{0,30}}soil"],
    "stone_size": [r"(?:no\.|#)\s*(57|8|89|2|3|4|10)\s*(?:stone|aggregate|washed|crushed|rock)"],
}


def to_num(s: str):
    s = s.strip()
    if "/" in s:
        parts = s.split()
        whole = float(parts[0]) if len(parts) == 2 else 0.0
        a, b = parts[-1].split("/")
        return whole + float(a) / float(b)
    return float(s)


def extract_params(text: str) -> dict:
    t = re.sub(r"[ \t]+", " ", text)
    out = {}
    for k, pats in PARAMS.items():
        vals = []
        for p in pats:
            for m in re.finditer(p, t, re.I):
                try:
                    v = to_num(m.group(1)) if k != "stone_size" else m.group(1)
                except Exception:
                    continue
                q = t[max(0, m.start() - 10): m.end() + 10].replace("\n", " ").strip()
                vals.append({"value": v, "context": q[:90]})
        if vals:
            seen, uniq = set(), []
            for v in vals:
                if v["value"] in seen:
                    continue
                seen.add(v["value"])
                uniq.append(v)
            out[k] = uniq[:4]
    return out


KEYWORDS = ["astm", "aashto", "no. 57", "no. 8", "geotextile", "filter fabric", "hdpe", "pvc", "rcp", "precast", "cast-in-place", "liner", "epdm", "compost", "mulch", "riprap", "orifice", "weir", "trash", "hood", "sump", "vaned grate", "bicycle", "ada"]


def keywords(text: str):
    t = text.lower()
    return [k for k in KEYWORDS if k in t]


# ---------------- Files ----------------

def store(source: str, name: str, data: bytes) -> dict:
    d = os.path.join(ORIG, source)
    os.makedirs(d, exist_ok=True)
    path = os.path.join(d, name)
    with open(path, "wb") as f:
        f.write(data)
    return {"path": os.path.relpath(path, ROOT), "sha256": hashlib.sha256(data).hexdigest(), "bytes": len(data), "retrieved": TODAY}


def pdf_preview_and_text(pdf_path: str, out_id: str, page: int = 1):
    from PIL import Image
    os.makedirs(PREV, exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        base = os.path.join(td, "p")
        subprocess.run(["pdftoppm", "-r", "90", "-png", "-f", str(page), "-l", str(page), "-singlefile", pdf_path, base], check=True, capture_output=True)
        im = Image.open(base + ".png").convert("L")
        w = 1400
        if im.width > w:
            im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        out = os.path.join(PREV, f"{out_id}.webp")
        im.save(out, "WEBP", quality=62, method=6)
    txt = subprocess.run(["pdftotext", "-layout", "-f", str(page), "-l", str(page), pdf_path, "-"], capture_output=True).stdout.decode("utf-8", "ignore")
    return os.path.relpath(out, os.path.join(ROOT, "public")), txt


def pdf_pages(pdf_path: str) -> int:
    out = subprocess.run(["pdfinfo", pdf_path], capture_output=True).stdout.decode("utf-8", "ignore")
    m = re.search(r"Pages:\s+(\d+)", out)
    return int(m.group(1)) if m else 1


def slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:80]


# ---------------- Adapters: each yields entries {number, title, page_url, files: [{url, format}]} ----------------

def ad_portland():
    page = SOURCES["portland-bes"]["url"]
    s = text_of(fetch(page))
    links = re.findall(r'href="(/bes/stormwater/documents/[^"]+/download)"[^>]*>(?:\s*<[^>]+>)*\s*([^<]+)', s)
    by = {}
    for href, label in links:
        label = html.unescape(label).strip()
        m = re.match(r"(SW-\d{3})(?!s)\s*(.*)", label)
        if not m:
            continue
        num = m.group(1)
        e = by.setdefault(num, {"number": num, "title": m.group(2).strip() or num, "page_url": page, "files": []})
        fmt = "dwg" if href.endswith("-dwg/download") or "dwg" in label.lower() else "pdf"
        url = urllib.parse.urljoin(page, href)
        if not any(f["url"] == url for f in e["files"]):
            e["files"].append({"url": url, "format": fmt})
    for e in by.values():
        e["title"] = re.sub(r"\s*\b(PDF|DWG)\b.*$", "", e["title"]).strip()
    return sorted(by.values(), key=lambda e: e["number"])


def ad_phila():
    page = SOURCES["phila-pwd"]["url"]
    s = text_of(fetch(page))
    out = []
    for href, label in re.findall(r'href="([^"]+\.dwg)"[^>]*>([^<]+)</a>', s):
        out.append({"number": None, "title": html.unescape(label).strip(), "page_url": page, "files": [{"url": urllib.parse.urljoin(page, href), "format": "dwg"}]})
    return out


def ad_wsdot():
    page = "https://wsdot.wa.gov/engineering-standards/all-manuals-and-standards/standard-plans"
    s = text_of(fetch(page))
    i, j = s.find("Section B - Drainage"), s.find("Section C", s.find("Section B - Drainage"))
    out = []
    for row in re.findall(r"<tr>(.*?)</tr>", s[i:j], re.S):
        cells = re.findall(r"<td>(.*?)</td>", row, re.S)
        if len(cells) < 4:
            continue
        num = re.sub(r"<[^>]+>|\(PDF.*", "", cells[0]).strip()
        title = html.unescape(re.sub(r"<[^>]+>", "", cells[1])).strip()
        files = []
        for c, fmt in ((cells[2], "pdf"), (cells[3], "zip")):
            m = re.search(r'href="([^"]+)"', c)
            if m:
                files.append({"url": urllib.parse.urljoin(page, m.group(1)), "format": fmt})
        out.append({"number": num, "title": title, "page_url": page, "files": files})
    return out


def ad_fdot():
    page = "https://www.fdot.gov/design/standardplans/current"
    s = text_of(fetch(page))
    out, seen = [], set()
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", s, re.S):
        m = re.search(r'href="([^"]+/idx/(4(?:25|30|36|40|43|46)-\d{3}|5[23]0-\d{3})\.pdf[^"]*)"', row)
        if not m or m.group(2) in seen:
            continue
        seen.add(m.group(2))
        cells = [html.unescape(re.sub(r"<[^>]+>", "", c)).strip() for c in re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)]
        title = next((c for c in cells if len(c) > 8 and not re.match(r"^[\d-]+$", c) and c not in ("SPI", "3D", "XLS", "Errata")), m.group(2))
        out.append({"number": m.group(2), "title": title, "page_url": page, "files": [{"url": m.group(1), "format": "pdf"}]})
    return out


def ad_mdsha():
    out = []
    for p in range(1, 15):
        page = f"https://apps.roads.maryland.gov/BusinessWithSHA/bizStdsSpecs/desManualStdPub/publicationsonline/ohd/bookstd/toccat3.asp?PageId={p}"
        try:
            s = text_of(fetch(page))
        except Refused:
            raise
        for row in re.findall(r"<tr[^>]*>(.*?)</tr>", s, re.S | re.I):
            m = re.search(r'href="(\./pdf/(MD-[\d.\-]+)\.pdf)"', row, re.I)
            if not m:
                continue
            cells = [html.unescape(re.sub(r"<[^>]+>", " ", c)).strip() for c in re.findall(r"<td[^>]*>(.*?)</td>", row, re.S | re.I)]
            title = next((re.sub(r"\s+", " ", c) for c in cells if re.search(r"[A-Z]{3,}", c) and not c.startswith("MD-")), m.group(2))
            files = [{"url": urllib.parse.urljoin(page, m.group(1)), "format": "pdf"}]
            z = re.search(r'href="(\./zip/[^"]+\.zip)"', row, re.I)
            if z:
                files.append({"url": urllib.parse.urljoin(page, z.group(1)), "format": "zip"})
            out.append({"number": m.group(2), "title": title, "page_url": page, "files": files})
    return out


def ad_mndot():
    page = SOURCES["mndot"]["url"]
    s = text_of(fetch(page))
    out = []
    for row in re.findall(r"<tr>(.*?)</tr>", s, re.S):
        cells = re.findall(r"<td>(.*?)</td>", row, re.S)
        if len(cells) < 3:
            continue
        num = re.sub(r"<[^>]+>", "", cells[0]).strip()
        if not re.match(r"^(3\d{3}|4\d{3}|5\d{3})$", num):
            continue
        m = re.search(r'href="([^"]+docId=\d+)"', cells[2])
        if not m:
            continue
        out.append({"number": num, "title": html.unescape(re.sub(r"<[^>]+>", "", cells[1])).strip(), "page_url": page, "files": [{"url": html.unescape(m.group(1)), "format": "pdf"}]})
    return out


ADAPTERS = {"portland-bes": ad_portland, "phila-pwd": ad_phila, "wsdot": ad_wsdot, "fdot": ad_fdot, "mdsha": ad_mdsha, "mndot": ad_mndot}

# Drainage-related filter for DOT sources that publish whole books.
KEEP = re.compile(r"inlet|catch basin|manhole|junction|structure|grate|frame|culvert|end section|endwall|headwall|underdrain|drain|riprap|outlet|flume|ditch|swale|skimmer|sediment|silt|erosion|check dam|pond|basin|pipe|cleanout", re.I)


def build(source_ids):
    cat = json.load(open(CATALOG)) if os.path.exists(CATALOG) else {"version": 1, "entries": []}
    entries = {e["id"]: e for e in cat["entries"]}
    report = {}
    for sid in source_ids:
        src = SOURCES[sid]
        if src["license_level"] >= 3:
            report[sid] = "link-only source: entries are added by hand"
            continue
        try:
            items = ADAPTERS[sid]()
        except Refused as e:
            report[sid] = f"refused: {e}"
            continue
        if src["kind"] == "state_dot":
            items = [i for i in items if KEEP.search(i["title"] or "")]
        n_ok = n_prev = 0
        stopped = False
        for it in items:
            eid = f"{sid}--{slug(it['number'] or it['title'])}"
            if eid in entries and entries[eid].get("retrieved") and all("error" not in f for f in entries[eid].get("files", [])) and os.environ.get("DETAILS_REFRESH") != "1":
                n_ok += 1
                continue
            if BUDGET and time.time() - START > BUDGET:
                stopped = True
                break
            e = entries.get(eid, {})
            e.update({"id": eid, "source": sid, "number": it["number"], "title": clean_title(it["title"]), "detail_type": classify(it["title"]), "state": src["state"], "page_url": it["page_url"], "license_level": src["license_level"]})
            files = []
            text = ""
            for f in it["files"]:
                rec = {"url": f["url"], "format": f["format"]}
                if f["format"] != "pdf" and os.environ.get("DETAILS_CAD") != "1":
                    files.append(rec)  # CAD files are linked, not downloaded, until a converter is available
                    continue
                try:
                    data = fetch(f["url"])
                except Refused as ex:
                    rec["error"] = str(ex)
                    files.append(rec)
                    continue
                except Exception as ex:
                    rec["error"] = f"{type(ex).__name__}: {ex}"[:160]
                    files.append(rec)
                    continue
                magic = "pdf" if data.startswith(b"%PDF") else "dwg" if data[:4] == b"AC10" else "zip" if data[:2] == b"PK" else None
                if magic is None:
                    rec["error"] = "unrecognized file (not PDF, DWG or ZIP)"
                    files.append(rec)
                    continue
                f = {**f, "format": magic}
                rec["format"] = magic
                name = f"{slug(it['number'] or it['title'])}.{f['format']}"
                rec.update(store(sid, name, data))
                if f["format"] == "pdf" and src["license_level"] <= 2:
                    try:
                        prev, txt = pdf_preview_and_text(os.path.join(ROOT, rec["path"]), eid)
                        e["preview"] = "/" + prev.replace(os.sep, "/")
                        rec["pages"] = pdf_pages(os.path.join(ROOT, rec["path"]))
                        text += txt
                        n_prev += 1
                    except Exception as ex:
                        rec["preview_error"] = str(ex)[:160]
                files.append(rec)
            e["files"] = [{k: v for k, v in r.items() if k != "path"} for r in files]
            e["formats"] = sorted({r["format"] for r in files if "error" not in r})
            if text:
                e["parameters"] = extract_params(text)
                e["keywords"] = keywords(text)
            e["retrieved"] = TODAY
            entries[eid] = e
            n_ok += 1
            cat["entries"] = sorted(entries.values(), key=lambda x: x["id"])
            json.dump(cat, open(CATALOG, "w"), indent=1)
        report[sid] = f"{n_ok} of {len(items)} details done, {n_prev} new previews" + (" (time budget reached; run again to continue)" if stopped else "")
        if stopped:
            break
        cat["entries"] = sorted(entries.values(), key=lambda x: x["id"])
        cat["generated_at"] = TODAY
        json.dump(cat, open(CATALOG, "w"), indent=1)
    cat["refused_hosts"] = refused
    json.dump(cat, open(CATALOG, "w"), indent=1)
    print(json.dumps(report, indent=1))


def reclassify():
    """Re-apply titles and classification rules to the existing catalog (no network)."""
    cat = json.load(open(CATALOG))
    keep = []
    for e in cat["entries"]:
        if e["source"] == "mndot" and re.match(r"^8\d{3}$", e.get("number") or ""):
            continue  # traffic and railing plates, not drainage
        e["title"] = clean_title(e["title"])
        e["detail_type"] = classify(e["title"])
        keep.append(e)
    cat["entries"] = keep
    json.dump(cat, open(CATALOG, "w"), indent=1)
    import collections
    print(len(keep), collections.Counter(e["detail_type"] for e in keep).most_common())


if __name__ == "__main__":
    if sys.argv[1:2] == ["--reclassify"]:
        reclassify()
    else:
        build(sys.argv[1:] or [k for k in ADAPTERS])
