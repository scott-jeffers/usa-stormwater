/**
 * Netlify Function: reader notes from the paper's public review page (/api/paper-notes).
 * Notes live in Netlify Blobs. Production and previews use separate stores.
 */
import { getStore } from "@netlify/blobs";
import { handlePaperNotes, type NotesStore, type PaperNote } from "../../lib/paperNotes/core";

const PRODUCTION_HOSTS = new Set(["www.stormwateratlas.com", "stormwateratlas.com"]);

function storeFor(req: Request): NotesStore {
  const host = new URL(req.url).hostname;
  const blobs = getStore({ name: PRODUCTION_HOSTS.has(host) ? "paper-notes" : "paper-notes-preview", consistency: "strong" });
  return {
    get: async (key) => ((await blobs.get(key, { type: "json" })) as PaperNote | null) ?? null,
    set: async (key, value) => {
      await blobs.setJSON(key, value);
    },
    list: async (prefix) => (await blobs.list(prefix ? { prefix } : undefined)).blobs.map((b) => b.key),
  };
}

export default async function paperNotes(req: Request): Promise<Response> {
  try {
    return await handlePaperNotes(req, storeFor(req));
  } catch (err) {
    console.error("paper-notes function failed", err);
    return new Response(JSON.stringify({ error: "Could not save right now. Your note is kept on your device and will retry." }), {
      status: 503,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "https://scott-jeffers.github.io" },
    });
  }
}
