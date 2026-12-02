import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { DETAIL_TYPE_CLAUSE, DETAIL_TYPE_LABEL, loadDetailSources, loadDetails } from "../lib/details";
import { loadManual } from "../lib/manual/parse";

const raw = JSON.parse(readFileSync("data/details/catalog.json", "utf-8")) as { entries: { id: string; source: string; preview?: string; detail_type: string }[] };

test("every catalog and manual entry names a source in the registry", () => {
  const ids = new Set(loadDetailSources().map((s) => s.id));
  const manual = JSON.parse(readFileSync("data/details/manual-entries.json", "utf-8")).entries as { source: string }[];
  for (const e of [...raw.entries, ...manual]) assert.ok(ids.has(e.source), `unknown source ${e.source}`);
});

test("entry ids are unique and every type has a label and a manual clause", () => {
  const all = loadDetails();
  assert.equal(new Set(all.map((e) => e.id)).size, all.length, "duplicate detail ids");
  const m = loadManual();
  for (const e of all) {
    assert.ok(DETAIL_TYPE_LABEL[e.detail_type], `no label for ${e.detail_type}`);
    if (e.detail_type === "other") continue;
    const n = DETAIL_TYPE_CLAUSE[e.detail_type];
    assert.ok(n, `no clause for ${e.detail_type}`);
    const ok = n.includes(".") ? m.clauses.some((c) => c.number === n) : m.sections.some((s) => s.number === n);
    assert.ok(ok, `clause ${n} for ${e.detail_type} is not in the manual`);
  }
});

test("license levels: link-only entries show no preview; listed previews exist; nothing hosted from level 3", () => {
  for (const e of loadDetails()) {
    if (e.license_level >= 3) assert.equal(e.preview, undefined, `${e.id} is link-only but has a preview`);
    if (e.preview) assert.ok(existsSync(`public${e.preview}`), `missing preview ${e.preview}`);
  }
});

test("design library: every manual-figure practice maps to a labelled type; every merged archive library names a real source", async () => {
  const { PRACTICE_TO_TYPE } = await import("../lib/details");
  const figs = JSON.parse(readFileSync("data/archive/drawings.json", "utf-8")).drawings as { practices: string[] }[];
  for (const p of new Set(figs.flatMap((f) => f.practices))) {
    assert.ok(PRACTICE_TO_TYPE[p], `practice ${p} has no detail type`);
    assert.ok(DETAIL_TYPE_LABEL[PRACTICE_TO_TYPE[p]!], `type ${PRACTICE_TO_TYPE[p]} has no label`);
  }
  const ids = new Set(loadDetailSources().map((s) => s.id));
  const libs = JSON.parse(readFileSync("data/archive/libraries.json", "utf-8")).libraries as { id: string; details_source?: string }[];
  for (const l of libs) if (l.details_source) assert.ok(ids.has(l.details_source), `${l.id} points at unknown source ${l.details_source}`);
});

test("thumbnails stay small: at most 400 px wide and 40 KB", async () => {
  const { readdirSync, statSync, readFileSync: rf } = await import("node:fs");
  for (const f of readdirSync("public/details/previews")) {
    const p = `public/details/previews/${f}`;
    assert.ok(statSync(p).size <= 40 * 1024, `${f} is over 40 KB`);
    const b = rf(p);
    // WebP VP8 (lossy) frame header: width is the 14-bit value at byte 26
    if (b.toString("ascii", 12, 16) === "VP8 ") assert.ok((b.readUInt16LE(26) & 0x3fff) <= 400, `${f} is wider than 400 px`);
  }
});

test("every preview file on disk belongs to a catalog entry", async () => {
  const { readdirSync } = await import("node:fs");
  const ids = new Set(raw.entries.map((e) => e.id));
  for (const f of readdirSync("public/details/previews")) assert.ok(ids.has(f.replace(/\.webp$/, "")), `orphan preview ${f}`);
});
