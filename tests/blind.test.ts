import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { BLIND, blindAgreement, cohensKappa, type BlindAnswer } from "../lib/review/blind";
import { blindKey, handleBlind, TRUTH, type BlindStore } from "../lib/review/blind-server";
import { handleReview, SAMPLE, type Answer, type ReviewStore } from "../lib/review/core";
import { allocate } from "../scripts/qa/draw-blind-sample";

const KEY = "test-key-for-review";
const KEY2 = "second-test-key";
const sha = (k: string) => createHash("sha256").update(k).digest("hex");
const TEST_REVIEWERS = { [sha(KEY)]: { id: "scott", name: "Scott" }, [sha(KEY2)]: { id: "reviewer2", name: "Reviewer 2" } };

function memStore() {
  const data = new Map<string, unknown>();
  const store = {
    data,
    get: async (k: string) => (data.get(k) as never) ?? null,
    set: async (k: string, v: unknown) => void data.set(k, v),
    list: async (prefix = "") => [...data.keys()].filter((k) => k.startsWith(prefix)),
  };
  return store as typeof store & BlindStore & ReviewStore;
}

async function call(store: BlindStore, init: { method?: string; key?: string | null; body?: unknown }) {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (init.key !== null) headers["x-review-key"] = init.key ?? KEY;
  const req = new Request("https://www.stormwateratlas.com/api/review?set=blind", { method: init.method ?? "GET", headers, body: init.body === undefined ? undefined : JSON.stringify(init.body) });
  const res = await handleBlind(req, store, () => new Date("2026-12-10T12:00:00Z"), TEST_REVIEWERS);
  return { status: res.status, body: res.status === 405 ? null : await res.json() };
}

test("blind sample: 20 new items, stratified, none from the 100-value sample", () => {
  assert.equal(BLIND.items.length, 20);
  assert.equal(new Set(BLIND.items.map((i) => i.id)).size, 20);
  const old = new Set(SAMPLE.items.map((i) => `${i.slug}|${i.param}`));
  for (const i of BLIND.items) {
    assert.ok(!old.has(`${i.slug}|${i.param}`), `${i.id} is in the 100-value sample`);
    assert.match(i.pdf_url, /^https?:\/\//);
    assert.ok(TRUTH[i.id], `${i.id} has no extracted value`);
  }
  assert.equal(Object.keys(TRUTH).length, 20);
  // Proportional to the 436 analyzed values (largest remainder).
  const quota = allocate({ d: 98, s: 88, w: 59, e: 58, i: 48, m: 46, p: 39 }, 20);
  assert.deepEqual(quota, { d: 4, s: 4, w: 3, e: 3, i: 2, m: 2, p: 2 });
});

test("the page never sees the extracted values", () => {
  const sample = readFileSync("lib/review/blind-sample.json", "utf-8");
  for (const [id, t] of Object.entries(TRUTH)) assert.ok(!sample.includes(t.quote), `${id} quote is in the page's sample file`);
  for (const f of ["components/BlindReview.tsx", "components/HumanReview.tsx", "lib/review/blind.ts", "lib/review/core.ts"]) {
    const src = readFileSync(f, "utf-8");
    assert.ok(!/from\s+["'][^"']*(blind-answers|blind-server)/.test(src), `${f} imports the extracted values`);
  }
});

test("blind answers lock, reveal the value only after submission, and need a key", async () => {
  const store = memStore();
  assert.equal((await call(store, { key: null })).status, 401);
  const id = BLIND.items[0]!.id;

  const before = await call(store, {});
  assert.equal(before.status, 200);
  assert.deepEqual(before.body.reveals, {});
  assert.equal(before.body.truth, undefined);

  // Verdict before blind answer is refused.
  assert.equal((await call(store, { method: "POST", body: { step: "verdict", id, verdict: "correct" } })).status, 409);
  // Bad input.
  for (const body of [
    { step: "blind", id: "B99", value: "1", kind: "min" },
    { step: "blind", id, value: "abc", kind: "min" },
    { step: "blind", id, value: "24", kind: "sometimes" },
    { step: "nope", id },
  ])
    assert.equal((await call(store, { method: "POST", body })).status, 400, JSON.stringify(body));
  assert.equal(store.data.size, 0);

  const sub = await call(store, { method: "POST", body: { step: "blind", id, value: "24", kind: "max", where: "p. 5", seconds: 40 } });
  assert.equal(sub.status, 200);
  assert.deepEqual(sub.body.reveal, TRUTH[id]);
  assert.ok(store.data.has(blindKey("scott", id)));

  // Locked: a second blind submission is refused and leaves the first intact.
  assert.equal((await call(store, { method: "POST", body: { step: "blind", id, value: "48", kind: "max" } })).status, 409);
  assert.equal((store.data.get(blindKey("scott", id)) as BlindAnswer).value, "24");

  const v = await call(store, { method: "POST", body: { step: "verdict", id, verdict: "partly", notes: "scope", seconds: 10 } });
  assert.equal(v.body.answer.verdict, "partly");
  assert.equal(v.body.answer.value, "24");

  // Not found needs no value.
  const nf = await call(store, { method: "POST", key: KEY2, body: { step: "blind", id, found: false } });
  assert.equal(nf.status, 200);
  assert.equal(nf.body.answer.found, false);

  // The other reviewer's answers stay hidden until both finish.
  const mid = await call(store, {});
  assert.equal(mid.body.mine.length, 1);
  assert.equal(mid.body.progress.reviewer2, 1);
  assert.equal(mid.body.unlocked, false);
  assert.equal(mid.body.answers, undefined);
  assert.deepEqual(Object.keys(mid.body.reveals), [id]);
});

test("stats unlock once both reviewers finish", async () => {
  const store = memStore();
  for (const i of BLIND.items) {
    await call(store, { method: "POST", body: { step: "blind", id: i.id, value: TRUTH[i.id]!.value, kind: "max" } });
    await call(store, { method: "POST", key: KEY2, body: { step: "blind", id: i.id, value: TRUTH[i.id]!.value, kind: "max" } });
  }
  const done = await call(store, { key: KEY2 });
  assert.equal(done.body.unlocked, true);
  assert.equal(done.body.answers.length, 40);
  assert.equal(done.body.stats.pairs[0].value_agree, 20);
  assert.equal(done.body.stats.raters[0].match, 20);
});

test("blind answers do not show up in the 100-value check", async () => {
  const store = memStore();
  await call(store, { method: "POST", body: { step: "blind", id: BLIND.items[0]!.id, value: "1", kind: "min" } });
  const req = new Request("https://www.stormwateratlas.com/api/review", { headers: { "x-review-key": KEY } });
  const res = await handleReview(req, store, () => new Date(), TEST_REVIEWERS);
  assert.deepEqual(((await res.json()) as { answers: Answer[] }).answers, []);
});

test("Cohen's kappa and agreement", () => {
  // Classic example: 50 items, po = 0.7, pe = 0.5 -> kappa 0.4.
  const pairs: ["y" | "n", "y" | "n"][] = [
    ...Array(20).fill(["y", "y"]),
    ...Array(5).fill(["y", "n"]),
    ...Array(10).fill(["n", "y"]),
    ...Array(15).fill(["n", "n"]),
  ];
  assert.ok(Math.abs(cohensKappa(pairs)! - 0.4) < 1e-9);
  assert.equal(cohensKappa([["a", "a"], ["a", "a"]]), null);
  assert.equal(cohensKappa([]), null);

  const items = [
    { id: "X1", param: "p" },
    { id: "X2", param: "p" },
    { id: "X3", param: "p" },
  ];
  const truth = Object.fromEntries(items.map((i) => [i.id, { value: "24", qualifier: "max", basis: "", quote: "", page_or_section: "", atlas_url: "" }]));
  const a = (reviewer: string, id: string, value: string, found = true, verdict?: BlindAnswer["verdict"]): BlindAnswer => ({ id, reviewer, found, value, kind: found ? "max" : "", where: "", notes: "", seconds: 0, submitted_at: "", verdict });
  const s = blindAgreement(
    [a("r1", "X1", "24", true, "correct"), a("r2", "X1", "24.0", true, "correct"), a("r1", "X2", "48", true, "wrong"), a("r2", "X2", "24", true, "correct"), a("r1", "X3", "", false), a("r2", "X3", "", false)],
    truth,
    ["r1", "r2"],
    items,
  );
  assert.equal(s.raters[0]!.match, 1);
  assert.equal(s.raters[0]!.differs, 1);
  assert.equal(s.raters[0]!.not_found, 1);
  assert.equal(s.raters[0]!.kind_match, 1);
  assert.equal(s.pairs[0]!.value_agree, 2);
  assert.equal(s.pairs[0]!.outcome_agree, 2);
  assert.equal(s.pairs[0]!.verdict_items, 2);
  assert.equal(s.pairs[0]!.verdict_agree, 1);
});
