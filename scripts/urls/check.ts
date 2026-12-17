/**
 * Keep every URL we ever published working.
 *
 *   npm run urls:check            after `npm run build`: every URL in urls/published.txt must
 *                                 still load from ./out (directly, through public/_redirects,
 *                                 or through the Worker), and its #anchor must still exist.
 *   npm run urls:check -- --strict  also fail when the build serves a URL that is not yet in
 *                                 urls/published.txt (CI uses this, so new pages get recorded).
 *   npm run urls:record           add the build's new URLs to urls/published.txt. Never removes.
 *
 * When a check fails, do not delete the line: add a redirect in public/_redirects
 * to the page that now has that content.
 */
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { builtUrls, parseRedirects, resolveUrl } from "../../lib/urls/resolve";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "out");
const REGISTRY = path.join(ROOT, "urls/published.txt");
const args = new Set(process.argv.slice(2));

if (!existsSync(path.join(OUT, "index.html"))) {
  console.error("No ./out build found. Run `npm run build` first.");
  process.exit(2);
}

const registryText = readFileSync(REGISTRY, "utf-8");
const published = registryText.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
const publishedSet = new Set(published);
const rules = parseRedirects(readFileSync(path.join(ROOT, "public/_redirects"), "utf-8"));
const built = builtUrls(readdirSync(OUT, { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => path.relative(OUT, path.join(d.parentPath, d.name))));

if (args.has("--record")) {
  const fresh = built.filter((u) => !publishedSet.has(u));
  if (fresh.length) writeFileSync(REGISTRY, registryText.replace(/\n*$/, "\n") + fresh.join("\n") + "\n");
  console.log(`Recorded ${fresh.length} new URL(s) in urls/published.txt.`);
}

const broken = published.map((u) => ({ u, r: resolveUrl(OUT, u, rules) })).filter((x) => !x.r.ok);
const unrecorded = args.has("--record") ? [] : built.filter((u) => !publishedSet.has(u));

console.log(`Checked ${published.length} published URLs against the build: ${broken.length} broken.`);
for (const { u, r } of broken) console.log(`  BROKEN ${u}  (${[...r.via, r.problem].join(" -> ")})`);
if (broken.length) {
  console.log("\nA URL that was published must keep working. Add a redirect for each one in public/_redirects,");
  console.log("or restore the anchor. Do not delete lines from urls/published.txt.");
}
if (unrecorded.length) {
  console.log(`\n${unrecorded.length} URL(s) served by this build are not in urls/published.txt yet, e.g.:`);
  for (const u of unrecorded.slice(0, 10)) console.log(`  NEW ${u}`);
  console.log("Run `npm run urls:record` and commit urls/published.txt.");
}
process.exit(broken.length || (args.has("--strict") && unrecorded.length) ? 1 : 0);
