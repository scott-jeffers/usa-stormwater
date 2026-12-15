import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseCsv } from "../lib/mcp/csv";
import { AtlasData, handleMcpHttp, parseModelManual, PROTOCOL_VERSIONS, TOOLS } from "../lib/mcp/server";

// Small fixtures for the generated /data files; the training map and model
// manual are read from their committed sources so the tests track real data.
const FILES: Record<string, string> = {
  "/data/manuals.json": JSON.stringify({
    count: 3,
    manuals: [
      { slug: "austin-tx-ecm", jurisdiction_name: "Austin", jurisdiction_level: "municipality", state_code: "TX", document_title: "Environmental Criteria Manual", coverage_basis: "own", design_from: "austin-tx-ecm" },
      { slug: "va-state", jurisdiction_name: "Virginia", jurisdiction_level: "state", state_code: "VA", document_title: "Virginia Stormwater Handbook", coverage_basis: "issuer", design_from: "va-state" },
      { slug: "stand-x", jurisdiction_name: "Stand X", jurisdiction_level: "municipality", state_code: "TX", document_title: "Environmental Criteria Manual", coverage_basis: "stand_in", design_from: "austin-tx-ecm" },
    ],
  }),
  "/data/manuals/austin-tx-ecm.json": JSON.stringify({ document_metadata: { jurisdiction_name: "Austin" } }),
  "/data/values.csv":
    'slug,state,level,coverage_basis,field,label,value,unit,qualifier,basis,hand_review,quote,page_or_section,check,check_page,atlas_url\n' +
    'austin-tx-ecm,TX,municipality,own,design_parameters.max_drawdown_hours,Max drawdown,48,hours,,,,"Ponds shall drain within 48 hours, ""at most""",1.6.2,exact,12,https://www.stormwateratlas.com/austin-tx-ecm/\n' +
    'stand-x,TX,municipality,stand_in,design_parameters.max_drawdown_hours,Max drawdown,72,hours,,,,"Drain within 72 hours",2,exact,3,https://www.stormwateratlas.com/stand-x/\n',
  "/data/det-checks.csv":
    "n,criterion,state,slug,level,value,category,verdict,page,quote\n" +
    '1,det_freeboard_ft,TX,austin-tx-ecm,municipality,1,,ok,40,"Provide one foot of freeboard above the 100-year water surface"\n' +
    '2,det_freeboard_ft,VA,va-state,state,2,,excluded,9,"Two feet of freeboard for dams"\n' +
    '3,det_freeboard_ft,TX,stand-x,municipality,1.5,,ok,5,"Freeboard of 1.5 feet"\n',
  "/data/criteria.json": JSON.stringify({ criteria: [{ key: "det_freeboard_ft", label: "Detention embankment freeboard", short: "Freeboard", unit: "ft", group: "Detention outlets and spillways", clause: "7.8.1" }] }),
  "/data/compare.json": JSON.stringify({ rows: [{ slug: "austin-tx-ecm", storms: [2, 100] }] }),
  "/data/details-catalog.csv":
    "id,publisher,owner,state,number,title,detail_type,model_manual_clause,license_level,formats,owner_page,owner_files,retrieved\n" +
    "a,Austin details,City of Austin,TX,SW-1,Bioretention with underdrain,biofiltration,6.11,1,pdf,https://x,https://x/a.pdf,2026-12-01\n" +
    "b,Other,Other,VA,D-2,Curb inlet,inlet,8.2,3,pdf,https://y,https://y/b.pdf,2026-12-01\n",
  "/data/dataset.json": JSON.stringify({ version: "test", license_spdx: "CC-BY-4.0" }),
  "/data/training/requirements.json": readFileSync("data/training/requirements.json", "utf8"),
  "/data/model-manual.md": readFileSync("content/manual/model-manual.md", "utf8"),
};

function atlas() {
  let reads = 0;
  const data = new AtlasData(async (p) => {
    reads++;
    if (!(p in FILES)) throw new Error(`missing fixture ${p}`);
    return FILES[p];
  });
  return { data, reads: () => reads };
}

async function rpc(data: AtlasData, body: unknown, init: RequestInit = {}) {
  const res = await handleMcpHttp(
    new Request("https://www.stormwateratlas.com/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify(body),
      ...init,
    }),
    data
  );
  return { res, body: res.status === 202 ? null : await res.json() };
}

async function call(data: AtlasData, name: string, args: Record<string, unknown> = {}) {
  const { body } = await rpc(data, { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } });
  const r = body.result;
  return { isError: r.isError === true, out: r.isError ? r.content[0].text : JSON.parse(r.content[0].text) };
}

test("csv parser handles quotes, doubled quotes and newlines", () => {
  const rows = parseCsv('a,b\n"x, y","he said ""hi""\nnext"\n3,\n');
  assert.deepEqual(rows, [
    { a: "x, y", b: 'he said "hi"\nnext' },
    { a: "3", b: "" },
  ]);
});

test("initialize negotiates the protocol version and lists tools", async () => {
  const { data } = atlas();
  const init = await rpc(data, { jsonrpc: "2.0", id: 0, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } } });
  assert.equal(init.body.result.protocolVersion, "2025-06-18");
  assert.ok(init.body.result.capabilities.tools);
  assert.match(init.body.result.instructions, /stand_in/);

  const odd = await rpc(data, { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "1999-01-01" } });
  assert.equal(odd.body.result.protocolVersion, PROTOCOL_VERSIONS[0]);

  const note = await rpc(data, { jsonrpc: "2.0", method: "notifications/initialized" });
  assert.equal(note.res.status, 202);

  const list = await rpc(data, { jsonrpc: "2.0", id: 2, method: "tools/list" });
  const names = list.body.result.tools.map((t: { name: string }) => t.name);
  assert.deepEqual(names, TOOLS.map((t) => t.name));
  for (const t of list.body.result.tools) assert.equal(t.annotations.readOnlyHint, true);
});

test("protocol errors", async () => {
  const { data } = atlas();
  assert.equal((await rpc(data, { jsonrpc: "2.0", id: 3, method: "nope" })).body.error.code, -32601);
  assert.equal((await rpc(data, { jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "nope" } })).body.error.code, -32602);
  const bad = await handleMcpHttp(new Request("https://x/mcp", { method: "POST", body: "{" }), data);
  assert.equal(bad.status, 400);
  const sse = await handleMcpHttp(new Request("https://x/mcp", { headers: { accept: "text/event-stream" } }), data);
  assert.equal(sse.status, 405);
  const page = await handleMcpHttp(new Request("https://x/mcp"), data);
  assert.equal(page.status, 200);
  const batch = await rpc(data, [{ jsonrpc: "2.0", id: 1, method: "ping" }, { jsonrpc: "2.0", method: "notifications/initialized" }]);
  assert.equal(batch.body.length, 1);
});

test("search_jurisdictions and get_jurisdiction", async () => {
  const { data } = atlas();
  const s = await call(data, "search_jurisdictions", { query: "austin", state: "tx" });
  assert.equal(s.out.total_matches, 1);
  assert.equal(s.out.results[0].slug, "austin-tx-ecm");
  assert.equal((await call(data, "search_jurisdictions", { level: "state" })).out.results[0].slug, "va-state");
  assert.equal((await call(data, "search_jurisdictions", { level: "city" })).out.results[0].slug, "austin-tx-ecm");
  assert.ok((await call(data, "search_jurisdictions", { level: "planet" })).isError);

  const g = await call(data, "get_jurisdiction", { slug: "austin-tx-ecm" });
  assert.equal(g.out.record.document_metadata.jurisdiction_name, "Austin");
  assert.ok((await call(data, "get_jurisdiction", { slug: "../etc" })).isError);
  assert.ok((await call(data, "get_jurisdiction", { slug: "missing-one" })).isError);
});

test("search_requirements leaves out stand-ins unless asked", async () => {
  const { data } = atlas();
  const r = await call(data, "search_requirements", { query: "drawdown" });
  assert.equal(r.out.total_matches, 1);
  assert.equal(r.out.results[0].value, "48");
  assert.match(r.out.results[0].quote, /"at most"/);
  assert.equal((await call(data, "search_requirements", { query: "drawdown", include_stand_ins: true })).out.total_matches, 2);
  assert.ok((await call(data, "search_requirements", { state: "Texas" })).isError);
});

test("search_requirements includes the reviewed criterion tables", async () => {
  const { data } = atlas();
  const r = await call(data, "search_requirements", { query: "freeboard" });
  assert.equal(r.out.total_matches, 1); // excluded and stand-in rows are left out
  const v = r.out.results[0];
  assert.equal(v.source, "reviewed:det-checks");
  assert.equal(v.requirement, "Detention embankment freeboard");
  assert.equal(v.unit, "ft");
  assert.equal(v.model_manual_clause, "7.8.1");
  assert.equal(v.page_or_section, "PDF p. 40");
  assert.equal(v.coverage_basis, "own");
  assert.equal(v.text, undefined);
  assert.equal((await call(data, "search_requirements", { query: "freeboard", include_stand_ins: true })).out.total_matches, 2);
  assert.equal((await call(data, "search_requirements", { query: "freeboard", state: "VA" })).out.total_matches, 0);
});

test("compare, details and dataset info", async () => {
  const { data } = atlas();
  const c = await call(data, "compare_jurisdictions", { slugs: ["austin-tx-ecm", "nowhere-x"] });
  assert.deepEqual(c.out.compared[0].storms, [2, 100]);
  assert.ok(c.out.compared[1].error);
  assert.ok((await call(data, "compare_jurisdictions", { slugs: ["a", "b", "c", "d", "e", "f", "g"] })).isError);

  const d = await call(data, "search_design_details", { query: "bioretention", model_manual_clause: "6" });
  assert.equal(d.out.total_matches, 1);
  assert.equal(d.out.results[0].owner_files, "https://x/a.pdf");
  assert.equal((await call(data, "search_design_details", { state: "VA" })).out.results[0].number, "D-2");

  assert.equal((await call(data, "get_dataset_info")).out.license_spdx, "CC-BY-4.0");
});

test("training requirements: national summary and one state", async () => {
  const { data } = atlas();
  const all = await call(data, "get_training_requirements");
  assert.equal(all.out.states.length, 51);
  const pc = all.out.post_construction;
  assert.equal(pc.states_with_a_qualification_rule.length + pc.states_checked_no_credential.length + pc.states_not_yet_checked.length, 51);

  const ny = await call(data, "get_training_requirements", { state: "ny" });
  assert.equal(ny.out.state, "NY");
  assert.ok(ny.out.roles.length > 0);
  const nyPc = await call(data, "get_training_requirements", { state: "NY", role: "post_construction_inspector" });
  assert.ok(nyPc.out.roles.every((r: { role: string }) => r.role === "post_construction_inspector"));
});

test("model manual: contents, clause and search", async () => {
  const { sections } = parseModelManual(FILES["/data/model-manual.md"]);
  assert.ok(sections.length > 10);
  assert.ok(sections.some((s) => s.provisions.some((p) => p.id === "3.1")));

  const { data } = atlas();
  const toc = await call(data, "search_model_manual");
  assert.ok(toc.out.contents.length > 10);
  assert.ok(toc.out.status);
  const c = await call(data, "search_model_manual", { clause: "3.1" });
  assert.equal(c.out.results[0].clause, "3.1");
  assert.match(c.out.results[0].text, /^\*\*3\.1 /);
  const q = await call(data, "search_model_manual", { query: "drawdown" });
  assert.ok(q.out.total_matches > 0);
  assert.equal(q.out.note, undefined);
  // No provision has every word: fall back to provisions with the most of them.
  const partial = await call(data, "search_model_manual", { query: "drawdown zzzunmatched" });
  assert.equal(partial.out.total_matches, q.out.total_matches);
  assert.match(partial.out.note, /ranked/);
});

test("tool calls are reported with names only", async () => {
  const { data } = atlas();
  const log: { tool: string; args: string[]; ok: boolean }[] = [];
  const send = (params: unknown) =>
    handleMcpHttp(
      new Request("https://www.stormwateratlas.com/mcp", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params }),
      }),
      data,
      (e) => log.push(e)
    );
  await send({ name: "search_jurisdictions", arguments: { query: "austin", state: "TX" } });
  await send({ name: "search_requirements", arguments: { state: "Texas" } });
  await send({ name: "no_such_tool" });
  assert.deepEqual(log, [
    { tool: "search_jurisdictions", args: ["query", "state"], ok: true },
    { tool: "search_requirements", args: ["state"], ok: false },
    { tool: "unknown", args: [], ok: false },
  ]);
});

test("data files are read once and cached", async () => {
  const { data, reads } = atlas();
  await call(data, "search_jurisdictions", { query: "austin" });
  await call(data, "search_jurisdictions", { query: "virginia" });
  assert.equal(reads(), 1);
});
