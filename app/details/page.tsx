import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/site";
import { SearchMeta } from "@/components/SiteSearch";
import { DetailsLibrary, type LibraryItem, type ManualRef } from "@/components/DetailsLibrary";
import { DETAIL_TYPE_LABEL, LICENSE_LABEL, PRACTICE_TO_TYPE, PUBLISHER_KIND_LABEL, loadDetailSources, loadDetails, manualKind } from "@/lib/details";
import { archiveCounts, loadLibraries } from "@/lib/archive";
import { getAllManuals } from "@/lib/data";

export const metadata: Metadata = pageMeta(
  "/details/",
  "Design library: standard details and drawings",
  "Standard stormwater construction details from state DOTs, cities and manufacturers, and the drawings printed in U.S. design manuals, in one search, each linked to the owner's PDF or CAD file."
);

export default function DetailsPage() {
  const sources = loadDetailSources();
  const byId = new Map(sources.map((s) => [s.id, s]));
  const details = loadDetails();
  const counts = archiveCounts();
  const items: LibraryItem[] = details.map((d) => {
    const s = byId.get(d.source)!;
    return {
      id: d.id,
      origin: "sheet",
      title: d.title,
      number: d.number,
      types: [d.detail_type],
      source: d.source,
      sourceName: s.owner,
      kind: s.kind,
      state: d.state,
      level: d.license_level,
      preview: d.preview,
      formats: d.formats,
      href: `/details/${d.id}/`,
    };
  });
  const manuals: ManualRef[] = getAllManuals().map((m) => ({
    slug: m.slug,
    name: m.data.document_metadata.jurisdiction_name,
    state: m.data.document_metadata.state_code ?? null,
    kind: manualKind(m.data.document_metadata.jurisdiction_level),
  }));
  const used = sources.filter((s) => details.some((d) => d.source === s.id));
  const notCollected = sources.filter((s) => !details.some((d) => d.source === s.id));
  // agency detail libraries we know of but have not catalogued sheet by sheet yet
  const queue = loadLibraries().filter((l) => !l.details_source || !used.some((s) => s.id === l.details_source));
  return (
    <main className="w-data mx-auto space-y-8">
      <SearchMeta type="Resource" />
      {/* id="drawings": old /archive/#drawings links redirect here (urls/published.txt). */}
      <header id="drawings" className="w-read scroll-mt-24 space-y-3">
        <h1 className="text-4xl sm:text-5xl lg:text-[3.25rem]">Design library</h1>
        <p className="text-fg-secondary">
          Stormwater drawings in one search: {details.length.toLocaleString()} standard detail sheets from {used.length} publishers, and{" "}
          {counts.drawings.toLocaleString()} drawings printed in {counts.drawingManuals} design manuals. Every entry links to the owner&rsquo;s own file, so you always open the
          current version from the source. Worked design examples and sample plans are in{" "}
          <Link href="/examples/" className="text-water-link underline">worked examples and sample plans</Link>.
        </p>
        <p className="draft-note">
          A growing collection, version 0. Types are assigned automatically from titles and captions, and values read from drawings have not been checked; use the owner&rsquo;s
          current drawing for design.
        </p>
      </header>
      <DetailsLibrary
        items={items}
        typeLabels={DETAIL_TYPE_LABEL}
        kindLabels={PUBLISHER_KIND_LABEL}
        manuals={manuals}
        practiceToType={PRACTICE_TO_TYPE}
      />
      <section aria-labelledby="about-lib" className="w-read space-y-3 border-t border-edge pt-6 text-sm text-fg-secondary">
        <h2 id="about-lib" className="text-base font-semibold text-ink">How the library respects owners&rsquo; terms</h2>
        <p>
          <strong className="font-medium text-ink">Standard detail sheets</strong> are catalogued one by one from each publisher&rsquo;s own site. Every publisher&rsquo;s terms are
          read first, and each gets one of four levels:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          {([1, 2, 3, 4] as const).map((l) => <li key={l}><strong className="font-medium text-ink">Level {l}:</strong> {LICENSE_LABEL[l]}.</li>)}
        </ul>
        <p>
          The site shows a small thumbnail only, for browsing; the readable drawing is always the owner&rsquo;s. The collector identifies itself, follows each site&rsquo;s robots.txt,
          waits between requests, and does not retry a site that refuses it. Manufacturers&rsquo; drawings are listed as links only.
        </p>
        <p>
          <strong className="font-medium text-ink">Figures in design manuals</strong> were found automatically from captions in the manuals the atlas reads, so a few drawings without
          captions are missed. Each opens the manual&rsquo;s PDF at its page; nothing is copied. To ask for a correction or removal,{" "}
          <Link href="/about/" className="text-water-link underline">contact the project</Link>.
        </p>
        <h3 className="pt-2 font-semibold text-ink">Publishers of detail sheets</h3>
        <ul className="space-y-1">
          {sources.map((s) => (
            <li key={s.id}>
              <a href={s.url} className="text-water-link underline">{s.name}</a> ({s.owner}). Level {s.license_level}: {s.license_basis}
              {notCollected.includes(s) ? ` Not catalogued yet${s.automated_download ? `: ${s.automated_download}` : "."}` : ""}
            </li>
          ))}
        </ul>
        {queue.length > 0 && (
          <>
            <h3 className="pt-2 font-semibold text-ink">More agency detail libraries, not catalogued sheet by sheet yet</h3>
            <ul className="space-y-1">
              {queue.map((l) => (
                <li key={l.id}>
                  <a href={l.url} className="text-water-link underline">{l.agency}</a> ({l.state}, {l.formats.join(", ")}). {l.description}
                </li>
              ))}
            </ul>
          </>
        )}
        <p>
          Downloads: <a href="/data/details-catalog.csv" className="text-water-link underline">details-catalog.csv</a> (detail sheets),{" "}
          <a href="/data/archive/drawings.csv" className="text-water-link underline">archive/drawings.csv</a> (figures in manuals),{" "}
          <a href="/data/archive/libraries.json" className="text-water-link underline">archive/libraries.json</a> (agency libraries).
        </p>
      </section>
    </main>
  );
}
