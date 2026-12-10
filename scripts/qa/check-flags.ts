/**
 * Flag check: re-check open "Report a data error" issues against the source manual.
 *
 *   npm run qa:flags                  # every open data-error issue, posts results
 *   npm run qa:flags -- --dry-run     # print the comments, change nothing on GitHub
 *   npm run qa:flags -- --issue=42    # one issue (re-checks even if unchanged)
 *
 * Runs weekly in .github/workflows/flag-check.yml. For each open issue labelled
 * data-error it reads the record from data/documents, reads the source PDF
 * (data/corpus/<slug>/pages*.json when present, otherwise downloads it), runs
 * lib/flags/check.ts, then comments and sets one "flag: ..." label. It comments
 * again only when the flag, the record or the source text changes. It never
 * edits the dataset.
 *
 * Needs GITHUB_TOKEN (issues: write) and GITHUB_REPOSITORY (owner/name);
 * locally, `GITHUB_TOKEN=$(gh auth token) npm run qa:flags` works. Many agency
 * sites block GitHub's servers: flags marked "could not check" can be re-run
 * from your own computer.
 */
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { extractText, getDocumentProxy } from "unpdf";
import type { SourcePage } from "../../lib/qa/evidenceMatch";
import {
  MARKER,
  VERDICT_LABELS,
  checkFlag,
  parseFlagIssue,
  renderComment,
  type FlagCheckResult,
} from "../../lib/flags/check";

const DOCS = path.resolve(process.cwd(), "data/documents");
const CORPUS = path.resolve(process.cwd(), "data/corpus");
const UA = "Mozilla/5.0 (compatible; StormwaterAtlas-flagcheck/1.0; +https://stormwateratlas.com/about/)";
const FLAG_LABEL = "data-error";

const dryRun = process.argv.includes("--dry-run");
const issueArg = process.argv.find((a) => a.startsWith("--issue="));
const onlyIssue = issueArg ? Number(issueArg.split("=")[1]) : null;
const repo = process.env.GITHUB_REPOSITORY ?? "scott-jeffers/usa-stormwater";
const token = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN ?? "";

interface Issue {
  number: number;
  title: string;
  body: string | null;
  html_url: string;
  labels: Array<{ name: string }>;
  pull_request?: unknown;
}

async function gh<T>(method: string, route: string, body?: unknown): Promise<T> {
  const res = await fetch(`https://api.github.com/${route}`, {
    method,
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "stormwater-atlas-flag-check",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok && !(method === "POST" && route.endsWith("/labels") && res.status === 422)) {
    throw new Error(`${method} ${route}: ${res.status} ${(await res.text()).slice(0, 200)}`);
  }
  return (res.status === 204 ? null : await res.json()) as T;
}

async function openFlags(): Promise<Issue[]> {
  if (onlyIssue) return [await gh<Issue>("GET", `repos/${repo}/issues/${onlyIssue}`)];
  const out: Issue[] = [];
  for (let page = 1; ; page++) {
    const batch = await gh<Issue[]>("GET", `repos/${repo}/issues?state=open&labels=${FLAG_LABEL}&per_page=100&page=${page}`);
    out.push(...batch.filter((i) => !i.pull_request));
    if (batch.length < 100) return out;
  }
}

async function lastMarkerKey(issue: number): Promise<string | null> {
  let key: string | null = null;
  for (let page = 1; ; page++) {
    const batch = await gh<Array<{ body: string }>>("GET", `repos/${repo}/issues/${issue}/comments?per_page=100&page=${page}`);
    for (const c of batch) {
      const m = c.body?.match(/<!-- flag-check:v1 key=([0-9a-f]+) -->/);
      if (m) key = m[1]!;
    }
    if (batch.length < 100) return key;
  }
}

function readDoc(slug: string): (FlagInputDoc & { source?: { document_url?: string | null; landing_page_url?: string | null } }) | null {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const p = path.join(DOCS, `${slug}.json`);
  return existsSync(p) ? JSON.parse(readFileSync(p, "utf-8")) : null;
}
type FlagInputDoc = NonNullable<Parameters<typeof checkFlag>[0]["doc"]>;

function readPagesFile(p: string): SourcePage[] | null {
  if (!existsSync(p)) return null;
  const raw = JSON.parse(readFileSync(p, "utf-8")) as { pages: Array<{ page: string | number; text: string }> };
  return raw.pages.map((pg, i) => ({ page: Number.isFinite(Number(pg.page)) ? Number(pg.page) : i + 1, text: pg.text ?? "" }));
}

const pdfCache = new Map<string, SourcePage[] | null>();

async function downloadPages(url: string): Promise<SourcePage[] | null> {
  if (pdfCache.has(url)) return pdfCache.get(url)!;
  let pages: SourcePage[] | null = null;
  try {
    const res = await fetch(url, { redirect: "follow", headers: { "User-Agent": UA }, signal: AbortSignal.timeout(90_000) });
    const buf = new Uint8Array(await res.arrayBuffer());
    const isPdf = buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46;
    if (res.ok && isPdf) {
      const pdf = await getDocumentProxy(buf);
      const { text } = await extractText(pdf, { mergePages: false });
      pages = (Array.isArray(text) ? text : [text]).map((t, i) => ({ page: i + 1, text: t ?? "" }));
    } else {
      console.warn(`  source not readable as PDF (${res.status}): ${url}`);
    }
  } catch (err) {
    console.warn(`  download failed: ${url}: ${(err as Error).message}`);
  }
  pdfCache.set(url, pages);
  return pages;
}

async function sourcePagesFor(slug: string, pdfUrl: string | null): Promise<SourcePage[][]> {
  const local = ["pages.json", "pages-alt.json"]
    .map((f) => readPagesFile(path.join(CORPUS, slug, f)))
    .filter((p): p is SourcePage[] => p != null && p.length > 0);
  if (local.length) return local;
  if (!pdfUrl) return [];
  const pages = await downloadPages(pdfUrl);
  return pages && pages.some((p) => p.text.trim()) ? [pages] : [];
}

async function ensureLabels(): Promise<void> {
  for (const l of Object.values(VERDICT_LABELS)) {
    await gh("POST", `repos/${repo}/labels`, l);
  }
}

async function setVerdictLabel(issue: Issue, result: FlagCheckResult): Promise<void> {
  const want = VERDICT_LABELS[result.verdict].name;
  for (const l of issue.labels) {
    if (l.name.startsWith("flag: ") && l.name !== want) {
      await gh("DELETE", `repos/${repo}/issues/${issue.number}/labels/${encodeURIComponent(l.name)}`);
    }
  }
  if (!issue.labels.some((l) => l.name === want)) {
    await gh("POST", `repos/${repo}/issues/${issue.number}/labels`, { labels: [want] });
  }
}

async function main() {
  if (!dryRun && !token) {
    console.error("Set GITHUB_TOKEN (or run with --dry-run).");
    process.exit(1);
  }
  const issues = await openFlags();
  console.log(`${issues.length} open flag${issues.length === 1 ? "" : "s"}`);
  if (!dryRun && issues.length) await ensureLabels();
  const tally: Record<string, number> = {};
  const rows: string[] = [];
  let skipped = 0;

  for (const issue of issues) {
    const flag = parseFlagIssue(issue.body);
    const doc = flag.record ? readDoc(flag.record) : null;
    const pdfUrl = doc?.source?.document_url ?? null;
    const sources = doc ? await sourcePagesFor(flag.record!, pdfUrl) : [];
    const result = checkFlag({ flag, doc, sources });

    const key = createHash("sha256")
      .update(JSON.stringify([issue.body ?? "", doc ? JSON.stringify(doc) : "", sources.map((s) => s.map((p) => p.text).join("\f"))]))
      .digest("hex")
      .slice(0, 16);
    const date = new Date().toISOString().slice(0, 10);
    const comment = renderComment(result, { key, pdfUrl, date });
    tally[result.verdict] = (tally[result.verdict] ?? 0) + 1;
    rows.push(`| [#${issue.number}](${issue.html_url}) | ${flag.record ?? "?"} | ${flag.field ?? "?"} | ${VERDICT_LABELS[result.verdict].name} |`);
    console.log(`#${issue.number} ${flag.record ?? "?"} ${flag.field ?? ""}: ${result.verdict}`);

    if (dryRun) {
      console.log(`${comment}\n${"-".repeat(60)}`);
      continue;
    }
    const prev = onlyIssue ? null : await lastMarkerKey(issue.number);
    if (prev === key) {
      skipped++;
      await setVerdictLabel(issue, result);
      continue;
    }
    await gh("POST", `repos/${repo}/issues/${issue.number}/comments`, { body: comment });
    await setVerdictLabel(issue, result);
  }

  const summary = [
    `Checked ${issues.length} open flag${issues.length === 1 ? "" : "s"}${skipped ? ` (${skipped} unchanged since the last check, not re-commented)` : ""}.`,
    "",
    ...Object.entries(tally).map(([v, n]) => `- ${VERDICT_LABELS[v as keyof typeof VERDICT_LABELS].name}: ${n}`),
    ...(rows.length ? ["", "| Issue | Record | Field | Result |", "| --- | --- | --- | --- |", ...rows] : []),
  ].join("\n");
  console.log(`\n${summary}`);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Flag check\n\n${summary}\n`);
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/qa/check-flags.ts")) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
