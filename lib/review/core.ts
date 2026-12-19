/**
 * Human review of the paper's sample: storage and HTTP handling.
 *
 * The reviewer opens a private page (/review/) with a key in the link. Each
 * verdict is saved as it is made, so the review can be done in several
 * sittings and the results read back for the paper. The key itself is never
 * stored here, only its SHA-256 hash.
 *
 * Served by worker/review.ts (Cloudflare Worker) at /api/review.
 */
import sample from "./sample.json";
import sample2 from "./sample2.json";

export type SampleItem = (typeof sample.items)[number];
/** First 100-value check, after the first AI pass (ids S001–S100). */
export const SAMPLE = sample;
/** Second 100-value check, after the December 2026 full review (ids R001–R100). */
export const SAMPLE2: { title: string; dataset: string; drawn: string; seed: number; analyzed: number; note: string; items: SampleItem[] } = sample2;
export const ITEM_IDS = new Set([...sample.items, ...sample2.items].map((i) => i.id));

export const VERDICTS = ["correct", "partly", "wrong", "not_found"] as const;
export type Verdict = (typeof VERDICTS)[number];

export const VERDICT_LABEL: Record<Verdict, string> = {
  correct: "Correct",
  partly: "Partly right",
  wrong: "Wrong",
  not_found: "Not found",
};

export type Answer = {
  id: string;
  /** Who gave this verdict (see REVIEWERS). */
  reviewer: string;
  verdict: Verdict;
  actual: string;
  notes: string;
  /** Seconds spent on this item, summed over every visit. */
  seconds: number;
  first_saved_at: string;
  saved_at: string;
  saves: number;
};

/**
 * Reviewers, by the SHA-256 of their key. Each key is given to one reviewer and
 * never committed. Answers are stored per reviewer, so two people can work at once.
 */
export const REVIEWERS: Record<string, { id: string; name: string }> = {
  "e967ab7b4fc102bd795fe8d761f1889176da4a4867ffba54a65c87759091cf83": { id: "scott", name: "Scott" },
  "1e716cbe470ca8f24b4d0087ceffaa10056e98e7c13726d3074c6ddff796aa9d": { id: "reviewer2", name: "Reviewer 2" },
};

/** Answers saved before reviewers were added (stored as plain "S001") belong to this reviewer. */
export const LEGACY_REVIEWER = "scott";

export function reviewerName(id: string, reviewers = REVIEWERS): string {
  return Object.values(reviewers).find((r) => r.id === id)?.name ?? id;
}

/** Minimal key-value store (Workers KV in production, a Map in tests). */
export interface ReviewStore {
  get(key: string): Promise<Answer | null>;
  set(key: string, value: Answer): Promise<void>;
  list(): Promise<string[]>;
}

const MAX_TEXT = 2000;
const MAX_SECONDS = 6 * 60 * 60;

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** The reviewer a key belongs to, or null. */
export async function reviewerForKey(key: string | null, reviewers = REVIEWERS): Promise<{ id: string; name: string } | null> {
  if (!key || key.length > 200) return null;
  const got = await sha256Hex(key);
  for (const [hash, reviewer] of Object.entries(reviewers)) {
    let diff = got.length ^ hash.length;
    for (let i = 0; i < hash.length; i++) diff |= got.charCodeAt(i) ^ hash.charCodeAt(i);
    if (diff === 0) return reviewer;
  }
  return null;
}

function text(v: unknown, field: string): string {
  if (v === undefined || v === null) return "";
  if (typeof v !== "string") throw new BadRequest(`'${field}' must be text`);
  if (v.length > MAX_TEXT) throw new BadRequest(`'${field}' is too long (max ${MAX_TEXT} characters)`);
  return v.trim();
}

class BadRequest extends Error {}

/** Validates a POST body and merges it into what is already stored for that item. */
export function mergeAnswer(body: unknown, previous: Answer | null, now: Date, reviewer: string): Answer {
  if (!body || typeof body !== "object") throw new BadRequest("Send a JSON object");
  const b = body as Record<string, unknown>;
  const id = typeof b.id === "string" ? b.id : "";
  if (!ITEM_IDS.has(id)) throw new BadRequest("Unknown sample id");
  const verdict = b.verdict as Verdict;
  if (!VERDICTS.includes(verdict)) throw new BadRequest(`'verdict' must be one of ${VERDICTS.join(", ")}`);
  const add = Number(b.seconds ?? 0);
  if (!Number.isFinite(add) || add < 0 || add > MAX_SECONDS) throw new BadRequest("'seconds' must be between 0 and 21600");
  const at = now.toISOString();
  return {
    id,
    reviewer,
    verdict,
    actual: text(b.actual, "actual"),
    notes: text(b.notes, "notes"),
    seconds: Math.round((previous?.seconds ?? 0) + add),
    first_saved_at: previous?.first_saved_at ?? at,
    saved_at: at,
    saves: (previous?.saves ?? 0) + 1,
  };
}

const HEADERS = { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: HEADERS });
}

/** Storage key for one reviewer's answer to one item. */
export function storeKey(reviewer: string, id: string): string {
  return `${reviewer}/${id}`;
}

/** Splits a storage key into reviewer and item; plain "S001" keys are the legacy reviewer's. */
function parseKey(key: string): { reviewer: string; id: string } | null {
  const [a, b] = key.includes("/") ? key.split("/", 2) : [LEGACY_REVIEWER, key];
  return a && b && ITEM_IDS.has(b) ? { reviewer: a, id: b } : null;
}

/** One reviewer's saved answer, falling back to a legacy record for the legacy reviewer. */
async function getAnswer(store: ReviewStore, reviewer: string, id: string): Promise<Answer | null> {
  const a = await store.get(storeKey(reviewer, id));
  if (a) return a;
  return reviewer === LEGACY_REVIEWER ? store.get(id) : null;
}

export async function loadAll(store: ReviewStore): Promise<Answer[]> {
  const keys = await store.list();
  const out = new Map<string, Answer>();
  // Newer per-reviewer records win over legacy ones for the same reviewer and item.
  const ordered = [...keys.filter((k) => !k.includes("/")), ...keys.filter((k) => k.includes("/"))];
  for (const k of ordered) {
    const parsed = parseKey(k);
    if (!parsed) continue;
    const a = await store.get(k);
    if (a) out.set(storeKey(parsed.reviewer, parsed.id), { ...a, reviewer: a.reviewer ?? parsed.reviewer });
  }
  return [...out.values()].sort((a, b) => a.id.localeCompare(b.id) || a.reviewer.localeCompare(b.reviewer));
}

/**
 * GET  /api/review            every reviewer's saved answers, and who you are
 * POST /api/review            save one of your answers: {id, verdict, actual?, notes?, seconds?}
 * Both need a reviewer's key in the X-Review-Key header.
 */
export async function handleReview(req: Request, store: ReviewStore, now = () => new Date(), reviewers = REVIEWERS): Promise<Response> {
  const me = await reviewerForKey(req.headers.get("x-review-key"), reviewers);
  if (!me) return json({ error: "This page is private." }, 401);

  if (req.method === "GET") {
    return json({ you: me, reviewers: Object.values(reviewers), answers: await loadAll(store), total: SAMPLE.items.length });
  }

  if (req.method === "POST") {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return json({ error: "Send a JSON object" }, 400);
    }
    try {
      const id = typeof (body as { id?: unknown })?.id === "string" ? (body as { id: string }).id : "";
      const previous = ITEM_IDS.has(id) ? await getAnswer(store, me.id, id) : null;
      const answer = mergeAnswer(body, previous, now(), me.id);
      await store.set(storeKey(me.id, answer.id), answer);
      return json({ answer });
    } catch (err) {
      if (err instanceof BadRequest) return json({ error: err.message }, 400);
      throw err;
    }
  }

  return new Response(null, { status: 405, headers: { Allow: "GET, POST" } });
}

/** CSV of the sample joined with every reviewer's answers: one row per answer, one per unanswered item. */
export function answersCsv(answers: Answer[], reviewers = REVIEWERS, items: SampleItem[] = SAMPLE.items): string {
  const cols = ["id", "param", "jurisdiction", "state", "manual", "value", "unit", "qualifier", "reviewer", "verdict", "actual", "notes", "seconds", "saved_at", "pdf_url"];
  const esc = (v: unknown) => {
    const s = v === undefined || v === null ? "" : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [cols.join(",")];
  for (const i of items) {
    const mine = answers.filter((a) => a.id === i.id);
    const rows = mine.length ? mine : [null];
    for (const a of rows) {
      const row: Record<string, unknown> = {
        ...i,
        reviewer: a ? reviewerName(a.reviewer, reviewers) : "",
        verdict: a?.verdict ?? "",
        actual: a?.actual ?? "",
        notes: a?.notes ?? "",
        seconds: a?.seconds ?? "",
        saved_at: a?.saved_at ?? "",
      };
      lines.push(cols.map((c) => esc(row[c])).join(","));
    }
  }
  return lines.join("\n") + "\n";
}
