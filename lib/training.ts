/**
 * Training and certification: who must hold a credential to inspect a
 * construction site, write a SWPPP or act as the responsible person on site in
 * each state (data/training/requirements.json), and a small curated set of
 * free or openly licensed training materials (data/training/materials.json).
 *
 * Every requirement carries a quote from the permit or statute and the URL it
 * came from. `scripts/qa/check-training.ts` re-reads each source monthly,
 * confirms each quote is still there and reports pages that changed.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { LicenseLevel } from "@/lib/details";

export type TrainingStatus =
  | "state_credential"
  | "credential_options"
  | "training_required"
  | "voluntary"
  | "no_credential"
  | "not_checked";

export type TrainingRole = "construction_inspector" | "swppp_preparer" | "site_responsible_person" | "program_staff" | "post_construction_inspector";

export interface TrainingRequirement {
  role: TrainingRole;
  rule: string;
  programs: string[];
  quote: string;
  source: { url: string; label: string };
  /** "exact": matched in the source text by our own fetch. "reader": read through a web reader, awaiting an exact check. */
  quote_check: "exact" | "reader";
  applies_to?: string;
}

export interface StateTraining {
  state: string;
  status: TrainingStatus;
  headline: string | null;
  permit: { name: string; url: string };
  roles: TrainingRequirement[];
  notes: string | null;
  checked: string | null;
  /** Tracker ids (data/regulatory/tracker.json) of permits this record cites that are being reissued. */
  depends_on?: string[];
}

export interface TrainingProgram {
  id: string;
  name: string;
  provider: string;
  /** Two-letter state code, or "national". */
  scope: string;
  kind: "federal" | "state" | "university" | "certifying_body" | "local";
  url: string;
  notes?: string;
  free?: boolean;
  /** "post_construction" for credentials to inspect and maintain permanent practices; construction phase when absent. */
  phase?: "post_construction";
  /** Tracker ids (data/regulatory/tracker.json) of permits this record cites that are being reissued. */
  depends_on?: string[];
}

export interface TrainingMaterial {
  id: string;
  title: string;
  publisher: string;
  publisher_kind: string;
  state?: string;
  kind: string;
  audience: string[];
  /** Design library detail types (lib/details.ts DETAIL_TYPE_LABEL keys) this material covers. */
  practices: string[];
  url: string;
  license_level: LicenseLevel;
  license_basis: string;
  terms_checked: string;
  free?: boolean;
  summary: string;
  /** Tracker ids (data/regulatory/tracker.json) of permits this record cites that are being reissued. */
  depends_on?: string[];
}

export interface LocalRequirement extends TrainingRequirement {
  jurisdiction: string;
  state: string;
  kind: "city" | "county" | "utility";
  checked: string;
}

interface RequirementsFile {
  statuses: Record<TrainingStatus, string>;
  roles: Record<TrainingRole, string>;
  states: StateTraining[];
  programs: TrainingProgram[];
  /** States checked for a statewide post-construction inspection credential that name none. */
  /** basis "individual_permits": the state has no MS4 general permit, so requirements are set city by city. */
  post_construction_no_credential?: { state: string; note: string; source: { url: string; label: string }; basis?: "individual_permits" }[];
  /** City, county and utility requirements (a curated set of large MS4s, not a census). */
  local?: LocalRequirement[];
  /** Local programs checked that name no credential, kept so the hit rate is visible. */
  local_checked_none?: { jurisdiction: string; state: string; note?: string }[];
  generated_at: string;
}

interface MaterialsFile {
  audiences: Record<string, string>;
  kinds: Record<string, string>;
  materials: TrainingMaterial[];
}

export const STATUS_LABEL: Record<TrainingStatus, string> = {
  state_credential: "State credential required",
  credential_options: "Several credentials accepted",
  training_required: "Training required",
  voluntary: "Optional state credential",
  no_credential: "No credential named",
  not_checked: "Not yet checked",
};

/** Order for legends and sorting, strongest requirement first. */
export const STATUS_ORDER: TrainingStatus[] = ["state_credential", "credential_options", "training_required", "voluntary", "no_credential", "not_checked"];

const ROOT = process.cwd();
const read = <T,>(f: string): T | null => {
  const p = path.join(ROOT, f);
  return existsSync(p) ? (JSON.parse(readFileSync(p, "utf-8")) as T) : null;
};

export function loadTrainingRequirements(): RequirementsFile {
  return read<RequirementsFile>("data/training/requirements.json") ?? { statuses: {} as RequirementsFile["statuses"], roles: {} as RequirementsFile["roles"], states: [], programs: [], generated_at: "" };
}

export function loadTrainingMaterials(): MaterialsFile {
  return read<MaterialsFile>("data/training/materials.json") ?? { audiences: {}, kinds: {}, materials: [] };
}

/** Materials that cover a design library detail type, for cross-links from detail pages. */
export function materialsForType(detailType: string): TrainingMaterial[] {
  return loadTrainingMaterials().materials.filter((m) => m.practices.includes(detailType));
}

/** One state's record, for links from state and jurisdiction pages. */
export function trainingForState(code: string): StateTraining | undefined {
  return loadTrainingRequirements().states.find((s) => s.state === code);
}

/** Every URL the training data cites, for the freshness check. */
export function trainingSourceUrls(): string[] {
  const r = loadTrainingRequirements();
  const m = loadTrainingMaterials();
  return [
    ...new Set([
      ...r.states.flatMap((s) => [s.permit.url, ...s.roles.map((x) => x.source.url)]),
      ...r.programs.map((p) => p.url),
      ...(r.post_construction_no_credential ?? []).map((x) => x.source.url),
      ...(r.local ?? []).map((x) => x.source.url),
      ...m.materials.map((x) => x.url),
    ]),
  ];
}
