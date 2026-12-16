/**
 * Regulatory tracker: permits the Atlas cites that are being reissued
 * (data/regulatory/tracker.json), shown on /changes/.
 *
 * Records that depend on one of these permits carry its id in `depends_on`
 * (data/training/requirements.json states and programs, and
 * data/training/materials.json), so when a permit is final the records to
 * recheck come from `dependentsOf(id)`, not a full review.
 *
 * The weekly watch (scripts/qa/regulatory-watch.ts) reads the same file. It
 * opens GitHub issues when a watched page changes and never edits data.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { loadTrainingMaterials, loadTrainingRequirements } from "@/lib/training";

export type TrackerStatus = "proposed" | "draft" | "expiring" | "continued" | "final" | "watch";

export const TRACKER_STATUS_LABEL: Record<TrackerStatus, string> = {
  proposed: "Proposed",
  draft: "Draft",
  expiring: "Expiring",
  continued: "Expired, still in force",
  final: "Final",
  watch: "Watching",
};

export interface TrackerDate {
  date: string;
  what: string;
  source?: string;
  /** A future date the agency has set or announced, not one that has happened. */
  expected?: boolean;
}

export interface TrackerItem {
  id: string;
  title: string;
  authority: string;
  scope?: string;
  /** Two-letter code for a state permit; the state's training record supplies its permit name and link. */
  state?: string;
  status: TrackerStatus;
  status_text: string;
  current?: { name: string; url: string };
  next?: { name: string; url: string };
  dates: TrackerDate[];
  changes: string[];
  changes_source?: string;
  also_affects?: { label: string; href: string; why: string }[];
  /** Pages the weekly watch checks for new or removed documents. State items also watch the state's permit page. */
  watch?: { label: string; url: string }[];
  /** Federal Register search the weekly watch runs for new notices. */
  federal_register?: { term: string; agency: string };
}

export interface TrackerFile {
  checked: string;
  note: string;
  items: TrackerItem[];
}

export interface Dependent {
  kind: "state" | "program" | "material";
  id: string;
  label: string;
  href: string;
}

export function loadTracker(): TrackerFile {
  const p = path.join(process.cwd(), "data/regulatory/tracker.json");
  return existsSync(p) ? (JSON.parse(readFileSync(p, "utf-8")) as TrackerFile) : { checked: "", note: "", items: [] };
}

/** Every Atlas record tagged with a tracker id. */
export function allDependents(): Map<string, Dependent[]> {
  const req = loadTrainingRequirements();
  const mat = loadTrainingMaterials();
  const out = new Map<string, Dependent[]>();
  const add = (tag: string, d: Dependent) => out.set(tag, [...(out.get(tag) ?? []), d]);
  for (const s of req.states) for (const t of s.depends_on ?? []) add(t, { kind: "state", id: s.state, label: s.permit.name, href: `/training/#${s.state.toLowerCase()}` });
  for (const p of req.programs) for (const t of p.depends_on ?? []) add(t, { kind: "program", id: p.id, label: p.name, href: "/training/" });
  for (const m of mat.materials) for (const t of m.depends_on ?? []) add(t, { kind: "material", id: m.id, label: m.title, href: "/training/" });
  return out;
}

export function dependentsOf(id: string): Dependent[] {
  return allDependents().get(id) ?? [];
}

/** Watch targets for one item: its own pages plus, for a state item, the permit page the Atlas cites. */
export function watchTargets(item: TrackerItem): { label: string; url: string }[] {
  const own = item.watch ?? [];
  if (!item.state) return own;
  const s = loadTrainingRequirements().states.find((x) => x.state === item.state);
  return s && !own.some((w) => w.url === s.permit.url) ? [...own, { label: `${item.state} permit page`, url: s.permit.url }] : own;
}

/** Days from `today` to an ISO date (negative when past). */
export function daysUntil(date: string, today: Date = new Date()): number {
  const t = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return Math.round((Date.parse(`${date}T00:00:00Z`) - t) / 86_400_000);
}
