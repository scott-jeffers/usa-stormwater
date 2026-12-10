/**
 * Blind inter-rater check of the paper's analyzed values (client-safe part).
 *
 * Each reviewer reads the manual and records the value for 20 sampled
 * requirements WITHOUT seeing what the AI extracted. Only after a reviewer
 * submits an item does the server reveal the extracted value; the blind answer
 * is then locked, and the reviewer gives a verdict on the extracted value as in
 * the 100-value check. Agreement is computed once every reviewer has finished.
 *
 * The extracted values live in blind-answers.json and are read only by
 * blind-server.ts (the Worker), never by this file or the page, so they are not
 * in the page's JavaScript.
 */
import blind from "./blind-sample.json";
import { VERDICTS, type Verdict } from "./core";

export type BlindItem = (typeof blind.items)[number];
export const BLIND = blind;
export const BLIND_IDS = new Set(blind.items.map((i) => i.id));

export const KINDS = ["min", "max", "design", "other"] as const;
export type Kind = (typeof KINDS)[number];
export const KIND_LABEL: Record<Kind, string> = { min: "Minimum", max: "Maximum", design: "Design or typical value", other: "Other (range, average…)" };

/** What to look for, per parameter, in words a reviewer can check without seeing the value. */
export const REQUIREMENT: Record<string, string> = {
  "Maximum drawdown time": "The longest time a stormwater practice (site-wide or the main infiltration/bioretention practices) may hold water after a storm, stated as a maximum.",
  "Separation to seasonal high water table": "The minimum vertical distance required between the bottom of an infiltration or bioretention practice and the seasonal high water table.",
  "Water-quality rainfall depth": "The rainfall depth (not runoff depth) that the water-quality volume is sized for.",
  "Extended-detention drain time": "The time over which an extended-detention (or water-quality) volume is to be released from a detention or extended-detention basin.",
  "Minimum soil infiltration rate": "The minimum soil infiltration rate required for an infiltration practice to be used.",
  "Minimum bioretention media depth": "The minimum depth of engineered soil (filter media) in a bioretention practice.",
  "Maximum bioretention ponding depth": "The maximum depth of surface ponding allowed over a bioretention practice.",
};

/** A reviewer's blind answer, plus their verdict on the extracted value once it was revealed. */
export type BlindAnswer = {
  id: string;
  reviewer: string;
  /** false: the reviewer could not find this requirement in the manual. */
  found: boolean;
  /** The number, in the item's unit; "" when not found. */
  value: string;
  kind: Kind | "";
  where: string;
  notes: string;
  seconds: number;
  submitted_at: string;
  verdict?: Verdict;
  verdict_notes?: string;
  verdict_seconds?: number;
  verdict_at?: string;
};

/** The extracted value, revealed after a reviewer submits. */
export type Reveal = { value: string; qualifier: string; basis: string; quote: string; page_or_section: string; atlas_url: string };

/** The AI's qualifier in the reviewer's terms (typical counts as a design value). */
export function kindOf(qualifier: string): Kind {
  return qualifier === "min" || qualifier === "max" ? qualifier : qualifier === "design" || qualifier === "typical" ? "design" : "other";
}

export function sameNumber(a: string, b: string): boolean {
  const x = Number(a);
  const y = Number(b);
  if (!a.trim() || !b.trim() || !Number.isFinite(x) || !Number.isFinite(y)) return false;
  return Math.abs(x - y) <= 1e-6 * Math.max(1, Math.abs(y));
}

export type Outcome = "match" | "differs" | "not_found";
export const OUTCOME_LABEL: Record<Outcome, string> = { match: "Same as AI", differs: "Different number", not_found: "Not found" };

/** How a blind answer compares with the extracted value. */
export function outcome(a: BlindAnswer, truth: Reveal): Outcome {
  if (!a.found) return "not_found";
  return sameNumber(a.value, truth.value) ? "match" : "differs";
}

/** Cohen's kappa for two raters' labels on the same items; null when chance agreement is total. */
export function cohensKappa<T extends string>(pairs: [T, T][]): number | null {
  const n = pairs.length;
  if (!n) return null;
  const po = pairs.filter(([a, b]) => a === b).length / n;
  const cats = new Set(pairs.flat());
  let pe = 0;
  for (const c of cats) pe += (pairs.filter(([a]) => a === c).length / n) * (pairs.filter(([, b]) => b === c).length / n);
  return pe >= 1 ? null : (po - pe) / (1 - pe);
}

export type RaterStats = { reviewer: string; answered: number; match: number; differs: number; not_found: number; kind_match: number; verdicts: Partial<Record<Verdict, number>> };
export type PairStats = {
  a: string;
  b: string;
  items: number;
  /** Both recorded the same number, or both found nothing. */
  value_agree: number;
  /** Agreement on match / differs / not found against the AI. */
  outcome_agree: number;
  outcome_kappa: number | null;
  /** Items where both gave a verdict after the reveal. */
  verdict_items: number;
  verdict_agree: number;
  verdict_kappa: number | null;
};
export type BlindStats = { items: number; raters: RaterStats[]; pairs: PairStats[]; rows: { id: string; param: string; truth: Reveal; by: Record<string, { outcome: Outcome; answer: BlindAnswer }> }[] };

/** Agreement among reviewers and with the AI, over the items every compared reviewer answered. */
export function blindAgreement(answers: BlindAnswer[], truth: Record<string, Reveal>, reviewers: string[], items: { id: string; param: string }[] = BLIND.items): BlindStats {
  const get = (r: string, id: string) => answers.find((a) => a.reviewer === r && a.id === id);
  const rows = items
    .filter((i) => truth[i.id])
    .map((i) => {
      const by: Record<string, { outcome: Outcome; answer: BlindAnswer }> = {};
      for (const r of reviewers) {
        const a = get(r, i.id);
        if (a) by[r] = { outcome: outcome(a, truth[i.id]!), answer: a };
      }
      return { id: i.id, param: i.param, truth: truth[i.id]!, by };
    });

  const raters = reviewers.map((r) => {
    const s: RaterStats = { reviewer: r, answered: 0, match: 0, differs: 0, not_found: 0, kind_match: 0, verdicts: {} };
    for (const row of rows) {
      const x = row.by[r];
      if (!x) continue;
      s.answered++;
      s[x.outcome]++;
      if (x.outcome === "match" && x.answer.kind === kindOf(row.truth.qualifier)) s.kind_match++;
      if (x.answer.verdict) s.verdicts[x.answer.verdict] = (s.verdicts[x.answer.verdict] ?? 0) + 1;
    }
    return s;
  });

  const pairs: PairStats[] = [];
  for (let i = 0; i < reviewers.length; i++)
    for (let j = i + 1; j < reviewers.length; j++) {
      const a = reviewers[i]!;
      const b = reviewers[j]!;
      const both = rows.filter((row) => row.by[a] && row.by[b]);
      const outcomes = both.map((row) => [row.by[a]!.outcome, row.by[b]!.outcome] as [Outcome, Outcome]);
      const verdicts = both.filter((row) => row.by[a]!.answer.verdict && row.by[b]!.answer.verdict).map((row) => [row.by[a]!.answer.verdict!, row.by[b]!.answer.verdict!] as [Verdict, Verdict]);
      const value_agree = both.filter((row) => {
        const x = row.by[a]!.answer;
        const y = row.by[b]!.answer;
        return (!x.found && !y.found) || (x.found && y.found && sameNumber(x.value, y.value));
      }).length;
      pairs.push({
        a,
        b,
        items: both.length,
        value_agree,
        outcome_agree: outcomes.filter(([x, y]) => x === y).length,
        outcome_kappa: cohensKappa(outcomes),
        verdict_items: verdicts.length,
        verdict_agree: verdicts.filter(([x, y]) => x === y).length,
        verdict_kappa: cohensKappa(verdicts),
      });
    }
  return { items: rows.length, raters, pairs, rows };
}

/** One row per item and reviewer, with the extracted value alongside. */
export function blindCsv(stats: BlindStats, nameOf: (id: string) => string = (id) => id): string {
  const cols = ["id", "param", "unit", "jurisdiction", "state", "manual", "ai_value", "ai_qualifier", "reviewer", "found", "value", "kind", "outcome", "verdict", "where", "notes", "verdict_notes", "seconds", "submitted_at", "pdf_url"];
  const esc = (v: unknown) => {
    const s = v === undefined || v === null ? "" : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [cols.join(",")];
  for (const row of stats.rows) {
    const item = BLIND.items.find((i) => i.id === row.id);
    for (const [r, x] of Object.entries(row.by)) {
      const a = x.answer;
      const rec: Record<string, unknown> = {
        ...item,
        ai_value: row.truth.value,
        ai_qualifier: row.truth.qualifier,
        reviewer: nameOf(r),
        found: a.found ? "yes" : "no",
        value: a.value,
        kind: a.kind,
        outcome: x.outcome,
        verdict: a.verdict ?? "",
        where: a.where,
        notes: a.notes,
        verdict_notes: a.verdict_notes ?? "",
        seconds: a.seconds + (a.verdict_seconds ?? 0),
        submitted_at: a.submitted_at,
      };
      lines.push(cols.map((c) => esc(rec[c])).join(","));
    }
  }
  return lines.join("\n") + "\n";
}

export function isVerdict(v: unknown): v is Verdict {
  return typeof v === "string" && (VERDICTS as readonly string[]).includes(v);
}
