/**
 * Draws the full-Atlas human check (lib/review/full-sample.json and, server-only,
 * lib/review/full-answers.json).
 *
 * The earlier human checks (first 100, blind 20, second 100) were drawn from the
 * paper's analyzed set only. This check covers EVERY value the Atlas publishes:
 * every row of public/data/values.csv, all fields and all coverage bases
 * (own, issuer, state_manual, regional_manual, stand_in), numbers and text alike.
 *
 * Design: simple random sample without replacement, sized to estimate the share
 * of correct values within ±5 percentage points at 95% confidence, assuming the
 * worst case p = 0.5, with the finite population correction:
 *
 *   n0 = z² · p(1 − p) / e² = 1.96² · 0.25 / 0.05² = 384.16
 *   n  = ceil( n0 / (1 + (n0 − 1) / N) )
 *
 * For N = 4,299 values this gives n = 353. N is recomputed from the dataset at
 * draw time, so a redraw on a later dataset sizes itself. The population is
 * sorted on a stable key before the seeded shuffle, so the same dataset and seed
 * always give the same sample. Values already seen in an earlier check are NOT
 * excluded (that would bias the estimate); they are flagged in full-answers.json.
 *
 * Reader agreement: one main reviewer can do all n items. A simple random subset
 * of OVERLAP items (seed OVERLAP_SEED, drawn from the n item ids) is read again,
 * blind and independently, by a second reviewer, for percent agreement and
 * Cohen's kappa; disagreements go to a third person.
 *
 *   npm run export:data && npm run review:draw-full
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import sample from "../../lib/review/sample.json";
import sample2 from "../../lib/review/sample2.json";
import blind from "../../lib/review/blind-sample.json";
import { parseCsv, RULES } from "./draw-blind-sample";

const ROOT = process.cwd();
export const SEED = 20261218;
export const Z = 1.96;
export const MARGIN = 0.05;
export const P = 0.5;
/** Second-reader overlap: this many items, drawn from the sample with their own seed, are read blind by a second reviewer. */
export const OVERLAP = 50;
export const OVERLAP_SEED = 20261219;

/** Sample size for a proportion with the finite population correction. */
export function sampleSize(N: number, z = Z, e = MARGIN, p = P): { n0: number; n: number } {
  const n0 = (z * z * p * (1 - p)) / (e * e);
  return { n0, n: Math.ceil(n0 / (1 + (n0 - 1) / N)) };
}

/** mulberry32: small seeded PRNG, so the draw is reproducible. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(xs: T[], rand: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

function main() {
  const values = parseCsv(readFileSync(path.join(ROOT, "public/data/values.csv"), "utf-8"));
  const manuals = new Map(parseCsv(readFileSync(path.join(ROOT, "public/data/manuals.csv"), "utf-8")).map((m) => [m.slug!, m]));
  const dictionary = new Map(
    (
      JSON.parse(readFileSync(path.join(ROOT, "public/data/dictionary.json"), "utf-8")).fields as {
        field: string;
        label: string;
        type: string;
        unit: string;
        meaning: string;
      }[]
    ).map((f) => [f.field, f]),
  );
  const dataset = JSON.parse(readFileSync(path.join(ROOT, "public/data/dataset.json"), "utf-8")).version as string;

  const population = values
    .filter((v) => v.value)
    .sort((a, b) => {
      const ka = [a.slug, a.field, a.qualifier, a.basis, a.value, a.quote].join("\u0001");
      const kb = [b.slug, b.field, b.qualifier, b.basis, b.value, b.quote].join("\u0001");
      return ka < kb ? -1 : ka > kb ? 1 : 0;
    });
  const N = population.length;
  const { n0, n } = sampleSize(N);

  const earlier = new Map<string, string>();
  for (const i of [...sample.items, ...blind.items, ...sample2.items]) earlier.set(`${i.slug}|${i.param}`, i.id);
  const earlierId = (v: Record<string, string>) => {
    const rule = RULES[v.field!];
    if (!rule || !rule.qualifiers.includes(v.qualifier!) || (rule.basis && v.basis !== rule.basis)) return "";
    return earlier.get(`${v.slug}|${rule.param}`) ?? "";
  };

  const picked = shuffle(population, rng(SEED)).slice(0, n);

  const items = picked.map((v, i) => {
    const m = manuals.get(v.slug!)!;
    const src = manuals.get(m.design_from || v.slug!) ?? m;
    const d = dictionary.get(v.field!);
    const pdf = m.pdf_url || src.pdf_url || "";
    return {
      id: `F${String(i + 1).padStart(3, "0")}`,
      field: v.field!,
      label: d?.label ?? v.label ?? v.field!,
      type: (d?.type ?? "text") as string,
      unit: v.unit ?? "",
      meaning: d?.meaning ?? "",
      qualifier: v.qualifier ?? "",
      basis: v.basis ?? "",
      slug: v.slug!,
      jurisdiction: m.jurisdiction!,
      state: v.state!,
      coverage_basis: v.coverage_basis!,
      manual: src.title!,
      manual_owner: src.slug !== m.slug ? src.jurisdiction! : "",
      page_or_section: v.page_or_section ?? "",
      pdf_page: v.check_page ?? "",
      pdf_url: pdf + (pdf && v.check_page ? `#page=${v.check_page}` : ""),
    };
  });

  const answers = Object.fromEntries(
    picked.map((v, i) => [
      items[i]!.id,
      {
        value: v.value!,
        qualifier: v.qualifier ?? "",
        basis: v.basis ?? "",
        quote: v.quote ?? "",
        page_or_section: v.page_or_section ?? "",
        atlas_url: v.atlas_url!,
        quote_check: v.check ?? "",
        ai_review: v.hand_review ?? "",
        earlier_check: earlierId(v),
      },
    ]),
  );

  const byBasis: Record<string, number> = {};
  const byType: Record<string, number> = {};
  for (const it of items) {
    byBasis[it.coverage_basis] = (byBasis[it.coverage_basis] ?? 0) + 1;
    byType[it.type] = (byType[it.type] ?? 0) + 1;
  }
  const seenBefore = Object.values(answers).filter((a) => a.earlier_check).length;
  const design = {
    method: "Simple random sample without replacement from every published value (every non-empty row of values.csv).",
    formula: "n0 = z^2 * p(1-p) / e^2; n = ceil(n0 / (1 + (n0 - 1) / N))",
    z: Z,
    confidence: 0.95,
    margin: MARGIN,
    p: P,
    N,
    n0: Math.round(n0 * 100) / 100,
    n,
    seed: SEED,
    prng: "mulberry32, Fisher-Yates shuffle of the population sorted by slug, field, qualifier, basis, value, quote",
  };

  const overlapIds = shuffle(
    items.map((i) => i.id),
    rng(OVERLAP_SEED),
  )
    .slice(0, OVERLAP)
    .sort();
  const overlap = { size: OVERLAP, seed: OVERLAP_SEED, method: "Simple random subset of the sample's item ids (same PRNG), read blind by a second reviewer", ids: overlapIds };

  const drawn = new Date().toISOString().slice(0, 10);
  writeFileSync(
    path.join(ROOT, "lib/review/full-sample.json"),
    JSON.stringify(
      {
        title: "Full Atlas human check",
        dataset,
        drawn,
        design,
        overlap,
        note: `${n} of the ${N} values published in dataset ${dataset}, drawn by simple random sampling (seed ${SEED}). Sized for ±5 percentage points at 95% confidence (p = 0.5, finite population correction). Sample mix: ${Object.entries(
          byType,
        )
          .map(([k, c]) => `${k} ${c}`)
          .join(", ")}; ${Object.entries(byBasis)
          .map(([k, c]) => `${k} ${c}`)
          .join(", ")}. ${seenBefore} also appeared in an earlier check and were kept.`,
        items,
      },
      null,
      1,
    ) + "\n",
  );
  writeFileSync(path.join(ROOT, "lib/review/full-answers.json"), JSON.stringify({ dataset, drawn, seed: SEED, answers }, null, 1) + "\n");
  console.log(dataset, design, byType, byBasis, "earlier overlap", seenBefore, "second-reader", overlapIds.length);
}

if (process.argv[1]?.endsWith("draw-full-sample.ts")) main();
