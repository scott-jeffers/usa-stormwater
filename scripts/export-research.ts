/**
 * Research downloads, built after export-data:
 *
 *   public/data/manuals.csv       one row per manual record
 *   public/data/values.csv        long format: one row per extracted value, with quote, page, check
 *   public/data/ai-reviews.csv    values reviewed by AI for the model manual
 *   public/data/hand-checks.csv   the same file under its old name (kept for existing links)
 *   public/data/criteria.json     criterion keys used in the *-checks.csv files: label, unit, model-manual clause
 *   public/data/dictionary.json   every field: meaning, unit, type, fill rate
 *   public/data/dataset.json      dataset version, counts, citation
 *   public/data/model-manual.md   the model manual source (public/manual/ would clash with the /manual/ route)
 *
 *   npx tsx scripts/export-research.ts
 */
import { DETAIL_TYPE_CLAUSE, loadDetailSources, loadDetails } from "../lib/details";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, copyFileSync } from "node:fs";
import path from "node:path";
import { DATASET_VERSION, FIELDS } from "../lib/dataset";
import { METRICS, type MetricKey } from "../lib/programs";
import { CPI_BASE_YEAR, toBaseDollars } from "../lib/cpi";
import { CRITERIA } from "../lib/requirements";

const ROOT = process.cwd();
const PUB = path.join(ROOT, "public/data");
const REC_DIR = path.join(PUB, "manuals");


export function csvCell(v: unknown): string {
  if (v == null) return "";
  const s = Array.isArray(v) ? v.join("; ") : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
const row = (xs: unknown[]) => xs.map(csvCell).join(",");

type Rec = Record<string, any>;
const get = (o: Rec, p: string) => p.split(".").reduce<any>((a, k) => (a == null ? a : a[k]), o);
const present = (v: unknown) => v != null && v !== "" && !(Array.isArray(v) && v.length === 0);

function main() {
  if (!existsSync(REC_DIR)) throw new Error("run export-data first");
  const recs: Rec[] = readdirSync(REC_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => ({ slug: f.slice(0, -5), ...JSON.parse(readFileSync(path.join(REC_DIR, f), "utf-8")) }));

  const mHead = ["slug", "jurisdiction", "level", "state", "title", "agency_category", "edition", "adopted_or_effective", "last_revised", "coverage_basis", "design_from", "values_filled", "quotes_exact", "quotes_fuzzy", "quotes_unverifiable", "quotes_fail", "needs_review", "pdf_url", "landing_url", "page_url"];
  const mRows = [row(mHead)];
  const vHead = ["slug", "state", "level", "coverage_basis", "field", "label", "value", "unit", "qualifier", "basis", "hand_review", "quote", "page_or_section", "check", "check_page", "atlas_url"];
  const review = existsSync(path.join(ROOT, "data/qa/value-review.json")) ? (JSON.parse(readFileSync(path.join(ROOT, "data/qa/value-review.json"), "utf-8")).values as Record<string, Rec>) : {};
  const sRows = [row(["slug", "state", "level", "coverage_basis", "years", "main_purpose", "purposes", "quote", "page", "atlas_url"])];
  const vRows = [row(vHead)];
  const fill: Record<string, number> = Object.fromEntries(Object.keys(FIELDS).map((k) => [k, 0]));
  let own = 0; // records that are not stand-ins (own, issuer, state or regional manual): base of fill rates
  let ownRules = 0; // records with their own rules (coverage basis own or issuer)
  let aiReviewed = 0; // values with a second-AI-pass verdict

  for (const r of recs) {
    const md = r.document_metadata ?? {};
    const cc = r.citation_check ?? {};
    const counts = cc.counts ?? {};
    const isOwn = r.coverage_basis !== "stand_in";
    if (isOwn) own++;
    if (r.coverage_basis === "own" || r.coverage_basis === "issuer") ownRules++;
    let filled = 0;
    for (const [field, meta] of Object.entries(FIELDS)) {
      let v = get(r, field);
      if (!present(v)) continue;
      if (field === "design_parameters.design_storms")
        v = (v as Rec[]).map((st) => `${st.years}-yr: ${(st.purposes ?? []).join("+")}`);
      filled++;
      if (isOwn) fill[field]!++;
      const ev = (r.evidence ?? []).find((e: Rec) => e.field === field);
      const chk = (cc.excerpts ?? []).find((e: Rec) => e.field === field);
      if (field.startsWith("design_parameters.") && review[`${r.slug}|${field.slice(18)}`]?.verdict) aiReviewed++;
      vRows.push(
        row([r.slug, md.state_code, md.jurisdiction_level, r.coverage_basis, field, meta.label, v, meta.unit,
          field.startsWith("design_parameters.") ? r.design_parameters?.value_qualifiers?.[field.slice(18)] : undefined,
          field === "design_parameters.wqv_depth_inches" ? r.design_parameters?.wqv_basis : undefined,
          field.startsWith("design_parameters.") ? review[`${r.slug}|${field.slice(18)}`]?.verdict : undefined,
          ev?.excerpt, ev?.page_or_section, chk?.status ?? (ev ? "unchecked" : "no_quote"), chk?.page, `https://www.stormwateratlas.com/${r.slug}/`])
      );
    }
    for (const st of r.design_parameters?.design_storms ?? [])
      sRows.push(row([r.slug, md.state_code, md.jurisdiction_level, r.coverage_basis, st.years, st.purposes?.[0], st.purposes, st.quote, st.page, `https://www.stormwateratlas.com/${r.slug}/`]));
    mRows.push(
      row([r.slug, md.jurisdiction_name, md.jurisdiction_level, md.state_code, md.document_title, md.issuing_agency_category, md.version_or_edition, md.adoption_or_effective_date, md.last_revised_date, r.coverage_basis, r.design_from, filled, counts.exact, counts.fuzzy, counts.unverifiable, counts.fail, r.extraction_quality?.needs_human_review, r.source?.document_url, r.source?.landing_page_url, `https://www.stormwateratlas.com/${r.slug}/`])
    );
  }
  writeFileSync(path.join(PUB, "manuals.csv"), mRows.join("\n") + "\n");
  writeFileSync(path.join(PUB, "values.csv"), vRows.join("\n") + "\n");
  writeFileSync(path.join(PUB, "design-storms.csv"), sRows.join("\n") + "\n");

  const hcSrc = path.join(ROOT, "data/national/hand-checks.json");
  let hcN = 0;
  if (existsSync(hcSrc)) {
    const hc = JSON.parse(readFileSync(hcSrc, "utf-8")).values as Rec[];
    hcN = hc.length;
    const h = [row(["n", "criterion", "state", "slug", "value", "verdict", "source", "page", "quote", "note"])];
    for (const v of hc) h.push(row([v.n, v.param, v.state, v.slug, v.value, v.verdict, v.source ?? "record", v.page, v.quote, v.note ?? v.reason]));
    writeFileSync(path.join(PUB, "ai-reviews.csv"), h.join("\n") + "\n");
    // Old name, kept so existing links and scripts keep working. "Hand" meant a second AI pass, not a person.
    writeFileSync(path.join(PUB, "hand-checks.csv"), h.join("\n") + "\n");
  }

  const escSrc = path.join(ROOT, "data/national/esc-checks.json");
  if (existsSync(escSrc)) {
    const ev = JSON.parse(readFileSync(escSrc, "utf-8")).values as Rec[];
    const h = [row(["n", "criterion", "state", "slug", "level", "value", "verdict", "page", "quote", "note"])];
    for (const v of ev) h.push(row([v.n, v.param, v.state, v.slug, v.level, v.value, v.verdict, v.page, v.quote, v.note ?? v.reason]));
    writeFileSync(path.join(PUB, "esc-checks.csv"), h.join("\n") + "\n");
  }

  const detSrc = path.join(ROOT, "data/national/det-checks.json");
  if (existsSync(detSrc)) {
    const dv = JSON.parse(readFileSync(detSrc, "utf-8")).values as Rec[];
    const h = [row(["n", "criterion", "state", "slug", "level", "value", "category", "verdict", "page", "quote"])];
    for (const v of dv) h.push(row([v.n, v.param, v.state, v.slug, v.level, v.value, v.category, v.verdict, v.page, v.quote]));
    writeFileSync(path.join(PUB, "det-checks.csv"), h.join("\n") + "\n");
  }

  const convSrc = path.join(ROOT, "data/national/conv-checks.json");
  if (existsSync(convSrc)) {
    const cv = JSON.parse(readFileSync(convSrc, "utf-8")).values as Rec[];
    const h = [row(["n", "criterion", "state", "slug", "level", "value", "verdict", "page", "quote"])];
    for (const v of cv) h.push(row([v.n, v.param, v.state, v.slug, v.level, v.value, v.verdict, v.page, v.quote]));
    writeFileSync(path.join(PUB, "conv-checks.csv"), h.join("\n") + "\n");
  }

  const hydSrc = path.join(ROOT, "data/national/hyd-checks.json");
  if (existsSync(hydSrc)) {
    const hv = JSON.parse(readFileSync(hydSrc, "utf-8")).values as Rec[];
    const h = [row(["n", "criterion", "state", "slug", "level", "value", "verdict", "page", "quote"])];
    for (const v of hv) h.push(row([v.n, v.param, v.state, v.slug, v.level, v.value, v.verdict, v.page, v.quote]));
    writeFileSync(path.join(PUB, "hyd-checks.csv"), h.join("\n") + "\n");
  }

  const sdSrc = path.join(ROOT, "data/national/sd-checks.json");
  if (existsSync(sdSrc)) {
    const sv = JSON.parse(readFileSync(sdSrc, "utf-8")).values as Rec[];
    const h = [row(["n", "criterion", "state", "slug", "level", "value", "verdict", "page", "quote"])];
    for (const v of sv) h.push(row([v.n, v.param, v.state, v.slug, v.level, v.value, v.verdict, v.page, v.quote]));
    writeFileSync(path.join(PUB, "sd-checks.csv"), h.join("\n") + "\n");
  }

  const ptSrc = path.join(ROOT, "data/national/pt-checks.json");
  if (existsSync(ptSrc)) {
    const pv = JSON.parse(readFileSync(ptSrc, "utf-8")).values as Rec[];
    const h = [row(["n", "criterion", "state", "slug", "level", "value", "verdict", "page", "quote"])];
    for (const v of pv) h.push(row([v.n, v.param, v.state, v.slug, v.level, v.value, v.verdict, v.page, v.quote]));
    writeFileSync(path.join(PUB, "pt-checks.csv"), h.join("\n") + "\n");
  }

  const fpSrc = path.join(ROOT, "data/national/fp-checks.json");
  if (existsSync(fpSrc)) {
    const fv = JSON.parse(readFileSync(fpSrc, "utf-8")).values as Rec[];
    const h = [row(["n", "criterion", "state", "slug", "level", "value", "verdict", "page", "quote"])];
    for (const v of fv) h.push(row([v.n, v.param, v.state, v.slug, v.level, v.value, v.verdict, v.page, v.quote]));
    writeFileSync(path.join(PUB, "fp-checks.csv"), h.join("\n") + "\n");
  }

  // Labels for the criterion keys in the *-checks.csv files (read by the MCP server).
  const criteria = CRITERIA.map(({ key, label, short, unit, group, clause, source, means }) => ({ key, label, short, unit, group, clause: clause ?? null, source, means }));
  writeFileSync(path.join(PUB, "criteria.json"), JSON.stringify({ criteria }, null, 2) + "\n");

  // design archive: JSON as built, plus flat CSVs
  const arch = path.join(ROOT, "data/archive");
  if (existsSync(arch)) {
    const outDir = path.join(PUB, "archive");
    mkdirSync(outDir, { recursive: true });
    for (const f of ["libraries.json", "drawings.json", "examples.json", "sample-plans-external.json"])
      if (existsSync(path.join(arch, f))) copyFileSync(path.join(arch, f), path.join(outDir, f));
    const link = (pdf: string | null, p: number) => (pdf ? `${pdf}#page=${p}` : "");
    if (existsSync(path.join(arch, "drawings.json"))) {
      const d = JSON.parse(readFileSync(path.join(arch, "drawings.json"), "utf-8")).drawings as Rec[];
      writeFileSync(path.join(outDir, "drawings.csv"), [row(["slug", "page", "title", "kind", "practices", "pdf_page_url"]), ...d.map((x) => row([x.slug, x.page, x.title, x.kind, x.practices, link(x.pdf, x.page)]))].join("\n") + "\n");
    }
    if (existsSync(path.join(arch, "examples.json"))) {
      const e = JSON.parse(readFileSync(path.join(arch, "examples.json"), "utf-8")).examples as Rec[];
      writeFileSync(path.join(outDir, "examples.csv"), [row(["slug", "first_page", "last_page", "kind", "title", "practices", "topic", "pdf_page_url"]), ...e.map((x) => row([x.slug, x.pages[0], x.pages[1], x.kind, x.title, x.practices, x.topic, link(x.pdf, x.pages[0])]))].join("\n") + "\n");
    }
  }

  // program results: JSON as curated, plus one CSV row per reported figure
  const progSrc = path.join(ROOT, "data/programs/programs.json");
  if (existsSync(progSrc)) {
    const outDir = path.join(PUB, "programs");
    mkdirSync(outDir, { recursive: true });
    copyFileSync(progSrc, path.join(outDir, "programs.json"));
    const progs = JSON.parse(readFileSync(progSrc, "utf-8")).programs as Rec[];
    const h = [row(["program_id", "title", "evidence", "topics", "states", "period", "figure_type", "label", "value", "note", "source_title", "source_url", "cited_at", "check_status"])];
    for (const p of progs) {
      const src = (id: string) => (p.sources as Rec[]).find((s) => s.id === id) ?? {};
      const figs: [string, Rec][] = [...(p.results as Rec[]).map((r): [string, Rec] => ["result", r]), ...((p.cost?.figures ?? []) as Rec[]).map((r): [string, Rec] => ["cost", r])];
      for (const [t, r] of figs) h.push(row([p.id, p.title, p.evidence, (p.topics as string[]).join(";"), (p.place.states as string[]).join(";"), p.period, t, r.label, r.value, r.note ?? "", src(r.cite.source).title, src(r.cite.source).url, r.cite.at, p.check.status]));
    }
    writeFileSync(path.join(outDir, "results.csv"), h.join("\n") + "\n");
    // comparable measures: as stated and restated in base-year dollars
    const mh = [row(["program_id", "title", "evidence", "metric", "metric_label", "unit", "point", "value", "low", "high", "dollar_year", `value_${CPI_BASE_YEAR}`, `low_${CPI_BASE_YEAR}`, `high_${CPI_BASE_YEAR}`, "basis", "note", "source_title", "source_url", "cited_at"])];
    const r2 = (v: number | null | undefined) => (v == null ? "" : Math.round(v * 100) / 100);
    for (const p of progs) {
      for (const m of (p.metrics ?? []) as Rec[]) {
        const def = METRICS[m.metric as MetricKey];
        const adj = (v: number | null | undefined) => (v == null ? null : def.dollars ? toBaseDollars(v, m.dollar_year) : v);
        const s = (p.sources as Rec[]).find((x) => x.id === m.cite.source) ?? {};
        mh.push(row([p.id, p.title, p.evidence, m.metric, def.label, def.unit, m.label, m.value ?? "", m.low ?? "", m.high ?? "", m.dollar_year ?? "", def.dollars ? r2(adj(m.value)) : "", def.dollars ? r2(adj(m.low)) : "", def.dollars ? r2(adj(m.high)) : "", m.basis, m.note ?? "", s.title, s.url, m.cite.at]));
      }
    }
    writeFileSync(path.join(outDir, "metrics.csv"), mh.join("\n") + "\n");
  }

  // details library: one row per detail, owner's links only (no file is redistributed from here)
  if (existsSync(path.join(ROOT, "data/details/catalog.json"))) {
    const srcs = new Map(loadDetailSources().map((x) => [x.id, x]));
    const d = loadDetails();
    writeFileSync(
      path.join(PUB, "details-catalog.csv"),
      [row(["id", "publisher", "owner", "state", "number", "title", "detail_type", "model_manual_clause", "license_level", "formats", "owner_page", "owner_files", "retrieved"]),
        ...d.map((x) => row([x.id, srcs.get(x.source)?.name, srcs.get(x.source)?.owner, x.state, x.number, x.title, x.detail_type, DETAIL_TYPE_CLAUSE[x.detail_type] ?? "", x.license_level, x.formats, x.page_url, x.files.map((f) => f.url), x.retrieved]))].join("\n") + "\n",
    );
    copyFileSync(path.join(ROOT, "data/details/sources.json"), path.join(PUB, "details-sources.json"));
  }

  const dictionary = {
    dataset_version: DATASET_VERSION,
    note: "fill_rate is the share of the records that are not stand-ins (own, issuer, and those adopting a state or regional manual) that state the field.",
    records_excluding_stand_ins: own,
    records_with_own_rules: ownRules,
    fields: Object.entries(FIELDS).map(([field, m]) => ({ field, ...m, filled: fill[field], fill_rate: own ? Math.round((fill[field]! / own) * 1000) / 1000 : 0 })),
  };
  writeFileSync(path.join(PUB, "dictionary.json"), JSON.stringify(dictionary, null, 2) + "\n");

  const dataset = {
    name: "Stormwater Atlas",
    version: DATASET_VERSION,
    generated_at: new Date().toISOString(),
    records: recs.length,
    records_with_own_rules: ownRules,
    records_excluding_stand_ins: own,
    values: vRows.length - 1,
    ai_reviewed_values: aiReviewed, // values in values.csv with a verdict from the second AI review pass
    model_manual_evidence_values: hcN, // rows of ai-reviews.csv (state-level values reviewed by AI for the model manual)
    hand_checked_values: hcN, // deprecated: old name of model_manual_evidence_values (AI review, not a person)
    license: "CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) for the original structured data and the draft model manual; code is MIT. Quoted excerpts and the source manuals remain the copyright of their issuing agencies (see NOTICE).",
    license_spdx: "CC-BY-4.0",
    citation: `Stormwater Atlas (${DATASET_VERSION}). U.S. stormwater design manual database. https://www.stormwateratlas.com/data/`,
    changelog: "https://github.com/scott-jeffers/usa-stormwater/blob/main/CHANGELOG.md",
    files: ["/data/manuals.csv", "/data/values.csv", "/data/design-storms.csv", "/data/ai-reviews.csv", "/data/esc-checks.csv", "/data/det-checks.csv", "/data/conv-checks.csv", "/data/hyd-checks.csv", "/data/sd-checks.csv", "/data/pt-checks.csv", "/data/fp-checks.csv", "/data/criteria.json", "/data/details-catalog.csv", "/data/details-sources.json", "/data/dictionary.json", "/data/manuals.json", "/data/schema.json"],
  };
  writeFileSync(path.join(PUB, "dataset.json"), JSON.stringify(dataset, null, 2) + "\n");

  const man = path.join(ROOT, "content/manual/model-manual.md");
  if (existsSync(man)) {
    copyFileSync(man, path.join(PUB, "model-manual.md"));
  }
  console.log(`research export: ${recs.length} records, ${vRows.length - 1} values, ${hcN} hand checks`);
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("export-research.ts")) main();
