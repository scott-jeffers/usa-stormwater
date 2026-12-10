/**
 * Cloudflare Worker for stormwateratlas.com.
 *
 * Static files in ./out are served by Workers static assets before this code
 * runs (with public/_redirects and public/_headers applied), so it only sees
 * requests that match no file: the dynamic routes below, and 404s.
 */
import { mcp } from "./mcp";
import { paperApi, paperPage } from "./paper";
import { review } from "./review";
import type { Env } from "./types";

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === "/mcp" || pathname === "/mcp/") return mcp(request, env);
    if (pathname === "/api/review" || pathname === "/api/review/") return review(request, env);
    if (pathname === "/api/paper" || pathname === "/api/paper/") return paperApi(request, env);
    if (pathname === "/paper" || pathname.startsWith("/paper/")) return paperPage(request, env);
    // Everything else: let assets answer (the 404 page for unknown paths).
    return env.ASSETS.fetch(request);
  },
};

export default worker;
