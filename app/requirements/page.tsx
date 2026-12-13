import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/site";
import { CRITERIA, GROUPS, allRequirementValues, statsOf, fmtValue, fmtRange } from "@/lib/requirements";
import { SearchMeta } from "@/components/SiteSearch";
import { RangeBar } from "@/components/RangeBar";

const gid = (g: string) => `g-${g.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;

export const metadata: Metadata = pageMeta(
  "/requirements/",
  "Requirements",
  "Every numeric stormwater design requirement the Atlas tracks, with the national range, the most common value and the source quote for each manual."
);

export default function RequirementsIndex() {
  const all = allRequirementValues();
  return (
    <main className="space-y-10">
      <SearchMeta type="Resource" />
      <header className="space-y-3.5">
        <h1 className="text-4xl sm:text-5xl lg:text-[3.25rem]">Requirements</h1>
        <p className="page-lead">
          {CRITERIA.length} design requirements read from the manuals themselves. Each line shows the most common value and how far the manuals spread;
          only manuals that set their own rules are counted, each once. Open one to see every value, its quote and page, and a map.
        </p>
      </header>
      <div className="grid grid-cols-1 items-start gap-14 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <nav aria-label="Requirement groups" className="sticky top-24 hidden flex-col gap-0.5 text-[15px] lg:flex">
          {GROUPS.map((g) => (
            <a key={g} href={`#${gid(g)}`} className="flex justify-between gap-3 rounded-lg px-3 py-2 font-medium text-fg-secondary hover:bg-surface-muted hover:text-ink">
              <span>{g}</span>
              <span className="num text-fg-subtle">{CRITERIA.filter((c) => c.group === g).length}</span>
            </a>
          ))}
        </nav>
        <div className="min-w-0 space-y-11">
          {GROUPS.map((g) => {
            const cs = CRITERIA.filter((c) => c.group === g);
            return (
              <section key={g} id={gid(g)} aria-labelledby={`${gid(g)}-h`} className="scroll-mt-24">
                <div className="flex items-baseline justify-between gap-4 border-b border-edge-strong pb-2.5">
                  <h2 id={`${gid(g)}-h`} className="text-[22px] font-bold text-ink">{g}</h2>
                  <span className="text-sm text-fg-subtle">{cs.length} requirement{cs.length === 1 ? "" : "s"}</span>
                </div>
                <ul>
                  {cs.map((c) => {
                    const st = statsOf(all.get(c.key) ?? []);
                    return (
                      <li key={c.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-2 border-b border-edge py-4 md:grid-cols-[minmax(0,1.5fr)_7.5rem_minmax(0,1fr)_5.5rem_4.5rem]">
                        <div className="col-span-2 md:col-span-1">
                          <Link href={`/requirements/${c.key}/`} className="text-base font-bold text-ink hover:text-water-link">{c.label}</Link>
                          <div className="mt-0.5 text-sm leading-normal text-fg-subtle">{c.means}</div>
                        </div>
                        <div>
                          <div className="num text-xl font-extrabold tracking-tight text-ink">{st ? fmtValue(st.mode, c.unit) : "No value yet"}</div>
                          {st ? <div className="text-[13px] text-fg-subtle">{st.modeCount} of {st.n}</div> : null}
                        </div>
                        <div className="hidden md:block">
                          {st ? (
                            <RangeBar min={st.min} max={st.max} mode={st.mode} lo={st.min.toLocaleString("en-US")} hi={fmtValue(st.max, c.unit)} label={`From ${fmtRange(st.min, st.max, c.unit)}; most common ${fmtValue(st.mode, c.unit)}`} variant="stacked" />
                          ) : null}
                        </div>
                        <div className="num text-sm">
                          <strong>{st?.n ?? 0}</strong> manuals
                          <div className="text-[13px] text-fg-subtle">{st?.states ?? 0} states</div>
                        </div>
                        <div className="hidden text-right text-sm font-semibold md:block">
                          {c.clause ? <Link href={`/manual/#c-${c.clause.replace(/\./g, "-")}`} className="text-water-link underline decoration-1 underline-offset-2" aria-label={`Model manual section ${c.clause}`}>§&nbsp;{c.clause}</Link> : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
          <p className="text-sm text-fg-subtle">
            All values are in the open dataset: <Link href="/data/">download values.csv and the data dictionary</Link>.
          </p>
        </div>
      </div>
    </main>
  );
}
