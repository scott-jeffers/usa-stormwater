/**
 * Comparable measures across program records: flatten each record's `metrics`
 * into points, restate dollars in base-year dollars, and lay out an axis.
 * Used by /programs/compare/, record pages and the data export.
 */
import { CPI_BASE_YEAR, toBaseDollars } from "@/lib/cpi";
import { METRICS, type MetricKey, type Program, type ProgramMetric } from "@/lib/programs";

export interface MetricPoint {
  program: Program;
  m: ProgramMetric;
  /** Values in base-year dollars for dollar measures, else as given. */
  value: number | null;
  low: number | null;
  high: number | null;
  /** Midpoint used for sorting and summaries. */
  mid: number;
}

export function adjust(m: ProgramMetric) {
  const f = (v: number | null | undefined) => (v == null ? null : METRICS[m.metric].dollars ? toBaseDollars(v, m.dollar_year!) : v);
  const value = f(m.value), low = f(m.low), high = f(m.high);
  const mid = value ?? ((low! + high!) / 2);
  return { value, low, high, mid };
}

export function metricPoints(programs: Program[], key: MetricKey): MetricPoint[] {
  return programs
    .flatMap((program) => program.metrics.filter((m) => m.metric === key).map((m) => ({ program, m, ...adjust(m) })))
    .sort((a, b) => b.mid - a.mid);
}

/** Money and numbers written the way a reader scans them: $139,000, $1.2M, 0.48, 42%. */
export function formatMetric(v: number, key: MetricKey): string {
  const unit = METRICS[key].unit;
  if (unit === "%") return `${Math.round(v * 10) / 10}%`;
  if (unit === "ratio") return `${Math.round(v * 100) / 100}:1`;
  const money = (x: number) =>
    x >= 1e6 ? `$${(x / 1e6).toFixed(x >= 1e7 ? 0 : 1).replace(/\.0$/, "")}M` : x >= 1e4 ? `$${Math.round(x / 1000)}k` : x >= 100 ? `$${Math.round(x).toLocaleString("en-US")}` : Number.isInteger(x) ? `$${x}` : `$${x.toFixed(2)}`;
  return money(v);
}

export function formatPoint(p: MetricPoint, key: MetricKey): string {
  const f = (v: number) => formatMetric(v, key);
  if (p.value == null) return `${f(p.low!)}–${f(p.high!)}`;
  return f(p.value);
}

/** The range behind a central value, when there is one: "range $3.78–$9.00". */
export function formatSpread(p: MetricPoint, key: MetricKey): string | null {
  return p.value != null && p.low != null && p.high != null ? `range ${formatMetric(p.low, key)}–${formatMetric(p.high, key)}` : null;
}

/** The point as the source gives it, before adjustment: "$45,989 in 2002 dollars". */
export function asStated(m: ProgramMetric): string {
  const raw = (v: number) => (METRICS[m.metric].dollars ? `$${v.toLocaleString("en-US")}` : formatMetric(v, m.metric));
  const val = m.value != null && m.low != null ? `${raw(m.value)} (${raw(m.low)}–${raw(m.high!)})` : m.value != null ? raw(m.value) : `${raw(m.low!)}–${raw(m.high!)}`;
  return METRICS[m.metric].dollars ? `${val} in ${m.dollar_year} dollars` : val;
}

export interface Axis {
  pos: (v: number) => number; // 0..100 (percent of track width)
  ticks: { v: number; label: string }[];
}

/** A linear axis from 0, or a log axis over whole decades, sized to the points. */
export function axisFor(points: MetricPoint[], key: MetricKey): Axis {
  const vals = points.flatMap((p) => [p.value, p.low, p.high].filter((v): v is number => v != null));
  const max = Math.max(...vals);
  if (METRICS[key].scale === "log") {
    const pos = vals.filter((v) => v > 0);
    const lo = Math.floor(Math.log10(Math.min(...pos)));
    const hi = Math.ceil(Math.log10(max));
    const span = Math.max(1, hi - lo);
    const ticks = [];
    for (let e = lo; e <= hi; e++) ticks.push({ v: 10 ** e, label: formatMetric(10 ** e, key) });
    return { pos: (v) => (v <= 0 ? 0 : ((Math.log10(v) - lo) / span) * 100), ticks };
  }
  const step = key.endsWith("_pct") ? 25 : niceCeil(max / 4);
  const top = key.endsWith("_pct") ? 100 : Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = 0; v <= top + 1e-9; v += step) ticks.push({ v, label: formatMetric(v, key) });
  const end = ticks[ticks.length - 1]!.v;
  return { pos: (v) => (v / end) * 100, ticks };
}

function niceCeil(x: number): number {
  if (x <= 0) return 1;
  const e = 10 ** Math.floor(Math.log10(x));
  const f = x / e;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e;
}

export const BASE_YEAR = CPI_BASE_YEAR;
