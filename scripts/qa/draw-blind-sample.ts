/**
 * Draws the blind inter-rater sample for the paper (lib/review/blind-*.json).
 *
 * 20 of the 436 analyzed values, stratified by parameter in proportion to its
 * share of the analysis (largest remainder), drawn only from the 336 values
 * NOT in the original 100-value human check, so neither reviewer has seen the
 * AI's answer for any of them. Same inclusion rules as the paper (Section 3.5).
 *
 * Writes two files:
 *   lib/review/blind-sample.json  what the reviewer sees first (no value, no quote)
 *   lib/review/blind-answers.json the extracted values, served only after a reviewer submits
 *
 *   npm run export:data && npm run review:draw-blind
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import sample from "../../lib/review/sample.json";

const ROOT = process.cwd();
const SEED = 20261210;
const SIZE = 20;

export const RULES: Record<string, { param: string; unit: string; qualifiers: string[]; basis?: string }> = {
  "design_parameters.max_drawdown_hours": { param: "Maximum drawdown time", unit: "h", qualifiers: ["max"] },
  "design_parameters.shwt_separation_inches": { param: "Separation to seasonal high water table", unit: "in", qualifiers: ["min"] },
  "design_parameters.wqv_depth_inches": { param: "Water-quality rainfall depth", unit: "in", qualifiers: ["design", "min"], basis: "rainfall" },
  "design_parameters.ed_drain_time_hours": { param: "Extended-detention drain time", unit: "h", qualifiers: ["design", "min", "max", "typical"] },
  "design_parameters.design_infiltration_rate_in_per_hr": { param: "Minimum soil infiltration rate", unit: "in/h", qualifiers: ["min"] },
  "design_parameters.bioretention_media_depth_min_inches": { param: "Minimum bioretention media depth", unit: "in", qualifiers: ["min"] },
  "design_parameters.bioretention_ponding_depth_inches": { param: "Maximum bioretention ponding depth", unit: "in", qualifiers: ["max"] },
};

/** Minimal RFC 4180 CSV parser (quoted fields, doubled quotes, newlines in quotes). */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') (cell += '"'), i++;
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") row.push(cell), (cell = "");
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell), rows.push(row), (row = []), (cell = "");
    } else cell += c;
  }
  if (cell || row.length) row.push(cell), rows.push(row);
  const [head, ...body] = rows;
  return body.filter((r) => r.length > 1).map((r) => Object.fromEntries(head!.map((h, i) => [h, r[i] ?? ""])));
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

/** Largest-remainder allocation of `size` across strata in proportion to their counts. */
export function allocate(counts: Record<string, number>, size: number): Record<string, number> {
  const total = Object.values(counts).reduce((s, n) => s + n, 0);
  const raw = Object.entries(counts).map(([k, n]) => ({ k, q: (n / total) * size }));
  const out = Object.fromEntries(raw.map(({ k, q }) => [k, Math.floor(q)]));
  let left = size - Object.values(out).reduce((s, n) => s + n, 0);
  for (const { k } of [...raw].sort((a, b) => b.q - Math.floor(b.q) - (a.q - Math.floor(a.q)) || a.k.localeCompare(b.k))) {
    if (left-- <= 0) break;
    out[k]!++;
  }
  return out;
}

function main() {
  const values = parseCsv(readFileSync(path.join(ROOT, "public/data/values.csv"), "utf-8"));
  const manuals = new Map(parseCsv(readFileSync(path.join(ROOT, "public/data/manuals.csv"), "utf-8")).map((m) => [m.slug!, m]));

  const analyzed = values.flatMap((v) => {
    const rule = RULES[v.field!];
    if (!rule || !["own", "issuer"].includes(v.coverage_basis!) || !v.value) return [];
    if (!rule.qualifiers.includes(v.qualifier!) || (rule.basis && v.basis !== rule.basis)) return [];
    return [{ ...v, param: rule.param, unit: rule.unit } as Record<string, string> & { param: string; unit: string }];
  });
  if (analyzed.length !== 436) throw new Error(`expected the paper's 436 analyzed values, got ${analyzed.length}`);

  const seen = new Set(sample.items.map((i) => `${i.slug}|${i.param}`));
  const pool = analyzed.filter((v) => !seen.has(`${v.slug}|${v.param}`));
  if (pool.length !== 436 - sample.items.length) throw new Error(`pool should be ${436 - sample.items.length}, got ${pool.length}`);

  const counts: Record<string, number> = {};
  for (const v of analyzed) counts[v.param] = (counts[v.param] ?? 0) + 1;
  const quota = allocate(counts, SIZE);

  const rand = rng(SEED);
  const picked = Object.keys(quota)
    .sort()
    .flatMap((p) => shuffle(pool.filter((v) => v.param === p).sort((a, b) => a.slug!.localeCompare(b.slug!)), rand).slice(0, quota[p]));
  const ordered = shuffle(picked, rand);

  const items = ordered.map((v, i) => {
    const m = manuals.get(v.slug!)!;
    return {
      id: `B${String(i + 1).padStart(2, "0")}`,
      param: v.param,
      unit: v.unit,
      slug: v.slug!,
      jurisdiction: m.jurisdiction!,
      state: v.state!,
      manual: m.title!,
      pdf_page: v.check_page ?? "",
      pdf_url: m.pdf_url + (v.check_page ? `#page=${v.check_page}` : ""),
    };
  });
  const answers = Object.fromEntries(
    ordered.map((v, i) => [
      items[i]!.id,
      { value: v.value!, qualifier: v.qualifier!, basis: v.basis ?? "", quote: v.quote!, page_or_section: v.page_or_section!, atlas_url: v.atlas_url! },
    ]),
  );

  const meta = { dataset: JSON.parse(readFileSync(path.join(ROOT, "public/data/dataset.json"), "utf-8")).version as string, drawn: new Date().toISOString().slice(0, 10), seed: SEED };
  writeFileSync(
    path.join(ROOT, "lib/review/blind-sample.json"),
    JSON.stringify(
      {
        title: "Blind inter-rater sample",
        ...meta,
        note: `${SIZE} of the 336 analyzed values not in the 100-value human check, stratified by parameter (${Object.entries(quota).map(([p, n]) => `${p} ${n}`).join(", ")}). Reviewers see the manual, page and requirement, not the extracted value.`,
        items,
      },
      null,
      1,
    ) + "\n",
  );
  writeFileSync(path.join(ROOT, "lib/review/blind-answers.json"), JSON.stringify({ ...meta, answers }, null, 1) + "\n");
  console.log(quota);
  for (const i of items) console.log(i.id, i.param, "|", i.jurisdiction, i.state, "|", answers[i.id]!.value, i.unit);
}

if (process.argv[1]?.endsWith("draw-blind-sample.ts")) main();
