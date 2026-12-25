import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/site";
import { loadManual, clauseId } from "@/lib/manual/parse";
import { GRADE_MEANING, ManualBlock } from "@/components/ManualText";
import { ManualTools } from "@/components/ManualTools";
import { SearchMeta } from "@/components/SiteSearch";
import { AnchorAliases } from "@/components/AnchorAliases";
import anchorAliases from "@/urls/manual-anchor-aliases.json";

const manual = loadManual();

export const metadata: Metadata = pageMeta(
  "/manual/",
  `${manual.title} — ${manual.version}`,
  "A complete draft model stormwater design manual for U.S. states, with every number tagged by how strong its evidence is."
);

const GRADE_BAR: Record<string, string> = { E1: "#0b5c73", E2: "#1e8aa5", E3: "#9dd3e0", E0: "#c9d3dc" };

export default function ManualPage() {
  const graded = manual.clauses.filter((c) => c.grade);
  const counts = (["E1", "E2", "E3", "E0"] as const).map((g) => ({ g, n: graded.filter((c) => c.grade === g).length }));
  const open = manual.clauses.filter((c) => c.tags.includes("Open"));
  return (
    <main className="lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16">
      <nav aria-label="Contents" className="no-print hidden lg:block">
        <div className="sticky top-24 max-h-[calc(100vh/var(--k,1)-7rem)] overflow-y-auto pb-6 text-sm">
          <p className="mb-2 px-2.5 text-sm font-semibold text-fg-subtle">Contents</p>
          <ol className="space-y-0.5">
            {manual.sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="block rounded-lg px-2.5 py-1.5 leading-snug text-fg-secondary hover:bg-surface-muted hover:text-ink">
                  {s.number ? <span className="mr-1.5 tabular-nums text-fg-faint">{s.number}</span> : null}
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </div>
      </nav>

      <article className="manual max-w-[48rem]">
        <SearchMeta type="Model manual" />
        <header className="border-b border-edge-strong pb-8">
          <p className="status-chip status-open !whitespace-normal">{manual.version}, {manual.status.replace(/\.$/, "")}</p>
          <h1 className="mt-4 text-4xl sm:text-5xl lg:text-[3.25rem]">{manual.title}</h1>
          <p className="page-lead mt-3">
            A complete draft that a state could adopt by reference. Every number is a proposal for committee review, and each one says how much
            evidence from real manuals stands behind it.
          </p>
          <p className="mt-2 text-sm text-fg-subtle">
            Dated {manual.date}. {manual.clauses.length} numbered provisions, {open.length} open questions.
          </p>
          <section aria-label="Evidence behind the provisions" className="panel mt-7 space-y-3.5 p-6">
            <h2 className="text-base font-bold text-ink">How well each of the {graded.length} graded provisions is backed</h2>
            <div className="flex h-3.5 gap-0.5 overflow-hidden rounded-full" aria-hidden>
              {counts.map(({ g, n }) => (
                <span key={g} style={{ flex: n, background: GRADE_BAR[g] }} />
              ))}
            </div>
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              {counts.map(({ g, n }) => (
                <div key={g} className="flex items-baseline gap-2.5">
                  <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: GRADE_BAR[g] }} aria-hidden />
                  <dt className="font-bold text-ink">{g}</dt>
                  <dd className="text-fg-secondary">{GRADE_MEANING[g]} <span className="num text-fg-subtle">{n}</span></dd>
                </div>
              ))}
            </dl>
          </section>
          <p className="mt-3 text-sm text-fg-secondary">
            E0 provisions are common engineering practice that the atlas has not yet measured in state manuals. They keep the draft complete, and each will be graded as the atlas adds the matching requirement.
          </p>
          <p className="mt-4 text-sm text-fg-secondary">
            Evidence:{" "}
            <Link href="/manual/evidence/" className="text-water-link hover:underline">state-by-state classification</Link>
            {" · "}
            <Link href="/data/" className="text-water-link hover:underline">data downloads</Link>
            {" · "}
            <a href="/data/model-manual.md" className="text-water-link hover:underline">Markdown source</a>
          </p>
          <ManualTools clauses={manual.clauses.map((c) => ({ n: c.number, id: clauseId(c.number), title: c.title ?? "", text: c.text.slice(0, 240) }))} />
          <details className="mt-4 lg:hidden">
            <summary className="cursor-pointer text-sm font-medium text-water-link">Contents</summary>
            <ol className="mt-2 space-y-1 text-sm">
              {manual.sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="text-fg-secondary hover:text-foreground">
                    {s.number ? `${s.number} ` : ""}{s.title}
                  </a>
                </li>
              ))}
            </ol>
          </details>
        </header>

        <AnchorAliases aliases={anchorAliases as Record<string, string>} />
        {manual.sections.map((s) => (
          <section key={s.id} id={s.id} className="scroll-mt-24 border-b border-edge py-10 last:border-0">
            <h2 className="text-[1.75rem] font-extrabold tracking-tight text-ink">
              {s.number ? <span className="mr-2 tabular-nums text-fg-faint">{s.number}</span> : null}
              {s.title}
            </h2>
            <div className="mt-4 space-y-4 leading-relaxed text-fg-secondary">
              {s.blocks.map((b, i) => (
                <ManualBlock key={i} b={b} k={`${s.id}-${i}`} />
              ))}
            </div>
          </section>
        ))}
      </article>
    </main>
  );
}
