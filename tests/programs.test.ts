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
