/**
 * Weekly regulatory watch: has anything changed on the agency pages behind
 * /changes/ (data/regulatory/tracker.json)?
 *
 *   npm run qa:regulatory -- --state=.regulatory-watch/state.json --body=/tmp/watch.md
 *
 * For each tracked permit it checks:
 *   - the watch pages (and, for a state item, the permit page the Atlas cites):
 *     the set of document links on the page (PDF, Word, "permit", "download"…)
 *     and any "Last updated" date. Page text is not hashed, because agency
 *     pages change their menus and banners every week.
 *   - a Federal Register search, for new notices (a final permit is announced there).
 *   - scheduled dates in the tracker that are near or just passed.
 *
 * It compares with the previous run's state file and writes a Markdown report.
 * The first run only records a baseline. Pages that refuse or time out are
 * listed as "could not check"; the script never fails the job over them.
 *
 * It never edits the tracker or the dataset. The workflow
 * (.github/workflows/regulatory-watch.yml) opens a GitHub issue from the
 * report, and a person decides what to update.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync } from "node:fs";
import path from "node:path";
import { daysUntil, loadTracker, watchTargets, type TrackerItem } from "../../lib/regulatory";

const UA = "Mozilla/5.0 (compatible; StormwaterAtlas-regulatory-watch/1.0; +https://stormwateratlas.com/changes/)";
const arg = (name: string, fallback: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;

export interface PageProbe {
  status: number | null;
  links: string[];
  updated: string | null;
  checked_at: string;
  error?: string;
}

export interface WatchState {
  version: 1;
  pages: Record<string, PageProbe>;
  /** Federal Register document numbers already seen, per tracker item. */
  federal_register: Record<string, string[]>;
  /** "<item id>|<date>|<soon|passed>" reminders already reported. */
  reminders: string[];
}

const EMPTY: WatchState = { version: 1, pages: {}, federal_register: {}, reminders: [] };

/** Links that look like documents: files, document-center paths, or anything naming a permit. */
export function documentLinks(html: string, base: string): string[] {
  const out = new Set<string>();
  for (const m of html.matchAll(/<a\b[^>]*?href\s*=\s*["']([^"'#]+)(?:#[^"']*)?["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const href = m[1].trim();
    const text = m[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (/^(mailto|tel|javascript):/i.test(href)) continue;
    let abs: URL;
    try {
      abs = new URL(href.replace(/&amp;/g, "&"), base);
    } catch {
      continue;
    }
    const p = abs.pathname.toLowerCase();
    const looksLikeDoc =
      /\.(pdf|docx?|xlsx?|zip)$/.test(p) ||
      /\/(files|documents?|documentcenter|download|media|attachments?)\//.test(p) ||
      /permit|cgp|general-permit/.test(p) ||
      /\b(permit|cgp|fact sheet|notice)\b/i.test(text);
    if (!looksLikeDoc) continue;
    abs.hash = "";
    out.add(abs.toString());
  }
  return [...out].sort();
}

/** A "Last updated on <date>" style stamp, as EPA and many agencies print. */
export function updatedStamp(html: string): string | null {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const m = text.match(/(?:last\s+(?:updated|modified|reviewed)(?:\s+on)?|page\s+updated)\s*:?\s*([A-Z][a-z]+\.? \d{1,2},? \d{4}|\d{1,2}\/\d{1,2}\/\d{2,4}|\d{4}-\d{2}-\d{2})/i);
  return m ? m[1] : null;
}

async function probePage(url: string): Promise<PageProbe> {
  const checked_at = new Date().toISOString();
  try {
    const res = await fetch(url, { redirect: "follow", headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8" }, signal: AbortSignal.timeout(45_000) });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok) return { status: res.status, links: [], updated: null, checked_at };
    if (!type.includes("html")) {
      // A PDF or other file: record its size and modified header so a replaced file shows as a change.
      const buf = await res.arrayBuffer();
      return { status: res.status, links: [`file:${buf.byteLength}:${res.headers.get("last-modified") ?? ""}`], updated: res.headers.get("last-modified"), checked_at };
    }
    const html = await res.text();
    return { status: res.status, links: documentLinks(html, res.url || url), updated: updatedStamp(html), checked_at };
  } catch (error) {
    return { status: null, links: [], updated: null, checked_at, error: (error as Error).message.slice(0, 160) };
  }
}

interface FrDoc {
  document_number: string;
  title: string;
  publication_date: string;
  html_url: string;
  type: string;
}

async function federalRegister(term: string, agency: string): Promise<FrDoc[] | null> {
  const q = new URLSearchParams({ per_page: "20", order: "newest", "conditions[term]": term, "conditions[agencies][]": agency });
  for (const f of ["document_number", "title", "publication_date", "html_url", "type"]) q.append("fields[]", f);
  try {
    const res = await fetch(`https://www.federalregister.gov/api/v1/documents.json?${q}`, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(45_000) });
    if (!res.ok) return null;
    const body = (await res.json()) as { results?: FrDoc[] };
    return body.results ?? [];
  } catch {
    return null;
  }
}

export interface Finding {
  item: TrackerItem;
  lines: string[];
}

/** Compare two probes of one page; empty when nothing meaningful changed or either run could not read it. */
export function diffPage(before: PageProbe | undefined, after: PageProbe): string[] {
  if (!before || before.status == null || before.status >= 400 || after.status == null || after.status >= 400) return [];
  const prev = new Set(before.links);
  const now = new Set(after.links);
  const added = after.links.filter((l) => !prev.has(l));
  const removed = before.links.filter((l) => !now.has(l));
  const out: string[] = [];
  if (before.updated && after.updated && before.updated !== after.updated) out.push(`"Last updated" changed: ${before.updated} → ${after.updated}`);
  for (const l of added.slice(0, 15)) out.push(`New link: ${l}`);
  if (added.length > 15) out.push(`…and ${added.length - 15} more new links`);
  for (const l of removed.slice(0, 10)) out.push(`Link removed: ${l}`);
  if (removed.length > 10) out.push(`…and ${removed.length - 10} more removed`);
  return out;
}

export async function main(opts: { statePath?: string; bodyPath?: string; quiet?: boolean } = {}): Promise<{ changes: number; title: string; body: string }> {
  const statePath = path.resolve(opts.statePath ?? arg("state", ".regulatory-watch/state.json"));
  const bodyPath = path.resolve(opts.bodyPath ?? arg("body", ".regulatory-watch/report.md"));
  const log = (s: string) => (opts.quiet ? undefined : process.stdout.write(s));
  const tracker = loadTracker();
  const prev: WatchState = existsSync(statePath) ? { ...EMPTY, ...JSON.parse(readFileSync(statePath, "utf-8")) } : EMPTY;
  const baseline = !existsSync(statePath);
  const next: WatchState = { version: 1, pages: {}, federal_register: { ...prev.federal_register }, reminders: [...prev.reminders] };
  const findings: Finding[] = [];
  const couldNot: string[] = [];
  const reminders: string[] = [];
  const probed = new Map<string, PageProbe>();
  let possibleFinal = false;

  for (const item of tracker.items) {
    const lines: string[] = [];
    for (const t of watchTargets(item)) {
      const p = probed.get(t.url) ?? (await probePage(t.url));
      probed.set(t.url, p);
      next.pages[t.url] = p;
      log(`${p.status ?? "ERR"} ${t.url.slice(0, 100)}\n`);
      if (p.status == null || p.status >= 400) {
        couldNot.push(`- ${item.title}: [${t.label}](${t.url}) — ${p.status ?? p.error ?? "no response"}`);
        // Keep the last good reading so a blocked week doesn't reset the baseline.
        if (prev.pages[t.url]?.status && prev.pages[t.url].status! < 400) next.pages[t.url] = prev.pages[t.url];
        continue;
      }
      const d = diffPage(prev.pages[t.url], p);
      if (d.length) lines.push(`**[${t.label}](${t.url})**`, ...d.map((x) => `  - ${x}`));
    }
    if (item.federal_register) {
      const docs = await federalRegister(item.federal_register.term, item.federal_register.agency);
      if (docs == null) couldNot.push(`- ${item.title}: Federal Register search — no response`);
      else {
        const seen = new Set(prev.federal_register[item.id] ?? []);
        const fresh = docs.filter((d) => !seen.has(d.document_number));
        if (!baseline && seen.size > 0) {
          for (const d of fresh) {
            lines.push(`**New Federal Register ${d.type.toLowerCase()}** (${d.publication_date}): [${d.title}](${d.html_url})`);
            if (/final|issuance/i.test(d.title) && /construction/i.test(d.title)) possibleFinal = true;
          }
        }
        next.federal_register[item.id] = [...new Set([...(prev.federal_register[item.id] ?? []), ...docs.map((d) => d.document_number)])];
      }
    }
    if (item.status !== "final" && !baseline) {
      for (const d of item.dates.filter((x) => x.expected)) {
        const days = daysUntil(d.date);
        const kind = days < 0 && days >= -21 ? "passed" : days >= 0 && days <= 30 ? "soon" : null;
        const key = `${item.id}|${d.date}|${kind}`;
        if (!kind || next.reminders.includes(key)) continue;
        next.reminders.push(key);
        reminders.push(
          kind === "soon"
            ? `- ${item.title}: ${d.date} (in ${days} days) — ${d.what}`
            : `- ${item.title}: ${d.date} has passed — ${d.what} Is the new permit out? Update the status in data/regulatory/tracker.json.`
        );
      }
    }
    if (lines.length) findings.push({ item, lines });
  }

  mkdirSync(path.dirname(statePath), { recursive: true });
  writeFileSync(statePath, JSON.stringify(next, null, 1) + "\n");

  const changes = findings.length + (reminders.length ? 1 : 0);
  const date = new Date().toISOString().slice(0, 10);
  const title = possibleFinal
    ? `Regulatory watch: possible final permit notice (${date})`
    : `Regulatory watch: ${findings.length ? `${findings.length} permit${findings.length > 1 ? "s" : ""} changed` : "dates to check"} (${date})`;
  const body = [
    baseline ? "_First run: baseline recorded. Later runs report changes against it._\n" : "",
    `Weekly check of the permits on https://www.stormwateratlas.com/changes/.`,
    "",
    "**Nothing has been changed in the Atlas.** Read the new documents, then update `data/regulatory/tracker.json` and any record whose `depends_on` names the permit. Records to recheck: `grep -rn '\"<permit id>\"' data/training/`.",
    "",
    ...findings.flatMap((f) => [`### ${f.item.title} (\`${f.item.id}\`)`, "", ...f.lines, ""]),
    reminders.length ? ["### Scheduled dates", "", ...reminders, ""].join("\n") : "",
    couldNot.length ? `<details><summary>Could not check (${couldNot.length})</summary>\n\nAgency sites often refuse GitHub's servers. These are not errors; re-check from a browser if it matters.\n\n${couldNot.join("\n")}\n\n</details>` : "",
  ]
    .filter((x) => x !== "")
    .join("\n");
  writeFileSync(bodyPath, body + "\n");

  const summary = `${baseline ? "baseline; " : ""}${findings.length} changed, ${reminders.length} date reminders, ${couldNot.length} could not check`;
  log(summary + "\n");
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `changes=${baseline ? 0 : changes}\ntitle=${title}\n`);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Regulatory watch\n\n${summary}\n\n${body}\n`);
  return { changes: baseline ? 0 : changes, title, body };
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/qa/regulatory-watch.ts")) {
  main().catch((err) => {
    // Never fail the job: a broken watch should show in the run summary, not as a red check.
    console.error(err);
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, "changes=0\n");
  });
}
