/**
 * Minimal Cloudflare Workers types, so the worker type-checks without adding
 * @cloudflare/workers-types to the project.
 */

/** The subset of a Workers KV namespace the review and paper stores use. */
export interface KVNamespace {
  get(key: string, type: "json"): Promise<unknown>;
  get(key: string, type: "arrayBuffer"): Promise<ArrayBuffer | null>;
  put(key: string, value: string, options?: { metadata?: unknown }): Promise<void>;
  list(options?: { prefix?: string; cursor?: string }): Promise<{ keys: { name: string; metadata?: unknown }[]; list_complete: boolean; cursor?: string }>;
}

export interface Env {
  /** This version's static assets (the Next.js export in ./out). */
  ASSETS: { fetch(input: Request | string | URL, init?: RequestInit): Promise<Response> };
  /** Human review answers, and the paper's reading page and notes (wrangler.jsonc). */
  REVIEW?: KVNamespace;
}
