import { test } from "node:test";
import assert from "node:assert/strict";
import { US_STATES } from "../lib/usStates";
import { DETAIL_TYPE_LABEL } from "../lib/details";
import { STATUS_LABEL, loadTrainingMaterials, loadTrainingRequirements } from "../lib/training";
import { htmlText, normalize, quoteFound } from "../scripts/qa/check-training";

test("training: one record for every state and DC, each with a known status", () => {
  const { states } = loadTrainingRequirements();
  const codes = states.map((s) => s.state);
  assert.equal(new Set(codes).size, codes.length, "duplicate state");
  for (const s of US_STATES.filter((x) => x.fips <= "56")) assert.ok(codes.includes(s.code), `missing ${s.code}`);
  for (const s of states) assert.ok(STATUS_LABEL[s.status], `${s.state}: unknown status ${s.status}`);
});

test("training: every checked state has a headline, a date and a quoted source; unchecked states make no claim", () => {
  const { states, programs, roles } = loadTrainingRequirements();
  const ids = new Set(programs.map((p) => p.id));
  for (const s of states) {
    assert.ok(/^https:\/\//.test(s.permit.url), `${s.state}: permit url`);
    if (s.status === "not_checked") {
      assert.equal(s.headline, null, `${s.state}: unchecked state has a headline`);
      assert.equal(s.roles.length, 0, `${s.state}: unchecked state has requirements`);
      continue;
    }
    assert.ok(s.headline && s.checked, `${s.state}: headline and checked date`);
    assert.ok(s.roles.length > 0, `${s.state}: no quoted requirement`);
    for (const r of s.roles) {
      assert.ok(roles[r.role], `${s.state}: unknown role ${r.role}`);
      assert.ok(r.quote.length >= 30, `${s.state}: quote too short`);
      assert.ok(/^https:\/\//.test(r.source.url) && r.source.label, `${s.state}: source`);
      assert.ok(r.quote_check === "exact" || r.quote_check === "reader", `${s.state}: quote_check`);
      for (const p of r.programs) assert.ok(ids.has(p), `${s.state}: unknown program ${p}`);
    }
  }
});

test("training: post-construction requirements name post-construction credentials", () => {
  const { states, programs } = loadTrainingRequirements();
  const post = new Set(programs.filter((p) => p.phase === "post_construction").map((p) => p.id));
  const rules = states.flatMap((s) => s.roles.filter((r) => r.role === "post_construction_inspector"));
  assert.ok(rules.length > 0);
  for (const r of rules) for (const p of r.programs) assert.ok(post.has(p), `${p} is not marked post_construction`);
});

test("training: local requirements are quoted, sourced and point at known programs and states", () => {
  const { local, programs, roles } = loadTrainingRequirements();
  const ids = new Set(programs.map((p) => p.id));
  const codes = new Set(US_STATES.map((s) => s.code));
  for (const l of local ?? []) {
    assert.ok(codes.has(l.state), `${l.jurisdiction}: state ${l.state}`);
    assert.ok(roles[l.role], `${l.jurisdiction}: role`);
    assert.ok(l.quote.length >= 30 && /^https:\/\//.test(l.source.url) && l.source.label, `${l.jurisdiction}: quote and source`);
    assert.ok(["exact", "reader"].includes(l.quote_check) && l.checked, `${l.jurisdiction}: check`);
    for (const p of l.programs) assert.ok(ids.has(p), `${l.jurisdiction}: unknown program ${p}`);
  }
});

test("training: program ids are unique and every program is national or a state code", () => {
  const { programs } = loadTrainingRequirements();
  assert.equal(new Set(programs.map((p) => p.id)).size, programs.length);
  const codes = new Set(US_STATES.map((s) => s.code));
  for (const p of programs) assert.ok(p.scope === "national" || codes.has(p.scope), `${p.id}: scope ${p.scope}`);
});

test("training: materials use known license levels, audiences, kinds and design library types", () => {
  const { materials, audiences, kinds } = loadTrainingMaterials();
  assert.equal(new Set(materials.map((m) => m.id)).size, materials.length);
  for (const m of materials) {
    assert.ok([1, 2, 3].includes(m.license_level), `${m.id}: license level ${m.license_level}`);
    assert.ok(m.license_basis && m.terms_checked, `${m.id}: license basis and date`);
    assert.ok(kinds[m.kind], `${m.id}: kind ${m.kind}`);
    for (const a of m.audience) assert.ok(audiences[a], `${m.id}: audience ${a}`);
    for (const p of m.practices) assert.ok(DETAIL_TYPE_LABEL[p], `${m.id}: practice ${p} is not a design library type`);
  }
});

test("training check: quote matching survives curly quotes, dashes, spacing and line-break hyphens", () => {
  const src = normalize("The  Construction Stormwater General\nPermit requires that site inspec- tions be conducted by a “Certified” lead – always.");
  assert.ok(quoteFound("site inspections be conducted by a \"Certified\" lead - always.", src));
  assert.ok(!quoteFound("site inspections may be conducted by anyone", src));
  assert.ok(quoteFound("the Post-Construction Site measure", normalize("for the Post- Construction Site measure")));
  assert.equal(normalize(htmlText("<p>A&nbsp;<b>qualified</b> person</p><script>x()</script>")), "a qualified person");
});
