import { readFileSync } from "node:fs";
import path from "node:path";
import Link from "next/link";
import { getManualListItems } from "@/lib/data";
import { CRITERIA, allRequirementValues, statsOf, fmtValue, fmtRange } from "@/lib/requirements";
import { loadManual } from "@/lib/manual/parse";
import { SiteSearch } from "@/components/SiteSearch";
import { HomeMap, type MapLayer } from "@/components/HomeMap";
import { RangeBar } from "@/components/RangeBar";
import { STATE_CODE_TO_NAME } from "@/lib/usStates";
import { archiveCounts, loadExternalPlans } from "@/lib/archive";
import { loadDetails } from "@/lib/details";


const MAP_LAYERS: Array<[string, string]> = [
  ["wqv_depth_inches", "Water-quality depth"],
  ["max_drawdown_hours", "Drawdown"],
  ["bioretention_media_depth_min_inches", "Bioretention media"],
  ["stabilization_days", "Stabilization"],
];

const FEATURED = ["wqv_depth_inches", "max_drawdown_hours", "bioretention_media_depth_min_inches", "shwt_separation_inches", "stabilization_days", "basin_storage_cf_per_acre"];

export default function HomePage() {
  const manuals = getManualListItems();
  const own = manuals.filter((m) => m.coverage_basis === "own" || m.coverage_basis === "issuer");
  const stateSet = new Set(manuals.map((m) => m.state_code).filter(Boolean));
  const states = stateSet.has("DC") ? `${stateSet.size - 1} states and DC` : `${stateSet.size} states`;
  const all = allRequirementValues();
  const nValues = [...all.values()].reduce((n, vs) => n + vs.length, 0);
  // Total extracted values (text fields included), as in /data/dataset.json and the paper.
  const datasetValues = (JSON.parse(readFileSync(path.join(process.cwd(), "public/data/dataset.json"), "utf-8")) as { values: number }).values;
  const manual = loadManual();
  const arc = archiveCounts();
  const sheets = loadDetails().length;
  const extPlans = loadExternalPlans().length;

  const coverage: Record<string, number> = {};
  for (const m of own) if (m.state_code) coverage[m.state_code] = (coverage[m.state_code] ?? 0) + 1;
  const layers: MapLayer[] = [
    {
      key: "coverage",
      tab: "Coverage",
      title: "Manuals with their own rules, by state",
      unit: "count",
      byState: coverage,
      nByState: coverage,
      href: "/jurisdictions/",
      stateHref: "/jurisdictions/?state={state}",
      note: "State, county, city and district manuals.",
    },
    ...MAP_LAYERS.flatMap(([key, tab]): MapLayer[] => {
      const c = CRITERIA.find((x) => x.key === key);
      const vs = all.get(key) ?? [];
      const st = statsOf(vs);
      if (!c || !st) return [];
      const n: Record<string, number> = {};
      for (const v of vs) if (v.state && (v.basis === "own" || v.basis === "issuer")) n[v.state] = (n[v.state] ?? 0) + 1;
      return [{
        key,
        tab,
        title: `${c.label}, typical value by state`,
        unit: c.unit,
        byState: st.byState,
        nByState: n,
        href: `/requirements/${key}/`,
        stateHref: `/requirements/${key}/?state={state}#all`,
        note: `Most common nationally: ${fmtValue(st.mode, c.unit)} (${st.modeCount} of ${st.n} manuals).`,
      }];
    }),
  ];

  const top = Object.entries(coverage).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 6);
  const topMax = top[0]?.[1] ?? 1;

  const tiles = [
    {
      h: "Look up a requirement",
      p: `Compare ${CRITERIA.length} design requirements across ${own.length} manuals, each value with its quote and page.`,
      href: "/requirements/",
    },
    {
      h: "Find a manual",
      p: `${manuals.length} records from federal, state, county and city agencies, and ${datasetValues.toLocaleString("en-US")} values read from them.`,
      href: "/jurisdictions/",
    },
    {
      h: "Read the model manual",
      p: `A draft national manual with ${manual.clauses.length} provisions, each graded by how much evidence supports it.`,
      href: "/manual/",
    },
    {
      h: "Get drawings and data",
      p: `${sheets.toLocaleString("en-US")} standard details, ${arc.drawings.toLocaleString("en-US")} manual drawings, ${(arc.examples + arc.plans + extPlans).toLocaleString("en-US")} worked examples, and every value as CSV or JSON.`,
      href: "/details/",
    },
  ];

  return (
    <main className="space-y-16 sm:space-y-[4.5rem]">
      <section className="space-y-6 pt-4 sm:pt-10">
        <h1 className="max-w-[17ch] text-[2.5rem] sm:text-6xl lg:text-[4.25rem] lg:leading-[1.04]">
          Every U.S. stormwater design manual, read and made searchable
        </h1>
        <p className="page-lead text-lg sm:text-xl">
          Stormwater Atlas reads what each manual actually requires and ties every value to the sentence and PDF page it came from.{" "}
          <span className="num">{manuals.length}</span> manual records so far across {states}, <span className="num">{own.length}</span> of them with their own rules.
        </p>
        <div className="max-w-[45rem] pt-2">
          <SiteSearch variant="hero" />
        </div>
      </section>

      <HomeMap
        layers={layers}
        aside={
          <div className="space-y-4">
            <h3 className="text-[15px] font-semibold text-fg-secondary">Most manuals with their own rules</h3>
            <ul className="space-y-3">
              {top.map(([code, n]) => (
                <li key={code}>
                  <Link href={`/jurisdictions/?state=${code}`} className="grid grid-cols-[7rem_minmax(0,1fr)_1.75rem] items-center gap-3 text-[15px] text-ink hover:text-water-link">
                    <span className="font-medium">{STATE_CODE_TO_NAME[code]}</span>
                    <span className="relative h-2 overflow-hidden rounded bg-edge">
                      <span className="absolute inset-y-0 left-0 rounded bg-water" style={{ width: `${(100 * n) / topMax}%` }} />
                    </span>
                    <span className="num text-right font-semibold">{n}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="text-sm text-fg-subtle">
              Every state and DC has at least one. <Link href="/jurisdictions/">All jurisdictions</Link>
            </p>
          </div>
        }
      />

      <section aria-labelledby="go" className="space-y-7">
        <h2 id="go" className="text-[22px] font-bold text-ink">What you can do here</h2>
        <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {tiles.map((t) => (
            <li key={t.h}>
              <Link href={t.href} className="flex h-full flex-col gap-2.5 border-t-2 border-ink pt-4 text-ink hover:text-water-link">
                <span className="text-[17px] font-bold">{t.h}</span>
                <span className="text-[15px] leading-relaxed text-fg-secondary">{t.p}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="glance" className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 id="glance" className="text-[22px] font-bold text-ink">At a glance</h2>
          <Link href="/requirements/" className="text-[15px] font-semibold text-water-link">All {CRITERIA.length} requirements</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] border-collapse text-[15px]">
            <thead>
              <tr className="text-left text-[13px]">
                <th className="pb-3 pr-4">Requirement</th>
                <th className="pb-3 pr-4 text-right">Most common</th>
                <th className="hidden w-[34%] px-4 pb-3 sm:table-cell">Range across manuals</th>
                <th className="pb-3 pl-4 text-right">Manuals</th>
              </tr>
            </thead>
            <tbody>
              {FEATURED.map((k) => {
                const c = CRITERIA.find((x) => x.key === k)!;
                const st = statsOf(all.get(k) ?? []);
                if (!st) return null;
                return (
                  <tr key={k} className="border-b border-edge">
                    <td className="py-4 pr-4"><Link href={`/requirements/${k}/`} className="font-semibold text-ink hover:text-water-link">{c.label}</Link></td>
                    <td className="num whitespace-nowrap py-4 pr-4 text-right font-bold">{fmtValue(st.mode, c.unit)}</td>
                    <td className="hidden px-4 py-4 sm:table-cell">
                      <RangeBar min={st.min} max={st.max} mode={st.mode} lo={st.min.toLocaleString("en-US")} hi={fmtValue(st.max, c.unit)} label={`From ${fmtRange(st.min, st.max, c.unit)}; most common ${fmtValue(st.mode, c.unit)}`} />
                    </td>
                    <td className="num py-4 pl-4 text-right text-fg-secondary">{st.n}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-[13px] text-fg-subtle">The dot marks the most common value on the range from the lowest to the highest.</p>
      </section>
    </main>
  );
}
