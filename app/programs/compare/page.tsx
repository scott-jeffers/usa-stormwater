import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/site";
import { METRICS, loadPrograms, type MetricKey } from "@/lib/programs";
import { BASE_YEAR, metricPoints } from "@/lib/programMetrics";
import { EvidenceLegend, MetricChart } from "@/components/MetricChart";
import { SearchMeta } from "@/components/SiteSearch";

export const metadata: Metadata = pageMeta(
  "/programs/compare/",
  "Compare program results",
  "Costs and results from stormwater programs side by side: cost per greened acre, cost per pound of phosphorus removed, stormwater fees, salt savings and more, one dot per program with the strength of its evidence."
);

export default function ComparePage() {
  const programs = loadPrograms();
  const keys = (Object.keys(METRICS) as MetricKey[]).filter((k) => metricPoints(programs, k).length > 0);
  const withMetrics = programs.filter((p) => p.metrics.length > 0).length;
  const total = programs.reduce((n, p) => n + p.metrics.length, 0);
  return (
    <main className="mx-auto max-w-5xl space-y-10">
      <SearchMeta type="Resource" />
      <nav aria-label="Breadcrumb" className="text-sm text-fg-muted">
        <Link href="/programs/" className="text-water-link hover:underline">Program results</Link> / Compare
      </nav>
      <header className="w-read space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Compare program results</h1>
        <p className="text-base leading-relaxed text-fg-secondary">
          The same question asked of every program that answers it. Each row is one record, placed on a shared scale, so you can see
          the spread and where a program sits in it. {total} numbers from {withMetrics} of {programs.length} records.
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-fg-secondary">
          <li>Dollars are restated in {BASE_YEAR} dollars with the Consumer Price Index; hover a row to see the figure as the source gives it.</li>
          <li>These are separate programs, not a sample. Nothing here is an average, and a wide spread usually means different scopes, not error.</li>
          <li>Wide-ranging costs use a logarithmic scale, where each gridline is ten times the last.</li>
        </ul>
        <EvidenceLegend />
      </header>

      <nav aria-label="Measures" className="flex flex-wrap gap-2 text-sm">
        {keys.map((k) => (
          <a key={k} href={`#${k}`} className="inline-flex rounded-full border border-edge px-3 py-1 text-water-link hover:bg-surface-muted">
            {METRICS[k].label}
          </a>
        ))}
      </nav>

      {keys.map((k) => {
        const pts = metricPoints(programs, k);
        const recs = new Set(pts.map((p) => p.program.id)).size;
        const def = METRICS[k];
        return (
          <section key={k} id={k} aria-labelledby={`h-${k}`} className="scroll-mt-20 space-y-3">
            <div className="w-read space-y-1">
              <h2 id={`h-${k}`} className="text-2xl font-semibold text-ink">{def.label}</h2>
              <p className="text-fg-secondary">{def.question}</p>
              <p className="text-sm text-fg-muted">
                {def.note} {pts.length} {pts.length === 1 ? "point" : "points"} from {recs} {recs === 1 ? "record" : "records"}
                {def.dollars ? `, in ${BASE_YEAR} dollars` : ""}{def.scale === "log" ? ", log scale" : ""}.
              </p>
            </div>
            <MetricChart metric={k} points={pts} />
          </section>
        );
      })}

      <footer className="w-read space-y-2 text-sm text-fg-muted">
        <p>
          Every number links back to its record, where the figure is quoted as the source states it, with the page cited. Download all
          comparable numbers as <a href="/data/programs/metrics.csv" className="text-water-link hover:underline">metrics.csv</a> (as stated
          and in {BASE_YEAR} dollars).
        </p>
        <p>
          Price index: annual CPI-U from the{" "}
          <a href="https://www.minneapolisfed.org/about-us/monetary-policy/inflation-calculator/consumer-price-index-1913-" className="text-water-link hover:underline">Federal Reserve Bank of Minneapolis</a>{" "}
          (BLS data).
        </p>
      </footer>
    </main>
  );
}
