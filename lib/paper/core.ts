/**
 * The paper's private reading page (/paper/) and its reader notes (/api/paper).
 *
 * The page itself (HTML, PDF and Word file) is built in the private
 * scott-jeffers/stormwater-atlas-paper-submission repo, whose GitHub Action
 * uploads it to Workers KV under "paper:site:<file>". This site only serves it,
 * and only to someone with a key:
 *
 *   /paper/?k=KEY   checks the key, keeps it in a cookie and redirects to /paper/
 *   /paper/...      serves the page, PDF or Word file when the cookie holds a key
 *   /api/paper      GET: who you are (and every note, for the owner)
 *                   POST: save one note {reader: {id, name}, note: {...}}
 *
 * Readers share one key, given in the link Scott sends. The owner uses Scott's
 * /review/ key, which also lets him read everyone's notes. Keys are never
 * stored, only their SHA-256 hashes.
 *
 * Served by worker/paper.ts (Cloudflare Worker).
 */
import { REVIEWERS, reviewerForKey } from "../review/core";

/** SHA-256 of the shared reader key (the key itself is only in the link). */
export const PAPER_READERS: Record<string, { id: string; name: string }> = {
  "8e816ebfa721bec93aa46d192e73f72c451b974ce691fb0255f64a512097903e": { id: "reader", name: "Reader" },
};

/** Whose /review/ key also opens the paper as its owner. */
export const OWNER_ID = "scott";

export type Role = "owner" | "reader";

export const COOKIE = "paper_key";
export const SITE_PREFIX = "paper:site:";
export const NOTE_PREFIX = "paper:note:";

/** Files the paper repo uploads, and how to serve them. */
export const SITE_FILES: Record<string, { type: string; download?: string }> = {
  "index.html": { type: "text/html; charset=utf-8" },
  "paper.pdf": { type: "application/pdf", download: "stormwater-atlas-paper.pdf" },
  "paper.docx": { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", download: "stormwater-atlas-paper.docx" },
};

export type NoteVersion = { at: string; text: string; suggestion: string; deleted: boolean };

export type Note = {
  id: string;
  reader_id: string;
  name: string;
  kind: string;
  sec: string;
  sec_name: string;
  block: number;
  start: number;
  quote: string;
  text: string;
  suggestion: string;
  deleted: boolean;
  /** Page version (commit) the note was written on. */
  page: string;
  /** Times from the reader's device. */
  created: string;
  updated: string;
  /** Times this server saved it. */
  first_saved_at: string;
  saved_at: string;
  saves: number;
  /** Earlier versions, oldest first (at most HISTORY), so edits and deletes stay readable. */
  history: NoteVersion[];
};

/** Minimal key-value store for notes (Workers KV in production, a Map in tests). */
export interface NoteStore {
  get(id: string): Promise<Note | null>;
  set(id: string, note: Note): Promise<void>;
  list(): Promise<string[]>;
}

const HISTORY = 20;
const ID = /^[A-Za-z0-9_-]{6,64}$/;
const KINDS = new Set(["comment", "edit", "general"]);

class BadRequest extends Error {}

/** Who a key belongs to: the owner (Scott's review key), a reader, or nobody. */
export async function roleForKey(key: string | null, readers = PAPER_READERS, reviewers = REVIEWERS): Promise<Role | null> {
  const owner = await reviewerForKey(key, reviewers);
  if (owner?.id === OWNER_ID) return "owner";
  return (await reviewerForKey(key, readers)) ? "reader" : null;
}

/** The key sent with a request: the X-Paper-Key header, else the cookie. */
export function keyFrom(req: Request): string | null {
  const h = req.headers.get("x-paper-key");
  if (h) return h;
  const c = req.headers.get("cookie") ?? "";
  for (const part of c.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === COOKIE) {
      try {
        return decodeURIComponent(v.join("="));
      } catch {
        return null;
      }
    }
  }
  return null;
}

function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.slice(0, max) : "";
}

function int(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) ? Math.max(-1, Math.min(100000, Math.round(v))) : 0;
}

/** Validates a POST body and merges it into the note already stored under that id. */
export function mergeNote(body: unknown, previous: Note | null, now: Date): Note {
  if (!body || typeof body !== "object") throw new BadRequest("Send a JSON object");
  const b = body as { reader?: Record<string, unknown>; note?: Record<string, unknown> };
  const r = b.reader ?? {};
  const n = b.note ?? {};
  const name = str(r.name, 80).trim();
  if (!name) throw new BadRequest("Add your name");
  const readerId = str(r.id, 64);
  if (!ID.test(readerId)) throw new BadRequest("Bad reader id");
  const id = str(n.id, 64);
  if (!ID.test(id)) throw new BadRequest("Bad note id");
  if (previous && previous.reader_id !== readerId) throw new BadRequest("That note belongs to another reader");
  const text = str(n.text, 5000).trim();
  const suggestion = str(n.suggestion, 5000).trim();
  const deleted = n.deleted === true;
  if (!text && !suggestion && !deleted) throw new BadRequest("Empty note");
  const kind = KINDS.has(String(n.kind)) ? String(n.kind) : "comment";
  const at = now.toISOString();
  const history = previous ? [...previous.history, { at: previous.saved_at, text: previous.text, suggestion: previous.suggestion, deleted: previous.deleted }].slice(-HISTORY) : [];
  return {
    id,
    reader_id: readerId,
    name,
    kind,
    sec: str(n.sec, 120),
    sec_name: str(n.secName, 200),
    block: int(n.block),
    start: int(n.start),
    quote: str(n.quote, 1500),
    text,
    suggestion,
    deleted,
    page: str(n.page, 40),
    created: str(n.created, 40),
    updated: str(n.updated, 40),
    first_saved_at: previous?.first_saved_at ?? at,
    saved_at: at,
    saves: (previous?.saves ?? 0) + 1,
    history,
  };
}

export async function loadNotes(store: NoteStore): Promise<Note[]> {
  const ids = await store.list();
  const notes = (await Promise.all(ids.map((id) => store.get(id)))).filter((n): n is Note => !!n);
  return notes.sort((a, b) => (a.created || a.first_saved_at).localeCompare(b.created || b.first_saved_at));
}

const HEADERS = { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: HEADERS });
}

/**
 * GET  /api/paper   {role} and, for the owner, every note (?format=csv for a CSV)
 * POST /api/paper   save one note; answers {ok: true, note}
 * Both need a reader or owner key (cookie or X-Paper-Key header).
 */
export async function handlePaperApi(req: Request, store: NoteStore, now = () => new Date(), readers = PAPER_READERS, reviewers = REVIEWERS): Promise<Response> {
  const role = await roleForKey(keyFrom(req), readers, reviewers);
  if (!role) return json({ error: "This page is private. Open it with the link you were sent." }, 401);

  if (req.method === "GET") {
    if (role !== "owner") return json({ ok: true, role });
    const notes = await loadNotes(store);
    if (new URL(req.url).searchParams.get("format") === "csv") {
      return new Response(notesCsv(notes), {
        headers: { ...HEADERS, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="paper-notes.csv"' },
      });
    }
    return json({ ok: true, role, notes });
  }

  if (req.method === "POST") {
    // Same-origin only: the page posts from /paper/, so refuse other sites using a reader's cookie.
    const origin = req.headers.get("origin");
    if (origin && origin !== new URL(req.url).origin) return json({ error: "Wrong origin" }, 403);
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return json({ error: "Send a JSON object" }, 400);
    }
    try {
      const id = str((body as { note?: { id?: unknown } })?.note?.id, 64);
      const previous = ID.test(id) ? await store.get(id) : null;
      const note = mergeNote(body, previous, now());
      await store.set(note.id, note);
      return json({ ok: true, note });
    } catch (err) {
      if (err instanceof BadRequest) return json({ error: err.message }, 400);
      throw err;
    }
  }

  return new Response(null, { status: 405, headers: { Allow: "GET, POST" } });
}

/** CSV of every note, one row each, for the owner's download. */
export function notesCsv(notes: Note[]): string {
  const cols = ["saved_at", "name", "sec_name", "kind", "quote", "suggestion", "text", "deleted", "saves", "id", "reader_id", "created", "updated", "page", "sec", "block", "start"] as const;
  const esc = (v: unknown) => {
    let s = v === undefined || v === null ? "" : String(v);
    if (/^[=+\-@]/.test(s)) s = "'" + s; // keep spreadsheets from running it as a formula
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...notes.map((n) => cols.map((c) => esc(n[c])).join(","))].join("\n") + "\n";
}

/** Shown at /paper/ without a valid key. */
export const LOCKED_PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Private draft</title>
<style>body{font:17px/1.5 system-ui,sans-serif;max-width:32rem;margin:15vh auto;padding:0 1.25rem;color:#1d2a33}h1{font-size:1.4rem}</style></head>
<body><h1>This draft is private</h1><p>Open it with the link you were sent. If the link doesn't work, ask Scott for a new one.</p></body></html>`;
