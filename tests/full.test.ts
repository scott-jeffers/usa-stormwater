import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { FULL, FULL_IDS, fullStats, kappaCi, wilson, type FullAnswer, type FullMeta } from "../lib/review/full";
import { FULL_TRUTH, fullKey, handleFull, type FullStore } from "../lib/review/full-server";
import { sampleSize } from "../scripts/qa/draw-full-sample";

const KEY = "test-key-for-review";
const KEY2 = "second-test-key";
const sha = (k: string) => createHash("sha256").update(k).digest("hex");
const TEST_REVIEWERS = {
  [sha(KEY)]: { id: "scott", name: "Scott" },
  [sha(KEY2)]: { id: "reviewer2", name: "Reviewer 2" },
};

function memStore() {
  const data = new Map<string, { value: FullAnswer; metadata: FullMeta }>();
  const store: FullStore & { data: typeof data } = {
    data,
    get: async (k) => data.get(k)?.value ?? null,
    set: async (k, value, metadata) => void data.set(k, { value, metadata }),
    listMeta: async (prefix) => [...data.entries()].filter(([k]) => k.startsWith(prefix)).map(([name, v]) => ({ name, metadata: v.metadata })),
  };
  return store;
}

async function call(
  store: FullStore,
  init: {
    method?: string;
    key?: string | null;
    body?: unknown;
    query?: string;
  },
  blind = true,
) {
  const headers: Record<string, string> = {
    "content-type": "application/json",
  };
  if (init.key !== null) headers["x-review-key"] = init.key ?? KEY;
  const req = new Request(`https://www.stormwateratlas.com/api/review?set=full${init.query ?? ""}`, {
    method: init.method ?? "GET",
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const res = await handleFull(req, store, () => new Date("2026-12-18T12:00:00Z"), TEST_REVIEWERS, blind);
  const ct = res.headers.get("content-type") ?? "";
  return {
    status: res.status,
    body: res.status === 405 ? null : ct.includes("csv") ? await res.text() : await res.json(),
  };
}

test("sample size follows the recorded formula: 353 of 4,299", () => {
  assert.equal(sampleSize(4299).n, 353);
  assert.equal(Math.round(sampleSize(4299).n0 * 100) / 100, 384.16);
  assert.equal(FULL.design.n, sampleSize(FULL.design.N).n);
  assert.equal(FULL.items.length, FULL.design.n);
  assert.equal(new Set(FULL.items.map((i) => i.id)).size, FULL.items.length);
  assert.deepEqual(Object.keys(FULL_TRUTH).sort(), FULL.items.map((i) => i.id).sort());
});

test("the page never sees the Atlas values", () => {
  const sample = readFileSync("lib/review/full-sample.json", "utf-8");
  for (const i of FULL.items) assert.ok(!("value" in i) && !("quote" in i) && !("ai_review" in i), `${i.id} leaks the value`);
  let leaked = 0;
  for (const t of Object.values(FULL_TRUTH)) if (t.quote.length > 30 && sample.includes(t.quote)) leaked++;
  assert.equal(leaked, 0);
  for (const f of ["components/FullReview.tsx", "components/HumanReview.tsx", "lib/review/full.ts", "lib/review/core.ts"]) {
    assert.ok(!/from\s+["'][^"']*(full-answers|full-server)/.test(readFileSync(f, "utf-8")), `${f} imports the Atlas values`);
  }
});

test("blind readings lock, reveal only after submission, and need a key", async () => {
  const store = memStore();
  const id = FULL.items[0]!.id;
  assert.equal((await call(store, { key: null })).status, 401);
  assert.equal((await call(store, { key: "wrong" })).status, 401);

  const one = await call(store, { query: `&id=${id}` });
  assert.equal(one.body.reveal, null);
  const list = await call(store, {});
  assert.equal(list.body.reveals, undefined);
  assert.equal(list.body.total, FULL.items.length);

  assert.equal(
    (
      await call(store, {
        method: "POST",
        body: { step: "verdict", id, verdict: "correct" },
      })
    ).status,
    409,
  );
  assert.equal(
    (
      await call(store, {
        method: "POST",
        body: { step: "blind", id, found: true, reading: "" },
      })
    ).status,
    400,
  );

  const sub = await call(store, {
    method: "POST",
    body: {
      step: "blind",
      id,
      found: true,
      reading: "2; 10; 100",
      where: "p. 5",
      seconds: 30,
    },
  });
  assert.equal(sub.status, 200);
  assert.equal(sub.body.reveal.value, FULL_TRUTH[id]!.value);
  assert.equal(
    (
      await call(store, {
        method: "POST",
        body: { step: "blind", id, found: false },
      })
    ).status,
    409,
  );

  const v = await call(store, {
    method: "POST",
    body: {
      step: "verdict",
      id,
      verdict: "partly",
      actual: "2; 10; 25; 100",
      notes: "missed 25",
      seconds: 20,
    },
  });
  assert.equal(v.status, 200);
  assert.equal(v.body.answer.reading, "2; 10; 100");
  assert.equal(v.body.answer.blind_seconds, 30);
  assert.deepEqual(store.data.get(fullKey("scott", id))!.metadata, {
    v: "partly",
    b: 1,
  });

  // The other reviewer cannot see Scott's reading for the item, and has their own blind step.
  const other = await call(store, { key: KEY2, query: `&id=${id}` });
  assert.equal(other.body.answer, null);
  assert.equal(other.body.reveal, null);

  const after = await call(store, {});
  assert.equal(after.body.stats.judged, 1);
  assert.equal(after.body.stats.counts.partly, 1);
  assert.deepEqual(after.body.status[id], { scott: { v: "partly", b: 1 } });

  const csv = await call(store, { query: "&format=csv" });
  assert.match(csv.body as string, /missed 25/);
  assert.equal((csv.body as string).trim().split("\n").length, FULL.items.length + 1);
});

test("not-blind mode gives verdicts directly", async () => {
  const store = memStore();
  const id = FULL.items[1]!.id;
  assert.equal((await call(store, { method: "POST", body: { step: "blind", id, reading: "x" } }, false)).status, 400);
  assert.equal((await call(store, { method: "POST", body: { step: "verdict", id, verdict: "correct" } }, false)).status, 200);
  assert.ok((await call(store, {}, false)).body.reveals[id]);
});

test("stats: first reviewer's verdict per item, Wilson interval with FPC", () => {
  const meta = [
    { reviewer: "scott", id: "F001", m: { v: "correct" as const } },
    { reviewer: "reviewer2", id: "F001", m: { v: "wrong" as const } },
    { reviewer: "reviewer2", id: "F002", m: { v: "correct" as const } },
    { reviewer: "scott", id: "F003", m: { b: 1 as const } },
  ];
  const s = fullStats(meta, ["scott", "reviewer2"]);
  assert.equal(s.judged, 2);
  assert.equal(s.counts.correct, 2);
  assert.equal(s.counts.wrong, 0);
  assert.equal(s.double, 1);
  assert.equal(s.double_agree, 0);
  // At p = 0.5 and the full sample, the half-width is about 5 points.
  const w = wilson(176, 353, 4299)!;
  assert.ok(Math.abs((w.hi - w.lo) / 2 - 0.05) < 0.002, `half-width ${(w.hi - w.lo) / 2}`);
});

test("second-reader overlap: 50 recorded items, others' verdicts hidden, agreement unlocks when all are paired", async () => {
  assert.equal(FULL.overlap.ids.length, 50);
  assert.equal(new Set(FULL.overlap.ids).size, 50);
  for (const id of FULL.overlap.ids) assert.ok(FULL_IDS.has(id));

  const store = memStore();
  const ids = FULL.overlap.ids;
  const answer = async (key: string, id: string, verdict: string, reading = "1") => {
    assert.equal((await call(store, { key, method: "POST", body: { step: "blind", id, found: true, reading } })).status, 200);
    assert.equal((await call(store, { key, method: "POST", body: { step: "verdict", id, verdict } })).status, 200);
  };
  for (const id of ids) await answer(KEY, id, "correct");
  // Reviewer 2 sees that Scott is done, but not his verdict.
  const seen = await call(store, { key: KEY2 });
  assert.deepEqual(seen.body.status[ids[0]!], { scott: { d: 1 } });
  assert.equal(seen.body.agreement, undefined);
  assert.equal(seen.body.overlap.paired, 0);

  for (const [k, id] of ids.entries()) await answer(KEY2, id, k === 0 ? "wrong" : "correct", k === 1 ? "2" : "1");
  const done = await call(store, { key: KEY2 });
  assert.equal(done.body.overlap.unlocked, true);
  const ag = done.body.agreement;
  assert.equal(ag.paired, 50);
  assert.equal(ag.verdict.agree, 49);
  assert.deepEqual(
    ag.disagreements.map((d: { id: string }) => d.id),
    [ids[0], ...(FULL.items.find((i) => i.id === ids[1])!.type === "number" ? [ids[1]] : [])],
  );
  const csv = (await call(store, { query: "&format=csv" })).body as string;
  assert.ok(csv.split("\n").some((l) => l.startsWith(`${ids[0]},`) && l.includes(",yes,yes,")));
});

test("kappa with interval", () => {
  const pairs: ["y" | "n", "y" | "n"][] = [...Array(40).fill(["y", "y"]), ...Array(5).fill(["n", "n"]), ...Array(3).fill(["y", "n"]), ...Array(2).fill(["n", "y"])];
  const k = kappaCi(pairs);
  // po = 0.9, pe = 0.86*0.84 + 0.14*0.16 = 0.7448, kappa = 0.608
  assert.ok(Math.abs(k.kappa! - 0.6082) < 0.001);
  assert.ok(k.lo! < k.kappa! && k.hi! > k.kappa!);
});
