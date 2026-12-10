/**
 * One-time copy of the human review answers from the old Netlify site
 * (Netlify Blobs, read through GET /api/review) into the Cloudflare KV namespace
 * that functions/api/review.ts now uses.
 *
 * Run by .github/workflows/migrate-review.yml, or locally:
 *   REVIEW_KEY=... CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... \
 *   npx tsx scripts/migrate-review-to-kv.ts [--source https://www.stormwateratlas.com] [--dry-run]
 * or, with the GET /api/review response already saved to a file:
 *   npx tsx scripts/migrate-review-to-kv.ts --answers-file answers.json [--dry-run]
 *
 * Safe to re-run: each answer is written under its reviewer/item key, and an
 * answer already in KV is only replaced when the source copy was saved later.
 */
import { readFileSync } from "node:fs";
import { storeKey, type Answer } from "../lib/review/core";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function need(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Set ${name}`);
  return v;
}

const source = arg("--source") ?? "https://www.stormwateratlas.com";
const answersFile = arg("--answers-file");
const dryRun = process.argv.includes("--dry-run");
const namespace = readFileSync("wrangler.jsonc", "utf8").match(/"binding":\s*"REVIEW",\s*"id":\s*"([0-9a-f]{32})"/)?.[1];
if (!namespace) throw new Error("Could not find the REVIEW KV namespace id in wrangler.jsonc");

async function main() {
  let body: { answers: Answer[]; total: number };
  if (answersFile) {
    body = JSON.parse(readFileSync(answersFile, "utf8"));
  } else {
    const res = await fetch(new URL("/api/review", source), { headers: { "X-Review-Key": need("REVIEW_KEY") } });
    if (!res.ok) throw new Error(`GET ${source}/api/review answered HTTP ${res.status}`);
    body = (await res.json()) as typeof body;
  }
  if (!Array.isArray(body.answers)) throw new Error("No answers array in the source response");
  console.log(`Read ${body.answers.length} answers from ${answersFile ?? source} (sample of ${body.total}).`);

  const api = `https://api.cloudflare.com/client/v4/accounts/${need("CLOUDFLARE_ACCOUNT_ID")}/storage/kv/namespaces/${namespace}`;
  const auth = { Authorization: `Bearer ${need("CLOUDFLARE_API_TOKEN")}` };

  const writes: { key: string; value: string }[] = [];
  let kept = 0;
  for (const a of body.answers) {
    const key = storeKey(a.reviewer, a.id);
    const existing = await fetch(`${api}/values/${encodeURIComponent(key)}`, { headers: auth });
    if (existing.ok) {
      const current = (await existing.json()) as Answer;
      if (current.saved_at >= a.saved_at) {
        kept++;
        continue;
      }
    } else if (existing.status !== 404) {
      throw new Error(`Reading ${key} from KV answered HTTP ${existing.status}: ${await existing.text()}`);
    }
    writes.push({ key, value: JSON.stringify(a) });
  }
  console.log(`${writes.length} to write, ${kept} already up to date in KV.`);
  if (dryRun || writes.length === 0) return;

  for (let i = 0; i < writes.length; i += 1000) {
    const put = await fetch(`${api}/bulk`, {
      method: "PUT",
      headers: { ...auth, "Content-Type": "application/json" },
      body: JSON.stringify(writes.slice(i, i + 1000)),
    });
    if (!put.ok) throw new Error(`KV bulk write answered HTTP ${put.status}: ${await put.text()}`);
  }
  console.log(`Wrote ${writes.length} answers to KV.`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
