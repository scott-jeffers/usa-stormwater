/**
 * Program results: what agencies have tried (sweeping, catch basin cleaning, trash
 * capture, funding, incentives...), what it cost and what it achieved.
 *
 * One record per program, study or crediting method, curated by hand into
 * data/programs/programs.json. Each record reads at three depths: a plain-language
 * summary, structured fields that can be filtered and compared, and the detail
 * (method, caveats, sources with page numbers). See data/programs/README.md.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";

export const TOPICS = {
  street_sweeping: "Street sweeping",
  catch_basin_cleaning: "Catch basin and storm drain cleaning",
  trash_capture: "Trash and litter control",
  leaf_collection: "Leaf collection",
  funding: "Funding and stormwater utilities",
  incentives: "Private property incentives",
  idde: "Illicit discharge detection",
  outreach: "Outreach and behavior change",
  private_bmp_maintenance: "Private BMP inspection and maintenance",
  gi_retrofits: "Green infrastructure retrofits",
  flooding: "Flooding and resilience",
  buyouts: "Flood buyouts and acquisition",
  salt_reduction: "Winter salt and chloride reduction",
  program_costs: "MS4 program costs and staffing",
  partnerships: "Public-private partnerships and credit trading",
} as const;
export type Topic = keyof typeof TOPICS;

/** How strong the evidence is, strongest first. */
export const EVIDENCE = {
  measured: { label: "Measured", meaning: "Monitored before and after, sampled, or a formal study with data." },
  calculated: { label: "Calculated", meaning: "Estimated with an accepted method or crediting formula, not measured in the water." },
  reported: { label: "Reported", meaning: "The agency or regulator reports results with numbers, without an independent study." },
  anecdotal: { label: "Anecdotal", meaning: "Described by the people involved, with no data." },
} as const;
export type Evidence = keyof typeof EVIDENCE;

export const KINDS = {
  program: "Program",
  study: "Study",
  crediting_method: "Crediting method",
  court_ruling: "Court ruling",
} as const;

const isoish = z.string().regex(/^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/, { message: "Use YYYY, YYYY-MM or YYYY-MM-DD" });
const webUrl = z.string().regex(/^https?:\/\/[^\s]+$/i, { message: "Must be an absolute http(s) URL" });
const topicKey = z.enum(Object.keys(TOPICS) as [Topic, ...Topic[]]);

const sourceSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string(),
  publisher: z.string(),
  date: isoish,
  url: webUrl,
});

/** A page reference into a source: "p. 41", "Table 17", "Appendix A". */
const cite = z.object({ source: z.string(), at: z.string() });

const figureSchema = z.object({
  label: z.string().describe("What was measured or reported, in plain words"),
  value: z.string().describe("The number as the source states it, with its unit"),
  note: z.string().optional(),
  cite,
});

export const programSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  title: z.string(),
  // layer 1: the headline
  summary: z.string().describe("One or two plain sentences: what was done and what it achieved"),
  // layer 2: structured fields
  kind: z.enum(Object.keys(KINDS) as [keyof typeof KINDS, ...(keyof typeof KINDS)[]]),
  topics: z.array(topicKey).min(1),
  evidence: z.enum(Object.keys(EVIDENCE) as [Evidence, ...Evidence[]]),
  place: z.object({
    name: z.string(),
    states: z.array(z.string().regex(/^[A-Z]{2}$/)),
    level: z.enum(["municipality", "county", "regional", "state", "multi_state", "national"]),
  }),
  period: z.string().describe("Years the work or data covers, e.g. 2010–2013"),
  driver: z.string().nullable().describe("Permit, TMDL or other reason the work was done"),
  scale: z.string().nullable(),
  what_they_did: z.string(),
  cost: z.object({ summary: z.string(), figures: z.array(figureSchema) }).nullable(),
  results: z.array(figureSchema).min(1),
  // layer 3: the depth
  lessons: z.array(z.string()),
  caveats: z.array(z.string()),
  quotes: z.array(z.object({ text: z.string().max(160), source: z.string(), at: z.string() })),
  sources: z.array(sourceSchema).min(1),
  related: z.object({
    practices: z.array(z.string()).describe("Practice keys in the design archive"),
    manual_clauses: z.array(z.string()).describe("Model manual clause numbers"),
    programs: z.array(z.string()).describe("Other program record ids"),
  }),
  check: z.object({
    status: z.enum(["checked", "second_read", "to_check"]).describe("checked = every figure read against the source page by a person; second_read = every figure confirmed by a second, independent automated read of the cited source; to_check = neither"),
    by: z.string().nullable(),
    date: isoish.nullable(),
    notes: z.string().nullable(),
  }),
  added: isoish,
});
export type Program = z.infer<typeof programSchema>;

export const programsFileSchema = z
  .object({ checked_at: isoish, note: z.string(), programs: z.array(programSchema) })
  .superRefine((f, ctx) => {
    const ids = new Set(f.programs.map((p) => p.id));
    if (ids.size !== f.programs.length) ctx.addIssue({ code: "custom", message: "duplicate program id" });
    f.programs.forEach((p, i) => {
      const srcs = new Set(p.sources.map((s) => s.id));
      const refs = [...[...p.results, ...(p.cost?.figures ?? [])].map((r) => r.cite.source), ...p.quotes.map((q) => q.source)];
      for (const r of refs) if (!srcs.has(r)) ctx.addIssue({ code: "custom", path: ["programs", i], message: `${p.id}: unknown source "${r}"` });
      for (const r of p.related.programs) if (!ids.has(r)) ctx.addIssue({ code: "custom", path: ["programs", i], message: `${p.id}: unknown related program "${r}"` });
    });
  });

const FILE = path.join(process.cwd(), "data/programs/programs.json");

export function loadPrograms(): Program[] {
  if (!existsSync(FILE)) return [];
  return programsFileSchema.parse(JSON.parse(readFileSync(FILE, "utf-8"))).programs;
}

export const getProgram = (id: string) => loadPrograms().find((p) => p.id === id);
