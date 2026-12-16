/**
 * Stormwater Atlas MCP server.
 *
 * A stateless, read-only Model Context Protocol server (Streamable HTTP, JSON
 * responses) over the files the site already publishes under /data/. It holds
 * no data of its own: every tool reads the same CSV and JSON that people and
 * scripts download, so answers always match the published dataset.
 *
 * Served by worker/mcp.ts (Cloudflare Worker) at https://www.stormwateratlas.com/mcp
 */
import { parseCsv } from "./csv";

export const SERVER_NAME = "stormwater-atlas";
export const SERVER_TITLE = "Stormwater Atlas";
export const SERVER_VERSION = "1.0.0";

/** Protocol versions this server speaks, newest first. */
export const PROTOCOL_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const CACHE_MS = 5 * 60 * 1000;

export const INSTRUCTIONS = [
  "Stormwater Atlas is an open research database of U.S. stormwater design manuals: numeric design requirements with the source quote and PDF page, a state-by-state map of stormwater inspector and SWPPP credentials, a library of agency standard detail sheets (linked, not redistributed), and a draft national model manual.",
  "How to use the data:",
  "- Before quoting a jurisdiction, check coverage_basis. 'stand_in' means the page shows another jurisdiction's manual as a placeholder; those values are NOT that place's requirements. 'state_manual' or 'regional_manual' means the place adopts a shared manual.",
  "- Check the 'check' / citation_check field: 'exact' or 'fuzzy' means the quote was found in the source PDF text. That proves the text exists, not that it was read correctly. 'ai_review' holds the verdict of a second AI review pass that re-read the value against its quote (no person has checked it); 'hand_review' is the same verdict under its old name.",
  "- The model manual is a public review draft for discussion, not an adopted regulation.",
  "- Always tell users to verify against the current official agency document linked in each record before design use.",
  "- Cite as: Stormwater Atlas (dataset version), https://www.stormwateratlas.com/data/ (data CC BY 4.0).",
].join("\n");

// ---------------------------------------------------------------------------
// Data access

export type Fetcher = (path: string) => Promise<string>;

/** Reads /data files through `fetcher` and keeps them in memory for a few minutes. */
export class AtlasData {
  private cache = new Map<string, { at: number; value: Promise<unknown> }>();

  constructor(
    private readonly fetcher: Fetcher,
    private readonly now: () => number = Date.now
  ) {}

  private cached<T>(key: string, load: () => Promise<T>): Promise<T> {
    const hit = this.cache.get(key);
    if (hit && this.now() - hit.at < CACHE_MS) return hit.value as Promise<T>;
    const value = load();
    this.cache.set(key, { at: this.now(), value });
    value.catch(() => this.cache.delete(key));
    return value;
  }

  json<T = unknown>(path: string): Promise<T> {
    return this.cached(path, async () => JSON.parse(await this.fetcher(path)) as T);
  }

  csv(path: string): Promise<Record<string, string>[]> {
    return this.cached(path, async () => parseCsv(await this.fetcher(path)));
  }

  text(path: string): Promise<string> {
    return this.cached(path, () => this.fetcher(path));
  }
}

/** Fetcher that reads from a site origin, e.g. https://www.stormwateratlas.com */
export function httpFetcher(origin: string, fetchImpl: typeof fetch = fetch): Fetcher {
  return async (path: string) => {
    const res = await fetchImpl(new URL(path, origin), { headers: { accept: "application/json, text/csv, text/plain" } });
    if (!res.ok) throw new ToolError(res.status === 404 ? `Not found: ${path}` : `Could not read ${path} (HTTP ${res.status})`);
    return res.text();
  };
}

class ToolError extends Error {}

// ---------------------------------------------------------------------------
// Helpers

type Args = Record<string, unknown>;

function str(args: Args, key: string): string | undefined {
  const v = args[key];
  if (v === undefined || v === null || v === "") return undefined;
  if (typeof v !== "string") throw new ToolError(`'${key}' must be a string`);
  return v.trim();
}

function bool(args: Args, key: string): boolean {
  const v = args[key];
  return v === true || v === "true";
}

function limitOf(args: Args): number {
  const v = args.limit;
  if (v === undefined || v === null) return DEFAULT_LIMIT;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 1) throw new ToolError("'limit' must be a positive number");
  return Math.min(Math.floor(n), MAX_LIMIT);
}

function levelOf(args: Args): string | undefined {
  const l = str(args, "level")?.toLowerCase().replace(/\s+/g, "_");
  if (!l) return undefined;
  const level = l === "city" || l === "town" ? "municipality" : l;
  if (!LEVELS.includes(level)) throw new ToolError(`'level' must be one of ${LEVELS.join(", ")}`);
  return level;
}

function stateOf(args: Args): string | undefined {
  const s = str(args, "state");
  if (!s) return undefined;
  if (!/^[A-Za-z]{2}$/.test(s)) throw new ToolError("'state' must be a two-letter postal code such as 'VA' or 'DC'");
  return s.toUpperCase();
}

function slugOf(value: string | undefined, key = "slug"): string {
  if (!value) throw new ToolError(`'${key}' is required`);
  const s = value.toLowerCase();
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)) throw new ToolError(`'${key}' must look like 'austin-tx-ecm'`);
  return s;
}

/** Lower-cased words of a query; a record matches when every word appears in its text. */
function terms(query: string | undefined): string[] {
  return (query ?? "")
    .toLowerCase()
    .split(/[^a-z0-9.#-]+/)
    .filter((t) => t.length > 0);
}

function matchesAll(haystack: string, words: string[]): boolean {
  const h = haystack.toLowerCase();
  return words.every((w) => h.includes(w));
}

/** How many of `words` appear in `haystack`. */
function wordsFound(haystack: string, words: string[]): number {
  const h = haystack.toLowerCase();
  return words.filter((w) => h.includes(w)).length;
}

function page<T>(items: T[], limit: number) {
  return { total_matches: items.length, returned: Math.min(items.length, limit), results: items.slice(0, limit) };
}

const VERIFY = "Verify against the current official agency document before design use.";

// ---------------------------------------------------------------------------
// Data shapes (only the fields the tools use)

type ManualIndexRow = {
  slug: string;
  jurisdiction_name: string;
  jurisdiction_level: string;
  state_code: string | null;
  document_title: string;
  confidence?: string;
  needs_human_review?: boolean;
  coverage_basis?: string;
  design_from?: string;
  revised_at?: string | null;
  source?: { document_url?: string; landing_page_url?: string };
  citation_check?: unknown;
  detail_url?: string;
  data_url?: string;
};

type TrainingFile = {
  version?: unknown;
  generated_at?: string;
  scope?: string;
  statuses: Record<string, string>;
  roles: Record<string, string>;
  states: Array<{ state: string; status: string; headline?: string; roles?: Array<{ role: string; programs?: string[] }>; [k: string]: unknown }>;
  programs: Array<{ id: string; [k: string]: unknown }>;
  post_construction_no_credential?: Array<{ state: string; [k: string]: unknown }>;
  local?: Array<{ state: string; role?: string; programs?: string[]; [k: string]: unknown }>;
  local_checked_none?: Array<{ state: string; [k: string]: unknown }>;
};

type Provision = { id: string; title: string; section: string; text: string };

/** Splits the model manual Markdown into numbered provisions (**3.2 Title.** ...). */
export function parseModelManual(md: string): { front: Record<string, string>; sections: { heading: string; provisions: Provision[]; intro: string }[] } {
  const front: Record<string, string> = {};
  let body = md;
  const fm = /^---\n([\s\S]*?)\n---\n/.exec(md);
  if (fm) {
    for (const line of fm[1].split("\n")) {
      const m = /^([\w-]+):\s*(.*)$/.exec(line);
      if (m) front[m[1]] = m[2].replace(/^"|"$/g, "");
    }
    body = md.slice(fm[0].length);
  }
  const sections: { heading: string; provisions: Provision[]; intro: string }[] = [];
  for (const chunk of body.split(/^## /m).slice(1)) {
    const nl = chunk.indexOf("\n");
    const heading = (nl === -1 ? chunk : chunk.slice(0, nl)).trim();
    const rest = nl === -1 ? "" : chunk.slice(nl + 1);
    const parts = rest.split(/^(?=\*\*\d+(?:\.\d+)+[a-z]?\s)/m);
    const intro = /^\*\*\d/.test(parts[0]) ? "" : parts.shift()!.trim();
    const provisions: Provision[] = parts.map((p) => {
      const m = /^\*\*(\d+(?:\.\d+)+[a-z]?)\s+([^*]*?)\.?\*\*/.exec(p);
      return { id: m?.[1] ?? "", title: (m?.[2] ?? "").trim(), section: heading, text: p.trim() };
    });
    sections.push({ heading, provisions, intro });
  }
  return { front, sections };
}

// ---------------------------------------------------------------------------
// Reviewed criterion tables (the *-checks.csv files behind the model manual)

const REVIEWED_TABLES = ["det", "conv", "hyd", "sd", "pt", "fp", "esc"] as const;

type CriterionInfo = { key: string; label: string; short?: string; unit?: string; clause?: string | null; group?: string };

type ReviewedValue = {
  source: string;
  slug: string;
  state: string;
  level: string;
  coverage_basis: string;
  requirement: string;
  field: string;
  value: string;
  unit?: string;
  review: string;
  quote: string;
  page_or_section?: string;
  model_manual_clause?: string;
  atlas_page: string;
  text: string;
};

/** Rows of every reviewed criterion table, labelled from criteria.json and joined to each record's coverage basis. */
async function reviewedValues(data: AtlasData): Promise<ReviewedValue[]> {
  const [criteria, index, ...tables] = await Promise.all([
    data.json<{ criteria: CriterionInfo[] }>("/data/criteria.json").catch(() => ({ criteria: [] as CriterionInfo[] })),
    data.json<{ manuals: ManualIndexRow[] }>("/data/manuals.json"),
    ...REVIEWED_TABLES.map((t) => data.csv(`/data/${t}-checks.csv`).catch(() => [] as Record<string, string>[])),
  ]);
  const byKey = new Map(criteria.criteria.map((c) => [c.key, c]));
  const basis = new Map(index.manuals.map((m) => [m.slug, m.coverage_basis ?? ""]));
  const out: ReviewedValue[] = [];
  tables.forEach((rows, i) => {
    for (const r of rows) {
      if (!r.slug || r.verdict === "excluded") continue;
      const c = byKey.get(r.criterion);
      const requirement = c?.label ?? r.criterion;
      out.push({
        source: `reviewed:${REVIEWED_TABLES[i]}-checks`,
        slug: r.slug,
        state: r.state,
        level: r.level ?? "",
        coverage_basis: basis.get(r.slug) ?? "",
        requirement,
        field: r.criterion,
        value: r.value,
        unit: c?.unit || undefined,
        review: r.verdict,
        quote: r.quote,
        page_or_section: r.page ? `PDF p. ${r.page}` : undefined,
        model_manual_clause: c?.clause ?? undefined,
        atlas_page: `https://www.stormwateratlas.com/${r.slug}/`,
        text: `${requirement} ${c?.short ?? ""} ${c?.group ?? ""} ${r.criterion} ${r.quote}`,
      });
    }
  });
  return out;
}

// ---------------------------------------------------------------------------
// Tools

type ToolDef = {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  run: (args: Args, data: AtlasData) => Promise<unknown>;
};

const stateProp = { type: "string", description: "Two-letter postal code, e.g. 'VA' or 'DC'." };
const LEVELS = ["federal", "state", "county", "municipality", "special_district", "other"];
const levelProp = { type: "string", enum: [...LEVELS, "city"], description: "Jurisdiction level ('city' is accepted for 'municipality')." };
const limitProp = { type: "integer", minimum: 1, maximum: MAX_LIMIT, description: `Maximum results (default ${DEFAULT_LIMIT}, max ${MAX_LIMIT}).` };

export const TOOLS: ToolDef[] = [
  {
    name: "search_jurisdictions",
    title: "Search jurisdictions and manuals",
    description:
      "Find U.S. stormwater design manuals by jurisdiction name, manual title, state or level (federal, state, county, city). Returns each record's slug (use it with get_jurisdiction and compare_jurisdictions), coverage_basis, citation-check status and links to the source PDF.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Words to match in the jurisdiction name, manual title or slug, e.g. 'austin' or 'drainage criteria'." },
        state: stateProp,
        level: levelProp,
        limit: limitProp,
      },
    },
    async run(args, data) {
      const words = terms(str(args, "query"));
      const state = stateOf(args);
      const level = levelOf(args);
      const idx = await data.json<{ manuals: ManualIndexRow[] }>("/data/manuals.json");
      const hits = idx.manuals.filter(
        (m) =>
          (!state || m.state_code === state) &&
          (!level || m.jurisdiction_level === level) &&
          matchesAll(`${m.slug} ${m.jurisdiction_name} ${m.document_title}`, words)
      );
      return {
        ...page(
          hits.map((m) => ({
            slug: m.slug,
            jurisdiction: m.jurisdiction_name,
            level: m.jurisdiction_level,
            state: m.state_code,
            manual: m.document_title,
            coverage_basis: m.coverage_basis,
            design_from: m.design_from !== m.slug ? m.design_from : undefined,
            revised: m.revised_at ?? undefined,
            confidence: m.confidence,
            needs_human_review: m.needs_human_review,
            citation_check: m.citation_check,
            source_pdf: m.source?.document_url,
            atlas_page: m.detail_url,
          })),
          limitOf(args)
        ),
        note: "coverage_basis 'stand_in' means another manual is shown as a placeholder; it is not that place's own requirement.",
      };
    },
  },
  {
    name: "get_jurisdiction",
    title: "Get one manual record",
    description:
      "Full Stormwater Atlas record for one jurisdiction's manual: design criteria, design parameters, approved practices, every evidence quote with page, and the citation check. Use a slug from search_jurisdictions.",
    inputSchema: {
      type: "object",
      properties: { slug: { type: "string", description: "Record slug, e.g. 'austin-tx-ecm'." } },
      required: ["slug"],
    },
    async run(args, data) {
      const slug = slugOf(str(args, "slug"));
      const record = await data.json<Record<string, unknown>>(`/data/manuals/${slug}.json`);
      return { slug, atlas_page: `https://www.stormwateratlas.com/${slug}/`, verify: VERIFY, record };
    },
  },
  {
    name: "search_requirements",
    title: "Search design requirement values",
    description:
      "Search the extracted numeric design requirements (design storms, water-quality volume, drawdown time, infiltration rates, freeboard, pipe sizes and more). Searches both the values extracted from each record (values.csv) and the criterion tables reviewed against the source manuals for the model manual (detention and spillways, conveyance, hydrology, site design and credits, treatment and media, floodplains and bridges, construction erosion control: the *-checks.csv files). Each result has the value, unit, the source quote and page; 'source' says which table it came from. Stand-in records are left out unless include_stand_ins is true.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Words to match in the requirement label, field name or quote, e.g. 'drawdown', 'freeboard', 'water quality volume'." },
        state: stateProp,
        slug: { type: "string", description: "Limit to one record." },
        level: levelProp,
        ai_reviewed_only: { type: "boolean", description: "Only values a second AI review pass re-read against the quote (every row from the reviewed criterion tables counts). No person checked these; it is an AI review." },
        hand_checked_only: { type: "boolean", description: "Deprecated old name for ai_reviewed_only (same filter: AI-reviewed, not checked by a person). Kept so existing calls still work." },
        include_stand_ins: { type: "boolean", description: "Include placeholder records (default false)." },
        limit: limitProp,
      },
    },
    async run(args, data) {
      const words = terms(str(args, "query"));
      const state = stateOf(args);
      const slug = str(args, "slug") ? slugOf(str(args, "slug")) : undefined;
      const level = levelOf(args);
      const handOnly = bool(args, "ai_reviewed_only") || bool(args, "hand_checked_only");
      const standIns = bool(args, "include_stand_ins");
      const [rows, reviewed] = await Promise.all([data.csv("/data/values.csv"), reviewedValues(data)]);
      const keep = (r: Partial<Record<"coverage_basis" | "state" | "slug" | "level", string>>) =>
        (standIns || r.coverage_basis !== "stand_in") && (!state || r.state === state) && (!slug || r.slug === slug) && (!level || r.level === level);
      const fromRecords = rows
        .filter((r) => keep(r) && (!handOnly || r.hand_review !== "") && matchesAll(`${r.label} ${r.field} ${r.quote}`, words))
        .map((r) => ({
          source: "record",
          slug: r.slug,
          state: r.state,
          level: r.level,
          coverage_basis: r.coverage_basis,
          requirement: r.label,
          field: r.field,
          value: r.value,
          unit: r.unit || undefined,
          qualifier: r.qualifier || undefined,
          basis: r.basis || undefined,
          quote: r.quote,
          page_or_section: r.page_or_section || undefined,
          check: r.check || undefined,
          check_page: r.check_page || undefined,
          ai_review: r.hand_review || undefined,
          hand_review: r.hand_review || undefined, // deprecated: old name of ai_review (AI, not a person)
          atlas_page: r.atlas_url,
        }));
      const fromReviewed = reviewed
        .filter((r) => keep(r) && matchesAll(r.text, words))
        .map(({ text: _text, ...r }) => r);
      return {
        // Values whose requirement name matches come before values that only mention the words in their quote.
        ...page(
          [...fromRecords, ...fromReviewed]
            .map((r, i) => ({ r, i, named: words.length > 0 && matchesAll(`${r.requirement} ${r.field}`, words) }))
            .sort((a, b) => Number(b.named) - Number(a.named) || a.i - b.i)
            .map((x) => x.r),
          limitOf(args)
        ),
        note: "source 'record': value extracted from the record, with an automated citation check. source 'reviewed:<table>': value read against the manual for the model manual; review 'ok' means stated as a requirement, 'typical' means stated as a recommendation.",
        verify: VERIFY,
      };
    },
  },
  {
    name: "compare_jurisdictions",
    title: "Compare jurisdictions side by side",
    description:
      "Side-by-side comparison of up to six records: design storms, water-quality volume method, peak-flow methods, software, approved practices, key parameters and citation status. Uses the design manual each place actually follows (design_from).",
    inputSchema: {
      type: "object",
      properties: {
        slugs: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 6, description: "Record slugs from search_jurisdictions." },
      },
      required: ["slugs"],
    },
    async run(args, data) {
      const raw = args.slugs;
      if (!Array.isArray(raw) || raw.length === 0) throw new ToolError("'slugs' must be a non-empty list");
      if (raw.length > 6) throw new ToolError("Compare at most six records at a time");
      const slugs = raw.map((s) => slugOf(typeof s === "string" ? s : undefined, "slugs"));
      const cmp = await data.json<{ rows: Array<{ slug: string }> }>("/data/compare.json");
      const bySlug = new Map(cmp.rows.map((r) => [r.slug, r]));
      return {
        compared: slugs.map((s) => bySlug.get(s) ?? { slug: s, error: "No record with this slug" }),
        compare_page: `https://www.stormwateratlas.com/compare/?m=${slugs.slice(0, 4).join(",")}`,
        verify: VERIFY,
      };
    },
  },
  {
    name: "get_training_requirements",
    title: "Inspector and SWPPP credential rules by state",
    description:
      "Who must hold a credential or training to inspect construction sites, write a SWPPP, act as the responsible person on site, or inspect permanent practices after construction, quoted from each state's permit, rule or statute. With a state: that state's rules, the programs they name, its post-construction finding and any city or county rules. Without a state: a national summary by status.",
    inputSchema: {
      type: "object",
      properties: {
        state: stateProp,
        role: {
          type: "string",
          enum: ["construction_inspector", "swppp_preparer", "site_responsible_person", "program_staff", "post_construction_inspector"],
          description: "Only rules for this role.",
        },
      },
    },
    async run(args, data) {
      const state = stateOf(args);
      const role = str(args, "role");
      const t = await data.json<TrainingFile>("/data/training/requirements.json");
      const programs = new Map(t.programs.map((p) => [p.id, p]));
      const pcNone = new Map((t.post_construction_no_credential ?? []).map((x) => [x.state, x]));

      if (!state) {
        const counts: Record<string, number> = {};
        for (const s of t.states) counts[s.status] = (counts[s.status] ?? 0) + 1;
        const pcRule = t.states.filter((s) => s.roles?.some((r) => r.role === "post_construction_inspector")).map((s) => s.state);
        const all = t.states.map((s) => s.state);
        return {
          scope: t.scope,
          statuses: t.statuses,
          roles: t.roles,
          construction_status_counts: counts,
          states: t.states.map((s) => ({ state: s.state, status: s.status, headline: s.headline })),
          post_construction: {
            states_with_a_qualification_rule: pcRule,
            states_checked_no_credential: [...pcNone.keys()].sort(),
            states_not_yet_checked: all.filter((s) => !pcRule.includes(s) && !pcNone.has(s)).sort(),
          },
          page: "https://www.stormwateratlas.com/training/",
        };
      }

      const entry = t.states.find((s) => s.state === state);
      if (!entry) throw new ToolError(`No training entry for ${state}`);
      const keep = (r: { role?: string }) => !role || r.role === role;
      const roles = (entry.roles ?? []).filter(keep);
      const local = (t.local ?? []).filter((l) => l.state === state).filter(keep);
      const ids = new Set([...roles, ...local].flatMap((r) => r.programs ?? []));
      return {
        ...entry,
        status_meaning: t.statuses[entry.status],
        roles,
        programs_named: [...ids].map((id) => programs.get(id) ?? { id }),
        post_construction_no_credential: !role || role === "post_construction_inspector" ? pcNone.get(state) : undefined,
        local_rules: local,
        local_checked_none: (t.local_checked_none ?? []).filter((l) => l.state === state),
        page: "https://www.stormwateratlas.com/training/",
        verify: "Quoted from the permit or rule linked in each source; check the current permit before relying on it.",
      };
    },
  },
  {
    name: "search_design_details",
    title: "Search standard detail sheets",
    description:
      "Search 3,500+ agency and manufacturer standard detail sheets (bioretention, inlets, outlet structures, swales, permeable pavement and more). Returns the publisher, sheet number and title, detail type, the model-manual clause it maps to, its license level and links to the owner's files. Drawings are linked, never redistributed.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Words to match in the sheet title, number, publisher or detail type, e.g. 'bioretention underdrain'." },
        state: stateProp,
        detail_type: { type: "string", description: "Exact detail type, e.g. 'biofiltration', 'inlet'." },
        model_manual_clause: { type: "string", description: "Model manual clause, e.g. '6.11'. Matches that clause and its sub-clauses." },
        limit: limitProp,
      },
    },
    async run(args, data) {
      const words = terms(str(args, "query"));
      const state = stateOf(args);
      const type = str(args, "detail_type")?.toLowerCase();
      const clause = str(args, "model_manual_clause");
      const rows = await data.csv("/data/details-catalog.csv");
      const hits = rows.filter(
        (r) =>
          (!state || r.state === state) &&
          (!type || r.detail_type.toLowerCase() === type) &&
          (!clause || r.model_manual_clause === clause || r.model_manual_clause.startsWith(`${clause}.`)) &&
          matchesAll(`${r.title} ${r.number} ${r.publisher} ${r.owner} ${r.detail_type}`, words)
      );
      return {
        ...page(
          hits.map((r) => ({
            id: r.id,
            publisher: r.publisher,
            owner: r.owner,
            state: r.state || undefined,
            number: r.number,
            title: r.title,
            detail_type: r.detail_type,
            model_manual_clause: r.model_manual_clause || undefined,
            license_level: r.license_level,
            formats: r.formats,
            owner_files: r.owner_files,
            owner_page: r.owner_page,
            retrieved: r.retrieved,
          })),
          limitOf(args)
        ),
        note: "Open drawings from the owner's site and use the current version the agency publishes. License level 1 is public domain; higher levels are link-only.",
      };
    },
  },
  {
    name: "search_model_manual",
    title: "Read the draft model manual",
    description:
      "Search or read the draft national Model Stormwater Design Manual. Give 'clause' (e.g. '3.2' or '6') to read provisions by number, or 'query' to find provisions by words. Each provision is tagged [Default], [Regional] or [Open] and with an evidence grade (E0 to E3). With neither, returns the table of contents.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Words to find, e.g. 'drawdown bioretention'." },
        clause: { type: "string", description: "Provision or section number, e.g. '3.2', '6.11' or '6'." },
        limit: { type: "integer", minimum: 1, maximum: 30, description: "Maximum provisions (default 10)." },
      },
    },
    async run(args, data) {
      const md = await data.text("/data/model-manual.md");
      const { front, sections } = parseModelManual(md);
      const clause = str(args, "clause");
      const words = terms(str(args, "query"));
      const limit = Math.min(args.limit === undefined ? 10 : limitOf(args), 30);
      const header = { title: front.title, version: front.version, date: front.date, status: front.status, page: "https://www.stormwateratlas.com/manual/" };

      if (!clause && words.length === 0) {
        return {
          ...header,
          contents: sections.map((s) => ({ section: s.heading, provisions: s.provisions.filter((p) => p.id).map((p) => `${p.id} ${p.title}`) })),
        };
      }
      const all = sections.flatMap((s) => s.provisions.filter((p) => p.id));
      let hits = all;
      if (clause) {
        if (!/^\d+(\.\d+)*[a-z]?$/.test(clause)) throw new ToolError("'clause' must look like '3.2' or '6'");
        hits = hits.filter((p) => p.id === clause || p.id.startsWith(`${clause}.`));
      }
      let partial = false;
      if (words.length) {
        // Provisions with every word first, then those with the most words, so a
        // query like 'drawdown bioretention' still finds the provisions on each.
        const scored = hits.map((p, i) => ({ p, i, n: wordsFound(p.text, words) })).filter((x) => x.n > 0);
        scored.sort((a, b) => b.n - a.n || a.i - b.i);
        partial = scored.length > 0 && scored[0].n < words.length;
        hits = scored.map((x) => x.p);
      }
      return {
        ...header,
        ...(partial ? { note: "No provision contains every word; results are ranked by how many of the words they contain." } : {}),
        ...page(hits.map((p) => ({ clause: p.id, title: p.title, section: p.section, text: p.text })), limit),
      };
    },
  },
  {
    name: "get_dataset_info",
    title: "Dataset version, license and citation",
    description: "Current Stormwater Atlas dataset version, record and value counts, license, how to cite it, the downloadable files and the caveats on using the data.",
    inputSchema: { type: "object", properties: {} },
    async run(_args, data) {
      const ds = await data.json<Record<string, unknown>>("/data/dataset.json");
      return {
        ...ds,
        endpoints: "https://www.stormwateratlas.com/data/schema.json",
        about: "https://www.stormwateratlas.com/about/",
        report_a_problem: "https://github.com/scott-jeffers/usa-stormwater/issues/new",
        caveats: [
          "Values are machine-extracted and checked against their quotes; a matching quote does not prove the value is the correct requirement.",
          "Model manual provisions are proposals for review, not adopted rules.",
          VERIFY,
        ],
      };
    },
  },
];

// ---------------------------------------------------------------------------
// JSON-RPC / Streamable HTTP

type JsonRpcRequest = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };

const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id, Authorization",
  "Access-Control-Expose-Headers": "Mcp-Protocol-Version",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...CORS },
  });
}

function rpcError(id: JsonRpcRequest["id"], code: number, message: string) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

const HELP = {
  name: SERVER_TITLE,
  description: "Model Context Protocol server for the Stormwater Atlas open dataset. POST JSON-RPC here from an MCP client (Streamable HTTP).",
  endpoint: "https://www.stormwateratlas.com/mcp",
  tools: TOOLS.map((t) => t.name),
  docs: "https://www.stormwateratlas.com/data/#mcp",
  license: "Data CC BY 4.0; code MIT",
};

/** Called once per tools/call with the tool name, the argument names (not their values) and whether it succeeded. */
export type ToolCallLog = (entry: { tool: string; args: string[]; ok: boolean }) => void;

async function handleOne(msg: JsonRpcRequest, data: AtlasData, onToolCall?: ToolCallLog): Promise<object | null> {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
    return rpcError(msg?.id, -32600, "Invalid request");
  }
  const isNotification = msg.id === undefined;
  const params = msg.params ?? {};

  switch (msg.method) {
    case "initialize": {
      const asked = typeof params.protocolVersion === "string" ? params.protocolVersion : "";
      const protocolVersion = PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0];
      return {
        jsonrpc: "2.0",
        id: msg.id,
        result: {
          protocolVersion,
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: SERVER_NAME, title: SERVER_TITLE, version: SERVER_VERSION, websiteUrl: "https://www.stormwateratlas.com/" },
          instructions: INSTRUCTIONS,
        },
      };
    }
    case "ping":
      return isNotification ? null : { jsonrpc: "2.0", id: msg.id, result: {} };
    case "tools/list":
      return {
        jsonrpc: "2.0",
        id: msg.id,
        result: {
          tools: TOOLS.map(({ name, title, description, inputSchema }) => ({
            name,
            title,
            description,
            inputSchema,
            annotations: { title, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
          })),
        },
      };
    case "tools/call": {
      const name = params.name;
      const tool = TOOLS.find((t) => t.name === name);
      if (!tool) {
        onToolCall?.({ tool: "unknown", args: [], ok: false });
        return rpcError(msg.id, -32602, `Unknown tool: ${String(name)}`);
      }
      const args = (params.arguments && typeof params.arguments === "object" ? params.arguments : {}) as Args;
      const logCall = (ok: boolean) => onToolCall?.({ tool: tool.name, args: Object.keys(args).sort(), ok });
      try {
        const out = await tool.run(args, data);
        logCall(true);
        return { jsonrpc: "2.0", id: msg.id, result: { content: [{ type: "text", text: JSON.stringify(out, null, 1) }] } };
      } catch (err) {
        const message = err instanceof ToolError ? err.message : "The atlas data could not be read right now. Try again shortly.";
        if (!(err instanceof ToolError)) console.error(`mcp tool ${tool.name} failed`, err);
        logCall(false);
        return { jsonrpc: "2.0", id: msg.id, result: { isError: true, content: [{ type: "text", text: message }] } };
      }
    }
    case "resources/list":
      return { jsonrpc: "2.0", id: msg.id, result: { resources: [] } };
    case "prompts/list":
      return { jsonrpc: "2.0", id: msg.id, result: { prompts: [] } };
    default:
      if (isNotification) return null; // notifications/initialized, notifications/cancelled, ...
      return rpcError(msg.id, -32601, `Method not found: ${msg.method}`);
  }
}

/** Handles one HTTP request to /mcp. Stateless: no sessions, no server-to-client stream. */
export async function handleMcpHttp(req: Request, data: AtlasData, onToolCall?: ToolCallLog): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method === "GET") {
    // Browsers get a short description; MCP clients asking for an SSE stream get 405 (none is offered).
    if ((req.headers.get("accept") ?? "").includes("text/event-stream")) {
      return new Response(null, { status: 405, headers: { Allow: "POST, OPTIONS", ...CORS } });
    }
    return json(HELP);
  }
  if (req.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "GET, POST, OPTIONS", ...CORS } });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json(rpcError(null, -32700, "Parse error"), 400);
  }

  if (Array.isArray(body)) {
    if (body.length === 0) return json(rpcError(null, -32600, "Invalid request"), 400);
    const replies = (await Promise.all(body.map((m) => handleOne(m as JsonRpcRequest, data, onToolCall)))).filter((r) => r !== null);
    return replies.length ? json(replies) : new Response(null, { status: 202, headers: CORS });
  }
  const reply = await handleOne(body as JsonRpcRequest, data, onToolCall);
  return reply ? json(reply) : new Response(null, { status: 202, headers: CORS });
}
