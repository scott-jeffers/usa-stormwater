/**
 * The CAD details library: a catalog of standard stormwater details published
 * by agencies and manufacturers (data/details/catalog.json), built from the
 * sources registry (data/details/sources.json) by scripts/details/collect.py.
 *
 * License levels decide what the site shows:
 *   1  host the file and the preview (public domain or permission recorded)
 *   2  host a preview, link to the owner's file
 *   3  link only
 *   4  excluded
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

export type LicenseLevel = 1 | 2 | 3 | 4;

export interface DetailSource {
  id: string;
  name: string;
  owner: string;
  kind: "federal" | "state_dot" | "city" | "county" | "manufacturer";
  state: string | null;
  url: string;
  formats: string[];
  license_level: LicenseLevel;
  license_basis: string;
  terms_checked: string;
  permission_request?: boolean;
  pilot: boolean;
  detail_types: string[];
  automated_download?: string;
}

export interface ParamHit { value: number | string; context: string }

export interface DetailFile { url: string; format: string; sha256?: string; bytes?: number; retrieved?: string; pages?: number; error?: string; book_page?: number }

export interface DetailEntry {
  id: string;
  source: string;
  number: string | null;
  title: string;
  detail_type: string;
  state: string | null;
  page_url: string;
  license_level: LicenseLevel;
  preview?: string;
  files: DetailFile[];
  formats: string[];
  parameters?: Record<string, ParamHit[]>;
  keywords?: string[];
  retrieved: string;
  manual?: boolean;
}

export const DETAIL_TYPE_LABEL: Record<string, string> = {
  bioretention: "Bioretention, planters and rain gardens",
  permeable_pavement: "Permeable pavement",
  green_roof: "Green roofs",
  outlet_structure: "Outlet structures, risers and orifices",
  subsurface_infiltration: "Subsurface infiltration, drywells and chambers",
  underdrain: "Underdrains and subsurface drains",
  curb_inlet: "Curb and combination inlets",
  grate_inlet: "Grate and ditch inlets",
  catch_basin: "Catch basins",
  manhole: "Manholes and junction structures",
  frame_grate: "Frames, grates and castings",
  end_section: "End sections, endwalls and headwalls",
  culvert: "Culverts and pipe",
  energy_dissipation: "Riprap and energy dissipation",
  erosion_control: "Erosion and sediment control",
  cleanout_observation: "Cleanouts and observation wells",
  swale: "Swales, ditches and flumes",
  green_street: "Green streets",
  hydrodynamic_separator: "Hydrodynamic separators",
  media_filter: "Media filters (manufactured)",
  biofiltration: "Biofiltration (manufactured)",
  subsurface_chamber: "Subsurface chambers (manufactured)",
  pretreatment: "Pretreatment and sedimentation structures",
  trash_capture: "Trash capture and gross solids removal",
  infiltration_misc: "Infiltration trenches, columns and other infiltration",
  pond: "Detention, retention and water quality ponds",
  channel: "Channels, stream crossings and fish passage",
  harvesting: "Rainwater harvesting and cisterns",
  soil_amendment: "Soil restoration and amendment",
  planting: "Planting and landscaping",
  detention_storage: "Detention pipes, vaults and flow control",
  sand_filter: "Sand filters",
  disconnection: "Downspout disconnection and dispersion",
  other: "Other",
};

/** Model manual clause each detail type carries out. */
export const DETAIL_TYPE_CLAUSE: Record<string, string> = {
  bioretention: "6.1",
  permeable_pavement: "6.2",
  green_roof: "6.9",
  outlet_structure: "7.5",
  subsurface_infiltration: "6.3",
  underdrain: "6.1.9",
  curb_inlet: "8.2",
  grate_inlet: "8.2",
  catch_basin: "8.2",
  manhole: "8.4",
  frame_grate: "8.2",
  end_section: "8.5",
  culvert: "8.5",
  energy_dissipation: "8.7",
  erosion_control: "15",
  cleanout_observation: "6.0",
  swale: "6.4",
  green_street: "6.1",
  hydrodynamic_separator: "6.11",
  media_filter: "6.11",
  biofiltration: "6.11",
  subsurface_chamber: "7.10",
  pretreatment: "7.1",
  trash_capture: "7.1",
  infiltration_misc: "6.3",
  pond: "7.9",
  channel: "8.6",
  harvesting: "6.10",
  soil_amendment: "3.8.4",
  planting: "6.1",
  detention_storage: "7.10",
  sand_filter: "6.8",
  disconnection: "3.8.2",
};

/** Practice tags on figures found in design manuals (data/archive/drawings.json) mapped to detail types, so one filter covers both. */
export const PRACTICE_TO_TYPE: Record<string, string> = {
  bioretention: "bioretention",
  outlet_structure: "outlet_structure",
  sand_filter: "sand_filter",
  infiltration_trench: "infiltration_misc",
  infiltration_basin: "infiltration_misc",
  permeable_pavement: "permeable_pavement",
  swale: "swale",
  wet_pond: "pond",
  extended_detention: "pond",
  constructed_wetland: "pond",
  green_roof: "green_roof",
  check_dam: "erosion_control",
  sediment_basin: "erosion_control",
  sediment_trap: "erosion_control",
  inlet_protection: "erosion_control",
  silt_fence: "erosion_control",
  erosion_blanket: "erosion_control",
  construction_entrance: "erosion_control",
  manufactured_treatment: "hydrodynamic_separator",
};

/** Kinds of publisher, for the "Published by" filter (detail publishers and manual issuers). */
export const PUBLISHER_KIND_LABEL: Record<string, string> = {
  federal: "Federal",
  state_dot: "State DOT",
  state_agency: "State agency",
  regional: "Regional or special district",
  county: "County",
  city: "City",
  manufacturer: "Manufacturer",
};

/** A manual's jurisdiction level as a publisher kind. */
export function manualKind(level: string | null | undefined): string {
  if (!level) return "state_agency";
  if (level === "federal") return "federal";
  if (level === "state") return "state_agency";
  if (level === "county") return "county";
  if (/regional|district|watershed|authority|other/.test(level)) return "regional";
  return "city";
}

/** Typed library link for a practice tag (used by other pages). */
export const libraryHref = (practice: string) => `/details/?type=${PRACTICE_TO_TYPE[practice] ?? practice}`;

export const PARAM_LABEL: Record<string, string> = {
  ponding_depth_in: "Ponding depth (in)",
  freeboard_in: "Freeboard (in)",
  underdrain_dia_in: "Underdrain diameter (in)",
  media_depth_in: "Media or soil depth (in)",
  stone_size: "Stone size (No.)",
};

export const LICENSE_LABEL: Record<LicenseLevel, string> = {
  1: "File and preview hosted",
  2: "Preview hosted; file from the owner",
  3: "Link to the owner only",
  4: "Excluded",
};

const ROOT = process.cwd();

export function loadDetailSources(): DetailSource[] {
  const f = path.join(ROOT, "data/details/sources.json");
  if (!existsSync(f)) return [];
  return JSON.parse(readFileSync(f, "utf-8")).sources as DetailSource[];
}

export function loadDetails(): DetailEntry[] {
  const f = path.join(ROOT, "data/details/catalog.json");
  const auto: DetailEntry[] = existsSync(f) ? JSON.parse(readFileSync(f, "utf-8")).entries : [];
  const m = path.join(ROOT, "data/details/manual-entries.json");
  const manual: DetailEntry[] = existsSync(m) ? JSON.parse(readFileSync(m, "utf-8")).entries.map((e: DetailEntry) => ({ ...e, manual: true })) : [];
  const sources = new Map(loadDetailSources().map((s) => [s.id, s]));
  return [...auto, ...manual]
    .filter((e) => (sources.get(e.source)?.license_level ?? 4) < 4)
    .map((e) => {
      const lvl = sources.get(e.source)!.license_level;
      // The registry decides the license, whatever the catalog says.
      return { ...e, license_level: lvl, preview: lvl <= 2 ? e.preview : undefined };
    })
    .sort((a, b) => a.detail_type.localeCompare(b.detail_type) || a.source.localeCompare(b.source) || (a.number ?? a.title).localeCompare(b.number ?? b.title, undefined, { numeric: true }));
}

/** Files the site may offer: hosted copies only at level 1; otherwise the owner's URL. */
export function downloadLinks(e: DetailEntry): Array<{ label: string; href: string; owner: boolean }> {
  return e.files
    .filter((f) => !f.error)
    .map((f) => ({
      label: f.format === "page"
        ? "Owner's download page"
        : f.book_page
        ? `PDF, ${f.pages && f.pages > 1 ? `pages ${f.book_page}–${f.book_page + f.pages - 1}` : `page ${f.book_page}`} of the full standard plans book`
        : `${f.format.toUpperCase()}${f.bytes ? ` (${Math.max(1, Math.round(f.bytes / 1024))} KB)` : ""}`,
      href: f.url,
      owner: true,
    }));
}
