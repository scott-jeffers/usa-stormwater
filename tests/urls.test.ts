import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { clauseId, loadManual } from "../lib/manual/parse";
import { builtUrls, matchRedirect, misplacedStaticRules, parseRedirects } from "../lib/urls/resolve";

const recorded = JSON.parse(readFileSync("urls/manual-anchors.json", "utf-8")) as Record<string, string>;
const aliases = JSON.parse(readFileSync("urls/manual-anchor-aliases.json", "utf-8")) as Record<string, string>;
const manual = loadManual();
const current = new Map<string, string>([
  ...manual.sections.map((s) => [s.id, s.title] as [string, string]),
  ...manual.clauses.map((c) => [clauseId(c.number), c.title ?? ""] as [string, string]),
]);

test("every model manual anchor ever published still points at the same section or clause", () => {
  const problems: string[] = [];
  for (const [id, title] of Object.entries(recorded)) {
    if (aliases[id]) {
      if (!current.has(aliases[id]!)) problems.push(`alias ${id} -> ${aliases[id]} points at an anchor that does not exist`);
      continue;
    }
    if (!current.has(id)) problems.push(`#${id} ("${title}") is gone`);
    else if (current.get(id) !== title) problems.push(`#${id} was "${title}", is now "${current.get(id)}"`);
  }
  assert.deepEqual(
    problems,
    [],
    "Shared links to /manual/#... must keep landing on the same provision. If you only reworded a title, update urls/manual-anchors.json. " +
      "If you renumbered, prefer giving new provisions new numbers; otherwise map each old id to its new id in urls/manual-anchor-aliases.json " +
      "and record the moved provision under its new id in urls/manual-anchors.json."
  );
});

test("every current manual anchor is recorded (so it is protected from now on)", () => {
  const missing = [...current.keys()].filter((id) => !(id in recorded));
  assert.deepEqual(missing, [], "Add the new ids and titles to urls/manual-anchors.json.");
});

test("redirect rules: first match wins and splats", () => {
  const rules = parseRedirects("# c\n/a/b/  /x/#y  301\n/a/*  /z/  301\n/s/*  /t/:splat 301\n");
  assert.equal(matchRedirect("/a/b/", rules)?.to, "/x/#y");
  assert.equal(matchRedirect("/a/c/", rules)?.to, "/z/");
  assert.equal(matchRedirect("/s/k.csv", rules)?.to, "/t/k.csv");
  assert.equal(matchRedirect("/q/", rules), undefined);
});

test("built URL list skips build internals", () => {
  assert.deepEqual(builtUrls(["index.html", "about/index.html", "_next/x.js", "about/__next.a.txt", "about/index.txt", "data/values.csv", "_redirects", "404.html"]), ["/", "/about/", "/data/values.csv"]);
});

test("the old Markdown link to the manual source redirects", () => {
  const rules = parseRedirects(readFileSync("public/_redirects", "utf-8"));
  assert.equal(matchRedirect("/manual/model-manual.md", rules)?.to, "/data/model-manual.md");
  assert.equal(matchRedirect("/tools/detention/", rules)?.to, "/manual/#appendix-c-worked-example-detention-basin");
  assert.equal(matchRedirect("/national/practices/bioretention/", rules)?.to, "/manual/#c-6-1");
  assert.equal(matchRedirect("/national/anything-else/", rules)?.to, "/manual/");
});

test("public/_redirects lists every exact-path rule above the wildcard rules (Cloudflare ignores them otherwise)", () => {
  const rules = parseRedirects(readFileSync("public/_redirects", "utf-8"));
  assert.deepEqual(misplacedStaticRules(rules).map((r) => r.from), []);
});

test("a static rule below a wildcard rule loses to it, but still applies where no wildcard matches", () => {
  const rules = parseRedirects("/a/*  /z/  301\n/a/b/  /x/  301\n/q/  /r/  301\n");
  assert.equal(matchRedirect("/a/b/", rules)?.to, "/z/");
  assert.equal(matchRedirect("/q/", rules)?.to, "/r/");
});
