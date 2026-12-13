import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pageMeta } from "@/lib/site";
import { CRITERIA, getCriterion, allRequirementValues, statsOf, fmtValue, fmtRange } from "@/lib/requirements";
import { loadManual, clauseId } from "@/lib/manual/parse";
import { inline, Chip, TAG_STYLE, GRADE_STYLE, GRADE_MEANING } from "@/components/ManualText";
import { ValueStrip } from "@/components/ValueStrip";
import { RequirementExplorer } from "@/components/RequirementExplorer";
import { SearchMeta } from "@/components/SiteSearch";

export const dynamicParams = false;
export function generateStaticParams() {
  return CRITERIA.map((c) => ({ key: c.key }));
}

export async function generateMetadata({ params }: { params: Promise<{ key: string }> }): Promise<Metadata> {
  const { key } = await params;
  const c = getCriterion(key);
  if (!c) return {};
  const s = statsOf(allRequirementValues().get(key) ?? []);
  return pageMeta(
    `/requirements/${key}/`,
    c.label,
    s
      ? `${c.label} in ${s.n} U.S. stormwater manuals across ${s.states} states: most common ${fmtValue(s.mode, c.unit)}, range ${fmtRange(s.min, s.max, c.unit)}, with source quotes.`
      : `${c.label} in U.S. stormwater manuals.`
  );
}

export default async function RequirementPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const c = getCriterion(key);
  if (!c) notFound();
  const values = allRequirementValues().get(key) ?? [];
  const s = statsOf(values);
  const manual = loadManual();
  const clause = c.clause ? manual.clauses.find((x) => x.number === c.clause) : undefined;
  const own = values.filter((v) => v.basis === "own" || v.basis === "issuer");

  return (
    <main className="space-y-14">
      <SearchMeta type="Requirement" />
      <header className="space-y-3.5">
        <nav aria-label="Breadcrumb" className="text-sm text-fg-subtle">
          <Link href="/requirements/">Requirements</Link> <span aria-hidden>/</span> {c.group}
        </nav>
        <h1 className="text-4xl sm:text-5xl lg:text-[3.25rem]">{c.label}</h1>
        <p className="page-lead">{c.means}</p>
        {s ? (
          <section aria-label="Summary" className="!mt-8 grid grid-cols-2 gap-y-6 border-y border-edge py-6 lg:grid-cols-4">
            {[
              ["Most common", fmtValue(s.mode, c.unit), `${s.modeCount} of ${s.n} manuals`],
              ["Median", fmtValue(s.median, c.unit), "each manual counted once"],
              ["Range", fmtRange(s.min, s.max, c.unit), "lowest to highest"],
              ["Coverage", `${s.n} manuals`, `in ${s.states} states`],
            ].map(([k, v, sub], i) => (
              <div key={k} className={`pr-6 ${i % 2 ? "border-l border-edge pl-6" : ""} ${i === 2 ? "lg:border-l lg:border-edge lg:pl-6" : ""}`}>
                <div className="text-sm text-fg-subtle">{k}</div>
                <div className="num mt-1 text-[1.75rem] font-extrabold leading-tight tracking-tight text-ink sm:text-[2.125rem]">{v}</div>
                <div className="text-sm text-fg-subtle">{sub}</div>
              </div>
            ))}
          </section>
        ) : (
          <p className="text-fg-muted">No manual with its own rules states this value yet.</p>
        )}
      </header>

      {clause && (
        <section aria-labelledby="mm" className="panel-accent max-w-[54rem] space-y-2 px-7 py-6">
          <h2 id="mm" className="text-base font-bold text-ink">
            Proposed in the model manual,{" "}
            <Link href={`/manual/#${clauseId(clause.number)}`} className="text-water-link underline decoration-1 underline-offset-2">§{clause.number}{clause.title ? ` ${clause.title}` : ""}</Link>
          </h2>
          <p className="leading-relaxed text-fg-secondary">
            {clause.tags.map((t) => <Chip key={t} kind={TAG_STYLE[t]!} label={t} />)}{" "}
            {clause.grade ? <Chip kind={GRADE_STYLE[clause.grade]!} label={clause.grade} title={GRADE_MEANING[clause.grade]} /> : null} {inline(clause.text)}
          </p>
        </section>
      )}

      <RequirementExplorer
        rows={values}
        unit={c.unit}
        byState={s?.byState ?? {}}
        criterionKey={c.key}
        chart={
          own.length > 1 ? (
            <section aria-labelledby="dist" className="space-y-4">
              <div className="space-y-1.5">
                <h2 id="dist" className="text-[22px] font-bold text-ink">How the manuals compare</h2>
                <p className="text-[15px] text-fg-subtle">One dot per manual, stacked at its value. The most common value is highlighted.</p>
              </div>
              <ValueStrip label={c.label} unit={c.unit} values={own.map((v) => ({ name: v.name, value: v.value }))} mode={s?.mode ?? null} />
            </section>
          ) : undefined
        }
      />
    </main>
  );
}
