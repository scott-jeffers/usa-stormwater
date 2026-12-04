/**
 * Training sources check: are the permits and pages behind /training/ still
 * online, does each quoted sentence still appear in its source, and has any
 * source changed since the last run?
 *
 *   npm run qa:training              # every cited URL
 *   npm run qa:training -- --limit=10
 *   npm run qa:training -- --skip=50     # resume after the first 50 URLs (results merge)
 *
 * Fetches each URL in data/training/*.json (PDFs through unpdf, HTML with tags
 * stripped), normalizes the text (whitespace, curly quotes, dashes) and:
 *   - confirms every requirement quote is found in its source text;
 *   - reports quotes marked quote_check "reader" that are now found exactly;
 *   - compares a hash of each source's text with the previous run.
 * Writes data/qa/training-freshness.json (committed baseline) and
 * data/qa/TRAINING.md. Run it from your own machine too: many agency sites
 * block cloud servers, and those are listed as blocked, not broken.
 */
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { extractText, getDocumentProxy } from "unpdf";
import { loadTrainingRequirements, trainingSourceUrls } from "../../lib/training";

const OUT = path.resolve(process.cwd(), "data/qa/training-freshness.json");
const MD = path.resolve(process.cwd(), "data/qa/TRAINING.md");
const UA = "Mozilla/5.0 (compatible; StormwaterAtlas-freshness/1.0; +https://stormwateratlas.com/about/)";
const limitArg = process.argv.find((a) => a.startsWith("--limit="));
const limit = limitArg ? Number(limitArg.split("=")[1]) : Infinity;
const skipArg = process.argv.find((a) => a.startsWith("--skip="));
const skip = skipArg ? Number(skipArg.split("=")[1]) : 0;

interface Probe {
  url: string;
  status: number | null;
  kind: "pdf" | "html" | null;
  sha256: string | null;
  chars: number | null;
  checked_at: string;
  error?: string;
}

/** Text normalized for quote matching and hashing: one space, straight quotes, plain hyphens, lower case. */
export function normalize(t: string): string {
  return t
    .replace(/[‘’‚′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[‐-―−]/g, "-")
    .replace(/­/g, "")
    .replace(/&nbsp;| /g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** Visible text of an HTML page: drops scripts, styles and tags, decodes common entities. */
export function htmlText(html: string): string {
  return html
    .replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&rsquo;|&lsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&ndash;|&mdash;/g, "-")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

/** A quote is found when its normalized text is in the source, allowing for PDF line-break hyphens ("inspec- tion", "post- construction"). */
export function quoteFound(quote: string, sourceNorm: string): boolean {
  const q = normalize(quote);
  if (sourceNorm.includes(q)) return true;
  // "post- construction" split across a line break: try joining as a hyphenated word, then as one word.
  if (sourceNorm.replace(/- /g, "-").includes(q.replace(/- /g, "-"))) return true;
  return sourceNorm.replace(/- /g, "").includes(q.replace(/- /g, ""));
}

async function fetchText(url: string): Promise<{ status: number; kind: "pdf" | "html"; text: string }> {
  const res = await fetch(url, { redirect: "follow", headers: { "User-Agent": UA }, signal: AbortSignal.timeout(60_000) });
  const buf = new Uint8Array(await res.arrayBuffer());
  const isPdf = (res.headers.get("content-type") ?? "").includes("pdf") || (buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46);
  if (!res.ok) return { status: res.status, kind: isPdf ? "pdf" : "html", text: "" };
  if (isPdf) {
    const pdf = await getDocumentProxy(buf);
    const { text } = await extractText(pdf, { mergePages: true });
    return { status: res.status, kind: "pdf", text };
  }
  return { status: res.status, kind: "html", text: htmlText(new TextDecoder().decode(buf)) };
}

async function main() {
  const req = loadTrainingRequirements();
  const quotes = [
    ...req.states.flatMap((s) => s.roles.map((r) => ({ state: s.state, role: r.role, url: r.source.url, quote: r.quote, check: r.quote_check }))),
    ...(req.local ?? []).map((l) => ({ state: `${l.state} ${l.jurisdiction}`, role: l.role, url: l.source.url, quote: l.quote, check: l.quote_check })),
  ];
  const urls = trainingSourceUrls();
  const previous: Record<string, Probe> = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf-8")).urls ?? {} : {};
  const results: Record<string, Probe> = Object.fromEntries(Object.entries(previous).filter(([u]) => urls.includes(u)));
  const texts = new Map<string, string>();
  const checkedUrls = new Set(urls.slice(skip, skip + limit));
  const broken: Probe[] = [];
  const blocked: Probe[] = [];
  const changedPdf: Probe[] = [];
  const changedHtml: Probe[] = [];
  let n = 0;
  for (const url of urls.slice(skip)) {
    if (n++ >= limit) break;
    let p: Probe;
    try {
      const r = await fetchText(url);
      const norm = r.text ? normalize(r.text) : "";
      if (norm) texts.set(url, norm);
      p = { url, status: r.status, kind: r.kind, sha256: norm ? createHash("sha256").update(norm).digest("hex") : null, chars: norm ? norm.length : null, checked_at: new Date().toISOString() };
    } catch (error) {
      p = { url, status: null, kind: null, sha256: null, chars: null, checked_at: new Date().toISOString(), error: (error as Error).message.slice(0, 200) };
    }
    const before = previous[url];
    if (p.status === 401 || p.status === 403 || p.status === 429) blocked.push(p);
    else if (p.status == null || p.status >= 400) broken.push(p);
    else if (before?.sha256 && p.sha256 && before.sha256 !== p.sha256) (p.kind === "pdf" ? changedPdf : changedHtml).push(p);
    results[url] = p;
    process.stdout.write(`${p.status ?? "ERR"} ${url.slice(0, 100)}\n`);
  }
  const missing: typeof quotes = [];
  const confirmed: typeof quotes = [];
  const unread: typeof quotes = [];
  for (const q of quotes) {
    const t = texts.get(q.url);
    if (!t) { if (checkedUrls.has(q.url)) unread.push(q); continue; }
    if (!quoteFound(q.quote, t)) missing.push(q);
    else if (q.check === "reader") confirmed.push(q);
  }
  writeFileSync(OUT, JSON.stringify({ version: 1, generated_at: new Date().toISOString(), urls: results }, null, 1) + "\n");
  const line = (p: Probe) => `- ${p.status ?? p.error} — ${p.url}`;
  const qline = (q: (typeof quotes)[number]) => `- ${q.state} (${q.role}): "${q.quote.slice(0, 90)}${q.quote.length > 90 ? "…" : ""}" — ${q.url}`;
  writeFileSync(
    MD,
    `# Training sources\n\nGenerated ${new Date().toISOString()} by \`npm run qa:training\` (${n} of ${urls.length} URL(s) checked, ${quotes.length} quotes).\n\n` +
      `## Quotes no longer found (${missing.length}) — the permit or page may have changed; re-read the source and update data/training/requirements.json\n\n${missing.map(qline).join("\n") || "_none_"}\n\n` +
      `## PDFs changed since last run (${changedPdf.length}) — likely a new permit or edition\n\n${changedPdf.map(line).join("\n") || "_none_"}\n\n` +
      `## Broken links (${broken.length})\n\n${broken.map(line).join("\n") || "_none_"}\n\n` +
      `## Blocked: site refused the check (${blocked.length}) — open in a browser to confirm\n\n${blocked.map(line).join("\n") || "_none_"}\n\n` +
      `## Web-reader quotes now found exactly (${confirmed.length}) — set quote_check to "exact"\n\n${confirmed.map(qline).join("\n") || "_none_"}\n\n` +
      `## Quotes whose source could not be read this run (${unread.length})\n\n${unread.map(qline).join("\n") || "_none_"}\n\n` +
      `## Web pages whose text changed (${changedHtml.length}) — often only dates or menus; quotes above are the real test\n\n${changedHtml.map(line).join("\n") || "_none_"}\n`
  );
  console.log(`\n${missing.length} quotes missing, ${changedPdf.length} PDFs changed, ${broken.length} broken, ${blocked.length} blocked. Wrote data/qa/TRAINING.md`);
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `training_missing=${missing.length}\ntraining_changed=${changedPdf.length}\ntraining_broken=${broken.length}\ntraining_checked=${n}\n`);
  }
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/qa/check-training.ts")) main();
