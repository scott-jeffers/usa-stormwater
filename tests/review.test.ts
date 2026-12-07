import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { answersCsv, handleReview, keyIsValid, KEY_SHA256, SAMPLE, type Answer, type ReviewStore } from "../lib/review/core";

const KEY = "test-key-for-review";
const HASH = createHash("sha256").update(KEY).digest("hex");

function memStore(): ReviewStore & { data: Map<string, Answer> } {
  const data = new Map<string, Answer>();
  return {
    data,
    get: async (k) => data.get(k) ?? null,
    set: async (k, v) => void data.set(k, v),
    list: async () => [...data.keys()],
  };
}

// handleReview checks the real key hash; point it at the test key for these tests.
async function call(store: ReviewStore, init: { method?: string; key?: string | null; body?: unknown }, now = new Date("2026-12-07T17:00:00Z")) {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (init.key !== null) headers["x-review-key"] = init.key ?? KEY;
  const req = new Request("https://www.stormwateratlas.com/api/review", {
    method: init.method ?? "GET",
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const res = await handleReview(req, store, () => now, HASH);
  return { status: res.status, body: res.status === 405 ? null : await res.json() };
}

test("sample is 100 blinded items with unique ids", () => {
  assert.equal(SAMPLE.items.length, 100);
  assert.equal(new Set(SAMPLE.items.map((i) => i.id)).size, 100);
  for (const i of SAMPLE.items) {
    assert.ok(!("ai_review" in i) && !("quote_check" in i), `${i.id} leaks the AI verdict`);
    assert.match(i.pdf_url, /^https?:\/\//);
  }
});

test("the real key hash is a SHA-256 and rejects wrong keys", async () => {
  assert.match(KEY_SHA256, /^[0-9a-f]{64}$/);
  assert.equal(await keyIsValid("wrong"), false);
  assert.equal(await keyIsValid(null), false);
  assert.equal(await keyIsValid(KEY, HASH), true);
});

test("requests without the key are refused", async () => {
  const store = memStore();
  assert.equal((await call(store, { key: null })).status, 401);
  assert.equal((await call(store, { key: "nope" })).status, 401);
  assert.equal((await call(store, { method: "POST", key: "nope", body: { id: "S001", verdict: "correct" } })).status, 401);
  assert.equal(store.data.size, 0);
});

test("saving, re-saving and reading answers", async () => {
  const store = memStore();
  const first = await call(store, { method: "POST", body: { id: "S001", verdict: "partly", actual: "24 h maximum", notes: "applies to ponds", seconds: 95 } });
  assert.equal(first.status, 200);
  assert.equal(first.body.answer.verdict, "partly");
  assert.equal(first.body.answer.seconds, 95);
  assert.equal(first.body.answer.saves, 1);

  const later = new Date("2026-12-07T18:00:00Z");
  const second = await call(store, { method: "POST", body: { id: "S001", verdict: "correct", seconds: 30 } }, later);
  assert.equal(second.body.answer.verdict, "correct");
  assert.equal(second.body.answer.seconds, 125);
  assert.equal(second.body.answer.saves, 2);
  assert.equal(second.body.answer.first_saved_at, "2026-12-07T17:00:00.000Z");
  assert.equal(second.body.answer.saved_at, "2026-12-07T18:00:00.000Z");

  const all = await call(store, {});
  assert.equal(all.status, 200);
  assert.equal(all.body.total, 100);
  assert.equal(all.body.answers.length, 1);
});

test("bad input is refused and nothing is stored", async () => {
  const store = memStore();
  for (const body of [
    { id: "S999", verdict: "correct" },
    { id: "S001", verdict: "maybe" },
    { id: "S001", verdict: "wrong", seconds: -5 },
    { id: "S001", verdict: "wrong", notes: "x".repeat(2001) },
    { id: "S001", verdict: "wrong", actual: 42 },
  ]) {
    assert.equal((await call(store, { method: "POST", body })).status, 400, JSON.stringify(body).slice(0, 60));
  }
  assert.equal(store.data.size, 0);
  assert.equal((await call(store, { method: "DELETE" })).status, 405);
});

test("CSV export has every sample row and the saved verdicts", () => {
  const csv = answersCsv([{ id: "S002", verdict: "wrong", actual: 'says "12 in"', notes: "", seconds: 60, first_saved_at: "", saved_at: "2026-12-07T17:00:00Z", saves: 1 }]);
  const lines = csv.trim().split("\n");
  assert.equal(lines.length, 101);
  const s2 = lines.find((l) => l.startsWith("S002,"))!;
  assert.match(s2, /,wrong,"says ""12 in""",/);
});
