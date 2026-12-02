import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/site";
import { EVIDENCE, TOPICS, loadPrograms, type Evidence, type Topic } from "@/lib/programs";
import { EvidenceChip, KindChip } from "@/components/ProgramChips";
import { SearchMeta } from "@/components/SiteSearch";

export const metadata: Metadata = pageMeta(
  "/programs/",
  "Program results: what has worked",
  "What U.S. stormwater agencies have tried for street sweeping, catch basin cleaning, trash control, funding and more, what it cost and what it achieved, with the strength of the evidence and links to the source."
);

const ORDER: Evidence[] = ["measured", "calculated", "reported", "anecdotal"];

export default function ProgramsPage() {
  const programs = loadPrograms().sort((a, b) => ORDER.indexOf(a.evidence) - ORDER.indexOf(b.evidence) || a.title.localeCompare(b.title));
  const topics = Object.entries(TOPICS) as [Topic, string][];
  const count = (t: Topic) => programs.filter((p) => p.topics.includes(t)).length;
  return (
    <main className="w-read mx-auto space-y-10">
      <SearchMeta type="Resource" />
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Program results</h1>
        <p className="text-base leading-relaxed text-fg-secondary">
          What other agencies have tried, what it cost and whether it worked: street sweeping, catch basin cleaning, trash control and
          the other programs a design manual doesn&rsquo;t cover. Each record starts with a two-line summary, then the numbers, then
          the detail and sources.
        </p>
        <p className="draft-note">
          Early draft: {programs.length} records so far. Figures were read from the source reports and are being checked page by page;
          records not yet checked are marked. The reports belong to the agencies that publish them.
        </p>
      </header>

      <section aria-labelledby="topics" className="space-y-2">
        <h2 id="topics" className="text-lg font-semibold text-ink">Topics</h2>
        <ul className="flex flex-wrap gap-2 text-sm">
          {topics.map(([key, label]) => {
            const n = count(key);
            return (
              <li key={key}>
                {n > 0 ? (
                  <a href={`#${key}`} className="inline-flex rounded-full border border-edge px-3 py-1 text-water-link hover:bg-surface-muted">
                    {label} <span className="ml-1 tabular-nums text-fg-muted">{n}</span>
                  </a>
                ) : (
                  <span className="inline-flex rounded-full border border-dashed border-edge px-3 py-1 text-fg-muted" title="No records yet">
                    {label}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {topics
        .filter(([key]) => count(key) > 0)
        .map(([key, label]) => (
          <section key={key} id={key} aria-labelledby={`h-${key}`} className="scroll-mt-20 space-y-3">
            <h2 id={`h-${key}`} className="text-2xl font-semibold text-ink">{label}</h2>
            <ul className="divide-y divide-edge border-y border-edge">
              {programs
                .filter((p) => p.topics.includes(key))
                .map((p) => (
                  <li key={p.id} className="space-y-1 py-3">
                    <Link href={`/programs/${p.id}/`} className="text-lg font-semibold text-water-link hover:underline">
                      {p.title}
                    </Link>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">
                      <EvidenceChip level={p.evidence} />
                      <KindChip kind={p.kind} />
                      <span>{p.place.states.length === 0 ? "Nationwide" : p.place.states.length > 3 ? `${p.place.states.length} states` : p.place.states.join(", ")}</span>
                      <span aria-hidden="true">·</span>
                      <span>{p.period}</span>
                    </div>
                    <p className="line-clamp-2 text-fg-secondary">{p.summary}</p>
                  </li>
                ))}
            </ul>
          </section>
        ))}

      <section aria-labelledby="evidence" className="space-y-3">
        <h2 id="evidence" className="text-lg font-semibold text-ink">How strong is the evidence?</h2>
        <dl className="space-y-2 text-sm">
          {ORDER.map((e) => (
            <div key={e} className="flex gap-3">
              <dt className="w-24 shrink-0"><EvidenceChip level={e} /></dt>
              <dd className="text-fg-secondary">{EVIDENCE[e].meaning}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-fg-muted">
          A record takes the level of its main result. Download every record as{" "}
          <a href="/data/programs/programs.json" className="text-water-link hover:underline">programs.json</a> or{" "}
          <a href="/data/programs/results.csv" className="text-water-link hover:underline">results.csv</a>. Matching standard drawings are in
          the <Link href="/archive/" className="text-water-link hover:underline">design archive</Link>.
        </p>
      </section>
    </main>
  );
}
