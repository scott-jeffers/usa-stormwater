/**
 * Full-Atlas human check (client-safe part).
 *
 * A simple random sample of every value the Atlas publishes (all fields, all
 * coverage bases), sized for ±5 percentage points at 95% confidence. See
 * scripts/qa/draw-full-sample.ts for the design and full-sample.json for the
 * recorded N, n, seed and formula.
 *
 * Each item needs a verdict from at least one reviewer. With FULL_BLIND on, a
 * reviewer first records what the manual says without seeing the AI value; that
 * blind reading locks, then the AI value is revealed and they give a verdict, as
 * in the blind check. With FULL_BLIND off, the AI value is shown up front and
 * the reviewer gives a verdict directly, as in the 100-value checks.
 *
 * The AI values live in full-answers.json and are read only by full-server.ts.
 */
import full from "./full-sample.json";
import { VERDICTS, type Verdict } from "./core";

/** Whether reviewers record their own reading before the AI value is shown. */
export const FULL_BLIND = true;

export type FullItem = (typeof full.items)[number];
export const FULL = full;
export const FULL_IDS = new Set(full.items.map((i) => i.id));
/** Items a second reviewer reads blind and independently, for reader agreement. */
export const FULL_OVERLAP = new Set(full.overlap.ids);

export type FullAnswer = {
  id: string;
  reviewer: string;
  /** Blind step (blind mode only). false: the reviewer could not find it in the manual. */
  found?: boolean;
  /** The reviewer's own reading, in their words (a number for numeric fields). */
  reading?: string;
  where?: string;
  notes?: string;
  blind_seconds?: number;
  blind_at?: string;
  verdict?: Verdict;
  /** What the manual actually says, when the verdict is not "correct". */
  actual?: string;
  verdict_notes?: string;
  verdict_seconds?: number;
  verdict_at?: string;
};

/** The AI value, revealed after a blind submission (or up front when not blind). */
export type FullReveal = {
  value: string;
  qualifier: string;
  basis: string;
  quote: string;
  page_or_section: string;
  atlas_url: string;
};

/**
 * One answer's summary, kept in KV list metadata so progress loads with one list call.
 * v: verdict, b: blind reading submitted. Another reviewer's entry is sent to the page
 * only as d: 1 (done), never with the verdict, so second readers stay blind.
 */
export type FullMeta = { v?: Verdict; b?: 1; d?: 1 };

export const isVerdict = (v: unknown): v is Verdict => typeof v === "string" && (VERDICTS as readonly string[]).includes(v);

/**
 * Wilson score interval for a proportion, with the finite population correction
 * applied through the effective sample size n·(N−1)/(N−n).
 */
export function wilson(x: number, n: number, N: number, z = 1.96): { p: number; lo: number; hi: number } | null {
  if (!n) return null;
  const p = x / n;
  const ne = n < N ? (n * (N - 1)) / (N - n) : Infinity;
  if (!Number.isFinite(ne)) return { p, lo: p, hi: p };
  const z2 = z * z;
  const centre = (p + z2 / (2 * ne)) / (1 + z2 / ne);
  const half = (z / (1 + z2 / ne)) * Math.sqrt((p * (1 - p)) / ne + z2 / (4 * ne * ne));
  return { p, lo: Math.max(0, centre - half), hi: Math.min(1, centre + half) };
}

export type FullStats = {
  N: number;
  n: number;
  /** Items with at least one verdict. */
  judged: number;
  /** Verdict per item: the first reviewer's, in reviewer order, when two disagree. */
  counts: Record<Verdict, number>;
  correct: ReturnType<typeof wilson>;
  /** correct + partly right, counted as usable. */
  usable: ReturnType<typeof wilson>;
  /** Items both reviewers judged, and how many verdicts agreed. */
  double: number;
  double_agree: number;
};

/** Verdict counts and 95% intervals from per-reviewer summaries. */
export function fullStats(meta: { reviewer: string; id: string; m: FullMeta }[], reviewerOrder: string[], N = FULL.design.N, n = FULL.items.length): FullStats {
  const byItem = new Map<string, Map<string, Verdict>>();
  for (const { reviewer, id, m } of meta) {
    if (!m.v || !FULL_IDS.has(id)) continue;
    if (!byItem.has(id)) byItem.set(id, new Map());
    byItem.get(id)!.set(reviewer, m.v);
  }
  const counts = Object.fromEntries(VERDICTS.map((v) => [v, 0])) as Record<Verdict, number>;
  let double = 0;
  let double_agree = 0;
  for (const by of byItem.values()) {
    const first = reviewerOrder.map((r) => by.get(r)).find(Boolean) ?? [...by.values()][0]!;
    counts[first]++;
    if (by.size >= 2) {
      double++;
      if (new Set(by.values()).size === 1) double_agree++;
    }
  }
  const judged = byItem.size;
  return {
    N,
    n,
    judged,
    counts,
    correct: wilson(counts.correct, judged, N),
    usable: wilson(counts.correct + counts.partly, judged, N),
    double,
    double_agree,
  };
}

/** Cohen's kappa with an approximate 95% interval (SE = sqrt(po(1-po) / (n(1-pe)^2)), Cohen 1960). */
export function kappaCi<T extends string>(pairs: [T, T][], z = 1.96): { n: number; agree: number; po: number; kappa: number | null; lo: number | null; hi: number | null } {
  const n = pairs.length;
  const agree = pairs.filter(([a, b]) => a === b).length;
  if (!n) return { n, agree, po: 0, kappa: null, lo: null, hi: null };
  const po = agree / n;
  let pe = 0;
  for (const c of new Set(pairs.flat())) pe += (pairs.filter(([a]) => a === c).length / n) * (pairs.filter(([, b]) => b === c).length / n);
  if (pe >= 1) return { n, agree, po, kappa: null, lo: null, hi: null };
  const kappa = (po - pe) / (1 - pe);
  const se = Math.sqrt((po * (1 - po)) / (n * (1 - pe) ** 2));
  return { n, agree, po, kappa, lo: Math.max(-1, kappa - z * se), hi: Math.min(1, kappa + z * se) };
}

/** Two readings of a numeric item agree when both give the same number, or both found nothing. */
function readingsAgree(a: FullAnswer, b: FullAnswer): boolean | null {
  if (!a.found && !b.found) return true;
  if (!a.found || !b.found) return false;
  const x = Number(a.reading);
  const y = Number(b.reading);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return Math.abs(x - y) <= 1e-6 * Math.max(1, Math.abs(y));
}

export type Disagreement = { id: string; reasons: string[]; by: Record<string, FullAnswer> };
export type FullAgreement = {
  items: number;
  /** Overlap items with a verdict from at least two reviewers. */
  paired: number;
  a: string;
  b: string;
  verdict: ReturnType<typeof kappaCi>;
  /** Correct vs everything else. */
  correct: ReturnType<typeof kappaCi>;
  /** Numeric items only: same blind number (or both not found). */
  reading_numeric: { n: number; agree: number };
  disagreements: Disagreement[];
};

/** Agreement between the first two reviewers who both judged the overlap items. */
export function fullAgreement(answers: FullAnswer[], a: string, b: string): FullAgreement {
  const get = (r: string, id: string) => answers.find((x) => x.reviewer === r && x.id === id && x.verdict);
  const verdicts: [Verdict, Verdict][] = [];
  const binary: ["correct" | "not", "correct" | "not"][] = [];
  const numeric = { n: 0, agree: 0 };
  const disagreements: Disagreement[] = [];
  for (const item of FULL.items.filter((i) => FULL_OVERLAP.has(i.id))) {
    const x = get(a, item.id);
    const y = get(b, item.id);
    if (!x || !y) continue;
    verdicts.push([x.verdict!, y.verdict!]);
    binary.push([x.verdict === "correct" ? "correct" : "not", y.verdict === "correct" ? "correct" : "not"]);
    const reasons: string[] = [];
    if (x.verdict !== y.verdict) reasons.push("verdicts differ");
    if (x.found !== undefined && y.found !== undefined) {
      const same = item.type === "number" ? readingsAgree(x, y) : x.found === y.found ? null : false;
      if (item.type === "number" && same !== null) {
        numeric.n++;
        if (same) numeric.agree++;
      }
      if (same === false) reasons.push(x.found !== y.found ? "one reader did not find it" : "blind numbers differ");
    }
    if (reasons.length) disagreements.push({ id: item.id, reasons, by: { [a]: x, [b]: y } });
  }
  return { items: FULL_OVERLAP.size, paired: verdicts.length, a, b, verdict: kappaCi(verdicts), correct: kappaCi(binary), reading_numeric: numeric, disagreements };
}

/** One row per item and reviewer (and one per unanswered item), with the AI value alongside. */
export function fullCsv(
  answers: FullAnswer[],
  truth: Record<
    string,
    FullReveal & {
      quote_check?: string;
      ai_review?: string;
      earlier_check?: string;
    }
  >,
  nameOf: (id: string) => string = (id) => id,
  adjudicate: Set<string> = new Set(),
): string {
  const cols = [
    "id",
    "field",
    "label",
    "type",
    "unit",
    "jurisdiction",
    "state",
    "coverage_basis",
    "manual",
    "ai_value",
    "ai_qualifier",
    "ai_basis",
    "quote_check",
    "ai_review",
    "earlier_check",
    "second_reader_item",
    "needs_adjudication",
    "reviewer",
    "found",
    "reading",
    "where",
    "notes",
    "verdict",
    "actual",
    "verdict_notes",
    "seconds",
    "verdict_at",
    "pdf_url",
  ];
  const esc = (v: unknown) => {
    const s = v === undefined || v === null ? "" : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [cols.join(",")];
  for (const item of FULL.items) {
    const t = truth[item.id];
    const mine = answers.filter((a) => a.id === item.id);
    for (const a of mine.length ? mine : [null]) {
      const rec: Record<string, unknown> = {
        ...item,
        ai_value: t?.value,
        ai_qualifier: t?.qualifier,
        ai_basis: t?.basis,
        quote_check: t?.quote_check,
        ai_review: t?.ai_review,
        earlier_check: t?.earlier_check,
        second_reader_item: FULL_OVERLAP.has(item.id) ? "yes" : "",
        needs_adjudication: adjudicate.has(item.id) ? "yes" : "",
        reviewer: a ? nameOf(a.reviewer) : "",
        found: a?.found === undefined ? "" : a.found ? "yes" : "no",
        reading: a?.reading,
        where: a?.where,
        notes: a?.notes,
        verdict: a?.verdict,
        actual: a?.actual,
        verdict_notes: a?.verdict_notes,
        seconds: a ? (a.blind_seconds ?? 0) + (a.verdict_seconds ?? 0) : "",
        verdict_at: a?.verdict_at,
      };
      lines.push(cols.map((c) => esc(rec[c])).join(","));
    }
  }
  return lines.join("\n") + "\n";
}
