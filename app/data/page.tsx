import { SearchMeta } from "@/components/SiteSearch";
import type { Metadata } from "next";
import Link from "next/link";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { pageMeta } from "@/lib/site";
import { DATASET_VERSION, FIELDS } from "@/lib/dataset";
import { ValuesTable } from "@/components/ValuesTable";
import { TOOLS } from "@/lib/mcp/server";

const MCP_URL = "https://www.stormwateratlas.com/mcp";

export const metadata: Metadata = pageMeta(
  "/data/",
  "Data downloads and dictionary",
  "Download the Stormwater Atlas as CSV or JSON: every manual, every extracted value with its source quote and check status, and the AI-reviewed values behind the model manual."
);

function readJson<T>(rel: string): T | null {
  const p = path.join(process.cwd(), "public/data", rel);
  return existsSync(p) ? (JSON.parse(readFileSync(p, "utf-8")) as T) : null;
}

const FILES = [
  { href: "/data/values.csv", name: "values.csv", what: "One row per extracted value: manual, state, field, value, unit, whether it is a minimum, maximum or design value, the hand-review verdict, source quote, page and citation-check result. The main research table." },
  { href: "/data/design-storms.csv", name: "design-storms.csv", what: "One row per design storm per manual, with what it is used for (water quality, channel protection, peak control, conveyance, flood) and the source sentence." },
  { href: "/data/manuals.csv", name: "manuals.csv", what: "One row per manual record: jurisdiction, level, edition, whose rules apply (coverage basis), quote-check counts and source links." },
  { href: "/data/ai-reviews.csv", name: "ai-reviews.csv", what: "Values reviewed by AI against their source text for the model manual, with verdict, page and quote. No person checked these. Also served under its old name, hand-checks.csv." },
  { href: "/data/esc-checks.csv", name: "esc-checks.csv", what: "Construction erosion and sediment control values reviewed by AI against state and local manuals (Part B of the model manual), with page and quote." },
  { href: "/downloads/model-manual.pdf", name: "model-manual.pdf", what: "The draft model manual as a paginated PDF (Letter), with contents, running heads and page numbers. Rebuilt with npm run manual:pdf." },
  { href: "/data/det-checks.csv", name: "det-checks.csv", what: "Detention, outlet and spillway values reviewed by AI against state, local and federal manuals (Section 7 of the model manual): spillway storm, freeboard, orifice size and coefficient, downstream analysis, pre-development baseline and more, with page and quote." },
  { href: "/data/hyd-checks.csv", name: "hyd-checks.csv", what: "Hydrology values reviewed by AI against state, local and federal manuals (Section 4 of the model manual): minimum time of concentration, sheet-flow length, rational-method area limit, impervious runoff coefficient and curve number, with page and quote." },
  { href: "/data/sd-checks.csv", name: "sd-checks.csv", what: "Site-design and volume-credit values reviewed by AI against state and local manuals (3.8–3.9 of the model manual): roof area per downspout, disconnection flow path and slope, soil restoration depth, tree credit and retention credits for each practice, with page and quote." },
  { href: "/data/pt-checks.csv", name: "pt-checks.csv", what: "Treatment and materials values reviewed by AI against state and local manuals (3.10 and 6.1 of the model manual): phosphorus and nitrogen removal targets, bioretention media sand, clay, organic matter and phosphorus limits, compost organic matter, media permeability and underdrain size, with page and quote." },
  { href: "/data/details-catalog.csv", name: "details-catalog.csv", what: "The standard details library: one row per detail with its publisher, number, title, type, the model manual clause it carries out, its license level and links to the owner's page and files. No drawing is redistributed in this file." },
  { href: "/data/details-sources.json", name: "details-sources.json", what: "The details sources registry: each publisher's terms, the license level the site applies, when the terms were checked and whether the files can be collected automatically." },
  { href: "/data/fp-checks.csv", name: "fp-checks.csv", what: "Floodplain and bridge values reviewed by AI against state and local manuals (8.8–8.9 of the model manual): lowest-floor freeboard above the base flood and above stormwater ponding, compensatory storage ratio, allowable rise, bridge design flood and low-chord freeboard, with page and quote." },
  { href: "/data/conv-checks.csv", name: "conv-checks.csv", what: "Conveyance values reviewed by AI against state, local and federal manuals (Section 8 of the model manual): storm drain, inlet, culvert and channel design storms, pipe size, velocity, cover and access spacing, HGL clearance, culvert headwater and channel freeboard, with page and quote." },
  { href: "/data/criteria.json", name: "criteria.json", what: "Every criterion key used in the *-checks.csv files, with its label, unit, group and the model manual clause it supports." },
  { href: "/data/dictionary.json", name: "dictionary.json", what: "Every field, its meaning, unit and fill rate." },
  { href: "/data/manuals.json", name: "manuals.json", what: "Index of all records (JSON API). Full records at /data/manuals/{slug}.json." },
  { href: "/data/schema.json", name: "schema.json", what: "Record shape and API endpoints." },
  { href: "/data/archive/drawings.csv", name: "archive/drawings.csv", what: "Standard drawings found in the atlas manuals (design archive), with practice, kind and a link to the PDF page." },
  { href: "/data/archive/examples.csv", name: "archive/examples.csv", what: "Worked design examples, sample plans and plan checklists in the atlas manuals (design archive)." },
  { href: "/data/programs/programs.json", name: "programs/programs.json", what: "Program results: what agencies tried (sweeping, catch basin cleaning, trash control and more), cost, results, evidence level and sources." },
  { href: "/data/programs/results.csv", name: "programs/results.csv", what: "One row per reported result or cost figure in the program records, with its source and page." },
  { href: "/data/programs/metrics.csv", name: "programs/metrics.csv", what: "Comparable numbers behind the program Compare page (cost per greened acre, cost per pound of phosphorus and more): as the source states them and in today's dollars, with the source and page." },
  { href: "/data/model-manual.md", name: "model-manual.md", what: "The draft model manual, as Markdown." },
  { href: "/data/training/requirements.json", name: "training/requirements.json", what: "Who must hold a credential or training to inspect construction sites, write a SWPPP or inspect permanent practices after construction, by state (and some cities and counties), each quoted from the permit, rule or statute with its link." },
  { href: "/data/training/materials.json", name: "training/materials.json", what: "Free inspection and maintenance training materials, with the license level that applies to each." },
];

export default function DataPage() {
  const dict = readJson<{ records_with_own_rules: number; records_excluding_stand_ins?: number; fields: Array<{ field: string; filled: number; fill_rate: number }> }>("dictionary.json");
  const ds = readJson<{ records: number; values: number; ai_reviewed_values?: number; hand_checked_values?: number; citation: string }>("dataset.json");
  const fill = new Map((dict?.fields ?? []).map((f) => [f.field, f]));
  return (
    <main className="w-data mx-auto space-y-10">
      <SearchMeta type="Resource" />
      <header className="max-w-3xl space-y-3">
        <h1 className="text-4xl sm:text-5xl lg:text-[3.25rem]">Data</h1>
        <p className="text-base leading-relaxed text-fg-secondary">
          The whole atlas is open for research: {ds?.records ?? "—"} manual records, {ds?.values.toLocaleString() ?? "—"} extracted
          values each with its source quote, and {ds?.ai_reviewed_values ?? ds?.hand_checked_values ?? "—"} values reviewed in a second AI pass against their source text. Dataset version{" "}
          <span className="font-semibold text-foreground">{DATASET_VERSION}</span>.
        </p>
        <p className="draft-note">
          Values are machine-extracted and checked against their quotes; a quote that matches does not prove the value
          is the right requirement. Every numeric value was then re-read against its quote in a second AI review pass and given a qualifier (minimum, maximum, design value); 48 were corrected and 52 removed. Prose and list fields are weaker (see the audit). Check the source before design use, and see the{" "}
          <Link href="/about/" className="text-water-link hover:underline">method</Link>.
        </p>
      </header>

      <section className="max-w-3xl space-y-3">
        <h2 className="text-xl font-semibold text-ink">Downloads</h2>
        <ul className="divide-y divide-edge rounded-lg border border-edge bg-surface">
          {FILES.map((f) => (
            <li key={f.href} className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:items-baseline sm:gap-4">
              <a href={f.href} download className="shrink-0 font-mono text-sm font-semibold text-water-link hover:underline sm:w-44">
                {f.name}
              </a>
              <span className="text-sm text-fg-secondary">{f.what}</span>
            </li>
          ))}
        </ul>
      </section>

      <section id="mcp" className="max-w-3xl scroll-mt-24 space-y-3">
        <h2 className="text-xl font-semibold text-ink">Use it from an AI assistant (MCP)</h2>
        <p className="text-sm text-fg-secondary">
          The atlas runs a read-only{" "}
          <a href="https://modelcontextprotocol.io/" className="text-water-link hover:underline">Model Context Protocol</a>{" "}
          server, so AI assistants and agents can search the same data and quote it with its source. No key or account.
          It reads the files above, so its answers always match the current dataset.
        </p>
        <p className="rounded-[10px] bg-surface-muted px-4 py-3 font-mono text-sm text-foreground">{MCP_URL}</p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-fg-secondary">
          <li>
            <span className="font-medium text-foreground">Claude, ChatGPT and other apps that take a remote MCP server:</span> add it as a custom
            connector with the address above.
          </li>
          <li>
            <span className="font-medium text-foreground">Claude Code:</span>{" "}
            <code className="rounded bg-surface-muted px-1 text-xs">claude mcp add --transport http stormwater-atlas {MCP_URL}</code>
          </li>
          <li>
            <span className="font-medium text-foreground">Tools that only run local servers:</span>{" "}
            <code className="rounded bg-surface-muted px-1 text-xs">npx mcp-remote {MCP_URL}</code>
          </li>
        </ul>
        <ul className="divide-y divide-edge rounded-lg border border-edge bg-surface">
          {TOOLS.map((t) => (
            <li key={t.name} className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:items-baseline sm:gap-4">
              <code className="shrink-0 font-mono text-sm font-semibold text-foreground sm:w-56">{t.name}</code>
              <span className="text-sm text-fg-secondary">{t.description}</span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-fg-muted">
          The server tells assistants to check each record&rsquo;s coverage basis and quote check, and to have users verify against the
          agency&rsquo;s current document before design use.
        </p>
      </section>

      <section className="max-w-3xl space-y-2">
        <h2 className="text-xl font-semibold text-ink">Cite and reuse</h2>
        <p className="rounded-[10px] bg-surface-muted px-4 py-3 font-mono text-sm text-foreground">{ds?.citation}</p>
        <p className="text-sm text-fg-secondary">
          The data and the draft manual are licensed{" "}
          <a href="https://creativecommons.org/licenses/by/4.0/" className="text-water-link hover:underline">CC BY 4.0</a>: reuse them freely,
          crediting Stormwater Atlas. Quoted excerpts and the source manuals stay the copyright of their issuing agencies (see{" "}
          <a href="https://github.com/scott-jeffers/usa-stormwater/blob/main/NOTICE" className="text-water-link hover:underline">NOTICE</a>). Code is MIT. Changes between versions are listed in the{" "}
          <a href="https://github.com/scott-jeffers/usa-stormwater/blob/main/CHANGELOG.md" className="text-water-link hover:underline">changelog</a>; a{" "}
          <a href="https://github.com/scott-jeffers/usa-stormwater/blob/main/CITATION.cff" className="text-water-link hover:underline">CITATION.cff</a> file is in the repository.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-ink">Data dictionary</h2>
        <p className="max-w-3xl text-sm text-fg-secondary">
          Fill rate is the share of the {dict?.records_excluding_stand_ins ?? "—"} records that are not stand-ins (an agency&rsquo;s own manual, or a state or regional manual it adopts) that state the field; {dict?.records_with_own_rules ?? "—"} of them set their own rules.
          Each numeric value carries a qualifier (min, max, design, typical, range or average) in values.csv and in the API (design_parameters.value_qualifiers).
        </p>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Field</th>
                <th>Meaning</th>
                <th>Unit</th>
                <th className="text-right">Filled</th>
                <th className="text-right">Fill rate</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(FIELDS).map(([field, m]) => {
                const f = fill.get(field);
                return (
                  <tr key={field}>
                    <td>
                      <div className="font-medium text-foreground">{m.label}</div>
                      <div className="font-mono text-xs text-fg-faint">{field}</div>
                    </td>
                    <td className="min-w-[16rem] text-fg-secondary">{m.meaning}</td>
                    <td className="whitespace-nowrap">{m.unit || "—"}</td>
                    <td className="text-right tabular-nums">{f?.filled ?? "—"}</td>
                    <td className="text-right tabular-nums">{f ? `${Math.round(f.fill_rate * 100)}%` : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-ink">Browse values</h2>
        <p className="max-w-3xl text-sm text-fg-secondary">
          Every numeric value in values.csv. Filter by field and state, sort any column, and open the record to see the quote in context.
        </p>
        <ValuesTable fields={Object.entries(FIELDS).filter(([, m]) => m.type === "number").map(([k, m]) => ({ key: k, label: m.label, unit: m.unit }))} />
      </section>
    </main>
  );
}
