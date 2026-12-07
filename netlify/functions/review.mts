/**
 * Netlify Function: saves the human review of the paper's sample (/api/review).
 * Answers live in Netlify Blobs. Production and previews use separate stores,
 * so testing a deploy preview never touches the real review.
 */
import { getStore } from "@netlify/blobs";
import { handleReview, type Answer, type ReviewStore } from "../../lib/review/core";

const PRODUCTION_HOSTS = new Set(["www.stormwateratlas.com", "stormwateratlas.com"]);

function storeFor(req: Request): ReviewStore {
  const host = new URL(req.url).hostname;
  const blobs = getStore({ name: PRODUCTION_HOSTS.has(host) ? "human-review" : "human-review-preview", consistency: "strong" });
  return {
    get: async (key) => ((await blobs.get(key, { type: "json" })) as Answer | null) ?? null,
    set: async (key, value) => {
      await blobs.setJSON(key, value);
    },
    list: async () => (await blobs.list()).blobs.map((b) => b.key),
  };
}

async function review(req: Request): Promise<Response> {
  try {
    return await handleReview(req, storeFor(req));
  } catch (err) {
    console.error("review function failed", err);
    return new Response(JSON.stringify({ error: "Could not reach the review store. Try again." }), {
      status: 503,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }
}

export default review;
