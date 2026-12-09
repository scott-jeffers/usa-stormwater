/**
 * Reader notes on the paper's public review page (scott-jeffers.github.io/stormwater-atlas-paper-submission).
 *
 * Readers give their name, no account. Each note is saved the moment it is written,
 * keyed by the reader's name, and every earlier version is kept, so nothing a reader
 * types is lost: an edit or a delete adds a version instead of replacing the record.
 * Scott (review key) can list every note as JSON or CSV.
 */
import { reviewerForKey, REVIEWERS } from "../review/core";

export type NoteKind = "comment" | "edit" | "general";
export type NoteVersion = {
  kind: NoteKind;
  sec: string;
  secName: string;
  block: number;
  start: number;
  quote: string;
  text: string;
  suggestion: string;
  deleted: boolean;
  page: string;
  updated: string;
  saved_at: string;
};
export type PaperNote = NoteVersion & {
  id: string;
  name: string;
  reader_ids: string[];
  created: string;
  history: NoteVersion[];
};
export type NotesStore = {
  get(key: string): Promise<PaperNote | null>;
  set(key: string, value: PaperNote): Promise<void>;
  list(prefix?: string): Promise<string[]>;
};

export const ALLOWED_ORIGINS = new Set([
  "https://scott-jeffers.github.io",
  "https://www.stormwateratlas.com",
  "https://stormwateratlas.com",
]);
const MAX_BODY = 40_000;
const MAX_HISTORY = 50;
const ID = /^[A-Za-z0-9_-]{6,64}$/;
const KINDS: NoteKind[] = ["comment", "edit", "general"];

class BadRequest extends Error {}

/** One key per person: case, spacing and punctuation don't matter. */
export function nameKey(name: string): string {
  return name.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.slice(0, max) : "";
}
function int(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) ? Math.max(-1, Math.min(1_000_000, Math.round(v))) : 0;
}

function cors(req: Request): Record<string, string> {
  const origin = req.headers.get("origin");
  const h: Record<string, string> = { Vary: "Origin" };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    h["Access-Control-Allow-Origin"] = origin;
    h["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
    h["Access-Control-Allow-Headers"] = "content-type, x-review-key";
    h["Access-Control-Max-Age"] = "86400";
  }
  return h;
}
function json(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...cors(req) },
  });
}

export function mergeNote(body: unknown, previous: PaperNote | null, now: Date): { key: string; note: PaperNote } {
  if (!body || typeof body !== "object") throw new BadRequest("Send a JSON object");
  const { reader, note } = body as { reader?: Record<string, unknown>; note?: Record<string, unknown> };
  if (!reader || !note) throw new BadRequest("Missing reader or note");
  const name = str(reader.name, 80).trim();
  const key = nameKey(name);
  if (!key) throw new BadRequest("Add your name");
  const readerId = str(reader.id, 64);
  if (!ID.test(readerId)) throw new BadRequest("Bad reader id");
  const id = str(note.id, 64);
  if (!ID.test(id)) throw new BadRequest("Bad note id");
  const kind = KINDS.includes(note.kind as NoteKind) ? (note.kind as NoteKind) : "comment";
  const savedAt = now.toISOString();
  const version: NoteVersion = {
    kind,
    sec: str(note.sec, 120),
    secName: str(note.secName, 200),
    block: int(note.block),
    start: int(note.start),
    quote: str(note.quote, 1500),
    text: str(note.text, 5000),
    suggestion: str(note.suggestion, 5000),
    deleted: note.deleted === true,
    page: str(note.page, 40),
    updated: str(note.updated, 40) || savedAt,
    saved_at: savedAt,
  };
  if (!version.text && !version.suggestion && !version.deleted) throw new BadRequest("Empty note");

  const prevVersion = previous ? (({ id: _i, name: _n, reader_ids: _r, created: _c, history: _h, ...v }) => v)(previous) : null;
  const same = prevVersion && JSON.stringify({ ...prevVersion, saved_at: "" }) === JSON.stringify({ ...version, saved_at: "" });
  const history = previous ? (same ? previous.history : [...previous.history, prevVersion!].slice(-MAX_HISTORY)) : [];
  const readerIds = previous ? [...new Set([...previous.reader_ids, readerId])].slice(-10) : [readerId];
  return {
    key: `${key}/${id}`,
    note: { id, name, reader_ids: readerIds, created: previous?.created ?? (str(note.created, 40) || savedAt), history, ...version },
  };
}

async function notesFor(store: NotesStore, prefix?: string): Promise<PaperNote[]> {
  const keys = await store.list(prefix);
  const all = await Promise.all(keys.map((k) => store.get(k)));
  return all.filter((n): n is PaperNote => !!n).sort((a, b) => a.created.localeCompare(b.created));
}

export function notesCsv(notes: PaperNote[]): string {
  const cols = ["name", "section", "kind", "quote", "suggestion", "text", "deleted", "edits", "created", "updated", "page", "id"];
  const esc = (v: unknown) => {
    const s = v === undefined || v === null ? "" : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [
    cols.join(","),
    ...notes.map((n) =>
      [n.name, n.secName, n.kind, n.quote, n.suggestion, n.text, n.deleted ? "yes" : "", n.history.length, n.created, n.updated, n.page, n.id].map(esc).join(","),
    ),
  ].join("\n") + "\n";
}

export async function handlePaperNotes(req: Request, store: NotesStore, now = () => new Date(), reviewers = REVIEWERS): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  const url = new URL(req.url);

  if (req.method === "GET") {
    if (url.searchParams.has("ping")) return json(req, { ok: true });
    if (url.searchParams.has("all")) {
      const me = await reviewerForKey(req.headers.get("x-review-key") ?? url.searchParams.get("key"), reviewers);
      if (!me || me.id !== "scott") return json(req, { error: "Only the author can list every note." }, 401);
      const notes = await notesFor(store);
      if (url.searchParams.get("format") === "csv") {
        return new Response(notesCsv(notes), {
          headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="paper-notes.csv"', "Cache-Control": "no-store" },
        });
      }
      return json(req, { notes });
    }
    const key = nameKey(url.searchParams.get("name") ?? "");
    if (!key) return json(req, { error: "Add ?name=" }, 400);
    const notes = await notesFor(store, `${key}/`);
    return json(req, { notes: notes.map(({ history: _h, reader_ids: _r, ...n }) => n) });
  }

  if (req.method === "POST") {
    const raw = await req.text();
    if (raw.length > MAX_BODY) return json(req, { error: "Too long" }, 413);
    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      return json(req, { error: "Send a JSON object" }, 400);
    }
    try {
      const probe = mergeNote(body, null, now());
      const previous = await store.get(probe.key);
      const { key, note } = previous ? mergeNote(body, previous, now()) : probe;
      await store.set(key, note);
      return json(req, { ok: true, id: note.id, saved_at: note.saved_at });
    } catch (err) {
      if (err instanceof BadRequest) return json(req, { error: err.message }, 400);
      throw err;
    }
  }

  return new Response(null, { status: 405, headers: { Allow: "GET, POST, OPTIONS", ...cors(req) } });
}
