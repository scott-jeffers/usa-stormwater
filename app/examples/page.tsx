import { SearchMeta } from "@/components/SiteSearch";
import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/site";
import { getAllManuals } from "@/lib/data";
import { PRACTICE_LABELS, archiveCounts, loadExternalPlans } from "@/lib/archive";
import { ArchiveBrowser } from "@/components/ArchiveBrowser";

export const metadata: Metadata = pageMeta(
  "/examples/",
  "Worked examples and sample plans",
  "Step-by-step stormwater design calculations, sample plan sheets and plan-review checklists from U.S. design manuals, by practice and topic, each linked to its page in the source PDF."
);

export default function ExamplesPage() {
  const plans = loadExternalPlans();
  const counts = archiveCounts();
  const manuals = getAllManuals().map((m) => ({
    slug: m.slug,
    name: m.data.document_metadata.jurisdiction_name,
    state: m.data.document_metadata.state_code,
  }));
  return (
    <main className="w-data mx-auto space-y-8">
      <SearchMeta type="Resource" />
      <header className="max-w-3xl space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Worked examples and sample plans</h1>
        <p className="text-base leading-relaxed text-fg-secondary">
          {counts.examples.toLocaleString()} worked design examples and {(counts.plans + plans.length).toLocaleString()} sample plans and plan-review checklists from U.S.
          stormwater manuals, sorted by practice and topic. Each opens the source PDF at its page. Standard details and drawings are in the{" "}
          <Link href="/details/" className="text-water-link hover:underline">design library</Link>; the calculators are on{" "}
          <Link href="/resources/" className="text-water-link hover:underline">resources</Link>.
        </p>
        <p className="draft-note">
          Examples were found automatically from page text, so some are missed and a few are mislabelled. The examples belong to the agencies that publish them; the atlas
          hosts no copies.
        </p>
      </header>
      {plans.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xl font-semibold text-ink">Sample plan sets published on their own</h2>
          <ul className="space-y-1 text-sm">
            {plans.map((p) => (
              <li key={p.id}>
                <a href={p.url} target="_blank" rel="noreferrer" className="font-medium text-water-link hover:underline">{p.agency} ↗</a>{" "}
                <span className="text-fg-secondary">— {p.description}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-ink">Examples, sample plans and checklists in the manuals</h2>
        <p className="max-w-3xl text-sm text-fg-secondary">Examples with no practice are tagged by topic (culverts, storm drains, hydrology and so on).</p>
        <ArchiveBrowser practices={PRACTICE_LABELS} manuals={manuals} mode="examples" />
      </section>
      <p className="text-sm text-fg-muted">
        Download: <a href="/data/archive/examples.csv" className="text-water-link hover:underline">examples.csv</a> · see also the{" "}
        <Link href="/manual/" className="text-water-link hover:underline">draft model manual</Link>.
      </p>
    </main>
  );
}
