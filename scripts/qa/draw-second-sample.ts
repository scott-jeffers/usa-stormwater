/**
 * Draws the second 100-value human check (lib/review/sample2.json).
 *
 * The first check (lib/review/sample.json, dataset 2026.12.40) measured accuracy
 * after the first AI pass. The December 2026 full review then corrected the
 * dataset. This second check measures accuracy after that review, with the same
 * protocol: 100 values analyzed in the paper (same inclusion rules as Section 3.5),
 * stratified by parameter in proportion to its share, drawn at random from the
 * current dataset. Values already checked in the first sample or the blind check
 * are left out, so reviewers see only values they have not judged before.
 *
 *   npm run export:data && npm run review:draw-second
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import sample from "../../lib/review/sample.json";
import blind from "../../lib/review/blind-sample.json";
import { allocate, parseCsv, RULES } from "./draw-blind-sample";

const ROOT = process.cwd();
const SEED = 20261215;
const SIZE = 100;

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
  const dataset = JSON.parse(readFileSync(path.join(ROOT, "public/data/dataset.json"), "utf-8")).version as string;

  const analyzed = values.flatMap((v) => {
    const rule = RULES[v.field!];
    if (!rule || !["own", "issuer"].includes(v.coverage_basis!) || !v.value) return [];
    if (!rule.qualifiers.includes(v.qualifier!) || (rule.basis && v.basis !== rule.basis)) return [];
    return [{ ...v, param: rule.param, unit: rule.unit } as Record<string, string> & { param: string; unit: string }];
  });

  const seen = new Set([...sample.items, ...blind.items].map((i) => `${i.slug}|${i.param}`));
  const pool = analyzed.filter((v) => !seen.has(`${v.slug}|${v.param}`));

  const counts: Record<string, number> = {};
  for (const v of analyzed) counts[v.param] = (counts[v.param] ?? 0) + 1;
  const quota = allocate(counts, SIZE);

  const rand = rng(SEED);
  const picked = Object.keys(quota)
    .sort()
    .flatMap((p) => {
      const stratum = pool.filter((v) => v.param === p).sort((a, b) => a.slug!.localeCompare(b.slug!));
      if (stratum.length < quota[p]!) throw new Error(`${p}: need ${quota[p]}, pool has ${stratum.length}`);
      return shuffle(stratum, rand).slice(0, quota[p]);
    });
  const ordered = shuffle(picked, rand);

  const items = ordered.map((v, i) => {
    const m = manuals.get(v.slug!)!;
    return {
      id: `R${String(i + 1).padStart(3, "0")}`,
      param: v.param,
      unit: v.unit,
      slug: v.slug!,
      jurisdiction: m.jurisdiction!,
      state: v.state!,
      manual: m.title!,
      value: v.value!,
      qualifier: v.qualifier!,
      basis: v.basis ?? "",
      quote: v.quote ?? "",
      page_or_section: v.page_or_section ?? "",
      pdf_page: v.check_page ?? "",
      pdf_url: (m.pdf_url ?? "") + (v.check_page ? `#page=${v.check_page}` : ""),
      atlas_url: v.atlas_url!,
    };
  });

  writeFileSync(
    path.join(ROOT, "lib/review/sample2.json"),
    JSON.stringify(
      {
        title: "Second human check (after the full review)",
        dataset,
        drawn: new Date().toISOString().slice(0, 10),
        seed: SEED,
        analyzed: analyzed.length,
        note: `${SIZE} of the ${analyzed.length} values analyzed in dataset ${dataset}, stratified by parameter (${Object.entries(quota)
          .map(([p, n]) => `${p} ${n}`)
          .join(", ")}), excluding the ${seen.size} values already checked in the first 100-value check and the blind check. Same protocol as the first check; AI review verdicts are left out.`,
        items,
      },
      null,
      1,
    ) + "\n",
  );
  console.log(dataset, "analyzed", analyzed.length, "pool", pool.length, quota);
}

if (process.argv[1]?.endsWith("draw-second-sample.ts")) main();
