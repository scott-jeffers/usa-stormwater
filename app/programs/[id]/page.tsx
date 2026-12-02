import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pageMeta } from "@/lib/site";
import { METRICS, TOPICS, getProgram, loadPrograms, type Program } from "@/lib/programs";
import { BASE_YEAR, adjust, asStated, formatPoint } from "@/lib/programMetrics";
import { PRACTICE_LABELS } from "@/lib/archive";
import { libraryHref } from "@/lib/details";
import { EvidenceChip, KindChip } from "@/components/ProgramChips";
import { SearchMeta } from "@/components/SiteSearch";

export const dynamicParams = false;
export function generateStaticParams() {
  return loadPrograms().map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const p = getProgram(id);
  return p ? pageMeta(`/programs/${id}/`, p.title, p.summary) : {};
}

function Cite({ p, c }: { p: Program; c: { source: string; at: string } }) {
  const s = p.sources.find((x) => x.id === c.source);
  if (!s) return <>{c.at}</>;
  return (
    <a href={s.url} target="_blank" rel="noreferrer" className="text-water-link hover:underline" title={s.title}>
      {c.at}
    </a>
  );
}

function Figures({ p, rows }: { p: Program; rows: Program["results"] }) {
  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            <th>What</th>
            <th>Result</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <td className="min-w-[9rem]">
                {r.label}
                <div className="mt-0.5 text-xs"><Cite p={p} c={r.cite} /></div>
              </td>
              <td className="min-w-[8rem] font-medium tabular-nums text-ink">
                {r.value}
                {r.note && <div className="text-xs font-normal text-fg-muted">{r.note}</div>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function ProgramPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = getProgram(id);
  if (!p) notFound();
  const related = p.related.programs.map((r) => getProgram(r)).filter((x): x is Program => !!x);
  const facts: [string, string | null][] = [
    ["Where", p.place.states.length ? `${p.place.name} (${p.place.states.join(", ")})` : p.place.name],
    ["When", p.period],
    ["Why", p.driver],
    ["Scale", p.scale],
    ["Cost", p.cost?.summary ?? "Not reported in the sources"],
  ];
  return (
    <main className="w-read mx-auto space-y-10">
      <SearchMeta type="Program" />
      <nav aria-label="Breadcrumb" className="text-sm text-fg-muted">
        <Link href="/programs/" className="text-water-link hover:underline">Program results</Link>
        {" / "}
        {p.topics.map((t, i) => (
          <span key={t}>{i > 0 && ", "}<Link href={`/programs/#${t}`}>{TOPICS[t]}</Link></span>
        ))}
      </nav>

      {/* layer 1: the headline */}
      <header className="space-y-4">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">{p.title}</h1>
        <div className="flex flex-wrap gap-2">
          <EvidenceChip level={p.evidence} />
          <KindChip kind={p.kind} />
        </div>
        <p className="text-lg leading-relaxed text-ink">{p.summary}</p>
        {p.check.status === "to_check" && (
          <p className="draft-note">Not yet checked page by page against the source. {p.check.notes}</p>
        )}
        {p.check.status === "second_read" && (
          <p className="draft-note">
            Every figure was confirmed against its cited source by a second, independent read{p.check.date ? ` (${p.check.date})` : ""}; not
            yet reviewed by a person. {p.check.notes}
          </p>
        )}
      </header>

      {/* layer 2: the numbers */}
      <section aria-labelledby="facts" className="space-y-4">
        <h2 id="facts" className="text-2xl font-semibold text-ink">At a glance</h2>
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[7rem_1fr]">
          {facts.filter(([, v]) => v).map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-sm font-medium text-fg-muted">{k}</dt>
              <dd className="text-fg-secondary">{v}</dd>
            </div>
          ))}
        </dl>
        <h3 className="pt-2 text-lg font-semibold text-ink">Results</h3>
        <Figures p={p} rows={p.results} />
        {p.cost && p.cost.figures.length > 0 && (
          <>
            <h3 className="pt-2 text-lg font-semibold text-ink">Cost</h3>
            <Figures p={p} rows={p.cost.figures} />
          </>
        )}
        {p.metrics.length > 0 && (
          <>
            <h3 className="pt-2 text-lg font-semibold text-ink">Compared with other programs</h3>
            <ul className="space-y-1 text-sm">
              {p.metrics.map((m, i) => (
                <li key={i}>
                  <Link href={`/programs/compare/#${m.metric}`} className="text-water-link hover:underline">{METRICS[m.metric].label}</Link>
                  {": "}
                  <span className="text-ink">{m.label}</span>, <span className="tabular-nums">{asStated(m)}</span>
                  {METRICS[m.metric].dollars && <span className="text-fg-muted"> (about {formatPoint({ program: p, m, ...adjust(m) }, m.metric)} in {BASE_YEAR} dollars)</span>}
                  {m.basis === "derived" && <span className="text-fg-muted"> — worked out from the source&rsquo;s numbers{m.note ? `: ${m.note}` : ""}</span>}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {/* layer 3: the depth */}
      <section aria-labelledby="detail" className="space-y-6">
        <h2 id="detail" className="text-2xl font-semibold text-ink">The detail</h2>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-ink">What they did</h3>
          <p className="leading-relaxed text-fg-secondary">{p.what_they_did}</p>
        </div>
        {p.lessons.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-ink">Lessons for other programs</h3>
            <ul className="list-disc space-y-1 pl-5 text-fg-secondary">{p.lessons.map((l) => <li key={l}>{l}</li>)}</ul>
          </div>
        )}
        {p.caveats.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-ink">Limits of the evidence</h3>
            <ul className="list-disc space-y-1 pl-5 text-fg-secondary">{p.caveats.map((l) => <li key={l}>{l}</li>)}</ul>
          </div>
        )}
        {p.quotes.map((q) => (
          <blockquote key={q.text} className="space-y-1">
            <p>&ldquo;{q.text}&rdquo;</p>
            <footer className="text-sm text-fg-muted">— <Cite p={p} c={q} /></footer>
          </blockquote>
        ))}
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-ink">Sources</h3>
          <ul className="space-y-2 text-sm">
            {p.sources.map((s) => (
              <li key={s.id}>
                <a href={s.url} target="_blank" rel="noreferrer" className="font-medium text-water-link hover:underline">{s.title} ↗</a>
                <div className="text-fg-muted">{s.publisher}, {s.date}</div>
              </li>
            ))}
          </ul>
        </div>
        {(related.length > 0 || p.related.practices.length > 0) && (
          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-ink">Related</h3>
            <ul className="space-y-1 text-sm">
              {related.map((r) => (
                <li key={r.id}><Link href={`/programs/${r.id}/`} className="text-water-link hover:underline">{r.title}</Link></li>
              ))}
              {p.related.practices.map((k) => (
                <li key={k}>
                  <Link href={libraryHref(k)} className="text-water-link hover:underline">
                    Standard drawings: {PRACTICE_LABELS[k] ?? k}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </main>
  );
}
