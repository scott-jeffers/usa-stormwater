/**
 * Human review of the paper's sample: storage and HTTP handling.
 *
 * The reviewer opens a private page (/review/) with a key in the link. Each
 * verdict is saved as it is made, so the review can be done in several
 * sittings and the results read back for the paper. The key itself is never
 * stored here, only its SHA-256 hash.
 *
 * Served by netlify/functions/review.mts at /api/review.
 */
import sample from "./sample.json";

export type SampleItem = (typeof sample.items)[number];
export const SAMPLE = sample;
export const ITEM_IDS = new Set(sample.items.map((i) => i.id));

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
  verdict: Verdict;
  actual: string;
  notes: string;
  /** Seconds spent on this item, summed over every visit. */
  seconds: number;
  first_saved_at: string;
  saved_at: string;
  saves: number;
};

/** SHA-256 of the reviewer's key. The key is given to the reviewer, never committed. */
export const KEY_SHA256 = "8e22c0b9d1ce2fc6a1a478eae884e81d920837791ceb85918e89f2ad2e0cfd2f";

/** Minimal key-value store (Netlify Blobs in production, a Map in tests). */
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

export async function keyIsValid(key: string | null, expected = KEY_SHA256): Promise<boolean> {
  if (!key || key.length > 200) return false;
  const got = await sha256Hex(key);
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= got.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0 && got.length === expected.length;
}

function text(v: unknown, field: string): string {
  if (v === undefined || v === null) return "";
  if (typeof v !== "string") throw new BadRequest(`'${field}' must be text`);
  if (v.length > MAX_TEXT) throw new BadRequest(`'${field}' is too long (max ${MAX_TEXT} characters)`);
  return v.trim();
}

class BadRequest extends Error {}

/** Validates a POST body and merges it into what is already stored for that item. */
export function mergeAnswer(body: unknown, previous: Answer | null, now: Date): Answer {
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

export async function loadAll(store: ReviewStore): Promise<Answer[]> {
  const keys = (await store.list()).filter((k) => ITEM_IDS.has(k));
  const answers = await Promise.all(keys.map((k) => store.get(k)));
  return answers.filter((a): a is Answer => a !== null).sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * GET  /api/review            all saved answers
 * POST /api/review            save one answer: {id, verdict, actual?, notes?, seconds?}
 * Both need the key in the X-Review-Key header.
 */
export async function handleReview(req: Request, store: ReviewStore, now = () => new Date(), keyHash = KEY_SHA256): Promise<Response> {
  if (!(await keyIsValid(req.headers.get("x-review-key"), keyHash))) return json({ error: "This page is private." }, 401);

  if (req.method === "GET") return json({ answers: await loadAll(store), total: SAMPLE.items.length });

  if (req.method === "POST") {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return json({ error: "Send a JSON object" }, 400);
    }
    try {
      const id = typeof (body as { id?: unknown })?.id === "string" ? (body as { id: string }).id : "";
      const previous = ITEM_IDS.has(id) ? await store.get(id) : null;
      const answer = mergeAnswer(body, previous, now());
      await store.set(answer.id, answer);
      return json({ answer });
    } catch (err) {
      if (err instanceof BadRequest) return json({ error: err.message }, 400);
      throw err;
    }
  }

  return new Response(null, { status: 405, headers: { Allow: "GET, POST" } });
}

/** CSV of the sample joined with the reviewer's answers, for the paper. */
export function answersCsv(answers: Answer[]): string {
  const byId = new Map(answers.map((a) => [a.id, a]));
  const cols = ["id", "param", "jurisdiction", "state", "manual", "value", "unit", "qualifier", "verdict", "actual", "notes", "seconds", "saved_at", "pdf_url"];
  const esc = (v: unknown) => {
    const s = v === undefined || v === null ? "" : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [cols.join(",")];
  for (const i of SAMPLE.items) {
    const a = byId.get(i.id);
    const row: Record<string, unknown> = { ...i, verdict: a?.verdict ?? "", actual: a?.actual ?? "", notes: a?.notes ?? "", seconds: a?.seconds ?? "", saved_at: a?.saved_at ?? "" };
    lines.push(cols.map((c) => esc(row[c])).join(","));
  }
  return lines.join("\n") + "\n";
}
