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

/**
 * Comparable measures. Most figures in a record are sentences, written as the
 * source states them; a measure is a number pulled from one of those figures so
 * records can be lined up on one axis. A record has a measure only where the
 * source gives the number (or a plain division of numbers it gives, marked
 * "derived"). Dollar measures carry the year the dollars are in and are shown
 * adjusted to the latest CPI year.
 */
export const METRICS = {
  cost_per_greened_acre: {
    label: "Cost per greened acre",
    unit: "$/acre",
    dollars: true,
    scale: "log",
    question: "What does it cost to manage the runoff from an acre of impervious surface with green infrastructure?",
    note: "Capital cost per acre of impervious area managed (a \"greened acre\"), including grants paid to private owners.",
  },
  trash_capture_cost_per_acre: {
    label: "Trash capture cost per acre treated",
    unit: "$/acre",
    dollars: true,
    scale: "log",
    question: "What does full trash capture cost to install, per acre draining to the device?",
    note: "Installation cost per acre of drainage area.",
  },
  cost_per_lb_phosphorus: {
    label: "Cost per pound of phosphorus removed",
    unit: "$/lb TP",
    dollars: true,
    scale: "log",
    question: "Which operations practice removes phosphorus most cheaply?",
    note: "Program or contract cost divided by total phosphorus recovered in the material removed.",
  },
  sweeping_cost_per_mile: {
    label: "Street sweeping cost per curb mile swept",
    unit: "$/curb mile",
    dollars: true,
    scale: "linear",
    question: "What does one pass of a street sweeper cost per curb mile?",
    note: "Cost of one pass per curb mile. Sources differ on what is included (contract rate, or equipment only without labor), noted on each point.",
  },
  catch_basin_cost: {
    label: "Catch basin cleaning cost per basin",
    unit: "$/basin",
    dollars: true,
    scale: "linear",
    question: "What does it cost to clean a catch basin?",
    note: "Cost per catch basin, either per cleaning or per year of inspection and cleaning, as noted on each point.",
  },
  idde_correction_cost: {
    label: "Cost to correct an illicit connection",
    unit: "$/connection",
    dollars: true,
    scale: "log",
    question: "What does it cost to fix one illicit connection to the storm drain?",
    note: "Direct cost of correcting one connection (dye testing, excavation, re-plumbing), whoever paid for it.",
  },
  buyout_cost_per_property: {
    label: "Buyout cost per property",
    unit: "$/property",
    dollars: true,
    scale: "log",
    question: "What does it cost to buy out a flood-prone property?",
    note: "Purchase price or total acquisition cost divided by properties bought, as noted on each point.",
  },
  phosphorus_reduction_pct: {
    label: "Phosphorus reduction from sweeping and leaf collection",
    unit: "%",
    dollars: false,
    scale: "linear",
    question: "How much do street sweeping and leaf collection cut phosphorus in runoff?",
    note: "Percent reduction in total phosphorus load or export, as credited by a state method or measured in a study.",
  },
  stormwater_fee_month: {
    label: "Monthly stormwater fee, single-family home",
    unit: "$/month",
    dollars: true,
    scale: "linear",
    question: "What do stormwater utilities charge a typical house?",
    note: "Medians from surveys and individual cities' rates.",
  },
  spending_per_resident: {
    label: "Stormwater spending per resident",
    unit: "$/resident/yr",
    dollars: true,
    scale: "log",
    question: "How much do municipal stormwater programs spend per person each year?",
    note: "Annual program spending or stormwater revenue divided by population.",
  },
  small_ms4_permit_cost: {
    label: "Small MS4 permit cost over five years",
    unit: "$ per permit term",
    dollars: true,
    scale: "log",
    question: "What does a small MS4 permit cost a town over its five-year term?",
    note: "Estimated cost of the permit's minimum control measures, excluding BMP construction.",
  },
  salt_reduction_pct: {
    label: "Road salt reduction",
    unit: "%",
    dollars: false,
    scale: "linear",
    question: "How much salt do winter maintenance programs save?",
    note: "Percent less salt applied or bought, as reported.",
  },
  trash_reduction_pct: {
    label: "Trash load reduction",
    unit: "%",
    dollars: false,
    scale: "linear",
    question: "How close do trash programs come to removing all trash?",
    note: "Percent reduction from the baseline trash load, under permit or TMDL accounting.",
  },
  facilities_needing_work_pct: {
    label: "Stormwater facilities needing maintenance or out of compliance",
    unit: "%",
    dollars: false,
    scale: "linear",
    question: "How many stormwater facilities need work when someone checks?",
    note: "Share of facilities (or inspections) found needing maintenance, correction or out of compliance.",
  },
  benefit_cost_ratio: {
    label: "Benefit-cost ratio",
    unit: "ratio",
    dollars: false,
    scale: "linear",
    question: "How much does each dollar spent return?",
    note: "Benefits divided by costs, as the source calculates them. The dark line marks 1:1, where benefits equal costs.",
    reference: { value: 1, label: "1:1" },
  },
} as const;
export type MetricKey = keyof typeof METRICS;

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

const metricKey = z.enum(Object.keys(METRICS) as [MetricKey, ...MetricKey[]]);

/** One comparable number taken from a record's cited figures. Give `value`, or `low` and `high`, or all three. */
const metricSchema = z
  .object({
    metric: metricKey,
    label: z.string().describe("What this point is, e.g. 'Public land and right-of-way'"),
    value: z.number().nullable(),
    low: z.number().optional(),
    high: z.number().optional(),
    dollar_year: z.number().int().optional().describe("Year the dollars are in; required for dollar measures"),
    basis: z.enum(["stated", "derived"]).describe("stated = the number is in the source; derived = a plain division or sum of numbers the source gives"),
    note: z.string().optional(),
    cite: z.object({ source: z.string(), at: z.string() }),
  })
  .refine((m) => m.value != null || (m.low != null && m.high != null), { message: "Give value, or low and high" })
  .refine((m) => m.low == null || m.high == null || m.low <= m.high, { message: "low must not exceed high" })
  .refine((m) => !METRICS[m.metric].dollars || m.dollar_year != null, { message: "Dollar measures need dollar_year" });
export type ProgramMetric = z.infer<typeof metricSchema>;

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
  metrics: z.array(metricSchema).default([]).describe("Comparable numbers for the Compare page"),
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
      const refs = [...[...p.results, ...(p.cost?.figures ?? []), ...p.metrics].map((r) => r.cite.source), ...p.quotes.map((q) => q.source)];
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
