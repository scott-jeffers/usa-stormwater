/**
 * Full-Atlas human check: storage and HTTP handling (server only).
 *
 * GET  /api/review?set=full            everyone's progress (from KV list metadata),
 *                                      running verdict counts with 95% intervals,
 *                                      and, when not blind, every AI value
 * GET  /api/review?set=full&id=F001    your answer for one item, and the AI value
 *                                      if you have submitted it (or not blind)
 * GET  /api/review?set=full&format=csv every answer joined with the AI values
 * POST /api/review?set=full            {step: "blind", id, found, reading, where?, notes?, seconds?}
 *                                      locks your blind reading and returns the AI value
 *                                      {step: "verdict", id, verdict, actual?, notes?, seconds?}
 *                                      your verdict on the AI value
 *
 * Answers are stored per reviewer and item under "full/<reviewer>/<id>", with a
 * small summary in the key's metadata so progress needs one list call instead
 * of one read per answer (353 items × 2 reviewers would near the Workers limit).
 *
 * Do not import this file from the page: it holds the AI values.
 */
import truthFile from "./full-answers.json";
import { FULL, FULL_BLIND, FULL_IDS, FULL_OVERLAP, fullAgreement, fullCsv, fullStats, isVerdict, type FullAnswer, type FullMeta, type FullReveal } from "./full";
import { REVIEWERS, reviewerForKey } from "./core";

type Truth = FullReveal & {
  quote_check: string;
  ai_review: string;
  earlier_check: string;
};
export const FULL_TRUTH: Record<string, Truth> = truthFile.answers;

export interface FullStore {
  get(key: string): Promise<FullAnswer | null>;
  set(key: string, value: FullAnswer, metadata: FullMeta): Promise<void>;
  /** Keys under a prefix (without any store prefix), with their metadata. */
  listMeta(prefix: string): Promise<{ name: string; metadata: FullMeta | null }[]>;
}

export const FULL_PREFIX = "full/";
export const fullKey = (reviewer: string, id: string) => `${FULL_PREFIX}${reviewer}/${id}`;

const MAX_TEXT = 2000;
const MAX_SECONDS = 6 * 60 * 60;
const HEADERS = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex",
};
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

const reveal = (id: string): FullReveal => {
  const t = FULL_TRUTH[id]!;
  return {
    value: t.value,
    qualifier: t.qualifier,
    basis: t.basis,
    quote: t.quote,
    page_or_section: t.page_or_section,
    atlas_url: t.atlas_url,
  };
};

const metaOf = (a: FullAnswer): FullMeta => ({
  ...(a.verdict ? { v: a.verdict } : {}),
  ...(a.reading !== undefined || a.found !== undefined ? { b: 1 as const } : {}),
});

export async function handleFull(req: Request, store: FullStore, now = () => new Date(), reviewers = REVIEWERS, blind = FULL_BLIND): Promise<Response> {
  const me = await reviewerForKey(req.headers.get("x-review-key"), reviewers);
  if (!me) return json({ error: "This page is private." }, 401);
  const people = Object.values(reviewers);
  const url = new URL(req.url);

  if (req.method === "GET") {
    const id = url.searchParams.get("id");
    if (id) {
      if (!FULL_IDS.has(id)) return json({ error: "Unknown item id" }, 400);
      const answer = await store.get(fullKey(me.id, id));
      const shown = !blind || (answer && (answer.found !== undefined || answer.verdict));
      return json({ answer, reveal: shown ? reveal(id) : null });
    }

    const listed = (await store.listMeta(FULL_PREFIX)).flatMap(({ name, metadata }) => {
      const [, reviewer, item] = name.split("/");
      return reviewer && item && FULL_IDS.has(item) ? [{ reviewer, id: item, m: metadata ?? {} }] : [];
    });

    // Overlap agreement unlocks once every overlap item has verdicts from two reviewers.
    const verdictsOn = (id: string) => listed.filter((l) => l.id === id && l.m.v).length;
    const paired = [...FULL_OVERLAP].filter((id) => verdictsOn(id) >= 2).length;
    const unlocked = people.length >= 2 && paired === FULL_OVERLAP.size;
    const agreementFrom = async () => {
      const pairs = listed.filter((l) => FULL_OVERLAP.has(l.id) && l.m.v);
      const answers = (await Promise.all(pairs.map((l) => store.get(fullKey(l.reviewer, l.id))))).filter((a): a is FullAnswer => !!a);
      // The two reviewers with the most overlap verdicts form the pair.
      const by = people.map((p) => ({ id: p.id, n: answers.filter((a) => a.reviewer === p.id).length })).sort((x, y) => y.n - x.n);
      return fullAgreement(answers, by[0]!.id, by[1]!.id);
    };

    if (url.searchParams.get("format") === "csv") {
      const answers = (await Promise.all(listed.map((l) => store.get(fullKey(l.reviewer, l.id))))).filter((a): a is FullAnswer => !!a);
      const nameOf = (r: string) => people.find((p) => p.id === r)?.name ?? r;
      const adjudicate = unlocked ? new Set((await agreementFrom()).disagreements.map((d) => d.id)) : new Set<string>();
      return new Response(fullCsv(answers, FULL_TRUTH, nameOf, adjudicate), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Robots-Tag": "noindex",
          "Content-Disposition": `attachment; filename="full-atlas-check-${now().toISOString().slice(0, 10)}.csv"`,
        },
      });
    }

    /** Per item: your own summary; for others only whether they are done, never their verdict. */
    const status: Record<string, Record<string, FullMeta>> = {};
    for (const l of listed) (status[l.id] ??= {})[l.reviewer] = l.reviewer === me.id ? l.m : l.m.v ? { d: 1 } : {};
    return json({
      you: me,
      reviewers: people,
      blind,
      total: FULL.items.length,
      status,
      stats: fullStats(
        listed,
        people.map((p) => p.id),
      ),
      overlap: { ids: [...FULL_OVERLAP], paired, unlocked },
      agreement: unlocked ? await agreementFrom() : undefined,
      reveals: blind ? undefined : Object.fromEntries(FULL.items.map((i) => [i.id, reveal(i.id)])),
    });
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
    if (!FULL_IDS.has(id)) throw new BadRequest("Unknown item id");
    const key = fullKey(me.id, id);
    const previous = await store.get(key);
    const at = now().toISOString();

    if (body.step === "blind") {
      if (!blind) throw new BadRequest("This check is not blind; give a verdict directly");
      if (previous && previous.found !== undefined) throw new BadRequest("You already submitted this item, and blind readings cannot be changed. Add a note with your verdict instead.", 409);
      const found = body.found !== false;
      const reading = found ? text(body.reading, "reading") : "";
      if (found && !reading) throw new BadRequest("Write what the manual says (or mark it as not found)");
      const answer: FullAnswer = {
        id,
        reviewer: me.id,
        found,
        reading,
        where: text(body.where, "where"),
        notes: text(body.notes, "notes"),
        blind_seconds: seconds(body.seconds),
        blind_at: at,
      };
      await store.set(key, answer, metaOf(answer));
      return json({ answer, reveal: reveal(id) });
    }

    if (body.step === "verdict") {
      if (blind && (!previous || previous.found === undefined)) throw new BadRequest("Submit your own reading before giving a verdict", 409);
      if (!isVerdict(body.verdict)) throw new BadRequest("'verdict' must be one of correct, partly, wrong, not_found");
      const answer: FullAnswer = {
        ...(previous ?? { id, reviewer: me.id }),
        verdict: body.verdict,
        actual: text(body.actual, "actual"),
        verdict_notes: text(body.notes, "notes"),
        verdict_seconds: (previous?.verdict_seconds ?? 0) + seconds(body.seconds),
        verdict_at: at,
      };
      await store.set(key, answer, metaOf(answer));
      return json({ answer, reveal: reveal(id) });
    }

    throw new BadRequest("'step' must be 'blind' or 'verdict'");
  } catch (err) {
    if (err instanceof BadRequest) return json({ error: err.message }, err.status);
    throw err;
  }
}
