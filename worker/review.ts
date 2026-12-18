/**
 * Saves the human review of the paper's sample (/api/review).
 * Answers live in Workers KV (the REVIEW binding). Production and previews use
 * separate key prefixes, so testing a preview never touches the real review.
 */
import { handleBlind } from "../lib/review/blind-server";
import { handleReview } from "../lib/review/core";
import { handleFull, type FullStore } from "../lib/review/full-server";
import type { FullAnswer, FullMeta } from "../lib/review/full";
import type { Env, KVNamespace } from "./types";

const PRODUCTION_HOSTS = new Set(["www.stormwateratlas.com", "stormwateratlas.com"]);
const PREVIEW_PREFIX = "preview:";

function storeFor<T>(req: Request, kv: KVNamespace) {
  const prefix = PRODUCTION_HOSTS.has(new URL(req.url).hostname) ? "" : PREVIEW_PREFIX;
  return {
    get: async (key: string) => ((await kv.get(prefix + key, "json")) as T | null) ?? null,
    set: async (key: string, value: T) => {
      await kv.put(prefix + key, JSON.stringify(value));
    },
    /** Keys under `under` (all keys when omitted), without the preview prefix. */
    list: async (under = "") => {
      const names: string[] = [];
      let cursor: string | undefined;
      do {
        const page = await kv.list({ prefix: prefix + under, cursor });
        for (const k of page.keys) {
          // Production lists everything without a prefix, so skip the preview keys.
          if (!prefix && k.name.startsWith(PREVIEW_PREFIX)) continue;
          names.push(k.name.slice(prefix.length));
        }
        cursor = page.list_complete ? undefined : page.cursor;
      } while (cursor);
      return names;
    },
  };
}

/** Store for the full-Atlas check: like storeFor, but each key carries a small metadata summary. */
function fullStoreFor(req: Request, kv: KVNamespace): FullStore {
  const prefix = PRODUCTION_HOSTS.has(new URL(req.url).hostname) ? "" : PREVIEW_PREFIX;
  return {
    get: async (key) => ((await kv.get(prefix + key, "json")) as FullAnswer | null) ?? null,
    set: async (key, value, metadata) => {
      await kv.put(prefix + key, JSON.stringify(value), { metadata });
    },
    listMeta: async (under) => {
      const out: { name: string; metadata: FullMeta | null }[] = [];
      let cursor: string | undefined;
      do {
        const page = await kv.list({ prefix: prefix + under, cursor });
        for (const k of page.keys) out.push({ name: k.name.slice(prefix.length), metadata: (k.metadata as FullMeta | undefined) ?? null });
        cursor = page.list_complete ? undefined : page.cursor;
      } while (cursor);
      return out;
    },
  };
}

function unavailable(): Response {
  return new Response(JSON.stringify({ error: "Could not reach the review store. Try again." }), {
    status: 503,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

export async function review(request: Request, env: Env): Promise<Response> {
  if (!env.REVIEW) {
    console.error("review: REVIEW KV binding is missing");
    return unavailable();
  }
  try {
    // The blind inter-rater check (?set=blind) keeps its answers under "blind/".
    // The full-Atlas check (?set=full) keeps its answers under "full/".
    if (new URL(request.url).searchParams.get("set") === "full") return await handleFull(request, fullStoreFor(request, env.REVIEW));
    if (new URL(request.url).searchParams.get("set") === "blind") return await handleBlind(request, storeFor(request, env.REVIEW));
    return await handleReview(request, storeFor(request, env.REVIEW));
  } catch (err) {
    console.error("review failed", err);
    return unavailable();
  }
}
