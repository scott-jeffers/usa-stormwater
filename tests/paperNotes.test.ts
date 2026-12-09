import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { handlePaperNotes, nameKey, notesCsv, type NotesStore, type PaperNote } from "../lib/paperNotes/core";

const KEY = "owner-test-key";
const OTHER = "second-test-key";
const sha = (k: string) => createHash("sha256").update(k).digest("hex");
const REVIEWERS = { [sha(KEY)]: { id: "scott", name: "Scott" }, [sha(OTHER)]: { id: "reviewer2", name: "Reviewer 2" } };
const ORIGIN = "https://scott-jeffers.github.io";

function memStore(): NotesStore & { data: Map<string, PaperNote> } {
  const data = new Map<string, PaperNote>();
  return {
    data,
    get: async (k) => data.get(k) ?? null,
    set: async (k, v) => void data.set(k, structuredClone(v)),
    list: async (p) => [...data.keys()].filter((k) => !p || k.startsWith(p)),
  };
}

let clock = 0;
async function call(store: NotesStore, init: { method?: string; path?: string; body?: unknown; key?: string; origin?: string }) {
  const headers: Record<string, string> = { "content-type": "text/plain", origin: init.origin ?? ORIGIN };
  if (init.key) headers["x-review-key"] = init.key;
  const req = new Request(`https://www.stormwateratlas.com/api/paper-notes${init.path ?? ""}`, {
    method: init.method ?? "GET",
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const res = await handlePaperNotes(req, store, () => new Date(Date.UTC(2026, 11, 9, 8, 0, clock++)), REVIEWERS);
  const text = await res.text();
  return { res, body: res.headers.get("content-type")?.includes("json") && text ? JSON.parse(text) : text };
}

const reader = { id: "reader-aaaaaaaa", name: "Dionisi Daoularis" };
const note = { id: "note-11111111", kind: "comment", sec: "abstract", secName: "Abstract", block: 0, start: 0, quote: "Stormwater design", text: "Nice opening", created: "2026-12-09T07:59:00Z", updated: "2026-12-09T07:59:00Z" };

test("name keys ignore case, spacing and accents", () => {
  assert.equal(nameKey("  Dionisi  Daoularis "), "dionisi-daoularis");
  assert.equal(nameKey("DIONISI daoularis"), nameKey("Dionisi Daoularis"));
  assert.equal(nameKey("José"), "jose");
  assert.equal(nameKey("!!!"), "");
});

test("ping answers with CORS for the GitHub Pages origin only", async () => {
  const s = memStore();
  const ok = await call(s, { path: "?ping=1" });
  assert.equal(ok.res.status, 200);
  assert.equal(ok.res.headers.get("access-control-allow-origin"), ORIGIN);
  const other = await call(s, { path: "?ping=1", origin: "https://evil.example" });
  assert.equal(other.res.headers.get("access-control-allow-origin"), null);
  const pre = await call(s, { method: "OPTIONS" });
  assert.equal(pre.res.status, 204);
});

test("a saved note comes back by name, and edits keep the earlier versions", async () => {
  const s = memStore();
  assert.equal((await call(s, { method: "POST", body: { reader, note } })).res.status, 200);
  await call(s, { method: "POST", body: { reader, note: { ...note, text: "Nice opening, but shorter", updated: "2026-12-09T08:05:00Z" } } });
  await call(s, { method: "POST", body: { reader: { ...reader, id: "reader-phone-01" }, note: { ...note, deleted: true, text: "Nice opening, but shorter" } } });
  const stored = s.data.get("dionisi-daoularis/note-11111111")!;
  assert.equal(stored.history.length, 2);
  assert.equal(stored.history[0]!.text, "Nice opening");
  assert.equal(stored.deleted, true);
  assert.deepEqual(stored.reader_ids, ["reader-aaaaaaaa", "reader-phone-01"]);
  const back = await call(s, { path: "?name=dionisi%20DAOULARIS" });
  assert.equal(back.body.notes.length, 1);
  assert.equal(back.body.notes[0].history, undefined);
});

test("resending the same note does not grow the history", async () => {
  const s = memStore();
  await call(s, { method: "POST", body: { reader, note } });
  await call(s, { method: "POST", body: { reader, note } });
  assert.equal(s.data.get("dionisi-daoularis/note-11111111")!.history.length, 0);
});

test("bad input is refused", async () => {
  const s = memStore();
  assert.equal((await call(s, { method: "POST", body: { reader: { ...reader, name: " " }, note } })).res.status, 400);
  assert.equal((await call(s, { method: "POST", body: { reader, note: { ...note, id: "../x" } } })).res.status, 400);
  assert.equal((await call(s, { method: "POST", body: { reader, note: { ...note, text: "" } } })).res.status, 400);
  assert.equal(s.data.size, 0);
});

test("only the author can list every note", async () => {
  const s = memStore();
  await call(s, { method: "POST", body: { reader, note } });
  await call(s, { method: "POST", body: { reader: { id: "reader-bbbbbbbb", name: "Pat Lee" }, note: { ...note, id: "note-22222222", kind: "edit", suggestion: "Design rules", text: "" } } });
  assert.equal((await call(s, { path: "?all=1" })).res.status, 401);
  assert.equal((await call(s, { path: "?all=1", key: OTHER })).res.status, 401);
  const all = await call(s, { path: "?all=1", key: KEY });
  assert.equal(all.body.notes.length, 2);
  const csv = await call(s, { path: `?all=1&format=csv&key=${KEY}` });
  assert.match(csv.body, /^name,section,kind/);
  assert.match(csv.body, /Pat Lee,Abstract,edit/);
});

test("CSV escapes quotes and commas", () => {
  const csv = notesCsv([{ ...(note as unknown as PaperNote), name: "A, B", text: 'say "hi"', suggestion: "", deleted: false, history: [], reader_ids: [], page: "", saved_at: "" }]);
  assert.match(csv, /"A, B"/);
  assert.match(csv, /"say ""hi"""/);
});
