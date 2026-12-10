/**
 * Minimal Cloudflare Workers types, so the worker type-checks without adding
 * @cloudflare/workers-types to the project.
 */

/** The subset of a Workers KV namespace the review store uses. */
export interface KVNamespace {
  get(key: string, type: "json"): Promise<unknown>;
  put(key: string, value: string): Promise<void>;
  list(options?: { prefix?: string; cursor?: string }): Promise<{ keys: { name: string }[]; list_complete: boolean; cursor?: string }>;
}

export interface Env {
  /** This version's static assets (the Next.js export in ./out). */
  ASSETS: { fetch(input: Request | string | URL, init?: RequestInit): Promise<Response> };
  /** Human review answers (the stormwater-review namespace in wrangler.jsonc). */
  REVIEW?: KVNamespace;
}
