/**
 * Resolve a site URL against the static export (./out) the way the Cloudflare
 * Worker serves it: Worker routes first, then public/_redirects, then static
 * files with auto-trailing-slash. Used by scripts/urls/check.ts so that every
 * URL we ever published keeps working (see urls/README.md).
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

export type Redirect = { from: string; to: string; status: number };

export function parseRedirects(src: string): Redirect[] {
  return src
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => {
      const [from, to, status] = l.split(/\s+/);
      return { from: from!, to: to!, status: Number(status ?? 302) };
    });
}

const isDynamic = (r: Redirect) => r.from.includes("*") || r.from.includes(":");

/** Static (exact-path) rules that sit below a wildcard rule. Cloudflare checks these only after every wildcard rule. */
export function misplacedStaticRules(rules: Redirect[]): Redirect[] {
  const firstDyn = rules.findIndex(isDynamic);
  return firstDyn < 0 ? [] : rules.slice(firstDyn).filter((r) => !isDynamic(r));
}

/** First matching rule wins, as on Cloudflare. `*` matches the rest of the path; `:splat` in the target is replaced.
 *  A static rule below a wildcard rule loses to every wildcard rule, as seen live on Cloudflare (2026-12-17). */
export function matchRedirect(p: string, rules: Redirect[]): Redirect | undefined {
  const late = misplacedStaticRules(rules);
  const lateSet = new Set(late);
  for (const r of [...rules.filter((x) => !lateSet.has(x)), ...late]) {
    if (r.from.endsWith("*")) {
      const base = r.from.slice(0, -1);
      if (p.startsWith(base)) return { ...r, to: r.to.replace(":splat", p.slice(base.length)) };
    } else if (p === r.from) return r;
  }
  return undefined;
}

/** Paths the Worker answers itself (worker/index.ts, wrangler.jsonc run_worker_first). */
export const isWorkerPath = (p: string) =>
  p === "/mcp" || p === "/mcp/" || p.startsWith("/api/") || p === "/paper" || p.startsWith("/paper/");

const isFile = (f: string) => existsSync(f) && statSync(f).isFile();

/** The file a static path is served from, or null for a 404. */
export function assetFor(outDir: string, p: string): string | null {
  const f = path.join(outDir, decodeURIComponent(p));
  if (p.endsWith("/")) return isFile(path.join(f, "index.html")) ? path.join(f, "index.html") : null;
  if (isFile(f)) return f;
  if (isFile(f + ".html")) return f + ".html";
  if (isFile(path.join(f, "index.html"))) return path.join(f, "index.html");
  return null;
}

export type Resolution = { ok: boolean; via: string[]; file?: string; problem?: string };

const htmlCache = new Map<string, string>();

/** Follow redirects (up to 5) and check the page exists and, for a #fragment, that the anchor is on it. */
export function resolveUrl(outDir: string, url: string, rules: Redirect[]): Resolution {
  const via: string[] = [];
  let cur = url;
  for (let hop = 0; hop < 6; hop++) {
    const [pq, fragFromUrl] = cur.split("#") as [string, string | undefined];
    const p = pq.split("?")[0]!;
    if (isWorkerPath(p)) return { ok: true, via: [...via, "worker"] };
    const r = matchRedirect(p, rules);
    if (r) {
      via.push(`${r.status} ${r.to}`);
      // A fragment survives a redirect unless the target sets its own.
      cur = r.to.includes("#") || !fragFromUrl ? r.to : `${r.to}#${fragFromUrl}`;
      continue;
    }
    const file = assetFor(outDir, p);
    if (!file) return { ok: false, via, problem: "404" };
    if (fragFromUrl && file.endsWith(".html")) {
      let html = htmlCache.get(file);
      if (html === undefined) htmlCache.set(file, (html = readFileSync(file, "utf-8")));
      if (!html.includes(`id="${fragFromUrl}"`)) return { ok: false, via, file, problem: `page loads, but #${fragFromUrl} is gone` };
    }
    return { ok: true, via, file };
  }
  return { ok: false, via, problem: "redirect loop" };
}

/** Every URL the static export serves, in registry form ("/about/", "/data/values.csv"). Skips build internals. */
export function builtUrls(files: string[]): string[] {
  return files
    .map((f) => "/" + f.split(path.sep).join("/"))
    .filter((u) => !/^\/(_next|pagefind)\//.test(u) && !/\/__next\.[^/]*$/.test(u) && !/\/index\.txt$/.test(u) && !/^\/_(redirects|headers)$/.test(u))
    .filter((u) => !/^\/404(\.html|\/index\.html)?$/.test(u))
    .map((u) => (u.endsWith("/index.html") ? u.slice(0, -"index.html".length) : u))
    .sort();
}
