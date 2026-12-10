/**
 * The paper's private reading page (/paper/) and reader notes (/api/paper).
 * Everything lives in Workers KV (the REVIEW binding): the page files under
 * "paper:site:" (uploaded by the paper repo's GitHub Action) and the notes under
 * "paper:note:". Previews keep their notes under "preview:", like the review,
 * but read the same page files.
 */
import { COOKIE, handlePaperApi, LOCKED_PAGE, NOTE_PREFIX, roleForKey, keyFrom, SITE_FILES, SITE_PREFIX, type Note, type NoteStore } from "../lib/paper/core";
import type { Env, KVNamespace } from "./types";

const PRODUCTION_HOSTS = new Set(["www.stormwateratlas.com", "stormwateratlas.com"]);
const PREVIEW_PREFIX = "preview:";
const HALF_YEAR = 180 * 24 * 60 * 60;

// Worker responses skip public/_headers, so set the site's usual headers here.
const BASE_HEADERS = {
  "X-Robots-Tag": "noindex, nofollow",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "same-origin",
  "Cache-Control": "private, no-store",
};

function noteStore(req: Request, kv: KVNamespace): NoteStore {
  const prefix = (PRODUCTION_HOSTS.has(new URL(req.url).hostname) ? "" : PREVIEW_PREFIX) + NOTE_PREFIX;
  return {
    get: async (id) => ((await kv.get(prefix + id, "json")) as Note | null) ?? null,
    set: async (id, note) => {
      await kv.put(prefix + id, JSON.stringify(note));
    },
    list: async () => {
      const ids: string[] = [];
      let cursor: string | undefined;
      do {
        const page = await kv.list({ prefix, cursor });
        for (const k of page.keys) ids.push(k.name.slice(prefix.length));
        cursor = page.list_complete ? undefined : page.cursor;
      } while (cursor);
      return ids;
    },
  };
}

function unavailable(): Response {
  return new Response(JSON.stringify({ error: "Could not reach the notes store. Try again." }), {
    status: 503,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

function locked(): Response {
  return new Response(LOCKED_PAGE, { status: 401, headers: { ...BASE_HEADERS, "Content-Type": "text/html; charset=utf-8" } });
}

export async function paperApi(request: Request, env: Env): Promise<Response> {
  if (!env.REVIEW) {
    console.error("paper: REVIEW KV binding is missing");
    return unavailable();
  }
  try {
    return await handlePaperApi(request, noteStore(request, env.REVIEW));
  } catch (err) {
    console.error("paper api failed", err);
    return unavailable();
  }
}

/** /paper and everything under it. */
export async function paperPage(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (request.method !== "GET" && request.method !== "HEAD") return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });

  // A link with ?k=KEY: check it, remember it in a cookie, and drop it from the address bar.
  const given = url.searchParams.get("k");
  if (given !== null) {
    if (!(await roleForKey(given))) return locked();
    return new Response(null, {
      status: 303,
      headers: {
        ...BASE_HEADERS,
        Location: "/paper/",
        "Set-Cookie": `${COOKIE}=${encodeURIComponent(given)}; Path=/; Max-Age=${HALF_YEAR}; HttpOnly; Secure; SameSite=Lax`,
      },
    });
  }
  if (url.pathname === "/paper") return Response.redirect(new URL("/paper/", url).toString(), 301);
  if (!(await roleForKey(keyFrom(request)))) return locked();

  const name = url.pathname.slice("/paper/".length) || "index.html";
  const file = SITE_FILES[name];
  if (!file) return new Response("Not found", { status: 404, headers: BASE_HEADERS });
  if (!env.REVIEW) return unavailable();
  let body: ArrayBuffer | null;
  try {
    body = await env.REVIEW.get(SITE_PREFIX + name, "arrayBuffer");
  } catch (err) {
    console.error("paper page failed", err);
    return unavailable();
  }
  if (!body) return new Response("The draft hasn't been published yet.", { status: 404, headers: BASE_HEADERS });
  const headers: Record<string, string> = { ...BASE_HEADERS, "Content-Type": file.type };
  if (file.download) headers["Content-Disposition"] = `attachment; filename="${file.download}"`;
  return new Response(request.method === "HEAD" ? null : body, { headers });
}
