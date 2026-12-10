/**
 * Blind inter-rater check: storage and HTTP handling (server only).
 *
 * GET  /api/review?set=blind   your blind answers, the extracted values for items
 *                              you have submitted, everyone's progress, and, once
 *                              every reviewer has finished, all answers and the
 *                              agreement statistics
 * POST /api/review?set=blind   {step: "blind", id, found, value, kind, where?, notes?, seconds?}
 *                              submits a blind answer (once; it cannot be changed)
 *                              and returns the extracted value
 *                              {step: "verdict", id, verdict, notes?, seconds?}
 *                              your verdict on the extracted value, after the reveal
 *
 * Do not import this file from the page: it holds the extracted values.
 */
import truthFile from "./blind-answers.json";
import { BLIND, BLIND_IDS, blindAgreement, isVerdict, KINDS, type BlindAnswer, type Kind, type Reveal } from "./blind";
import { REVIEWERS, reviewerForKey } from "./core";

export const TRUTH: Record<string, Reveal> = truthFile.answers;

/** Key-value store for blind answers (Workers KV in production, a Map in tests). */
export interface BlindStore {
  get(key: string): Promise<BlindAnswer | null>;
  set(key: string, value: BlindAnswer): Promise<void>;
  list(prefix: string): Promise<string[]>;
}

export const BLIND_PREFIX = "blind/";
export const blindKey = (reviewer: string, id: string) => `${BLIND_PREFIX}${reviewer}/${id}`;

const MAX_TEXT = 2000;
const MAX_SECONDS = 6 * 60 * 60;
const HEADERS = { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: HEADERS });

class BadRequest extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

function text(v: unknown, field: string): string {
  if (v === undefined || v === null) return "";
  if (typeof v !== "string") throw new BadRequest(`'${field}' must be text`);
  if (v.length > MAX_TEXT) throw new BadRequest(`'${field}' is too long (max ${MAX_TEXT} characters)`);
  return v.trim();
}

function seconds(v: unknown): number {
  const s = Number(v ?? 0);
  if (!Number.isFinite(s) || s < 0 || s > MAX_SECONDS) throw new BadRequest("'seconds' must be between 0 and 21600");
  return Math.round(s);
}

async function answersOf(store: BlindStore, reviewer: string): Promise<BlindAnswer[]> {
  const keys = await store.list(`${BLIND_PREFIX}${reviewer}/`);
  const out: BlindAnswer[] = [];
  for (const k of keys) {
    const a = await store.get(k);
    if (a && BLIND_IDS.has(a.id)) out.push(a);
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

export async function handleBlind(req: Request, store: BlindStore, now = () => new Date(), reviewers = REVIEWERS): Promise<Response> {
  const me = await reviewerForKey(req.headers.get("x-review-key"), reviewers);
  if (!me) return json({ error: "This page is private." }, 401);
  const people = Object.values(reviewers);

  if (req.method === "GET") {
    const byReviewer = new Map<string, BlindAnswer[]>();
    for (const r of people) byReviewer.set(r.id, await answersOf(store, r.id));
    const mine = byReviewer.get(me.id) ?? [];
    const progress = Object.fromEntries(people.map((r) => [r.id, byReviewer.get(r.id)!.length]));
    const unlocked = people.every((r) => byReviewer.get(r.id)!.length === BLIND.items.length);
    const reveals = Object.fromEntries(mine.map((a) => [a.id, TRUTH[a.id]]));
    const body: Record<string, unknown> = { you: me, reviewers: people, total: BLIND.items.length, mine, reveals, progress, unlocked };
    if (unlocked) {
      const all = [...byReviewer.values()].flat();
      body.answers = all;
      body.truth = TRUTH;
      body.stats = blindAgreement(all, TRUTH, people.map((r) => r.id));
    }
    return json(body);
  }

  if (req.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "GET, POST" } });

  let body: Record<string, unknown>;
  try {
    const b = await req.json();
    if (!b || typeof b !== "object") throw new Error();
    body = b as Record<string, unknown>;
  } catch {
    return json({ error: "Send a JSON object" }, 400);
  }

  try {
    const id = typeof body.id === "string" ? body.id : "";
    if (!BLIND_IDS.has(id)) throw new BadRequest("Unknown blind item id");
    const key = blindKey(me.id, id);
    const previous = await store.get(key);
    const at = now().toISOString();

    if (body.step === "blind") {
      if (previous) throw new BadRequest("You already submitted this item, and blind answers cannot be changed. Add a note with your verdict instead.", 409);
      const found = body.found !== false;
      const value = found ? text(body.value, "value") : "";
      if (found && (!value || !Number.isFinite(Number(value)))) throw new BadRequest("'value' must be a number (or mark the requirement as not found)");
      const kind = found ? (body.kind as Kind) : "";
      if (found && !KINDS.includes(kind as Kind)) throw new BadRequest(`'kind' must be one of ${KINDS.join(", ")}`);
      const answer: BlindAnswer = { id, reviewer: me.id, found, value, kind, where: text(body.where, "where"), notes: text(body.notes, "notes"), seconds: seconds(body.seconds), submitted_at: at };
      await store.set(key, answer);
      return json({ answer, reveal: TRUTH[id] });
    }

    if (body.step === "verdict") {
      if (!previous) throw new BadRequest("Submit your blind answer before giving a verdict", 409);
      if (!isVerdict(body.verdict)) throw new BadRequest("'verdict' must be one of correct, partly, wrong, not_found");
      const answer: BlindAnswer = {
        ...previous,
        verdict: body.verdict,
        verdict_notes: text(body.notes, "notes"),
        verdict_seconds: (previous.verdict_seconds ?? 0) + seconds(body.seconds),
        verdict_at: at,
      };
      await store.set(key, answer);
      return json({ answer });
    }

    throw new BadRequest("'step' must be 'blind' or 'verdict'");
  } catch (err) {
    if (err instanceof BadRequest) return json({ error: err.message }, err.status);
    throw err;
  }
}
