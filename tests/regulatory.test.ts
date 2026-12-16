import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { allDependents, dependentsOf, loadTracker, watchTargets, TRACKER_STATUS_LABEL } from "../lib/regulatory";
import { loadTrainingMaterials, loadTrainingRequirements } from "../lib/training";
import { diffPage, documentLinks, main, updatedStamp, type WatchState } from "../scripts/qa/regulatory-watch";

test("regulatory: tracker items are well formed and unique", () => {
  const { items, checked } = loadTracker();
  assert.match(checked, /^\d{4}-\d{2}-\d{2}$/);
  const ids = items.map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length, "duplicate tracker id");
  const states = new Set(loadTrainingRequirements().states.map((s) => s.state));
  for (const i of items) {
    assert.ok(TRACKER_STATUS_LABEL[i.status], `${i.id}: unknown status ${i.status}`);
    assert.ok(i.title && i.authority && i.status_text, `${i.id}: title, authority, status_text`);
    for (const d of i.dates) assert.match(d.date, /^\d{4}-\d{2}-\d{2}$/, `${i.id}: date ${d.date}`);
    if (i.state) assert.ok(states.has(i.state), `${i.id}: no training record for ${i.state}`);
    for (const w of watchTargets(i)) assert.match(w.url, /^https:\/\//, `${i.id}: watch url`);
    assert.ok(i.state || (i.watch ?? []).length > 0, `${i.id}: a federal item needs watch pages`);
  }
});

test("regulatory: every depends_on tag names a tracker item", () => {
  const ids = new Set(loadTracker().items.map((i) => i.id));
  const req = loadTrainingRequirements();
  const tags = [
    ...req.states.flatMap((s) => s.depends_on ?? []),
    ...req.programs.flatMap((p) => p.depends_on ?? []),
    ...loadTrainingMaterials().materials.flatMap((m) => m.depends_on ?? []),
  ];
  for (const t of tags) assert.ok(ids.has(t), `unknown depends_on tag ${t}`);
});

test("regulatory: every record quoting the EPA CGP is tagged", () => {
  const req = loadTrainingRequirements();
  const cgp = new Set(dependentsOf("epa-cgp-2022").filter((d) => d.kind === "state").map((d) => d.id));
  for (const s of req.states) {
    const citesCgp = s.permit.url.includes("epa.gov") || s.roles.some((r) => /EPA 2022 CGP/.test(r.source.label));
    if (citesCgp) assert.ok(cgp.has(s.state), `${s.state} cites the EPA CGP but is not tagged epa-cgp-2022`);
  }
  for (const code of ["DC", "MA", "NH", "NM"]) assert.ok(cgp.has(code), `${code} missing`);
  const course = new Set([...(allDependents().get("epa-cgp-inspector-course") ?? []), ...dependentsOf("epa-cgp-2022")].map((d) => d.id));
  for (const s of req.states) if (s.roles.some((r) => r.programs.includes("epa-cgp-inspector"))) assert.ok(course.has(s.state), `${s.state} names the EPA course but is untagged`);
  // State items are tagged on their own state record.
  for (const i of loadTracker().items.filter((x) => x.state)) assert.ok(dependentsOf(i.id).some((d) => d.id === i.state), `${i.id}: ${i.state} record not tagged`);
});

test("regulatory watch: document links are absolute, deduplicated and skip navigation", () => {
  const html = `
    <a href="/system/files/documents/2026-08/2027-cgp-proposed.pdf">Proposed permit</a>
    <a href="/system/files/documents/2026-08/2027-cgp-proposed.pdf#page=3">again</a>
    <a href="/npdes/about">About NPDES</a>
    <a href="https://example.gov/water/general-permit-notice">Notice</a>
    <a href="mailto:cgp@epa.gov">Email</a>
    <a href="/contact">Contact us</a>`;
  assert.deepEqual(documentLinks(html, "https://www.epa.gov/npdes/x"), [
    "https://example.gov/water/general-permit-notice",
    "https://www.epa.gov/system/files/documents/2026-08/2027-cgp-proposed.pdf",
  ]);
  assert.equal(updatedStamp("<p>Last updated on November 17, 2026</p>"), "November 17, 2026");
  assert.equal(updatedStamp("<p>nothing here</p>"), null);
});

test("regulatory watch: a page diff reports new and removed documents, and ignores unreadable runs", () => {
  const before = { status: 200, links: ["a.pdf", "b.pdf"], updated: "August 10, 2026", checked_at: "" };
  const after = { status: 200, links: ["b.pdf", "c.pdf"], updated: "January 20, 2027", checked_at: "" };
  const d = diffPage(before, after);
  assert.ok(d.some((x) => x.includes("Last updated")));
  assert.ok(d.includes("New link: c.pdf"));
  assert.ok(d.includes("Link removed: a.pdf"));
  assert.deepEqual(diffPage(before, before), []);
  assert.deepEqual(diffPage(undefined, after), []);
  assert.deepEqual(diffPage(before, { ...after, status: 403 }), []);
});

test("regulatory watch: baseline, then a new final-permit notice opens an issue and nothing else is touched", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "rw-"));
  const statePath = path.join(dir, "state.json");
  const bodyPath = path.join(dir, "body.md");
  const trackerBefore = readFileSync("data/regulatory/tracker.json", "utf-8");
  const realFetch = globalThis.fetch;
  let frDocs = [{ document_number: "2026-15656", title: "NPDES 2027 Issuance of General Permit for Stormwater Discharges From Construction Activities", publication_date: "2026-08-03", html_url: "https://www.federalregister.gov/d/2026-15656", type: "Notice" }];
  let epaLinks = `<a href="/system/files/documents/2026-08/proposed.pdf">Proposed permit</a>`;
  globalThis.fetch = (async (input: string | URL) => {
    const url = String(input);
    if (url.startsWith("https://www.federalregister.gov/api/")) return new Response(JSON.stringify({ results: frDocs }), { headers: { "content-type": "application/json" } });
    if (url.startsWith("https://www.epa.gov/npdes/stormwater-discharges-construction-activities")) return new Response(`<html>${epaLinks}</html>`, { headers: { "content-type": "text/html" } });
    return new Response("blocked", { status: 403, headers: { "content-type": "text/html" } });
  }) as typeof fetch;
  try {
    const first = await main({ statePath, bodyPath, quiet: true });
    assert.equal(first.changes, 0, "first run records a baseline only");
    const state = JSON.parse(readFileSync(statePath, "utf-8")) as WatchState;
    assert.deepEqual(state.federal_register["epa-cgp-2022"], ["2026-15656"]);

    frDocs = [{ document_number: "2027-00123", title: "Final 2027 Issuance of General Permit for Stormwater Discharges From Construction Activities", publication_date: "2027-01-20", html_url: "https://www.federalregister.gov/d/2027-00123", type: "Notice" }, ...frDocs];
    epaLinks += `<a href="/system/files/documents/2027-01/final-2027-cgp.pdf">Final 2027 CGP</a>`;
    const second = await main({ statePath, bodyPath, quiet: true });
    assert.ok(second.changes >= 1);
    assert.match(second.title, /possible final permit notice/);
    assert.match(second.body, /final-2027-cgp\.pdf/);
    assert.match(second.body, /2027-00123/);
    assert.match(second.body, /Could not check/);
    assert.match(second.body, /Nothing has been changed in the Atlas/);

    const third = await main({ statePath, bodyPath, quiet: true });
    assert.equal(third.body.includes("2027-00123"), false, "a notice is reported once");
  } finally {
    globalThis.fetch = realFetch;
  }
  assert.equal(readFileSync("data/regulatory/tracker.json", "utf-8"), trackerBefore, "the watch never edits the tracker");
});
