import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/site";
import { SearchMeta } from "@/components/SiteSearch";
import { DetailsLibrary, type LibraryItem } from "@/components/DetailsLibrary";
import { DETAIL_TYPE_LABEL, LICENSE_LABEL, loadDetailSources, loadDetails } from "@/lib/details";

export const metadata: Metadata = pageMeta(
  "/details/",
  "Standard details library",
  "Standard stormwater construction details from state DOTs, cities and manufacturers, with previews, the values each drawing shows, and links to the owner's CAD files."
);

export default function DetailsPage() {
  const sources = loadDetailSources();
  const byId = new Map(sources.map((s) => [s.id, s]));
  const details = loadDetails();
  const items: LibraryItem[] = details.map((d) => {
    const s = byId.get(d.source)!;
    return { id: d.id, title: d.title, number: d.number, type: d.detail_type, typeLabel: DETAIL_TYPE_LABEL[d.detail_type] ?? d.detail_type, source: d.source, sourceName: s.owner, kind: s.kind, state: d.state, level: d.license_level, preview: d.preview, formats: d.formats };
  });
  const counts = new Map<string, number>();
  for (const i of items) counts.set(i.type, (counts.get(i.type) ?? 0) + 1);
  const types = [...counts].map(([id, n]) => ({ id, n, label: DETAIL_TYPE_LABEL[id] ?? id })).sort((a, b) => a.label.localeCompare(b.label));
  const used = sources.filter((s) => details.some((d) => d.source === s.id));
  const pending = sources.filter((s) => !details.some((d) => d.source === s.id));
  return (
    <main className="w-data mx-auto space-y-8">
      <SearchMeta type="Resource" />
      <header className="w-read space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Standard details library</h1>
        <p className="text-fg-secondary">
          Construction details that agencies and manufacturers publish for stormwater work, gathered in one place: {details.length} details from {used.length} publishers so far.
          Each detail links to the owner&rsquo;s own file, so you always download the current version from the source.
        </p>
        <p className="draft-note">
          A pilot collection, version 0. It covers a first set of state DOTs, cities and manufacturers and will grow. Values read from drawings are found automatically and have not
          been checked; use the owner&rsquo;s current drawing for design.
        </p>
      </header>
      <DetailsLibrary items={items} types={types} />
      <section aria-labelledby="about-lib" className="w-read space-y-3 border-t border-edge pt-6 text-sm text-fg-secondary">
        <h2 id="about-lib" className="text-base font-semibold text-ink">How the library respects owners&rsquo; terms</h2>
        <p>Every publisher&rsquo;s terms are read before anything is collected, and each gets one of four levels:</p>
        <ul className="list-disc space-y-1 pl-5">
          {([1, 2, 3, 4] as const).map((l) => <li key={l}><strong className="font-medium text-ink">Level {l}:</strong> {LICENSE_LABEL[l]}.</li>)}
        </ul>
        <p>
          The collector identifies itself, follows each site&rsquo;s robots.txt, waits between requests, and does not retry a site that refuses it. Manufacturers&rsquo; drawings are listed as
          links only unless the manufacturer has given permission. To ask for a correction or removal, <Link href="/about/" className="text-water-link underline">contact the project</Link>.
        </p>
        <h3 className="pt-2 font-semibold text-ink">Publishers</h3>
        <ul className="space-y-1">
          {sources.map((s) => (
            <li key={s.id}>
              <a href={s.url} className="text-water-link underline">{s.name}</a> ({s.owner}). Level {s.license_level}: {s.license_basis}
              {pending.includes(s) ? " Not collected yet." : ""}
            </li>
          ))}
        </ul>
        <p>Download the catalog: <a href="/data/details-catalog.csv" className="text-water-link underline">details-catalog.csv</a>.</p>
      </section>
    </main>
  );
}
