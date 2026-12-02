import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { programsFileSchema } from "../lib/programs";

const raw = JSON.parse(readFileSync(path.resolve("data/programs/programs.json"), "utf-8"));

test("program records pass the schema and cite known sources", () => {
  const r = programsFileSchema.safeParse(raw);
  assert.ok(r.success, r.success ? "" : r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("\n"));
});

test("related practices exist in the ontology", () => {
  const known = Object.keys(JSON.parse(readFileSync(path.resolve("data/ontology/bmp-aliases.json"), "utf-8")).practices);
  const bad = (raw.programs as { id: string; related: { practices: string[] } }[]).flatMap((p) => p.related.practices.filter((k) => !known.includes(k)).map((k) => `${p.id}: ${k}`));
  assert.deepEqual(bad, []);
});

test("comparable measures have a price index year and sit on their record's figures", async () => {
  const { CPI } = await import("../lib/cpi");
  const { METRICS } = await import("../lib/programs");
  const bad: string[] = [];
  for (const p of raw.programs as { id: string; metrics?: { metric: keyof typeof METRICS; dollar_year?: number; value: number | null; low?: number; high?: number }[] }[]) {
    for (const m of p.metrics ?? []) {
      if (METRICS[m.metric].dollars && !CPI[m.dollar_year!]) bad.push(`${p.id}: no CPI for ${m.dollar_year}`);
      const vals = [m.value, m.low, m.high].filter((v): v is number => v != null);
      if (METRICS[m.metric].scale === "log" && vals.some((v) => v <= 0)) bad.push(`${p.id}: ${m.metric} needs positive values on a log scale`);
      if (METRICS[m.metric].unit === "%" && vals.some((v) => v < 0 || v > 100)) bad.push(`${p.id}: ${m.metric} outside 0–100%`);
    }
  }
  assert.deepEqual(bad, []);
});
