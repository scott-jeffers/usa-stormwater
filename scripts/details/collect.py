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


def safe_url(url: str) -> str:
    """Percent-encode spaces and other characters some sites leave raw in their links."""
    return urllib.parse.quote(url, safe=":/?#[]@!$&'()*+,;=%~")


def fetch(url: str) -> bytes:
    url = safe_url(url)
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
    ("manhole", r"manhole step|\bsteps?\b(?![ -]out)|ladder rung"),
    ("trash_capture", r"gross solids|wall opening details|trash (capture|screen|rack)|inclined screen|linear radial"),
    ("detention_storage", r"detention (pipe|structure|vault|tank)|flow control (structure|device)|shear gate|cmp detention"),
    ("pretreatment", r"sedimentation (maintenance hole|manhole)|forebay|pretreatment|presettling|stone diaphragm"),
    ("catch_basin", r"catch basin (extension|top slab)|catch basin.*risers"),
    ("curb_inlet", r"curb cut|gutter depression|splash pad"),
    ("grate_inlet", r"grated line drain|line drain|bridge drain"),
    ("underdrain", r"shoulder drain"),
    ("swale", r"overside drain|downdrain"),
    ("energy_dissipation", r"gabion"),
    ("manhole", r"junction structure|ladder|drop connection"),
    ("cleanout_observation", r"clean ?out"),
    ("outlet_structure", r"outlet trap"),
    ("culvert", r"coupl|positive joints|standard and positive|undercrossing|trench detail|pipe bedding"),
    ("frame_grate", r"\bframes?\b|grate details|grates and frames|vane grates"),
    ("sand_filter", r"sand filter|media filter"),
    ("cleanout_observation", r"observation ?/ ?monitoring port"),
    ("green_roof", r"vegetated roof"),
    ("bioretention", r"walled bioretention|green stormwater infrastructure edge|sheet flow to stormwater facility"),
    ("disconnection", r"downspout|dispersion|splash block|stub-out"),
    ("bioretention", r"bioretention|bioinfiltration|bio-?swale|rain garden|planter|biofilt|plant spacing|planting template|facility configuration|configuration cross section|curtain liner|full liner|site configuration|\bbasin (un)?lined|sloped basin|check dam (infiltration|lined|partial)|basin check dam"),
    ("green_street", r"curb extension|street tree|stormwater tree|green street|bumpout|carriage walk|tree trench|stormwater trench|tree pit|drop-in"),
    ("soil_amendment", r"soil quality|soil amendment|amend in place|compost amended"),
    ("infiltration_misc", r"infiltration column|infiltration practice"),
    ("frame_grate", r"safety grates?|bicycle-safe grate|beehive grate|manhole covers?|frame and cover|covers? details"),
    ("swale", r"paved waterway"),
    ("channel", r"lined channel|sloping channel|drop structure|open channels?"),
    ("energy_dissipation", r"channel protector"),
    ("erosion_control", r"rock sock|straw wattle|wattle|filter bag|dewatering|construction entrance"),
    ("curb_inlet", r"curb drain"),
    ("harvesting", r"harvesting basin"),
    ("bioretention", r"\bgsi\b|designer notes|edge treatment"),
    ("outlet_structure", r"outlet detail"),
    ("manhole", r"top slab"),
    ("culvert", r"trench backfill|utility trench|pipe trench|trench (detail|section|bedding)|(unpaved|paved|pave) area trench|pipe installation"),
    ("infiltration_misc", r"^infiltration$"),
    ("underdrain", r"\bunder drain"),
    ("pond", r"detention basin"),
    ("frame_grate", r"bicycle grate"),
    ("curb_inlet", r"curb plate"),
    ("manhole", r"connection to .*structure"),
    ("culvert", r"building storm sewer"),
    ("subsurface_infiltration", r"leaching basin|leaching pit"),
    ("frame_grate", r"bar grate|cascade grate"),
    ("erosion_control", r"turbidity barrier|tracking pad"),
    ("culvert", r"concrete collars?"),
    ("end_section", r"metal end\b"),
    ("underdrain", r"edgedrain"),
    ("catch_basin", r"cast basins|drain basin"),
    ("green_street", r"tree well"),
    ("bioretention", r"curb for green infrastructure"),
    ("pond", r"detention pond|retention pond|wet pond|water quality basin|extended detention basin|constructed wetland"),
    ("channel", r"stream channel|aquatic passage|fish passage|stream crossing|channel lining|channel protection"),
    ("culvert", r"encasement|cradle|service connection|street cut"),
    ("outlet_structure", r"outlet structure|vortex restrictor|storage below outlet"),
    ("detention_storage", r"parking lot detention|underground vault|storage matrix"),
    ("harvesting", r"cistern|water reuse|rainwater harvest"),
    ("hydrodynamic_separator", r"water quality device|hydrodynamic separator"),
    ("erosion_control", r"live stake|bio-engineering|geogrid|fiber roll|woody debris|cribwall"),
    ("grate_inlet", r"slotted cmp drain|sidewalk drain"),
    ("end_section", r"paved end slope"),
    ("permeable_pavement", r"paver interface"),
    ("bioretention", r"landscape interface"),
    ("planting", r"\bplanting\b|landscape plug"),
    ("pretreatment", r"pollution structure|water quality - misc"),
    ("outlet_structure", r"water level control"),
    ("cleanout_observation", r"inspection well|monitoring well"),
    ("swale", r"grass channel|grass buffer|bioslope|paved gutter|letdown"),
    ("planting", r"^tree (in|with|space)|covered soil volume|soil rooting volume"),
    ("permeable_pavement", r"pervious concrete"),
    ("energy_dissipation", r"scour protection"),
    ("culvert", r"diaphragm|anti-seep|diagonal placed drain|outlets, drains and sewers"),
    ("grate_inlet", r"\bintakes?\b"),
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
    ("catch_basin", r"catchbasin"),
    ("curb_inlet", r"combo box|combination box"),
    ("subsurface_infiltration", r"storm drain sump|\bsump\b"),
    ("pond", r"\bponds?\b"),
    ("end_section", r"\boutfall\b"),
    ("channel", r"channel"),
    ("frame_grate", r"\bgrates\b"),
    ("grate_inlet", r"yard drain|area drain"),
    ("culvert", r"drainage main|drain service|stormwater lateral|storm drain box|trench excavation|storm drain trench|trenching|bedding"),
    ("green_street", r"tree grate"),
    ("frame_grate", r"grate detail|structure cover|sewer cover"),
    ("erosion_control", r"stone filter|mulch blanket"),
    ("subsurface_infiltration", r"roof infiltration"),
    ("end_section", r"terminal section|beveled end|embankment protector"),
    ("erosion_control", r"filter sock|seeding|slope protection"),
    ("swale", r"\bchutes?\b"),
    ("disconnection", r"roof drain"),
    ("culvert", r"concrete connections|ctx adapter|trench dam|adjacent to basements"),
    ("end_section", r"box outlet"),
    ("grate_inlet", r"median drain"),
    ("end_section", r"safety end structure"),
    ("frame_grate", r"grate assembly"),
    ("energy_dissipation", r"splash basin|stilling basin"),
    ("erosion_control", r"flocculant|slope paving"),
    ("culvert", r"perforated storm sewer|storm sewer trench|drain line|spring box"),
    ("frame_grate", r"grate seat"),
    ("grate_inlet", r"\bdi cap|block drop"),
    ("swale", r"\bgutter\b"),
    ("erosion_control", r"concrete washout|sandbag|turbidity curtain|stilling well|stone outlet"),
    ("erosion_control", r"rock filter dam|construction access|topsoil stabilization|slopewall"),
    ("underdrain", r"combination drain|draintile|sub-?drain"),
    ("outlet_structure", r"spillway|curb outlet"),
    ("energy_dissipation", r"one rock dam|zuni bowl|(sheet flow|level) spreader"),
    ("pond", r"treatment wetland"),
    ("erosion_control", r"filtration tube|dam (&|and) pump|pumping bag"),
    ("trash_capture", r"trash guard"),
    ("subsurface_infiltration", r"stone trench"),
    ("detention_storage", r"modular storage"),
    ("bioretention", r"pvc liner"),
    ("culvert", r"^storm sewer \d"),
    ("culvert", r"connecting collar|branch connections|concrete anchor|storm sewer construction|storm drain connection|structure anchor"),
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
        w = 400  # browse thumbnail only: the owner's PDF is the readable copy
        if im.width > w:
            im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        out = os.path.join(PREV, f"{out_id}.webp")
        im.save(out, "WEBP", quality=40, method=6)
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


# ---------------- Book adapters: one PDF holds many sheets ----------------
# The owner's book is downloaded once (kept in the gitignored originals folder);
# each sheet becomes an entry linking to the owner's book at that page.

def book(sid: str, url: str, name: str) -> str:
    path = os.path.join(ORIG, sid, name)
    if not os.path.exists(path):
        data = fetch(url)
        if not data.startswith(b"%PDF"):
            raise RuntimeError(f"{url} is not a PDF")
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "wb") as f:
            f.write(data)
    return path


def outline(path: str):
    import logging
    import pypdf
    logging.getLogger("pypdf").setLevel(logging.ERROR)
    r = pypdf.PdfReader(path)
    out = []

    def walk(o, d=0):
        for x in o:
            if isinstance(x, list):
                walk(x, d + 1)
            else:
                try:
                    out.append((d, x.title.strip(), r.get_destination_page_number(x) + 1))
                except Exception:
                    pass
    walk(r.outline)
    return out, len(r.pages)


def page_texts(path: str, first: int, last: int) -> list:
    t = subprocess.run(["pdftotext", "-layout", "-f", str(first), "-l", str(last), path, "-"], capture_output=True).stdout.decode("utf-8", "ignore")
    return t.split("\f")


def norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


def book_item(number, title, page_url, url, path, first, last, files=None):
    return {"number": number, "title": title, "page_url": page_url, "files": files or [], "book": {"url": url, "path": path, "first": first, "last": last}}


def ad_caltrans():
    page = SOURCES["caltrans"]["url"]
    url = "https://dot.ca.gov/-/media/dot-media/programs/design/documents/2025-standard-plans-locked.pdf"
    path = book("caltrans", url, "book-2025-standard-plans.pdf")
    titles = {}
    for t in page_texts(path, 1, 26):
        pending = ""
        for line in t.splitlines():
            m = re.match(r"^\s*(.+?)\s*\.{2,}\s*([A-Z]{1,3}\d{1,3}[A-Z]?)\s*\.{2,}", line)
            if m:
                # a title that wraps puts its first part on the line before, and the rest indented
                title = m.group(1).strip("() ")
                if pending and line.startswith("  "):
                    title = pending + " " + title
                titles.setdefault(m.group(2), re.sub(r"\s+", " ", title))
                pending = ""
            elif re.match(r"^[A-Z0-9][A-Za-z0-9 ,.'\"&()/-]{8,}$", line.strip()) and ".." not in line and not line.startswith(" "):
                pending = line.strip()
            else:
                pending = ""
    ol, _ = outline(path)
    out = []
    for d, t, pg in ol:
        m = re.match(r"^2025__([a-z]{1,3})0*(\d{1,3})([a-z]?)$", t)
        if d != 1 or not m:
            continue
        code = f"{m.group(1).upper()}{m.group(2)}{m.group(3).upper()}"
        if code in titles and m.group(1) in ("d", "t"):
            it = book_item(code, titles[code].strip("() "), page, url, path, pg, pg)
            it["drainage"] = m.group(1) == "d"  # the whole D series is drainage
            out.append(it)
    return out


def ad_seattle():
    page = "https://www.seattle.gov/utilities/construction-resources/standards-and-guidelines/standard-specs-and-plans"
    url = "https://www.seattle.gov/documents/Departments/SPU/construction-resources/standards-guidelines/specifications-plans/2026-Standard-Plans.pdf"
    path = book("seattle-spu", url, "book-2026-standard-plans.pdf")
    toc = {}
    for t in page_texts(path, 1, 8):
        prev = None
        for line in t.splitlines():
            m = re.match(r"^(?:\S.{0,24}?\s{2,})?\s*(\S.*?)\s{2,}(\d{3}[a-z]?)\s*$", line)
            if m:
                title = m.group(1).strip()
                if prev and not re.search(r"\d{3}[a-z]?\s*$", prev) and prev.strip() and len(prev) - len(prev.lstrip()) > 20:
                    pass
                toc[m.group(2)] = title
            elif prev is not None and toc and line.strip() and len(line) - len(line.lstrip()) > 25:
                pass
            prev = line
    ol, n = outline(path)
    starts = {}
    for d, t, pg in ol:
        nt = norm(t)
        for num, title in toc.items():
            if num not in starts and norm(title) == nt:
                starts[num] = pg
    out = []
    order = sorted(starts.items(), key=lambda kv: kv[1])
    for i, (num, pg) in enumerate(order):
        if not num.startswith("2"):
            continue
        nxt = order[i + 1][1] - 1 if i + 1 < len(order) else pg
        out.append(book_item(num, toc[num], page, url, path, pg, max(pg, min(nxt, pg + 3))))
    return out


def ad_cdot():
    page = "https://www.codot.gov/business/designsupport/mstandards/2019-m-standard-plans-by-section"
    url = "https://www.codot.gov/business/designsupport/mstandards/assets/2019-m-standard-files/web-2019-m-standards-originals-ada-7-7-2026.pdf"
    path = book("cdot", url, "book-2019-m-standards.pdf")
    s = text_of(fetch(page))
    owner = {}
    for h, label in re.findall(r'href="([^"]+)"[^>]*>\s*(M-\d{3}-\d+)\s*<', s):
        owner.setdefault(label, urllib.parse.urljoin(page, html.unescape(h)))
    ol, n = outline(path)
    tops = [(t, pg) for d, t, pg in ol if d == 0]
    out = []
    for i, (t, pg) in enumerate(tops):
        m = re.match(r"^\d+\s+(M-\d{3}-\d+)\s+(.+)$", t)
        if not m:
            continue
        last = tops[i + 1][1] - 1 if i + 1 < len(tops) else n
        num, title = m.group(1), m.group(2).strip()
        kids = [(kt, kp) for d, kt, kp in ol if d == 1 and pg <= kp <= last]
        if num.startswith("M-208") and kids:
            for j, (kt, kp) in enumerate(kids):
                km = re.match(r"^\d+\s+(\d{7,})\s+(.+)$", kt)
                if not km:
                    continue
                klast = kids[j + 1][1] - 1 if j + 1 < len(kids) else last
                out.append(book_item(f"{num} ({km.group(1)})", km.group(2).strip(), page, url, path, kp, max(kp, klast)))
            continue
        files = [{"url": owner[num], "format": "pdf"}] if num in owner else []
        out.append(book_item(num, title, page, url, path, pg, max(pg, last), files))
    return out


def ad_ncdot():
    page = SOURCES["ncdot"]["url"]
    base = "https://connect.ncdot.gov/resources/Specifications/2024StandardRdwyDrawings/"
    idx = book("ncdot", base + "2024%20Index.pdf", "book-index.pdf")
    titles = {}
    for t in page_texts(idx, 1, 40):
        for line in t.splitlines():
            m = re.match(r"^\s*(\d{3}\.\d{2})\s{2,}(\S.+?)\s*$", line)
            if m:
                titles.setdefault(m.group(1), m.group(2))
    out = []
    for fname, name in (("Division%203%20combined.pdf", "book-div3.pdf"), ("80601_84072.pdf", "book-80601_84072.pdf"), ("84601_87604.pdf", "book-84601_87604.pdf")):
        url = base + fname
        path = book("ncdot", url, name)
        ol, n = outline(path)
        firsts = {}
        for d, t, pg in ol:
            m = re.match(r"^0?(\d{3})(\d{2})(\d{2})", t)
            if m:
                std = f"{m.group(1)}.{m.group(2)}"
                firsts[std] = min(firsts.get(std, pg), pg)
        order = sorted(firsts.items(), key=lambda kv: kv[1])
        for i, (std, pg) in enumerate(order):
            if std not in titles:
                continue
            last = order[i + 1][1] - 1 if i + 1 < len(order) else n
            out.append(book_item(std, titles[std], page, url, path, pg, max(pg, last)))
    return out


def ad_ohio():
    page = "https://www.dot.state.oh.us/SCDs/Pages/hydraulic.aspx"
    s = text_of(fetch(page))
    out = []
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", s, re.S):
        pdf = re.search(r'href="(https?://[^"]+/PDF/[^"]+\.pdf)"', row)
        lab = re.search(r'<td class="ms-vb2">([A-Z]{1,3}-[^<|]+?)\s*\|\s*([^<]+)</td>', row)
        if not pdf or not lab or "Combined" in pdf.group(1):
            continue
        files = [{"url": pdf.group(1), "format": "pdf"}]
        dgn = re.search(r'href="(https?://[^"]+/DGN/[^"]+\.dgn)"', row)
        if dgn:
            files.append({"url": dgn.group(1), "format": "dgn"})
        out.append({"number": html.unescape(lab.group(1)).strip(), "title": html.unescape(lab.group(2)).strip(), "page_url": page, "files": files, "drainage": True})
    # the PDF and DGN of one drawing sit in separate rows: merge by number
    by = {}
    for e in out:
        if e["number"] in by:
            by[e["number"]]["files"] += [f for f in e["files"] if f not in by[e["number"]]["files"]]
        else:
            by[e["number"]] = e
    return list(by.values())


def ad_iowa():
    out = []
    for series in ("dr", "sw"):
        page = f"https://ia.iowadot.gov/erl/current/RS/Navigation/{series}.htm"
        s = text_of(fetch(page))
        for row in re.findall(r"<tr[^>]*>(.*?)</tr>", s, re.S):
            cells = [html.unescape(re.sub(r"<[^>]+>", "", c)).strip() for c in re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)]
            m = re.search(r'href="([^"]+\.pdf)"', row)
            if not m or len(cells) < 2 or not re.match(r"^[A-Z]{2}-\d+[A-Z]?$", cells[0]):
                continue
            it = {"number": cells[0], "title": re.sub(r"\s+", " ", cells[1]), "page_url": page, "files": [{"url": urllib.parse.urljoin(page, m.group(1)), "format": "pdf"}]}
            it["drainage"] = series == "dr"
            out.append(it)
    return out


def ad_savannah():
    page = "https://savannahga.gov/922"
    s = text_of(fetch(page))
    by = {}
    for h, label in re.findall(r'href="([^"]+)"[^>]*>(.*?)</a>', s, re.S):
        label = html.unescape(re.sub(r"<[^>]+>", "", label)).strip()
        m = re.match(r"^(D\d{2}[A-Z]?)\s*-\s*(.+?)\.(pdf|dwg)$", label, re.I)
        if not m:
            continue
        e = by.setdefault(m.group(1), {"number": m.group(1), "title": m.group(2).strip(), "page_url": page, "files": []})
        e["files"].append({"url": urllib.parse.urljoin(page, h), "format": m.group(3).lower()})
    for e in by.values():
        e["files"].sort(key=lambda f: f["format"] != "pdf")
    return sorted(by.values(), key=lambda e: e["number"])


def ad_phila_gsi():
    url = SOURCES["phila-gsi"]["url"]
    page = "https://water.phila.gov/gsi/"
    path = book("phila-gsi", url, "book-gsi-typical-details.pdf")
    ol, n = outline(path)
    leaves = [(t, pg) for d, t, pg in ol if re.match(r"^[FC]-\d+\s", t)]
    out = []
    for i, (t, pg) in enumerate(leaves):
        m = re.match(r"^([FC]-\d+)\s+(.+)$", t)
        if "(REMOVED)" in t or re.search(r"FENC|EDGING|DELINEATOR|WHEEL GUARD|STOP SIGN", t):
            continue  # not stormwater details
        nxt = leaves[i + 1][1] - 1 if i + 1 < len(leaves) else n
        out.append(book_item(m.group(1), m.group(2).strip(), page, url, path, pg, max(pg, min(nxt, pg + 1))))
    return out


def ad_ddot():
    src = SOURCES["ddot-gi"]
    path = book("ddot-gi", src["url"], "book-2014-gi-standards.pdf")
    ol, n = outline(path)
    leaves = [(t, pg) for d, t, pg in ol if d == 2 and re.match(r"^621\.\d{2}\s", t)]
    out = []
    for i, (t, pg) in enumerate(leaves):
        m = re.match(r"^(621\.\d{2})\s+(.+)$", t)
        nxt = leaves[i + 1][1] - 1 if i + 1 < len(leaves) else pg
        it = book_item(m.group(1), re.sub(r"\s+", " ", m.group(2)).strip(), "https://ddot.dc.gov/page/green-infrastructure-standards", src["url"], path, pg, max(pg, min(nxt, pg + 1)))
        it["drainage"] = True
        if m.group(1).startswith("621.6"):
            it["type"] = "bioretention"  # permanent check dams inside bioretention and permeable pavement, not construction controls
        out.append(it)
    return out


def fetch_json(url: str):
    host = urllib.parse.urlparse(url).netloc
    if host in refused or not allowed(url):
        raise Refused(f"{host} refused or disallowed")
    time.sleep(DELAY)
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json;odata=nometadata"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read())


def ad_gdot():
    page = "https://mydocs.dot.ga.gov/info/gdotpubs/ConstructionStandardsAndDetails/Forms/AllItems.aspx"
    url = "https://mydocs.dot.ga.gov/info/gdotpubs/ConstructionStandardsAndDetails/00-2025%20CSD%20BOOK_00-2025.pdf"
    path = book("gdot", url, "book-2025-csd.pdf")
    api = "https://mydocs.dot.ga.gov/info/gdotpubs/_api/web/GetFolderByServerRelativeUrl('/info/gdotpubs/ConstructionStandardsAndDetails')/Files?$expand=ListItemAllFields&$top=3000"
    meta = {}
    for f in fetch_json(api)["value"]:
        li = f.get("ListItemAllFields") or {}
        num = (li.get("dnumber") or li.get("Title") or "").strip().upper()
        if num and li.get("doctitle"):
            meta[num] = (li["doctitle"].strip(), li.get("Path"))
    ol, n = outline(path)
    tops = [(t.strip().upper(), pg) for d, t, pg in ol if d == 0]
    out = []
    for i, (num, pg) in enumerate(tops):
        if num not in meta or re.match(r"^(ITS|TS)-", num):
            continue  # traffic signal and ITS sheets are not drainage
        last = tops[i + 1][1] - 1 if i + 1 < len(tops) else pg
        title, own = meta[num]
        files = [{"url": own, "format": "pdf"}] if own else []
        out.append(book_item(num, title, page, url, path, pg, max(pg, min(last, pg + 2)), files))
    return out


def ad_oakland():
    url = "https://www.oaklandca.gov/files/assets/city/v/1/public-works/documents/watershed/app-f-gsi-details_10242025_final.pdf"
    page = "https://www.oaklandca.gov/Public-Safety-Streets/Engineering-Public-Infrastructure-Permits/Standard-Details-for-Public-Works-Construction"
    path = book("oakland", url, "book-gsi-details-2025.pdf")
    ol, n = outline(path)
    leaves = [(t, pg) for d, t, pg in ol if re.match(r"^GI-\d+[A-Z]?\s", t)]
    out = []
    for i, (t, pg) in enumerate(leaves):
        m = re.match(r"^(GI-\d+[A-Z]?)\s+(.+)$", t)
        nxt = leaves[i + 1][1] - 1 if i + 1 < len(leaves) else n
        it = book_item(m.group(1), m.group(2).replace("Slopped", "Sloped").strip(), page, url, path, pg, max(pg, nxt))
        if m.group(1) == "GI-1":
            it["type"] = "bioretention"  # designer notes for the bioretention set
        out.append(it)
    return out


def ad_boston():
    page = "https://www.boston.gov/departments/public-works/public-works-design-standards"
    s = text_of(fetch(page))
    by = {}
    for h, label in re.findall(r'href="([^"]+)"[^>]*>(.*?)</a>', s, re.S):
        label = html.unescape(re.sub(r"<[^>]+>", "", label)).strip()
        m = re.match(r"^(G\.\d{3})\s*-?\s*(.+?)\s*(\((?:Zip|zip|pdf)\))?$", label)
        if not m:
            continue
        num, title = m.group(1), m.group(2).strip()
        h = urllib.parse.urljoin(page, html.unescape(h))
        fmt = "pdf" if h.lower().endswith(".pdf") else "zip"
        e = by.setdefault(num, {"number": num, "title": title, "page_url": page, "files": []})
        if fmt == "pdf" and len(title) > len(e["title"]):
            e["title"] = title
        if not any(f["url"] == h for f in e["files"]):
            e["files"].append({"url": h, "format": fmt})
    out = []
    for e in by.values():
        if re.search(r"light pole|fence|tree protection", e["title"], re.I):
            continue
        e["files"].sort(key=lambda f: f["format"] != "pdf")
        out.append(e)
    return sorted(out, key=lambda e: e["number"])


def ad_tacoma():
    base = "https://tacoma.gov/government/departments/public-works/engineering/standard-plans-and-gsi-typical-details/"
    out = []
    for sub, keep_all in (("green-stormwater-plans-typical-details/", True), ("pavement-street-and-utility-plans/", False)):
        page = base + sub
        s = text_of(fetch(page))
        for row in re.findall(r"<tr[^>]*>(.*?)</tr>", s, re.S):
            m = re.search(r'href="([^"]+\.pdf)"[^>]*>\s*([^<]+?)\s*</a>', row)
            cells = [html.unescape(re.sub(r"<[^>]+>", "", c)).strip() for c in re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)]
            if not m or len(cells) < 2:
                continue
            title = re.sub(r"\s+", " ", cells[1])
            if not keep_all and not KEEP.search(title):
                continue
            out.append({"number": m.group(2).strip(), "title": title, "page_url": page, "files": [{"url": html.unescape(m.group(1)), "format": "pdf"}]})
    return out


def page_links(page: str):
    """(absolute href, visible label) for every link on a page, in order."""
    s = text_of(fetch(page))
    b = re.search(r'<base\s[^>]*href="([^"]+)"', s, re.I)
    base = urllib.parse.urljoin(page, b.group(1)) if b else page
    return [(safe_url(urllib.parse.urljoin(base, html.unescape(h).strip())), html.unescape(re.sub(r"<[^>]+>", "", l)).strip()) for h, l in re.findall(r'href="([^"]+)"[^>]*>(.*?)</a>', s, re.S)]


CELL_NUM = re.compile(r"(?:[A-Za-z]{1,5}[- .]?)?\d{1,4}(?:[.-]\d{1,3}){0,3}[A-Za-z]?")


def row_links(page: str, block: str = None, title_cell: int = None, link_cell: int = None):
    """For pages that list sheets in a table (or repeated blocks): (href, "NUMBER title") per document link, built from its row."""
    s = text_of(fetch(page))
    b = re.search(r'<base\s[^>]*href="([^"]+)"', s, re.I)
    base = urllib.parse.urljoin(page, b.group(1)) if b else page
    out = []
    rows = re.split(block, s)[1:] if block else re.findall(r"<tr[^>]*>(.*?)</tr>", s, re.S | re.I)
    for row in rows:
        if title_cell is not None:
            # a fixed layout: one cell holds "NUMBER Title", another holds the current file links
            tds = re.findall(r"<td[^>]*>(.*?)(?=<td|</tr>|$)", row, re.S | re.I)
            if len(tds) <= max(title_cell, link_cell or 0):
                continue
            label = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", tds[title_cell]))).strip()
            for h in re.findall(r'href="([^"]+)"', tds[link_cell if link_cell is not None else title_cell]):
                out.append((safe_url(urllib.parse.urljoin(base, html.unescape(h).strip())), label))
            continue
        cells = []
        parts = re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", row, re.S | re.I) or re.split(r"<[^>]+>", row)
        for c in parts:
            t = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", c))).strip()
            t = re.sub(r"\((?:pdf|dwg|zip)[^)]*\)", "", t, flags=re.I).strip(" |")
            if t and t not in cells and not re.fullmatch(r"(?:pdf|dwg|cad|zip|dgn|download|view|tiff?)(?:\s+(?:pdf|dwg|cad|zip|dgn))*|\d{1,2}/\d{1,2}/\d{2,4}|[\d.]+\s*[kmg]b", t, re.I):
                cells.append(t)
        nums = [c for c in cells if CELL_NUM.fullmatch(c) or re.fullmatch(r"[A-Z0-9]{1,6}(?:[-.][A-Z0-9]{1,6}){0,3}", c)]
        words = [c for c in cells if c not in nums and re.search(r"[A-Za-z]{3}", c) and " " in c.strip()]
        if not words:
            continue
        label = (nums[0] + "\x1f" if nums else "") + words[0]
        for h in re.findall(r'href="([^"]+)"', row):
            out.append((safe_url(urllib.parse.urljoin(base, html.unescape(h).strip())), label))
    return out


def ad_edmonds():
    page = SOURCES["edmonds"]["url"]
    out, cur = [], None
    for h, label in page_links(page):
        m = re.match(r"^(SD-\d+[A-Z]?)\s*:\s*(.+)$", label)
        ext = h.lower().rsplit(".", 1)[-1] if "." in h.rsplit("/", 1)[-1] else ""
        if m and ext == "pdf":
            cur = {"number": m.group(1), "title": m.group(2).strip(), "page_url": page, "files": [{"url": h, "format": "pdf"}]}
            out.append(cur)
        elif cur and ext == "dwg" and not any(f["format"] == "dwg" for f in cur["files"]):
            cur["files"].append({"url": h, "format": "dwg"})
    return out


def ad_mde_esc():
    page = SOURCES["mde-esc"]["url"]
    by = {}
    for h, label in page_links(page):
        name = urllib.parse.unquote(h.rsplit("/", 1)[-1])
        m = re.match(r"^([A-H]-\d+(?:-\d+)?)[ _]+(.+)\.(pdf|dwg)$", name, re.I)
        if not m:
            continue
        e = by.setdefault(m.group(1), {"number": m.group(1), "title": re.sub(r"[-_ ]*(Model|Mirror|Layout\d?)\b", "", m.group(2)).replace("_", " ").strip(" -"), "page_url": page, "files": []})
        if not any(f["url"] == h for f in e["files"]):
            e["files"].append({"url": h, "format": m.group(3).lower()})
    for e in by.values():
        e["files"].sort(key=lambda f: f["format"] != "pdf")
    for e in by.values():
        e["type"] = "erosion_control"  # construction-phase details only
    return list(by.values())


def ad_wake():
    page = SOURCES["wake-esc"]["url"]
    by = {}
    for h, label in page_links(page):
        ext = h.lower().rsplit(".", 1)[-1]
        if ext not in ("pdf", "zip") or not label or "s3fs-public/documents" not in h:
            continue
        e = by.setdefault(label, {"number": None, "title": label, "page_url": page, "files": []})
        if not any(f["url"] == h for f in e["files"]):
            e["files"].append({"url": h, "format": ext})
    for e in by.values():
        e["files"].sort(key=lambda f: f["format"] != "pdf")
    for e in by.values():
        e["type"] = "erosion_control"  # construction-phase details only
    return list(by.values())


def ad_concord():
    page = SOURCES["concord-esc"]["url"]
    out = []
    for h, label in page_links(page):
        m = re.match(r"^EC-\s*(\d+)\s+(.+?)\s*\(PDF\)$", label)
        if m and "DocumentCenter" in h:
            out.append({"number": f"EC-{m.group(1)}", "title": m.group(2).strip(), "page_url": page, "files": [{"url": h, "format": "pdf"}]})
    for e in out:
        e["type"] = "erosion_control"  # construction-phase details only
    return out


def ad_semswa():
    page = SOURCES["semswa"]["url"]
    out = []
    for h, label in page_links(page):
        if not h.lower().split("?")[0].endswith(".pdf") or "/files/" not in h or re.search(r"specification", label, re.I):
            continue
        title = re.sub(r"\s*\((January|February|March|April|May|June|July|August|September|October|November|December) \d{4}\)\s*$", "", label).strip()
        out.append({"number": None, "title": title, "page_url": page, "files": [{"url": h, "format": "pdf"}]})
    return out


def ad_oregon():
    api = "https://www.oregon.gov/odot/Engineering/_api/web"
    page = "https://www.oregon.gov/odot/engineering/pages/standards.aspx"
    # current edition library: file names to URLs
    libs = [x["Title"] for x in fetch_json(api + "/lists?$select=Title&$top=500")["value"] if re.match(r"^20\d{2}-(01|07)$", x["Title"])]
    current = max(libs)
    files = {}
    nxt = api + f"/lists/getbytitle('{current}')/items?$select=File/Name,File/ServerRelativeUrl&$expand=File&$top=2000"
    for it in fetch_json(nxt)["value"]:
        f = it.get("File") or {}
        if f.get("Name"):
            files.setdefault(f["Name"].lower(), "https://www.oregon.gov" + f["ServerRelativeUrl"])
    out = []
    for it in fetch_json(api + "/lists/getbytitle('Standard-Draw-Table')/items?$top=2000")["value"]:
        num = (it.get("Drawing_x0020_Number") or "").strip().upper()
        m = re.match(r"^RD(\d+)", num)
        if it.get("Retired_x0020_Drawing") or not m or not (300 <= int(m.group(1)) < 400 or 1000 <= int(m.group(1)) < 1100):
            continue
        fl = [{"url": files[f"{num.lower()}.{ext}"], "format": ext} for ext in ("pdf", "dgn") if f"{num.lower()}.{ext}" in files]
        if not fl:
            continue
        it2 = {"number": num, "title": (it.get("Title") or num).strip(), "page_url": "https://www.oregon.gov/odot/Engineering/Pages/Drawings-Roadway.aspx", "files": fl, "drainage": True}
        if int(m.group(1)) >= 1000:
            it2["type"] = "erosion_control"  # RD1000 series: temporary erosion and sediment control
        out.append(it2)
    for it in fetch_json(api + "/lists/getbytitle('Standard-Detail-Table')/items?$top=2000")["value"]:
        sec = it.get("Section") or ""
        desc = html.unescape(it.get("Description") or "").strip()
        if not (sec.startswith("Hydro") or sec.startswith("Environmental") or (sec.startswith("Roadway") and KEEP.search(desc))) or re.search(r"guardrail|barrier|sign\b", desc, re.I):
            continue
        fl = [{"url": urllib.parse.urljoin("https://www.oregon.gov/", h), "format": h.rsplit(".", 1)[-1].lower()} for h in re.findall(r"href='([^']+\.(?:pdf|dgn))'", it.get("Files") or "")]
        fl.sort(key=lambda f: f["format"] != "pdf")
        if fl:
            out.append({"number": it.get("Detail_x0020_Number") or it.get("Title"), "title": desc, "page_url": page, "files": fl, "drainage": True})
    return out


def ad_mwrd():
    page = "https://www.mwrd.org/node/278"
    s = text_of(fetch(page))
    out = []
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", s, re.S):
        links = re.findall(r'<a href="(/media/\d+)"[^>]*>\s*(PDF|DWG)\s*</a>', row)
        if not links:
            continue
        title = html.unescape(re.sub(r"<[^>]+>", " ", row.split("<a", 1)[0])).strip()
        title = re.sub(r"\s+", " ", title)
        if not title or re.search(r"sanitary|grease|water separation|water main", title, re.I):
            continue  # sewer and water details on the same page
        fl = [{"url": urllib.parse.urljoin(page, h), "format": f.lower()} for h, f in links]
        out.append({"number": None, "title": title, "page_url": page, "files": fl})
    return out


def ad_wisdot():
    page = "https://wisconsindot.gov/Pages/doing-bus/eng-consultants/cnslt-rsrces/rdwy/sdd.aspx"
    toc = "https://wisconsindot.gov/rdwy/sdd/sd-00-00toc.pdf"
    path = book("wisdot", toc, "toc.pdf")
    out = []
    for line in "\n".join(page_texts(path, 1, 40)).splitlines():
        m = re.match(r"^\s*(8)([A-H])(\d+)\s{2,}(\S.+?)\s*$", line)
        if not m:
            continue
        num = f"{m.group(1)}{m.group(2)}{m.group(3)}"
        url = f"https://wisconsindot.gov/rdwy/sdd/sd-08{m.group(2).lower()}{int(m.group(3)):02d}.pdf"
        if any(e["number"] == num for e in out) or re.search(r"curb ramp", m.group(4), re.I):
            continue
        out.append({"number": num, "title": m.group(4).strip(), "page_url": page, "files": [{"url": url, "format": "pdf"}], "drainage": True})
    return out


def ad_massdot():
    page = "https://www.mass.gov/lists/construction-details"
    s = text_of(fetch(page))
    out = []
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", s, re.S):
        cells = re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", row, re.S)
        if len(cells) < 2:
            continue
        m = re.search(r'href="([^"]+\.pdf)"[^>]*>\s*(\d{3}\.\d\.\d+)\s*<', cells[0])
        if not m:
            continue
        num, title = m.group(2), html.unescape(re.sub(r"<[^>]+>", "", cells[1])).strip()
        sec = int(num.split(".")[0])
        if not (200 <= sec < 300 or (100 <= sec < 200 and re.search(r"erosion|sediment|silt|compost|straw|check dam|hay|mulch|turf|seed", title, re.I))):
            continue
        out.append({"number": num, "title": title, "page_url": page, "files": [{"url": html.unescape(m.group(1)), "format": "pdf"}], "drainage": True})
    return out


def ad_chattanooga():
    page = SOURCES["chattanooga"]["url"]
    s = text_of(fetch(page))
    out = []
    for h, num, title in re.findall(r'<a href="([^"]+\.pdf)"[^>]*>\s*(SD-\d{3}\.\d{2})\s*</a>\s*([^<]+)', s):
        title = html.unescape(title).strip()
        if re.search(r"sanitary|san\. sewer|sewer service|parking meter|ramp|sidewalk|driveway|curb\b(?!.*inlet)|sign|traffic", title, re.I) and not re.search(r"storm|drain|inlet", title, re.I):
            continue
        if re.search(r"paver (layout|edge|intersection)", title, re.I):
            continue  # decorative pavers, not permeable pavement
        if not (KEEP.search(title) or re.search(r"pervious|paver|skimmer|bioretention|rain garden", title, re.I)):
            continue
        out.append({"number": num, "title": title, "page_url": page, "files": [{"url": safe_url(urllib.parse.urljoin(page, h)), "format": "pdf"}]})
    return out


def ad_cincinnati():
    src = SOURCES["cincinnati"]
    url = src["url"]
    path = book("cincinnati", url, "book-standard-drawings.pdf")
    titles = {}
    for t in page_texts(path, 1, 4):
        for line in t.splitlines():
            m = re.match(r"^\s*\d+\.\s+(.+?)\s+[\u2013-]\s+(\d{5,6}[A-Z]{0,2})\b", line)
            if m:
                titles[m.group(2)] = m.group(1).strip()
    _, n = outline(path)
    first = {}
    for i, t in enumerate(page_texts(path, 5, n), start=5):
        tail = t[-700:]  # the drawing number sits in the title block, at the end of the page text
        for num in titles:
            if num not in first and re.search(rf"\b{num}\b", tail):
                first[num] = i
    order = sorted(first.items(), key=lambda kv: kv[1])
    out = []
    for j, (num, pg) in enumerate(order):
        last = order[j + 1][1] - 1 if j + 1 < len(order) else pg
        out.append(book_item(num, titles[num], "https://www.cincinnati-oh.gov/stormwater/", url, path, pg, max(pg, min(last, pg + 1))))
    return out


# ---------------- Generic listing adapter, configured in sources.json ("generic") ----------------
# Many agencies publish a plain page of links ("D-12 Flared End Section (PDF)", "SD-301.dwg").
# A source opts in with  "generic": {"pages": [...], "include": "regex", "exclude": "regex", "prefix": "regex"}.

NUMBER_RE = re.compile(r"^((?:[A-Za-z]{1,5}[- .]?)?\d{1,4}(?:[.-]\d{1,3}){0,3}[A-Za-z]?)\b\s*[-–—:|]?\s*(.*)$")
NOT_A_DRAWING = re.compile(r"\b(manual|guide|guidance|training|slides|checklist|application|forms?|memo|specifications?|specs|policy|ordinance|report|presentation|brochure|newsletter|index|cover sheet|change log|revisions|schedule|agenda|minutes|fact sheet|faq|instructions|template|worksheet|spreadsheet|calculator|map)\b", re.I)
NOT_STORM = re.compile(r"curb (and|&) gutter(?! inlet)|antique fixture|fixture|left turn|channelization|drive approach|pavement replacement|resurfacing|micro trench|trenching details for parks|trenching and boring|water ?line|bolt cover|sanitary|sewer service|sewer lateral|water (main|line|meter|service|valve)|fire hydrant|hydrant|gate valve|valve box|meter box|backflow|sidewalk(?! (drain|underdrain|culvert|inlet))|curb ramp|ada ramp|driveway approach|street ?light|lighting|signal|signs?\b|striping|pavement marking|mailbox|bollard|fence(?! at)|bike rack|bus|irrigation(?! sleeve)", re.I)
STORMY = re.compile(r"storm|drain|inlet|catch basin|manhole|junction|culvert|headwall|endwall|end section|outfall|outlet|riprap|rip rap|swale|ditch|flume|channel|basin|pond|detention|retention|infiltrat|bioretention|bio-?swale|rain garden|planter|green roof|permeable|pervious|porous|filter|sediment|silt|erosion|check dam|inlet protection|construction entrance|wattle|sock|blanket|cleanout|underdrain|trench|dry ?well|pipe|grate|frame|cover|curb opening|curb cut|gutter|spillway|weir|orifice|riser|forebay|cistern|separator|stormceptor|water quality|wetland|tree box|tree trench|bmp|\blid\b|gsi\b", re.I)


def _clean_label(label: str, href: str) -> str:
    t = re.sub(r"\((?:pdf|dwg|zip|dgn|cad)[^)]*\)|\[(?:pdf|dwg|zip|dgn)[^\]]*\]|\b\d+(?:\.\d+)?\s*(?:kb|mb)\b|\(\s*\)", "", label, flags=re.I)
    t = re.sub(r"^(?:pdf|dwg|zip|dgn|cad|download|view)\s*$", "", t.strip(), flags=re.I)
    if len(t.strip()) < 3:
        stem = urllib.parse.unquote(href.split("?")[0].rstrip("/").rsplit("/", 1)[-1])
        stem = re.sub(r"\.(pdf|dwg|zip|dgn)$", "", stem, flags=re.I)
        if re.fullmatch(r"\d+", stem):  # DocumentCenter ids carry no name
            return ""
        t = re.sub(r"[_+]", " ", stem)
        if " " not in t.strip():
            t = t.replace("-", " ")
        t = re.sub(r"\s+\d{1,2}[- ]\d{1,2}[- ]\d{2,4}$", "", t)  # trailing dates in file names
    t = re.sub(r"\.(pdf|dwg|zip|dgn)$", "", t.strip(), flags=re.I)
    t = re.sub(r"\s+", " ", t).strip(" -–:")
    return smart_title(t) if t.isupper() and len(t) > 12 else t


def ad_generic(sid: str):
    src = SOURCES[sid]
    cfg = src["generic"]
    inc = re.compile(cfg["include"], re.I) if cfg.get("include") else STORMY
    exc = re.compile(cfg["exclude"], re.I) if cfg.get("exclude") else None
    keep_docs = cfg.get("keep_docs", False)
    pref = re.compile(cfg["prefix"]) if cfg.get("prefix") else None
    by = {}
    for page in cfg.get("pages") or [src["url"]]:
        for h, label in (row_links(page, cfg.get("block"), cfg.get("title_cell"), cfg.get("link_cell")) if cfg.get("rows") else page_links(page)):
            low = h.lower().split("?")[0]
            ext = low.rsplit(".", 1)[-1] if "." in low.rsplit("/", 1)[-1] else ""
            if ext not in ("pdf", "dwg", "zip", "dgn") and not re.search(r"documentcenter/view/\d+|showpublisheddocument|/media/\d+|/download/?$", low):
                continue
            if "\x1f" in label:
                number, rest = label.split("\x1f", 1)
                number, rest = number.strip().upper(), _clean_label(rest, h)
            else:
                title = _clean_label(label, h)
                if not title:
                    continue
                m = NUMBER_RE.match(title)
                number, rest = (m.group(1).strip().upper(), m.group(2).strip()) if m and m.group(2) and re.search(r"[A-Za-z]{3}", m.group(2)) else (None, title)
            if rest and " " not in rest and rest.count("-") >= 2:
                rest = rest.replace("-", " ")
            rest = rest[:1].upper() + rest[1:] if rest else rest
            if pref and not (number and pref.search(number)):
                continue
            if cfg.get("numbered") and not number:
                continue
            full = f"{number or ''} {rest}"
            if not inc.search(full) or (exc and exc.search(full)) or NOT_STORM.search(full) or (not keep_docs and NOT_A_DRAWING.search(full)):
                continue
            key = (number or re.sub(r"[^a-z0-9]+", " ", rest.lower())).strip()
            fmt = ext if ext in ("pdf", "dwg", "zip", "dgn") else "pdf"
            e = by.setdefault(key, {"number": number, "title": rest, "page_url": page, "files": []})
            if not any(f["url"] == h for f in e["files"]):
                e["files"].append({"url": h, "format": fmt})
            if cfg.get("type"):
                e["type"] = cfg["type"]
    out = list(by.values())
    for e in out:
        e["files"].sort(key=lambda f: f["format"] != "pdf")
        e["drainage"] = True
    return out


def smart_title(t: str) -> str:
    """Title-case an ALL-CAPS sheet title, keeping Roman numerals, units and short words sensible."""
    if not t.isupper():
        return t
    small = {"and", "or", "of", "the", "for", "with", "to", "in", "on", "at", "by", "per"}
    out = []
    for i, w in enumerate(t.split()):
        core = re.sub(r"[^A-Za-z]", "", w)
        if re.fullmatch(r"\([A-Z]{2,6}\)[.,]?", w) or re.fullmatch(r"[IVX]{1,4}", core) or re.fullmatch(r"[A-Z]{1,2}\d.*|\d.*", w) or core in {"RCP", "CMP", "HDPE", "PVC", "ADA", "BMP", "LID", "GSI", "DI", "CB", "MH", "ODOT", "WSDOT", "APWA", "DDA", "ESC", "SESC", "MS4", "TSS"}:
            out.append(w)
        elif i and core.lower() in small:
            out.append(w.lower())
        else:
            out.append("-".join(re.sub(r"[A-Za-z]", lambda m: m.group(0).upper(), p.lower(), count=1) for p in w.split("-")))
    return " ".join(out)


# ---------------- Generic book adapter, configured in sources.json ("gbook") ----------------
# One combined PDF of standard details. Sheets come from the PDF bookmarks ("mode": "outline")
# or from an index printed in the book ("mode": "toc"), placed either by finding each sheet number
# in a page's title block ("locate": "tail") or by counting pages after the index ("locate": "order").

def block_title(text: str, anchor: str, skip: str = None) -> str:
    """The sheet title printed in a drawing's title block, read from the column above an anchor such as 'STANDARD DRAWING X-1'."""
    lines = text.splitlines()
    rx = re.compile(anchor)
    hit = None
    for i, line in enumerate(lines):
        m = rx.search(line)
        if m:
            hit = (i, m.start())
    if not hit:
        return ""
    i0, col = hit
    sk = re.compile(skip, re.I) if skip else None
    keep = []
    for line in lines[max(0, i0 - 30):i0 + 1]:
        for seg in re.finditer(r"\S+(?: \S+)*", line):
            t = seg.group().strip()
            if seg.start() < col - 12 or rx.search(t) or (sk and sk.search(t)):
                continue
            if len(t.split()) <= 6 and re.fullmatch(r"[A-Z0-9 &.,'\"()/#-]+", t) and re.search(r"[A-Z]{3}", t) and not re.search(r"\d{1,2}-\d{1,2}-\d{2}", t):
                keep.append(t)
    return re.sub(r"\s+", " ", " ".join(keep)).strip()


class _JoinedMatch:
    """A regex match whose title is prefixed by the index line before it (titles that wrap onto two lines)."""
    def __init__(self, m, prefix):
        self.m, self.prefix = m, prefix

    def group(self, name):
        return self.prefix + " " + self.m.group(name) if name == "title" else self.m.group(name)

    def __bool__(self):
        return True


def ad_gbook(sid: str):
    src = SOURCES[sid]
    cfg = src["gbook"]
    url = cfg["url"]
    page = cfg.get("page") or src["url"]
    path = book(sid, url, "book-" + re.sub(r"[^a-z0-9]+", "-", urllib.parse.unquote(url.split("?")[0].rsplit("/", 1)[-1]).lower()).strip("-")[:60] + ".pdf")
    inc = re.compile(cfg["include"], re.I) if cfg.get("include") else STORMY
    exc = re.compile(cfg["exclude"], re.I) if cfg.get("exclude") else None
    rx = re.compile(cfg["re"])
    ol, n = outline(path)
    found = []  # (number, title, first page or None)
    if cfg.get("mode", "toc") == "outline":
        for d, t, pg in ol:
            m = rx.match(t.strip())
            if m and ("depth" not in cfg or d == cfg["depth"]) and not any(f[0] == m.group("num").strip() for f in found):
                found.append((m.group("num").strip(), (m.groupdict().get("title") or "").strip(), pg))
    else:
        a, b = cfg["toc"]
        seen, keys, counts = set(), {}, {}
        only = re.compile(cfg["num_only"]) if cfg.get("num_only") else None
        prev_line = ""
        for t in page_texts(path, a, b):
            pending = None
            for line in t.splitlines():
                if only and only.fullmatch(line.strip()):
                    pending = only.fullmatch(line.strip()).group("num")
                    continue
                if pending and line.strip():
                    if pending not in seen:
                        seen.add(pending)
                        found.append((pending, re.sub(r"\s+", " ", line).strip(" .-"), None))
                    pending = None
                    continue
                ms = list(rx.finditer(line)) if cfg.get("multi") else [rx.match(line)]
                if cfg.get("join_prev") and not any(ms):
                    prev_line = line.strip() if re.match(r"^\s{2,}\S", line) else ""
                    continue
                joined, prev_line = prev_line, ""
                for m in ms:
                    if m and m.group("num").strip() not in seen:
                        nu = m.group("num").strip()
                        if cfg.get("join_prev") and joined:
                            m = _JoinedMatch(m, joined)
                        seen.add(nu)
                        gi = rx.groupindex
                        if "key" in gi:
                            keys[nu] = m.group("key").strip()
                        if "pages" in gi and m.group("pages"):
                            counts[nu] = int(m.group("pages"))
                        if "page" in gi and m.group("page"):
                            keys["@" + nu] = int(m.group("page")) + cfg.get("page_offset", 0)
                        found.append((nu, re.sub(r"\s+", " ", m.group("title")).strip(" .-"), None))
        if cfg.get("locate") == "given":
            found = [(nu, ti, keys.get("@" + nu)) for nu, ti, _ in found]
        elif cfg.get("locate", "tail") == "outline":
            pages = {}
            for d, t, pg in ol:
                for nu, _, _ in found:
                    if nu not in pages and re.match(re.escape(keys.get(nu, nu)) + r"(?![0-9A-Za-z.])", t.strip()):
                        pages[nu] = pg
            if cfg.get("title_from") == "outline":
                otitle = {pg: t for d, t, pg in reversed(ol)}
                found = [(nu, re.sub(r"^\S+\s+", "", otitle.get(pages.get(nu), "x " + ti)), pages.get(nu)) for nu, ti, _ in found]
            else:
                found = [(nu, ti, pages.get(nu)) for nu, ti, _ in found]
        elif cfg.get("locate") == "sections":
            # The book is split into sections that start at top-level bookmarks; sheets run in index order within each.
            skey = re.compile(cfg.get("section_key", r"^(\d{3})"))
            starts = [(skey.match(t).group(1), pg) for d, t, pg in ol if d == 0 and skey.match(t)]
            placed = {}
            for k, (sec, pg0) in enumerate(starts):
                pg1 = (starts[k + 1][1] - 1) if k + 1 < len(starts) else n
                items = [nu for nu, _, _ in found if skey.match(nu) and skey.match(nu).group(1) == sec]
                if not items:
                    continue
                if len(items) == pg1 - pg0 + 1:
                    placed.update({nu: pg0 + i for i, nu in enumerate(items)})
                    continue
                texts = page_texts(path, pg0, pg1)
                cur = pg0
                for i, nu in enumerate(items):
                    hit = None
                    for pg in range(cur, pg1 + 1):
                        z = texts[pg - pg0][-cfg.get("tail", 1500):]
                        if re.search(r"(?<![\w.-])" + re.escape(nu) + r"(?![\w.]|-\d)", z):
                            hit = pg
                            break
                    if hit is None:
                        hit = cur if i == 0 else min(pg1, cur)
                    placed[nu] = hit
                    cur = hit + 1
            found = [(nu, ti, placed.get(nu)) for nu, ti, _ in found]
        elif cfg.get("locate", "tail") == "order":
            pg, placed = cfg["start"], []
            for nu, ti, _ in found:
                placed.append((nu, ti, pg))
                pg += counts.get(nu, 1)
            found = placed
        else:
            tail = cfg.get("tail", 700)
            first = {}
            texts = page_texts(path, b + 1, n)
            for i, t in enumerate(texts, start=b + 1):
                zone = t[-tail:] if tail else t
                hits = [nu for nu, _, _ in found if re.search(r"(?<![A-Za-z0-9.-])" + re.escape(nu) + r"(?![0-9A-Za-z.]|-\d)", zone)]
                if len(hits) > cfg.get("max_hits", 3):
                    continue  # an index or divider page lists many sheets
                for nu in hits:
                    first.setdefault(nu, i)
            found = [(nu, ti, first.get(nu)) for nu, ti, _ in found]
    if cfg.get("title_block"):
        tb = cfg["title_block"]
        found = [(nu, block_title(page_texts(path, pg, pg)[0], tb["anchor"], tb.get("skip")) or ti, pg) if pg else (nu, ti, pg) for nu, ti, pg in found]
    if os.environ.get("DETAILS_DEBUG"):
        print("index entries", len(found), "placed", sum(1 for f in found if f[2]), "unplaced", [f[0] for f in found if not f[2]][:30])
    # corrections for a publisher's own bookmark mistakes, checked by hand: {number: {"page": n, "title": "..."}}
    fixes = cfg.get("fixes", {})
    found = [(nu, fixes.get(nu, {}).get("title", ti), fixes.get(nu, {}).get("page", pg)) for nu, ti, pg in found]
    found = sorted([f for f in found if f[2]], key=lambda f: f[2])
    out = []
    for j, (nu, ti, pg) in enumerate(found):
        nxt = found[j + 1][2] - 1 if j + 1 < len(found) else (cfg.get("end") or n)
        last = max(pg, min(nxt, pg + cfg.get("max_pages", 3) - 1))
        full = f"{nu} {ti}"
        if cfg.get("filter", True) and (not inc.search(full) or NOT_STORM.search(full)):
            continue
        if exc and exc.search(full):
            continue
        ti = smart_title(ti)
        it = book_item(nu, ti, page, url, path, pg, last)
        it["drainage"] = True
        if cfg.get("type"):
            it["type"] = cfg["type"]
        if cfg.get("preview_drawing") and last > pg:
            # sections that open with a page of text: preview the page in the range with the least text (the drawing)
            words = [len(t.split()) for t in page_texts(path, pg, last)][: last - pg + 1]
            it["book"]["preview_page"] = pg + words.index(min(words))
        for pat, ty in cfg.get("type_by_number", {}).items():
            if re.match(pat, nu or ""):
                it["type"] = ty
                break
        out.append(it)
    return out


def scout_book(url: str, pages: int = 3):
    path = book("_scout", url, re.sub(r"[^a-z0-9]+", "-", url.lower())[-60:] + ".pdf")
    ol, n = outline(path)
    print(f"{n} pages, {len(ol)} bookmarks")
    for d, t, pg in ol[:40]:
        print(f"  {'  ' * d}{t[:80]}  -> p{pg}")
    for i, t in enumerate(page_texts(path, 1, pages), start=1):
        print(f"----- page {i}")
        print("\n".join(l for l in t.splitlines() if l.strip())[:2500])
    t = page_texts(path, min(n, pages + 3), min(n, pages + 3))[0]
    print(f"----- page {min(n, pages + 3)} tail")
    print(t[-700:])


def ad_deldot():
    """DelDOT standard construction details wiki: headings 'D-1 - Title' followed by sheet links 'D-1 (2018) - 1 - <a>Detail Views</a>'."""
    page = SOURCES["deldot"]["url"]
    s = text_of(fetch(page))
    out, heading = [], {}
    for m in re.finditer(r'<p>([A-Z]{1,2}-\d+[A-Z]?) - ([^<]+?)\s*<br|([A-Z]{1,2}-\d+[A-Z]?) \((\d{4})\)(?: - (\d+))? - <span class="ext-link"><a href="([^"]+)"[^>]*>([^<]+)</a>', s):
        if m.group(1):
            heading[m.group(1)] = html.unescape(m.group(2)).strip()
            continue
        num, sheet, href, label = m.group(3), m.group(5), m.group(6), html.unescape(m.group(7)).strip()
        if not num.startswith(("D-", "E-")):
            continue
        head = heading.get(num)
        title = f"{head}: {label}" if head and head.lower() != label.lower() else label
        out.append({"number": f"{num}.{sheet}" if sheet else num, "title": title, "page_url": page,
                    "files": [{"url": urllib.parse.urljoin(page, html.unescape(href)), "format": "pdf"}], "drainage": True})
        if num.startswith("E-"):
            out[-1]["type"] = "erosion_control"  # Section IV - Erosion
    return out


# ---------------- Linked index adapter ("pdfindex") ----------------
# Some agencies publish a PDF table of contents whose sheet numbers are hyperlinks to the individual drawings.

def pdf_link_rows(path: str):
    """(link text, title words that follow it on the same line, URI) for every hyperlink in a PDF."""
    import logging
    import pypdf
    logging.getLogger("pypdf").setLevel(logging.ERROR)
    r = pypdf.PdfReader(path)
    out = []
    for n, pg in enumerate(r.pages, start=1):
        if "/Annots" not in pg:
            continue
        H = float(pg.mediabox.height)
        links = []
        for a in pg["/Annots"].get_object():
            o = a.get_object()
            uri = (o.get("/A") or {}).get("/URI") if o.get("/Subtype") == "/Link" else None
            if uri:
                x0, y0, x1, y1 = [float(v) for v in o["/Rect"]]
                links.append((x0, H - y1, x1, H - y0, str(uri)))
        if not links:
            continue
        bb = subprocess.run(["pdftotext", "-bbox", "-f", str(n), "-l", str(n), path, "-"], capture_output=True).stdout.decode("utf-8", "ignore")
        words = [(float(a), float(b), float(c), float(d), html.unescape(w)) for a, b, c, d, w in re.findall(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)</word>', bb)]
        for x0, t0, x1, t1, uri in links:
            inside = [w for w in words if w[0] >= x0 - 2 and w[2] <= x1 + 2 and w[1] >= t0 - 2 and w[3] <= t1 + 2]
            if not inside:
                continue
            cy = (t0 + t1) / 2
            row = sorted([w for w in words if w[1] <= cy <= w[3] and w[0] > x1], key=lambda w: w[0])
            title = []
            for w in row:
                if re.fullmatch(r"\d{1,3}", w[4]) or re.fullmatch(r"\d{1,2}/\d{1,2}/\d{2,4}", w[4]):
                    break
                title.append(w[4])
            out.append((" ".join(w[4] for w in sorted(inside, key=lambda w: w[0])), " ".join(title), uri))
    return out


def ad_pdfindex(sid: str):
    src = SOURCES[sid]
    cfg = src["pdfindex"]
    path = book(sid, cfg["url"], "index-" + re.sub(r"[^a-z0-9]+", "-", cfg["url"].lower())[-50:] + ".pdf")
    inc = re.compile(cfg["include"], re.I) if cfg.get("include") else STORMY
    exc = re.compile(cfg["exclude"], re.I) if cfg.get("exclude") else None
    pref = re.compile(cfg["prefix"]) if cfg.get("prefix") else None
    by = {}
    for num, title, uri in pdf_link_rows(path):
        num = num.strip()
        if pref and not pref.search(num):
            continue
        full = f"{num} {title}"
        if not title or not inc.search(full) or NOT_STORM.search(full) or (exc and exc.search(full)):
            continue
        e = by.setdefault(num, {"number": num, "title": smart_title(title), "page_url": cfg.get("page") or src["url"], "files": [], "drainage": True})
        fmt = "dgn" if uri.lower().endswith(".dgn") else "pdf"
        if not any(f["url"] == uri for f in e["files"]):
            e["files"].append({"url": uri, "format": fmt})
    return list(by.values())


def ad_ladotd():
    """LADOTD publishes its standard plans through an Engineering Bulletin PDF that lists each plan and links its file."""
    import logging
    import pypdf
    logging.getLogger("pypdf").setLevel(logging.ERROR)
    src = SOURCES["ladotd"]
    url = src["bulletin"]
    path = book("ladotd", url, "ecb-standard-plans.pdf")
    text = subprocess.run(["pdftotext", path, "-"], capture_output=True).stdout.decode("utf-8", "ignore")
    text = re.sub(r"\s*\n\s*", " ", text)
    titles = {}
    for m in re.finditer(r"([A-Z]{1,5}(?:-[A-Z0-9]+)*-?\d*[A-Z]?) (?:\((\d) of (\d)\) )?\((\d\d-\d\d-\d\d)\) - (.+?)(?= • | [A-Z]{1,5}(?:-[A-Z0-9]+)* (?:\(\d of \d\) )?\(\d\d-\d\d-\d\d\) - |https?://|$)", text):
        titles[(m.group(1).lower(), m.group(2))] = m.group(5).strip(" •")
    uris = []
    for pg in pypdf.PdfReader(path).pages:
        for a in (pg["/Annots"].get_object() if "/Annots" in pg else []):
            o = a.get_object()
            u = str((o.get("/A") or {}).get("/URI") or "")
            if u.lower().endswith(".pdf") and "/media/" in u and u not in uris:
                uris.append(u)
    out = {}
    for u in uris:
        m = re.match(r"^(.+?)(?:-(\d)-of-(\d))?-(\d\d-\d\d-\d\d)\.pdf$", u.rsplit("/", 1)[-1].lower())
        if not m:
            continue
        code, sheet = m.group(1), m.group(2)
        title = titles.get((code, sheet)) or titles.get((code, None))
        if not title:
            continue
        num = code.upper() + (f" ({sheet} of {m.group(3)})" if sheet else "")
        full = f"{num} {title}"
        if not STORMY.search(full) or NOT_STORM.search(full) or re.search(r"guard ?rail|fence|bridge|girder|sign|lighting|pavement|curb|driveway|turnout", full, re.I):
            continue
        out[num] = {"number": num, "title": title, "page_url": src["url"], "files": [{"url": u, "format": "pdf"}], "drainage": True}
    return list(out.values())


def ad_aldot():
    """ALDOT special and standard drawings: an index of five-digit drawing numbers, and one PDF per section with a page per drawing."""
    src = SOURCES["aldot"]
    page = src["url"]
    idx_path = book("aldot", src["index"], "index-sheets.pdf")
    entries, last = [], None
    for t in page_texts(idx_path, 1, 99):
        for line in t.splitlines():
            # two columns per line: "62101  INL-621 (SHEET 1 OF 2) TITLE      62160  JB-620 TITLE"
            for m in re.finditer(r"(?<!\d)(\d{5})\s{2,}(\S.*?)(?=\s{3,}\d{5}\s|\s*$)", line):
                entries.append([m.group(1), re.sub(r"\s+", " ", m.group(2))])
    sheets = {n: t for n, t in entries if not n.endswith("00")}
    keep = re.compile(src.get("sections", r"^(524|530|532|605|606|609|614|619|620|621|659|665|672)"))
    out = []
    for h, label in row_links(page):
        m = re.search(r"/(\d{5})(?:-(\d{5}))?\.pdf$", urllib.parse.unquote(h))
        if not m or not keep.match(m.group(1)):
            continue
        lo, hi = m.group(1), m.group(2) or m.group(1)
        nums = sorted(n for n in sheets if lo <= n <= hi)
        if not nums:
            continue
        try:
            path = book("aldot", h, f"sec-{lo}.pdf")
        except Exception:
            continue
        _, npages = outline(path)
        if npages != len(nums):
            # page order cannot be trusted: list the section as one sheet set
            it = book_item(lo if lo == hi else f"{lo}-{hi}", label, page, h, path, 1, min(npages, 3))
            it["drainage"] = True
            out.append(it)
            continue
        for i, n in enumerate(nums, start=1):
            t = sheets[n]
            sh = re.search(r"\(SHEET\s*(\d+)\s*OF\s*(\d+)\)", t, re.I)
            t = re.sub(r"\s*\(SHEET\s*\d+\s*OF\s*\d+\)\s*", " ", t, flags=re.I).strip()
            t = re.sub(r"^[A-Z]{1,5}-\d{3}(?:-[A-Z0-9]+)?(?:\s+\([A-Z]+\))?\s+", "", t)
            if re.search(r"cattle guard", t, re.I):
                continue
            t = smart_title(t) if t.isupper() else t
            if sh and sh.group(2) != "1":
                t += f" (sheet {sh.group(1)} of {sh.group(2)})"
            it = book_item(n, t, page, h, path, i, i)
            it["drainage"] = True
            out.append(it)
    return out


def bbox_words(path: str, first: int, last: int):
    """Words with their page and box, from pdftotext -bbox."""
    out = []
    bb = subprocess.run(["pdftotext", "-bbox", "-f", str(first), "-l", str(last), path, "-"], capture_output=True).stdout.decode("utf-8", "ignore")
    for n, pg in enumerate(re.split(r"<page ", bb)[1:], start=first):
        for a, b, c, d, w in re.findall(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)</word>', pg):
            out.append((n, float(a), float(b), float(c), float(d), html.unescape(w)))
    return out


def ad_msdot():
    """MDOT (Mississippi) roadway standard drawings book: bookmarks give 'NNNN - CODE', a three-column index gives titles."""
    src = SOURCES["msdot"]
    url = src["url"]
    path = book("msdot", url, "roadway-standard-drawings.pdf")
    ol, n = outline(path)
    codes = {}
    for d, t, pg in ol:
        m = re.match(r"^(\d{4})\s*-\s*(\S+)", t.strip())
        if m and d >= 1:
            codes.setdefault(m.group(2), (m.group(1), pg))
    sec = [(t, pg) for d, t, pg in ol if d == 0]
    keep_secs = re.compile(src.get("sections", r"Erosion|Drainage|Headwall"), re.I)
    words = bbox_words(path, 2, 3)
    titles = {}
    for pgn in (2, 3):
        W = [w for w in words if w[0] == pgn]
        cand = [w for w in W if (w[5] in codes or re.fullmatch(r"[A-Z]{1,4}-\d+[A-Z]?\d*", w[5])) and not any(abs(v[2] - w[2]) < 3 and 0 <= w[1] - v[3] < 10 for v in W)]
        xs = sorted(w[1] for w in cand)
        cols = []
        for x in xs:
            if cols and x - cols[-1][-1] < 8:
                cols[-1].append(x)
            else:
                cols.append([x])
        cols = [min(c) for c in cols if len(c) >= 5]
        heads = [w for w in cand if any(abs(w[1] - c) < 8 for c in cols)]
        for h in heads:
            ci = min(range(len(cols)), key=lambda i: abs(cols[i] - h[1]))
            right = cols[ci + 1] if ci + 1 < len(cols) else 9999
            col_heads = sorted([w for w in heads if abs(w[1] - cols[ci]) < 8], key=lambda w: w[2])
            below = min([w[2] for w in col_heads if w[2] > h[2] + 2] + [9999])
            line = [w for w in W if h[2] - 2 <= w[2] < below - 1 and h[3] + 4 < w[1] < right - 30
                    and not re.fullmatch(r"\d{4}|\d{1,2}/\d{1,2}/\d{2,4}", w[5])]
            rows = []
            for w in sorted(line, key=lambda w: w[2]):
                if rows and abs(w[2] - rows[-1][0]) < 3:
                    rows[-1][1].append(w)
                else:
                    rows.append([w[2], [w]])
            lh = max((h[4] - h[2]) * 2.6, 14)
            kept, last = [], None
            for y, ws in rows:
                if last is not None and y - last > lh:
                    break
                last = y
                kept += [w[5] for w in sorted(ws, key=lambda w: w[1])]
            titles[h[5]] = " ".join(kept)
    out = []
    for code, (num, pg) in codes.items():
        secname = max([t for t, p in sec if p <= pg] or [""], key=lambda t: [p for tt, p in sec if tt == t][0])
        if not keep_secs.search(secname):
            continue
        title = re.sub(r"\s+", " ", titles.get(code, "")).strip()
        if not title:
            continue
        title = smart_title(title) if title.isupper() else title
        title = re.sub(r"\b[A-Za-z]{1,4}-\d+[A-Za-z]?\b", lambda m: m.group(0).upper(), title)
        it = book_item(code, title, src["url"], url, path, pg, pg)
        it["drainage"] = True
        if re.search(r"erosion", secname, re.I):
            it["type"] = "erosion_control"
        out.append(it)
    return out


def ad_indot():
    """INDOT standard drawings: one page lists each drawing series with a combined PDF; the sheet numbers and
    titles are listed beside it, one PDF page per sheet."""
    src = SOURCES["indot"]
    page = src["url"]
    s = fetch(page).decode("utf-8", "ignore")
    keep = re.compile(src.get("series", r"^E (205|607-PSDT|608|616|617|714|715|717|718|719|720|723-CCSP)"))
    out = []
    for m in re.finditer(r'<tr>\s*<td valign="top"><a href="([^"]+)"[^>]*>\s*([^<]+)</a>(.*?)</td>\s*<td valign="top">(.*?)</td>', s, re.S):
        series = re.sub(r"\s+", " ", m.group(2)).strip()
        if not keep.search(series):
            continue
        nums = [re.sub(r"\s+", " ", x).strip() for x in re.split(r"<br\s*/?>", m.group(3)) if x.strip()]
        tits = [re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", x))).strip() for x in re.split(r"<br\s*/?>", m.group(4)) if x.strip()]
        if not nums or len(tits) != len(nums) + 1:
            continue
        url = urllib.parse.urljoin(page, urllib.parse.quote(html.unescape(m.group(1)), safe="/:"))
        try:
            path = book("indot", url, series.replace(" ", "") + ".pdf")
        except Exception as ex:
            print(f"  indot {series}: {ex}")
            continue
        _, n = outline(path)
        head = tits[0]
        if n == len(nums):
            for i, (nu, ti) in enumerate(zip(nums, tits[1:]), start=1):
                title = ti if head.lower() in ti.lower() else f"{head}: {ti}"
                it = book_item(nu, title, page, url, path, i, i)
                it["drainage"] = True
                if series.startswith("E 205"):
                    it["type"] = "erosion_control"
                out.append(it)
        else:
            it = book_item(series, head, page, url, path, 1, n)
            it["drainage"] = True
            out.append(it)
    return out


def ad_ctdot():
    """CTDOT highway standard sheets: one zip holding a PDF package (portfolio) of the signed sheets, plus an index
    sheet with titles. The sheets are pulled out of the package; entries link to the standards page."""
    import zipfile
    import pypdf
    src = SOURCES["ctdot"]
    page = src["url"]
    d = os.path.join(ORIG, "ctdot")
    os.makedirs(d, exist_ok=True)
    s = fetch(page).decode("utf-8", "ignore")
    m = re.search(r'href="([^"]*ctdot-highway-std\.zip[^"]*)"', s)
    if not m:
        raise RuntimeError("standard sheets zip link not found")
    zurl = html.unescape(m.group(1))
    zpath = os.path.join(d, "ctdot-highway-std.zip")
    if not os.path.exists(zpath):
        data = fetch(zurl)
        with open(zpath, "wb") as f:
            f.write(data)
    with zipfile.ZipFile(zpath) as z:
        pk = [n for n in z.namelist() if n.lower().endswith(".pdf")][0]
        r = pypdf.PdfReader(io.BytesIO(z.read(pk)))
    ef = r.trailer["/Root"]["/Names"]["/EmbeddedFiles"].get_object()
    files = []

    def walk(n):
        n = n.get_object()
        if "/Names" in n:
            arr = n["/Names"]
            for i in range(0, len(arr), 2):
                files.append((str(arr[i]), arr[i + 1].get_object()))
        for k in n.get("/Kids", []):
            walk(k)
    walk(ef)

    def key(t):
        m = re.search(r"HW-0*(\d{3,4})[ _](\d{2}[a-z]?)", t)
        return (int(m.group(1)), m.group(2)) if m else None
    keep = re.compile(src.get("series", r"^(211|286|505|586|686|751|803)$"))
    titles, sheets = {}, {}
    files.sort(key=lambda f: "INDEX" not in f[0].upper())  # read the index sheets first
    for name, fs in files:
        k = key(name)
        if "INDEX" in name.upper():
            k = (0, re.sub(r"\D", "", name.upper().split("PAGE")[-1])[:2] or "1")
        if not k:
            continue
        path = os.path.join(d, re.sub(r"[^A-Za-z0-9._-]+", "_", f"HW-{k[0]}_{k[1]}.pdf"))
        if "INDEX" in name.upper() or keep.match(str(k[0])):
            if not os.path.exists(path):
                with open(path, "wb") as f:
                    f.write(fs["/EF"]["/F"].get_object().get_data())
        if "INDEX" in name.upper():
            for line in page_texts(path, 1, 1)[0].splitlines():
                for mm in re.finditer(r"HW-(\d{3,4})[ _](\d{2}[a-z]?)\s+(.+?)\s{2,}\d{2}-\d{2}-\d{2}", line):
                    titles.setdefault((int(mm.group(1)), mm.group(2)), re.sub(r"\s+", " ", mm.group(3)).strip())
        elif keep.match(str(k[0])):
            sheets[k] = path
    out = []
    for k, path in sorted(sheets.items()):
        t = titles.get(k)
        if not t:
            continue
        t = t.replace("DRAINANGE", "DRAINAGE")
        _, n = outline(path)
        it = book_item(f"HW-{k[0]}_{k[1]}", smart_title(t), page, page, path, 1, n)
        it["book"]["link"] = page
        it["drainage"] = True
        if k[0] == 211:
            it["type"] = "erosion_control"
        out.append(it)
    return out


def ad_sheridan():
    """Sheridan, WY standard details book: bookmarks give drawing numbers only ('DWG 02720-2.01a'); the sheets carry
    no text, so titles come from the book's section list."""
    src = SOURCES["sheridan-wy"]
    url = src["url"]
    path = book("sheridan-wy", url, "standard-details.pdf")
    names = {"01560": "Temporary Erosion Control", "02480": "Erosion Control Blanket", "02720": "Storm Drain Inlets",
             "02722-STRM": "Storm Manholes"}
    ol, _ = outline(path)
    groups = {}
    for d, t, pg in ol:
        m = re.match(r"^DWG (\d{5}(?:-STRM)?)-?(\S*)$", t.strip())
        if m and m.group(1) in names:
            groups.setdefault(m.group(1), []).append((t.strip()[4:], pg))
    out = []
    for g, sheets in groups.items():
        for i, (num, pg) in enumerate(sheets, start=1):
            title = names[g] + (f" (sheet {i} of {len(sheets)})" if len(sheets) > 1 else "")
            it = book_item(num, title, src["page"], url, path, pg, pg)
            it["drainage"] = True
            if g in ("01560", "02480"):
                it["type"] = "erosion_control"
            out.append(it)
    return out


def ad_lenexa():
    """Lenexa, KS standard details book: sheet bookmarks carry the titles; the sheet number (D-nnn) is printed in the
    title block at the foot of each page."""
    src = SOURCES["lenexa"]
    url = src["url"]
    path = book("lenexa", url, "standard-details.pdf")
    ol, _ = outline(path)
    keep = re.compile(r"storm|bmp|erosion|sediment|drainage|underdrain", re.I)
    out = []
    for d, t, pg in ol:
        t = t.strip()
        if d < 1 or not keep.search(t):
            continue
        txt = page_texts(path, pg, pg)[0]
        m = re.findall(r"\b(D-\d{3}[A-Z]?)\s*-\s", txt)
        num = m[-1] if m else None
        title = smart_title(t.replace("DRAIANGE", "DRAINAGE"))
        it = book_item(num, title, src["page"], url, path, pg, pg)
        it["drainage"] = True
        if re.search(r"erosion|sediment", t, re.I):
            it["type"] = "erosion_control"
        out.append(it)
    return out


def ad_littlerock():
    """Little Rock, AR standard details book: bookmarks carry drawing numbers ('PW-26-Layout1'); titles come from the
    index sheet. Drawings that run over several pages become one entry."""
    src = SOURCES["little-rock"]
    url = src["url"]
    path = book("little-rock", url, "standard-details.pdf")
    titles = {}
    for line in page_texts(path, 2, 2)[0].splitlines():
        m = re.match(r"^\s*(.+?)\s{2,}(PW-\d+[A-Z]?)\s*$", line)
        if m:
            titles[m.group(2)] = m.group(1).strip()
    ol, _ = outline(path)
    pages = {}
    for d, t, pg in ol:
        m = re.match(r"^(PW-\d+[A-Z]?)-(\w+)", t.strip())
        if not m:
            continue
        code = m.group(1)
        if code == "PW-1":
            code = "PW-1A" if "SQUARE" in m.group(2).upper() else "PW-1B"
        if code not in titles and code + "A" in titles:
            code += "A"
        elif code not in titles and code[-1].isalpha() and code[:-1] in titles:
            code = code[:-1]
        pages.setdefault(code, []).append(pg)
    out = []
    for code, pgs in pages.items():
        t = titles.get(code)
        if not t or not STORMY.search(t) or NOT_STORM.search(t):
            continue
        it = book_item(code, smart_title(t), src["page"], url, path, min(pgs), max(pgs))
        it["drainage"] = True
        out.append(it)
    return out


def ad_sudas():
    """Iowa SUDAS Specifications Manual: each figure is listed with its number, its SW- code and title, and its own
    PDF (and DWG). Only sewer and drain, structure, and site work and erosion control figures are kept."""
    src = SOURCES["iowa-sudas"]
    page = src["url"]
    s = fetch(page).decode("utf-8", "ignore")
    keep = re.compile(src.get("figures", r"^(40[2-7]0|60[1-3]0|904\d)\."))
    # Figures with an SW- code are the joint SUDAS/Iowa DOT standard road plans; skip the ones already collected
    # from Iowa DOT so the same drawing isn't listed twice.
    try:
        have = {e.get("number") for e in json.load(open(CATALOG))["entries"] if e.get("source") == "iowadot"}
    except Exception:
        have = set()
    out = []
    for blk in s.split('class="figure__wrapper')[1:]:
        m = re.search(r"<b>\s*(\d{4}\.\d{3}[A-Za-z]?)\s*(?:\(([^)]*)\))?\s*</b>\s*<div[^>]*>\s*(.*?)</div>", blk, re.S)
        if not m or not keep.search(m.group(1)):
            continue
        title = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", m.group(3)))).strip()
        if not title or NOT_STORM.search(title):
            continue
        if m.group(2) and m.group(2).strip() in have:
            continue
        files = []
        for h in re.findall(r'href="([^"]+\.(?:pdf|dwg))"', blk, re.I):
            fmt = h.rsplit(".", 1)[-1].lower()
            if not any(f["url"] == h for f in files):
                files.append({"url": h, "format": fmt})
        if not any(f["format"] == "pdf" for f in files):
            continue
        files.sort(key=lambda f: f["format"] != "pdf")
        num = m.group(1) + (f" ({m.group(2).strip()})" if m.group(2) else "")
        e = {"number": num, "title": title, "page_url": page, "files": files, "drainage": True}
        if m.group(1).startswith(("904", "906")):
            e["type"] = "erosion_control"
        out.append(e)
    return out


def ad_lancaster():
    """City of Lancaster, PA Green Infrastructure Design Manual, Appendix B standard details: one sheet per page,
    drawing number ('BB - 2') and title ('... N.T.S.') read from each sheet's title block."""
    src = SOURCES["lancaster-pa"]
    url = src["url"]
    path = book("lancaster-pa", url, "gi-design-manual.pdf")
    a, b = src.get("sheet_pages", [139, 161])
    out = []
    for pg, txt in zip(range(a, b + 1), page_texts(path, a, b)):
        nums = re.findall(r"\b([A-Z]{2}) - (\d+)\b", txt)
        if not nums:
            continue
        num = f"{nums[-1][0]}-{nums[-1][1]}"
        title = None
        lines = txt.splitlines()
        for i, line in enumerate(lines):
            if "N.T.S." in line:
                t = re.sub(r"CITY OF LANCASTER,?|SCALE:|N\.T\.S\.", " ", line)
                t = re.sub(r"\s+", " ", t).strip()
                if len(t) <= 4 and i + 1 < len(lines):  # title on the line below the scale
                    t = re.sub(r"\s+", " ", lines[i + 1]).strip()
                if len(t) > 4 and "PENNSYLVANIA" not in t:
                    title = t
                    break
        if not title:
            continue
        it = book_item(num, smart_title(title), src["page"], url, path, pg, pg)
        it["drainage"] = True
        out.append(it)
    return out


ADAPTERS = {"portland-bes": ad_portland, "phila-pwd": ad_phila, "wsdot": ad_wsdot, "fdot": ad_fdot, "mdsha": ad_mdsha, "mndot": ad_mndot, "caltrans": ad_caltrans, "seattle-spu": ad_seattle, "cdot": ad_cdot, "ncdot": ad_ncdot, "ohiodot": ad_ohio, "iowadot": ad_iowa, "savannah": ad_savannah, "phila-gsi": ad_phila_gsi, "ddot-gi": ad_ddot, "gdot": ad_gdot, "oakland": ad_oakland, "boston": ad_boston, "tacoma": ad_tacoma, "edmonds": ad_edmonds, "mde-esc": ad_mde_esc, "wake-esc": ad_wake, "concord-esc": ad_concord, "semswa": ad_semswa, "odot-or": ad_oregon, "mwrd": ad_mwrd, "wisdot": ad_wisdot, "massdot": ad_massdot, "chattanooga": ad_chattanooga, "cincinnati": ad_cincinnati, "deldot": ad_deldot, "ladotd": ad_ladotd, "aldot": ad_aldot, "msdot": ad_msdot, "indot": ad_indot, "ctdot": ad_ctdot, "sheridan-wy": ad_sheridan, "lenexa": ad_lenexa, "little-rock": ad_littlerock, "iowa-sudas": ad_sudas, "lancaster-pa": ad_lancaster}

for _sid, _s in SOURCES.items():
    if _s.get("generic") and _sid not in ADAPTERS:
        ADAPTERS[_sid] = (lambda sid: (lambda: ad_generic(sid)))(_sid)
    if _s.get("pdfindex") and _sid not in ADAPTERS:
        ADAPTERS[_sid] = (lambda sid: (lambda: ad_pdfindex(sid)))(_sid)
    if _s.get("gbook") and _sid not in ADAPTERS:
        ADAPTERS[_sid] = (lambda sid: (lambda: ad_gbook(sid)))(_sid)

# Drainage-related filter for DOT sources that publish whole books.
KEEP = re.compile(r"inlet|catch basin|manhole|junction|structure|grate|frame|culvert|end section|endwall|headwall|underdrain|drain|riprap|outlet|flume|ditch|swale|skimmer|sediment|silt|erosion|check dam|pond|basin|pipe|cleanout", re.I)


def save_catalog(cat):
    """Write the catalog atomically, so a run that is stopped mid-write leaves the previous copy intact."""
    tmp = CATALOG + ".tmp"
    with open(tmp, "w") as f:
        json.dump(cat, f, indent=1)
    os.replace(tmp, CATALOG)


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
            items = [i for i in items if i.get("drainage") or KEEP.search(i["title"] or "")]
        n_ok = n_prev = 0
        stopped = False
        listed = {f"{sid}--{slug(it['number'] or it['title'])}" for it in items}
        for it in items:
            eid = f"{sid}--{slug(it['number'] or it['title'])}"
            if eid in entries and entries[eid].get("retrieved") and all("error" not in f for f in entries[eid].get("files", [])) and os.environ.get("DETAILS_REFRESH") != "1":
                entries[eid]["title"] = clean_title(it["title"])  # adapters may improve titles without refetching
                n_ok += 1
                continue
            if BUDGET and time.time() - START > BUDGET:
                stopped = True
                break
            e = entries.get(eid, {})
            if it.get("type"):
                e["type_fixed"] = True
            e.update({"id": eid, "source": sid, "number": it["number"], "title": clean_title(it["title"]), "detail_type": it.get("type") or classify(it["title"]), "state": src["state"], "page_url": it["page_url"], "license_level": src["license_level"]})
            files = []
            text = ""
            bk = it.get("book")
            if bk:
                b = bk
                rec = {"url": b.get("link") or f"{b['url']}#page={b['first']}", "format": "pdf", "pages": b["last"] - b["first"] + 1, "book_page": b["first"], "retrieved": TODAY}
                if src["license_level"] <= 2:
                    try:
                        prev, txt = pdf_preview_and_text(b["path"], eid, b.get("preview_page") or b["first"])
                        e["preview"] = "/" + prev.replace(os.sep, "/")
                        text += txt + "\n".join(page_texts(b["path"], b["first"] + 1, b["last"])) if b["last"] > b["first"] else txt
                        n_prev += 1
                    except Exception as ex:
                        rec["preview_error"] = str(ex)[:160]
                files.append(rec)
            for f in it["files"]:
                rec = {"url": f["url"], "format": f["format"]}
                if bk:
                    files.insert(0, rec)  # the owner's own sheet link, listed first; not downloaded
                    continue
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
                if magic is None and data.lstrip()[:1] == b"<":
                    rec["format"] = "page"  # the owner serves a download page, not the file itself
                    files.append(rec)
                    continue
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
            save_catalog(cat)
        if not stopped and items and os.environ.get("DETAILS_PRUNE") == "1":
            for gone in [k for k, v in entries.items() if v.get("source") == sid and k not in listed]:
                del entries[gone]  # the owner no longer lists it, or a filter now excludes it
        report[sid] = f"{n_ok} of {len(items)} details done, {n_prev} new previews" + (" (time budget reached; run again to continue)" if stopped else "")
        if stopped:
            break
        cat["entries"] = sorted(entries.values(), key=lambda x: x["id"])
        cat["generated_at"] = TODAY
        save_catalog(cat)
    cat["refused_hosts"] = refused
    save_catalog(cat)
    print(json.dumps(report, indent=1))


def reclassify():
    """Re-apply titles and classification rules to the existing catalog (no network)."""
    cat = json.load(open(CATALOG))
    keep = []
    for e in cat["entries"]:
        if e["source"] == "mndot" and re.match(r"^8\d{3}$", e.get("number") or ""):
            continue  # traffic and railing plates, not drainage
        if e["source"] == "gdot" and re.match(r"^(ITS|TS)-", e.get("number") or ""):
            continue
        if e["source"] == "wisdot" and re.search(r"curb ramp", e["title"], re.I):
            continue
        if e["source"] == "chattanooga" and re.search(r"paver (layout|edge|intersection)", e["title"], re.I):
            continue
        if SOURCES.get(e["source"], {}).get("generic") and NOT_STORM.search(f"{e.get('number') or ''} {e['title']}"):
            continue
        e["title"] = clean_title(e["title"])
        if not e.get("type_fixed"):
            e["detail_type"] = classify(e["title"])
        keep.append(e)
    cat["entries"] = keep
    save_catalog(cat)
    import collections
    print(len(keep), collections.Counter(e["detail_type"] for e in keep).most_common())


def scout(urls):
    """Try the generic adapter on candidate pages without saving anything."""
    for u in urls:
        try:
            best = None
            for rows in (False, True):
                SOURCES["_scout"] = {"id": "_scout", "url": u, "kind": "city", "state": None, "license_level": 2, "generic": {"pages": [u], "rows": rows}}
                items = ad_generic("_scout")
                if best is None or len(items) > len(best[1]):
                    best = (rows, items)
            rows, items = best
            fm = sum(len(i["files"]) for i in items)
            print(f"{len(items):4d} items {fm:4d} files {'(rows) ' if rows else ''} {u}")
            for i in items[:4]:
                print(f"        {i['number'] or '-':12} {i['title'][:60]:60} {[f['format'] for f in i['files']]}")
        except Exception as ex:
            print(f"   ERR {str(ex)[:90]}  {u}")
    print("refused:", refused)


if __name__ == "__main__":
    if sys.argv[1:2] == ["--scout"]:
        scout(sys.argv[2:])
    elif sys.argv[1:2] == ["--scout-book"]:
        try:
            scout_book(sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 3)
        except Exception as ex:
            print(f"ERR {type(ex).__name__}: {str(ex)[:200]}")
    elif sys.argv[1:2] == ["--reclassify"]:
        reclassify()
    else:
        build(sys.argv[1:] or [k for k in ADAPTERS])
