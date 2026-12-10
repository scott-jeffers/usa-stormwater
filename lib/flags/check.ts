/**
 * Flag check: does a visitor's "Report a data error" issue look right?
 *
 * Pure logic, no network. scripts/qa/check-flags.ts feeds it the GitHub issue,
 * the record from data/documents and the source manual's page text, and posts
 * the result back on the issue. Nothing here changes the dataset: a person
 * reads the comment and decides.
 *
 * How a flag is judged
 * - The record's own citation for the field is re-matched against the source
 *   (lib/qa/evidenceMatch, the same strict matcher as npm run qa:evidence).
 * - Numbers the visitor suggests that the site doesn't show ("added") are
 *   looked for in the source next to words that name the field ("drawdown",
 *   "water table", ...), or anywhere on the page the visitor named.
 * - Numbers the site shows that the visitor drops ("removed") count as
 *   supported when the citation still matches or they sit next to those words.
 *
 *   likely-correct    every added number is in the source and no removed one is
 *   likely-incorrect  added numbers aren't found, and the current value is
 *   needs-review      anything mixed, text-only suggestions not found verbatim
 *   could-not-check   no record, no field, or the source couldn't be read
 */
import {
  SourceIndex,
  bestAcrossSources,
  matchExcerpt,
  statedNumbersIn,
  tokenize,
  valueSpellings,
  type MatchStatus,
  type SourcePage,
} from "../qa/evidenceMatch";

/** GitHub issue-form headings (.github/ISSUE_TEMPLATE/data-error.yml) → field ids. */
const FORM_LABELS: Record<string, keyof FlagIssue> = {
  "record (slug)": "record",
  field: "field",
  "value shown on the site": "current",
  "suggested correction": "suggested",
  "what is wrong?": "problem",
  // older form wording
  "what is wrong, and what should it say?": "problem",
  "page in the source manual": "page",
  "source link (optional)": "source",
  "source the site cites": "sourcePdf",
  "page on stormwater atlas": "sitePage",
};

export interface FlagIssue {
  record: string | null;
  field: string | null;
  current: string | null;
  suggested: string | null;
  problem: string | null;
  page: string | null;
  source: string | null;
  sourcePdf: string | null;
  sitePage: string | null;
}

export type FlagVerdict = "likely-correct" | "likely-incorrect" | "needs-review" | "could-not-check";

export const VERDICT_LABELS: Record<FlagVerdict, { name: string; color: string; description: string }> = {
  "likely-correct": { name: "flag: likely correct", color: "0e8a16", description: "Source manual appears to support the flag" },
  "likely-incorrect": { name: "flag: likely wrong", color: "d93f0b", description: "Source manual appears to support the current value" },
  "needs-review": { name: "flag: needs review", color: "fbca04", description: "Flag check couldn't decide; a person should look" },
  "could-not-check": { name: "flag: could not check", color: "bfbfbf", description: "Flag check couldn't read the record or source" },
};

/** Parse a GitHub issue-form body ("### Heading\n\nvalue") into fields. */
export function parseFlagIssue(body: string | null | undefined): FlagIssue {
  const out: FlagIssue = {
    record: null, field: null, current: null, suggested: null, problem: null,
    page: null, source: null, sourcePdf: null, sitePage: null,
  };
  if (!body) return out;
  const parts = body.replace(/\r\n/g, "\n").split(/^###\s+/m).slice(1);
  for (const part of parts) {
    const nl = part.indexOf("\n");
    const heading = (nl < 0 ? part : part.slice(0, nl)).trim().toLowerCase();
    const key = FORM_LABELS[heading];
    if (!key) continue;
    const value = (nl < 0 ? "" : part.slice(nl + 1)).trim();
    out[key] = value && value !== "_No response_" ? value.replace(/^`(.*)`$/s, "$1").trim() : null;
  }
  if (out.record) out.record = out.record.toLowerCase().replace(/^.*stormwateratlas\.com\//, "").replace(/\/+$/, "");
  return out;
}

/** The value at a dotted path ("design_parameters.max_drawdown_hours"). */
export function valueAt(doc: unknown, path: string): unknown {
  let cur: unknown = doc;
  for (const key of path.split(".")) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[key];
  }
  return cur;
}

export function formatValue(v: unknown): string {
  if (v == null || v === "") return "(empty)";
  if (Array.isArray(v)) return v.length ? v.map((x) => (typeof x === "object" ? JSON.stringify(x) : String(x))).join(", ") : "(empty)";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

/** Words a manual uses near each field's value. Phrases are matched as token sequences. */
const FIELD_TERMS: Record<string, string[]> = {
  design_storm_return_periods_years: ["year", "yr", "storm", "return period", "frequency"],
  design_storms: ["year", "yr", "storm", "return period"],
  wqv_depth_inches: ["water quality", "wqv", "wqv", "first flush", "rainfall depth", "precipitation"],
  max_drawdown_hours: ["drawdown", "draw down", "drain", "dewater", "empty"],
  shwt_separation_inches: ["water table", "groundwater", "shwt", "separation", "bedrock"],
  bioretention_media_depth_min_inches: ["media", "soil", "planting", "filter bed", "bioretention"],
  bioretention_ponding_depth_inches: ["ponding", "ponded", "ponding depth"],
  permeable_pavement_storage_depth_inches: ["aggregate", "reservoir", "storage", "stone", "base course"],
  design_infiltration_rate_in_per_hr: ["infiltration", "permeability", "percolation"],
  permanent_pool_depth_inches: ["permanent pool", "pool depth", "pool"],
  ed_drain_time_hours: ["extended detention", "drain", "release", "drawdown"],
  length_to_width_ratio: ["length", "width", "ratio", "flow path"],
  wetland_detention_hours: ["wetland", "detention"],
  swale_bottom_width_inches: ["bottom width", "swale"],
  swale_longitudinal_slope_percent: ["slope", "longitudinal", "grade"],
  green_roof_media_depth_inches: ["green roof", "media", "growing", "substrate"],
  green_roof_slope_percent: ["roof", "slope", "pitch"],
  adoption_or_effective_date: ["effective", "adopted", "adoption", "edition", "dated"],
  last_revised_date: ["revised", "revision", "updated", "edition", "amended"],
  version_or_edition: ["edition", "version", "revised", "volume"],
};

const UNIT_WORDS = new Set(["inches", "hours", "percent", "in", "per", "hr", "min", "max", "years", "or"]);

export function fieldTerms(field: string): string[][] {
  const last = field.split(".").pop() ?? field;
  const terms = FIELD_TERMS[last] ?? last.split("_").filter((w) => !UNIT_WORDS.has(w) && w.length > 2);
  return [...new Set(terms)].map((t) => tokenize(t)).filter((t) => t.length > 0);
}

const isDateField = (field: string) => /_date$/.test(field);

/** Numbers to look for, in the source's spelling (canonical tokens). */
export function numbersFor(text: string, field: string): string[] {
  if (isDateField(field)) return [...new Set(text.match(/\b(?:19|20)\d{2}\b/g) ?? [])];
  const out = new Set<string>();
  for (const n of statedNumbersIn(text)) {
    out.add(n);
    const v = Number(n);
    if (Number.isFinite(v)) for (const s of valueSpellings(v, field)) out.add(s);
  }
  return [...out];
}

/** Canonical numbers in the value the site shows (one entry per value, not per spelling). */
function currentNumbers(value: unknown, field: string): string[] {
  if (value == null) return [];
  if (typeof value === "number") return [tokenize(String(value))[0] ?? String(value)];
  if (Array.isArray(value)) return [...new Set(value.flatMap((v) => currentNumbers(typeof v === "object" ? (v as { return_period_years?: number }).return_period_years ?? null : v, field)))];
  if (typeof value === "string") return isDateField(field) ? numbersFor(value, field) : statedNumbersIn(value);
  return [];
}

/** First number in a "p. 37" / "page 37" / "37" page hint. */
export function pageHint(page: string | null): number | null {
  if (!page) return null;
  const m = page.match(/(?:p(?:age|g)?\.?\s*)?(\d{1,4})/i);
  return m ? Number(m[1]) : null;
}

/** A way a value can be written in the source: the number token and the unit words that may follow it. */
export interface Spelling {
  tok: string;
  /** Unit tokens allowed right after the number; null = any. */
  units: string[] | null;
}

const HOUR_UNITS = ["hour", "hours", "hr", "hrs", "h"];
const DAY_UNITS = ["day", "days"];
const INCH_UNITS = ["inch", "inches", "in"];
const FOOT_UNITS = ["foot", "feet", "ft"];

const num = (v: number) => tokenize(String(Math.round(v * 1e6) / 1e6))[0] ?? String(v);

/** Unit-aware spellings of a value in the field's unit (48 hours → "48 hours" or "2 days"). */
export function unitSpellings(value: number, field: string): Spelling[] {
  if (field.endsWith("_hours")) return [{ tok: num(value), units: HOUR_UNITS }, { tok: num(value / 24), units: DAY_UNITS }];
  if (field.endsWith("_in_per_hr"))
    return [{ tok: num(value), units: ["in", "inch", "inches"] }, { tok: num(value * 24), units: ["in", "inch", "inches"] }];
  if (field.endsWith("_inches")) {
    const out: Spelling[] = [{ tok: num(value), units: INCH_UNITS }, { tok: num(value / 12), units: FOOT_UNITS }];
    for (const s of valueSpellings(value, field)) if (s.includes("/")) out.push({ tok: s, units: INCH_UNITS });
    return out;
  }
  // "_years" lists are written "2-, 10- and 100-year", so the unit can be far away: rely on the field terms.
  return valueSpellings(value, field).map((tok) => ({ tok, units: null }));
}

/**
 * Values the visitor suggests, converted to the field's unit
 * ("2 days" → 48 for an _hours field, "3 ft" → 36 for an _inches field).
 */
export function suggestedValues(text: string, field: string): string[] {
  if (isDateField(field)) return numbersFor(text, field);
  const t = text.toLowerCase().replace(/\u2044/g, "/");
  const out = new Set<string>();
  const conv: Array<[RegExp, number]> = field.endsWith("_hours")
    ? [[/^\s*-?\s*(day|days)\b/, 24], [/^\s*-?\s*(week|weeks)\b/, 168]]
    : field.endsWith("_inches")
      ? [[/^\s*-?\s*(foot|feet|ft)\b|^\s*'/, 12]]
      : field.endsWith("_in_per_hr")
        ? [[/^\s*(in|inch|inches)\s*(\/|per)\s*(day|d)\b/, 1 / 24]]
        : [];
  const re = /\d+(?:,\d{3})*(?:\.\d+)?(?:\s+\d\/\d|\/\d+)?|\.\d+/g;
  for (const m of t.matchAll(re)) {
    const raw = m[0];
    let v: number;
    const mixed = raw.match(/^(\d+)\s+(\d)\/(\d)$/);
    const frac = raw.match(/^(\d+)\/(\d+)$/);
    if (mixed) v = Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
    else if (frac) v = Number(frac[1]) / Number(frac[2]);
    else v = Number(raw.replace(/,/g, ""));
    if (!Number.isFinite(v)) continue;
    const after = t.slice((m.index ?? 0) + raw.length);
    const factor = conv.find(([r]) => r.test(after))?.[1] ?? 1;
    out.add(num(v * factor));
  }
  if (!out.size) for (const n of statedNumbersIn(text)) out.add(n);
  return [...out];
}

export interface Hit {
  page: number;
  /** A few words around the number, from the source. */
  context: string;
}

const WINDOW = 30;

/** Places a number appears within WINDOW tokens of a field term. */
export function findNearTerms(index: SourceIndex, spellings: Spelling[], terms: string[][]): Hit[] {
  const termPositions: number[] = [];
  for (const t of terms) {
    for (const p of index.positionsOf(t[0]!)) {
      if (t.every((tok, k) => index.tokens[p + k] === tok)) termPositions.push(p);
    }
  }
  termPositions.sort((a, b) => a - b);
  const hits: Hit[] = [];
  const seenPages = new Set<number>();
  for (const s of spellings) {
    // "3/4" tokenizes as one token; "0.75" too.
    for (const pos of index.positionsOf(s.tok)) {
      if (s.units && !s.units.includes(index.tokens[pos + 1] ?? "") && !s.units.includes(index.tokens[pos + 2] ?? "")) continue;
      const near = termPositions.some((tp) => Math.abs(tp - pos) <= WINDOW);
      const page = index.pageOf[pos]!;
      if (!near || seenPages.has(page)) continue;
      seenPages.add(page);
      hits.push({ page, context: index.tokens.slice(Math.max(0, pos - 12), pos + 12).join(" ") });
    }
  }
  return hits.sort((a, b) => a.page - b.page);
}

function onPage(index: SourceIndex, spellings: Spelling[], page: number): boolean {
  return spellings.some((s) => index.positionsOf(s.tok).some((p) => index.pageOf[p] === page));
}

export interface CitationCheck {
  excerpt: string;
  status: MatchStatus;
  page: number | null;
  valueInQuote: boolean;
}

export interface NumberCheck {
  number: string;
  hits: Hit[];
  onNamedPage: boolean;
}

export interface FlagCheckResult {
  verdict: FlagVerdict;
  /** One-line reason, shown first in the comment. */
  summary: string;
  field: string | null;
  currentValue: string | null;
  suggested: string | null;
  citations: CitationCheck[];
  added: NumberCheck[];
  removed: NumberCheck[];
  phraseFound: boolean | null;
  notes: string[];
}

export interface FlagCheckInput {
  flag: FlagIssue;
  /** The record (data/documents/<slug>.json), or null when the slug is unknown. */
  doc: { evidence: Array<{ field: string; excerpt: string; page_or_section?: string | null }> } | null;
  /** Page text of the source manual, one array per text extraction; empty when it couldn't be read. */
  sources: SourcePage[][];
}

function base(input: FlagCheckInput, verdict: FlagVerdict, summary: string, extra: Partial<FlagCheckResult> = {}): FlagCheckResult {
  return {
    verdict, summary,
    field: input.flag.field, currentValue: null, suggested: input.flag.suggested,
    citations: [], added: [], removed: [], phraseFound: null, notes: [],
    ...extra,
  };
}

export function checkFlag(input: FlagCheckInput): FlagCheckResult {
  const { flag, doc, sources } = input;
  if (!flag.record) return base(input, "could-not-check", "The issue doesn't name a record (slug).");
  if (!doc) return base(input, "could-not-check", `No record named \`${flag.record}\` in data/documents.`);
  const field = flag.field && flag.field.toLowerCase() !== "other" ? flag.field.trim() : null;
  if (!field) return base(input, "needs-review", "No specific field was named, so there is no single value to test.");
  const value = valueAt(doc, field);
  if (value === undefined) return base(input, "needs-review", `The record has no field \`${field}\`.`);
  const currentValue = formatValue(value);
  if (!sources.length) {
    return base(input, "could-not-check", "The source manual couldn't be downloaded or read (agency sites often block GitHub's servers; run `npm run qa:flags` locally).", { currentValue });
  }

  const indexes = sources.map((pages) => new SourceIndex(pages));
  const all = new SourceIndex(sources[0]!);
  const terms = fieldTerms(field);
  const named = pageHint(flag.page);
  const notes: string[] = [];

  // 1. The site's own citation for this field.
  const curNums = currentNumbers(value, field);
  const citations: CitationCheck[] = doc.evidence
    .filter((e) => e.field === field || e.field.startsWith(`${field}.`) || e.field.startsWith(`${field}[`))
    .map((e) => {
      const r = bestAcrossSources(indexes.map((ix) => matchExcerpt(ix, e.excerpt)));
      const quoteNums = new Set(statedNumbersIn(e.excerpt));
      const valueInQuote = curNums.length === 0 || curNums.every((n) => valueSpellings(Number(n), field).some((s) => quoteNums.has(s)) || quoteNums.has(n));
      return { excerpt: e.excerpt, status: r.status, page: r.page, valueInQuote };
    });
  const citationHolds = citations.some((c) => (c.status === "exact" || c.status === "fuzzy") && c.valueInQuote);
  if (!citations.length) notes.push("The site cites no quote for this field.");

  // 2. What the visitor suggests.
  const suggestedText = flag.suggested ?? null;
  if (!suggestedText) {
    return base(input, "needs-review", "No suggested correction was given, so only the site's own citation was re-checked.", {
      field, currentValue, citations,
      notes: [...notes, citationHolds ? "The site's quote is still in the source and contains the value." : "The site's quote doesn't hold up against the source."],
    });
  }
  const sugNums = suggestedValues(suggestedText, field);

  // Text-only suggestion (a method, a program name): look for it verbatim.
  if (sugNums.length === 0) {
    const toks = tokenize(suggestedText);
    const phraseFound = toks.length > 0 && indexes.some((ix) => ix.findExact(toks) >= 0);
    return base(input, phraseFound && !citationHolds ? "likely-correct" : "needs-review",
      phraseFound
        ? citationHolds
          ? "The suggested wording is in the source, but so is the site's current quote."
          : "The suggested wording is in the source, and the site's quote doesn't hold up."
        : "The suggested wording isn't in the source word for word; a person should compare.",
      { field, currentValue, citations, phraseFound, notes });
  }

  const sugSet = new Set(sugNums);
  const curSet = new Set(curNums);
  const check = (n: string): NumberCheck => {
    const spellings: Spelling[] = isDateField(field) ? [{ tok: n, units: null }] : unitSpellings(Number(n), field);
    return {
      number: n,
      hits: findNearTerms(all, spellings, terms).slice(0, 5),
      onNamedPage: named != null && onPage(all, spellings, named),
    };
  };
  const added = [...sugSet].filter((n) => !curSet.has(n)).map(check);
  const removed = [...curSet].filter((n) => !sugSet.has(n)).map(check);

  if (!added.length && !removed.length) {
    return base(input, "likely-incorrect", "The suggestion is the same as the value the site already shows.", {
      field, currentValue, citations, notes,
    });
  }
  const addedFound = added.every((a) => a.hits.length > 0 || a.onNamedPage);
  const addedMissing = added.length > 0 && added.every((a) => a.hits.length === 0 && !a.onNamedPage);
  const removedSupported = removed.some((r) => r.hits.length > 0) || (removed.length > 0 && citationHolds);

  let verdict: FlagVerdict;
  let summary: string;
  if (addedFound && !removedSupported) {
    verdict = "likely-correct";
    summary = added.length
      ? "The suggested value appears in the source next to the field's terms, and the site's current value doesn't hold up."
      : "The value the site shows isn't supported by the source; the suggestion drops it.";
  } else if (addedMissing && (removedSupported || citationHolds)) {
    verdict = "likely-incorrect";
    summary = "The suggested value isn't found near the field's terms in the source, and the site's current value is.";
  } else if (addedFound && removedSupported) {
    verdict = "needs-review";
    summary = "The source mentions both the suggested and the current value; the manual may give different values for different cases.";
  } else {
    verdict = "needs-review";
    summary = "The source doesn't clearly support either value.";
  }
  if (named != null && added.some((a) => a.onNamedPage)) notes.push(`A suggested number appears on PDF page ${named}, the page named in the flag.`);
  if (citations.some((c) => c.status === "unverifiable")) notes.push("The PDF's text layer drops some digits on the cited page; check the page image.");
  return { verdict, summary, field, currentValue, suggested: suggestedText, citations, added, removed, phraseFound: null, notes };
}

const STATUS_WORD: Record<MatchStatus, string> = {
  exact: "found word for word",
  fuzzy: "close match, numbers identical",
  unverifiable: "couldn't check (PDF text drops the digits)",
  fail: "not found in the source",
};

/** Hidden marker on the bot comment, so an unchanged flag isn't re-commented. */
export const MARKER = "<!-- flag-check:v1";

export function renderComment(r: FlagCheckResult, opts: { key: string; pdfUrl: string | null; date: string }): string {
  const label = VERDICT_LABELS[r.verdict].name;
  const pageLink = (p: number | null) =>
    p == null ? "" : opts.pdfUrl && /\.pdf($|[?#])/i.test(opts.pdfUrl) ? ` ([PDF p. ${p}](${opts.pdfUrl.split("#")[0]}#page=${p}))` : ` (PDF p. ${p})`;
  const lines: string[] = [
    `${MARKER} key=${opts.key} -->`,
    `**Automated flag check: ${label.replace(/^flag: /, "")}**`,
    "",
    r.summary,
    "",
  ];
  if (r.field) lines.push(`- Field: \`${r.field}\``);
  if (r.currentValue != null) lines.push(`- Site shows: ${r.currentValue}`);
  if (r.suggested) lines.push(`- Suggested: ${r.suggested}`);
  if (r.citations.length) {
    lines.push("", "**The site's citation**");
    for (const c of r.citations.slice(0, 3)) {
      const q = c.excerpt.length > 220 ? `${c.excerpt.slice(0, 220)}…` : c.excerpt;
      lines.push(`- ${STATUS_WORD[c.status]}${pageLink(c.page)}${c.valueInQuote ? "" : ", and the quote doesn't contain the value"}: “${q.replace(/\s+/g, " ")}”`);
    }
  }
  const nums = (title: string, list: NumberCheck[]) => {
    if (!list.length) return;
    lines.push("", `**${title}**`);
    for (const n of list) {
      if (!n.hits.length) {
        lines.push(`- ${n.number}: not found near the field's terms${n.onNamedPage ? ", but it is on the page named in the flag" : ""}`);
        continue;
      }
      lines.push(`- ${n.number}: ${n.hits.length} place${n.hits.length === 1 ? "" : "s"}`);
      for (const h of n.hits.slice(0, 3)) lines.push(`  - p. ${h.page}${pageLink(h.page)}: …${h.context}…`);
    }
  };
  nums("Suggested numbers in the source", r.added);
  nums("Current numbers in the source", r.removed);
  if (r.phraseFound != null) lines.push("", `Suggested wording ${r.phraseFound ? "is" : "is not"} in the source word for word.`);
  if (r.notes.length) lines.push("", ...r.notes.map((n) => `- ${n}`));
  lines.push(
    "",
    `<sub>Weekly check, ${opts.date}. It re-reads the source manual with the same matcher as \`npm run qa:evidence\` and never edits the data; a person makes the call. It comments again only if the flag, the record or the source changes.</sub>`
  );
  return lines.join("\n");
}
