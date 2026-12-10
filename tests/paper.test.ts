import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { handlePaperApi, keyFrom, notesCsv, PAPER_READERS, roleForKey, type Note, type NoteStore } from "../lib/paper/core";

const OWNER_KEY = "owner-test-key";
const READER_KEY = "reader-test-key";
const OTHER_REVIEWER_KEY = "reviewer2-test-key";
const sha = (k: string) => createHash("sha256").update(k).digest("hex");
const READERS = { [sha(READER_KEY)]: { id: "reader", name: "Reader" } };
const REVIEWERS = { [sha(OWNER_KEY)]: { id: "scott", name: "Scott" }, [sha(OTHER_REVIEWER_KEY)]: { id: "reviewer2", name: "Reviewer 2" } };

function memStore(): NoteStore & { data: Map<string, Note> } {
  const data = new Map<string, Note>();
  return { data, get: async (k) => data.get(k) ?? null, set: async (k, v) => void data.set(k, v), list: async () => [...data.keys()] };
}

async function call(store: NoteStore, init: { method?: string; key?: string | null; cookie?: string; body?: unknown; origin?: string; query?: string }, now = new Date("2026-12-10T05:00:00Z")) {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (init.cookie) headers.cookie = init.cookie;
  else if (init.key !== null) headers["x-paper-key"] = init.key ?? READER_KEY;
  if (init.origin) headers.origin = init.origin;
  const req = new Request("https://www.stormwateratlas.com/api/paper" + (init.query ?? ""), {
    method: init.method ?? "GET",
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const res = await handlePaperApi(req, store, () => now, READERS, REVIEWERS);
  const text = res.status === 405 ? "" : await res.text();
  return { status: res.status, type: res.headers.get("content-type") ?? "", body: text.startsWith("{") ? JSON.parse(text) : text };
}

const reader = { id: "reader-aaaa-1111", name: "Pat Reader" };
const note = (over: Record<string, unknown> = {}) => ({
  id: "note-0000-0001",
  kind: "comment",
  sec: "abstract",
  secName: "Abstract",
  block: 0,
  start: 4,
  quote: "Stormwater design requirements",
  text: "Nice opening.",
  suggestion: "",
  created: "2026-12-10T04:59:00Z",
  updated: "2026-12-10T04:59:00Z",
  page: "abc1234",
  ...over,
});

test("the real reader hash is SHA-256", () => {
  for (const h of Object.keys(PAPER_READERS)) assert.match(h, /^[0-9a-f]{64}$/);
});

test("roles: owner is Scott's review key, other review keys are not owners", async () => {
  assert.equal(await roleForKey(OWNER_KEY, READERS, REVIEWERS), "owner");
  assert.equal(await roleForKey(READER_KEY, READERS, REVIEWERS), "reader");
  assert.equal(await roleForKey(OTHER_REVIEWER_KEY, READERS, REVIEWERS), null);
  assert.equal(await roleForKey("nope", READERS, REVIEWERS), null);
  assert.equal(await roleForKey(null, READERS, REVIEWERS), null);
});

test("the key comes from the header or the cookie", () => {
  assert.equal(keyFrom(new Request("https://x/", { headers: { "x-paper-key": "a" } })), "a");
  assert.equal(keyFrom(new Request("https://x/", { headers: { cookie: "theme=dark; paper_key=b%3Dc" } })), "b=c");
  assert.equal(keyFrom(new Request("https://x/")), null);
});

test("requests without a key are refused and nothing is saved", async () => {
  const store = memStore();
  assert.equal((await call(store, { key: null })).status, 401);
  assert.equal((await call(store, { method: "POST", key: "nope", body: { reader, note: note() } })).status, 401);
  assert.equal(store.data.size, 0);
});

test("readers save notes but can't read anyone's; the owner reads all", async () => {
  const store = memStore();
  const saved = await call(store, { method: "POST", body: { reader, note: note() } });
  assert.equal(saved.status, 200);
  assert.equal(saved.body.note.name, "Pat Reader");
  assert.equal(saved.body.note.saves, 1);

  const asReader = await call(store, {});
  assert.deepEqual(asReader.body, { ok: true, role: "reader" });

  const asOwner = await call(store, { cookie: `paper_key=${OWNER_KEY}` });
  assert.equal(asOwner.body.role, "owner");
  assert.equal(asOwner.body.notes.length, 1);
  assert.equal(asOwner.body.notes[0].text, "Nice opening.");
});

test("edits and deletes keep history; another reader can't overwrite a note", async () => {
  const store = memStore();
  await call(store, { method: "POST", body: { reader, note: note() } });
  await call(store, { method: "POST", body: { reader, note: note({ text: "Changed my mind." }) } }, new Date("2026-12-10T06:00:00Z"));
  const del = await call(store, { method: "POST", body: { reader, note: note({ deleted: true }) } }, new Date("2026-12-10T07:00:00Z"));
  assert.equal(del.body.note.deleted, true);
  assert.equal(del.body.note.saves, 3);
  assert.equal(del.body.note.first_saved_at, "2026-12-10T05:00:00.000Z");
  assert.deepEqual(del.body.note.history.map((h: { text: string }) => h.text), ["Nice opening.", "Changed my mind."]);

  const other = await call(store, { method: "POST", body: { reader: { id: "reader-bbbb-2222", name: "Mallory" }, note: note({ text: "mine now" }) } });
  assert.equal(other.status, 400);
  assert.equal(store.data.get("note-0000-0001")?.name, "Pat Reader");
});

test("bad notes and cross-site posts are refused", async () => {
  const store = memStore();
  assert.equal((await call(store, { method: "POST", body: { reader: { ...reader, name: " " }, note: note() } })).status, 400);
  assert.equal((await call(store, { method: "POST", body: { reader, note: note({ id: "../x" }) } })).status, 400);
  assert.equal((await call(store, { method: "POST", body: { reader, note: note({ text: "", suggestion: "" }) } })).status, 400);
  assert.equal((await call(store, { method: "POST", origin: "https://evil.example", body: { reader, note: note() } })).status, 403);
  assert.equal((await call(store, { method: "POST", origin: "https://www.stormwateratlas.com", body: { reader, note: note() } })).status, 200);
  assert.equal((await call(store, { method: "DELETE" })).status, 405);
});

test("long text is cut and the owner can download a CSV", async () => {
  const store = memStore();
  await call(store, { method: "POST", body: { reader, note: note({ text: "=SUM(A1)" + "x".repeat(6000), quote: 'He said "hi", then left' }) } });
  assert.equal(store.data.get("note-0000-0001")?.text.length, 5000);
  const csv = await call(store, { key: OWNER_KEY, query: "?format=csv" });
  assert.match(csv.type, /text\/csv/);
  const lines = String(csv.body).trim().split("\n");
  assert.equal(lines.length, 2);
  assert.ok(lines[1].includes(`"He said ""hi"", then left"`));
  assert.ok(lines[1].includes("'=SUM(A1)"));
  // Readers don't get the CSV.
  assert.deepEqual((await call(store, { query: "?format=csv" })).body, { ok: true, role: "reader" });
  assert.equal(notesCsv([]).trim().split("\n").length, 1);
});

test("every Worker route is listed in run_worker_first", async () => {
  const { readFileSync } = await import("node:fs");
  const cfg = readFileSync("wrangler.jsonc", "utf8");
  const list = JSON.parse(cfg.match(/"run_worker_first":\s*(\[[^\]]*\])/)![1]) as string[];
  const covered = (path: string) => list.some((p) => (p.endsWith("/*") ? path.startsWith(p.slice(0, -1)) : path === p));
  for (const path of ["/mcp", "/mcp/", "/api/review", "/api/paper", "/paper", "/paper/", "/paper/paper.pdf"]) {
    assert.ok(covered(path), `${path} is not in run_worker_first`);
  }
});
