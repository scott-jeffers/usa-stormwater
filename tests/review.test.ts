import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { answersCsv, handleReview, REVIEWERS, reviewerForKey, SAMPLE, SAMPLE2, type Answer, type ReviewStore } from "../lib/review/core";

const KEY = "test-key-for-review";
const KEY2 = "second-test-key";
const sha = (k: string) => createHash("sha256").update(k).digest("hex");
const TEST_REVIEWERS = { [sha(KEY)]: { id: "scott", name: "Scott" }, [sha(KEY2)]: { id: "reviewer2", name: "Reviewer 2" } };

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
  const res = await handleReview(req, store, () => now, TEST_REVIEWERS);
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

test("second sample is 100 new items that do not repeat the first", () => {
  assert.equal(SAMPLE2.items.length, 100);
  assert.equal(new Set(SAMPLE2.items.map((i) => i.id)).size, 100);
  const firstIds = new Set(SAMPLE.items.map((i) => i.id));
  const firstKeys = new Set(SAMPLE.items.map((i) => `${i.slug}|${i.param}`));
  for (const i of SAMPLE2.items) {
    assert.ok(!firstIds.has(i.id), `${i.id} clashes with a first-check id`);
    assert.ok(!firstKeys.has(`${i.slug}|${i.param}`), `${i.slug} ${i.param} was already in the first check`);
    assert.ok(!("ai_review" in i) && !("quote_check" in i), `${i.id} leaks the AI verdict`);
    assert.match(i.pdf_url, /^https?:\/\//);
  }
});

test("real reviewer hashes are SHA-256 and wrong keys match no one", async () => {
  assert.ok(Object.keys(REVIEWERS).length >= 2);
  for (const h of Object.keys(REVIEWERS)) assert.match(h, /^[0-9a-f]{64}$/);
  assert.equal(new Set(Object.values(REVIEWERS).map((r) => r.id)).size, Object.keys(REVIEWERS).length);
  assert.equal(await reviewerForKey("wrong"), null);
  assert.equal(await reviewerForKey(null), null);
  assert.equal((await reviewerForKey(KEY2, TEST_REVIEWERS))?.id, "reviewer2");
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
  const csv = answersCsv([{ id: "S002", reviewer: "scott", verdict: "wrong", actual: 'says "12 in"', notes: "", seconds: 60, first_saved_at: "", saved_at: "2026-12-07T17:00:00Z", saves: 1 }]);
  const lines = csv.trim().split("\n");
  assert.equal(lines.length, 101);
  const s2 = lines.find((l) => l.startsWith("S002,"))!;
  assert.match(s2, /,Scott,wrong,"says ""12 in""",/);
});

test("two reviewers keep separate answers, and old answers stay with the first reviewer", async () => {
  const store = memStore();
  // An answer saved before reviewers existed, under the plain id.
  store.data.set("S001", { id: "S001", verdict: "correct", actual: "", notes: "", seconds: 22, first_saved_at: "2026-12-08T02:01:00Z", saved_at: "2026-12-08T02:01:00Z", saves: 1 } as Answer);

  const before = await call(store, {});
  assert.equal(before.body.you.id, "scott");
  assert.deepEqual(before.body.answers.map((a: Answer) => [a.id, a.reviewer]), [["S001", "scott"]]);

  // The second reviewer answers the same item and a new one.
  await call(store, { method: "POST", key: KEY2, body: { id: "S001", verdict: "wrong", seconds: 10 } });
  await call(store, { method: "POST", key: KEY2, body: { id: "S004", verdict: "partly", seconds: 30 } });
  // The first reviewer re-saves the legacy item: time carries over, record moves to the new key.
  const resave = await call(store, { method: "POST", body: { id: "S001", verdict: "correct", seconds: 8 } });
  assert.equal(resave.body.answer.seconds, 30);
  assert.equal(resave.body.answer.saves, 2);
  assert.ok(store.data.has("scott/S001") && store.data.has("reviewer2/S001") && store.data.has("reviewer2/S004"));

  const all = await call(store, { key: KEY2 });
  assert.equal(all.body.you.name, "Reviewer 2");
  const got = all.body.answers.map((a: Answer) => `${a.id}:${a.reviewer}:${a.verdict}`);
  assert.deepEqual(got, ["S001:reviewer2:wrong", "S001:scott:correct", "S004:reviewer2:partly"]);

  const csv = answersCsv(all.body.answers, TEST_REVIEWERS);
  assert.equal(csv.trim().split("\n").length, 1 + 100 + 1, "one extra row where both reviewers answered S001");
});
