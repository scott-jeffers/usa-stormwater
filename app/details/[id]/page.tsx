import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pageMeta } from "@/lib/site";
import { SearchMeta } from "@/components/SiteSearch";
import { materialsForType } from "@/lib/training";
import { DETAIL_TYPE_CLAUSE, DETAIL_TYPE_LABEL, LICENSE_LABEL, PARAM_LABEL, downloadLinks, loadDetailSources, loadDetails } from "@/lib/details";

export function generateStaticParams() {
  return loadDetails().map((d) => ({ id: d.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const d = loadDetails().find((x) => x.id === id);
  if (!d) return {};
  const s = loadDetailSources().find((x) => x.id === d.source)!;
  return pageMeta(`/details/${d.id}/`, `${d.number ? `${d.number} ` : ""}${d.title}`, `${DETAIL_TYPE_LABEL[d.detail_type] ?? d.detail_type} detail published by ${s.owner}.`);
}

export default async function DetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const all = loadDetails();
  const d = all.find((x) => x.id === id);
  if (!d) notFound();
  const s = loadDetailSources().find((x) => x.id === d.source)!;
  const clause = DETAIL_TYPE_CLAUSE[d.detail_type];
  const same = all.filter((x) => x.detail_type === d.detail_type && x.id !== d.id && x.source !== d.source).slice(0, 8);
  const links = downloadLinks(d);
  // the thumbnail opens the owner's drawing (the exact page when it sits in a book), never our copy
  const ownerPdf = d.files.find((f) => !f.error && f.format === "pdf")?.url ?? d.page_url;
  const params_ = Object.entries(d.parameters ?? {});
  const training = materialsForType(d.detail_type);
  return (
    <main className="w-data mx-auto space-y-6">
      <SearchMeta type="Resource" />
      <nav aria-label="Breadcrumb" className="text-sm text-fg-muted">
        <Link href="/details/" className="text-water-link">Design library</Link> <span aria-hidden>/</span> {DETAIL_TYPE_LABEL[d.detail_type] ?? d.detail_type}
      </nav>
      <header className="w-read space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">{d.number ? `${d.number} ` : ""}{d.title}</h1>
        <p className="text-fg-secondary">Published by {s.owner}{d.state ? ` (${d.state})` : ""}. {LICENSE_LABEL[d.license_level]}.</p>
      </header>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <figure className="space-y-2">
          {d.preview ? (
            <a href={ownerPdf} className="block max-w-[400px] overflow-hidden rounded-lg border border-edge bg-white" title="Open the owner's drawing">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={d.preview} width={400} alt={`Thumbnail of ${d.number ?? ""} ${d.title} from ${s.owner}; opens the owner's drawing`} className="h-auto w-full" />
            </a>
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center rounded-lg border border-edge bg-surface-muted p-6 text-center text-sm text-fg-secondary">
              {d.license_level >= 3 ? "This publisher's drawings are listed as links only. Open the drawing on the owner's site." : "No preview yet: this drawing is published only as a CAD file, and previews are made from PDFs."}
            </div>
          )}
          <figcaption className="text-xs text-fg-muted">
            Source: <a href={d.page_url} className="underline">{s.name}</a>, retrieved {d.retrieved}. Thumbnail for browsing only; select it to open the owner&rsquo;s current drawing.
          </figcaption>
        </figure>
        <aside className="space-y-5 text-sm">
          <section className="space-y-2">
            <h2 className="font-semibold text-ink">Get the drawing</h2>
            {links.length ? (
              <ul className="space-y-1">
                {links.map((l) => <li key={l.href}><a href={l.href} className="text-water-link underline">{l.label}</a> <span className="text-fg-muted">from {s.owner}</span></li>)}
              </ul>
            ) : null}
            <p><a href={d.page_url} className="text-water-link underline">Owner&rsquo;s page for this detail</a></p>
          </section>
          {clause ? (
            <section className="space-y-1">
              <h2 className="font-semibold text-ink">Model manual</h2>
              <p>This kind of detail carries out <Link href={/^\d+$/.test(clause) ? `/manual/#s-${clause}` : `/manual/#c-${clause.replace(/\./g, "-")}`} className="text-water-link underline">{/^\d+$/.test(clause) ? `Section ${clause}` : clause}</Link>.</p>
            </section>
          ) : null}
          {params_.length ? (
            <section className="space-y-2">
              <h2 className="font-semibold text-ink">Values on the drawing</h2>
              <p className="text-xs text-fg-muted">Found automatically in the drawing&rsquo;s text and not yet checked.</p>
              <dl className="space-y-2">
                {params_.map(([k, hits]) => (
                  <div key={k}>
                    <dt className="text-xs text-fg-muted">{PARAM_LABEL[k] ?? k}</dt>
                    <dd className="tabular-nums text-ink">{hits.map((h) => String(h.value)).join(", ")}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}
          {training.length ? (
            <section className="space-y-1">
              <h2 className="font-semibold text-ink">Inspection and maintenance training</h2>
              <ul className="space-y-1">
                {training.map((m) => <li key={m.id}><a href={m.url} className="text-water-link underline">{m.title}</a> <span className="text-fg-muted">({m.publisher})</span></li>)}
              </ul>
              <p><Link href="/training/" className="text-water-link underline">Training and certification by state</Link></p>
            </section>
          ) : null}
          {d.keywords?.length ? (
            <section className="space-y-1">
              <h2 className="font-semibold text-ink">Mentions</h2>
              <p className="text-fg-secondary">{d.keywords.join(", ")}</p>
            </section>
          ) : null}
        </aside>
      </div>
      {same.length ? (
        <section aria-labelledby="same" className="space-y-3 border-t border-edge pt-6">
          <h2 id="same" className="text-base font-semibold text-ink">The same kind of detail from other publishers</h2>
          <ul className="grid gap-2 text-sm sm:grid-cols-2">
            {same.map((x) => <li key={x.id}><Link href={`/details/${x.id}/`} className="text-water-link underline">{x.number ? `${x.number} ` : ""}{x.title}</Link> <span className="text-fg-muted">({loadDetailSources().find((y) => y.id === x.source)?.owner})</span></li>)}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
