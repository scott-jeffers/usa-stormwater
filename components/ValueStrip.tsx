/**
 * Server-rendered dot strip: one dot per manual on a 0..max scale, stacked at
 * each value, the most common value in the accent colour. The tallest columns
 * carry their count and value; hover gives each manual.
 */
interface Props {
  label: string;
  unit: string;
  values: Array<{ name: string; value: number }>;
  mode: number | null;
}

const fmt = (v: number) => String(Math.round(v * 100) / 100);
/** A value with its unit, written the way engineers write it (2:1, 24 in, 72 hours). */
export const withUnit = (v: number, unit: string) =>
  unit === "ratio" ? `${fmt(v)}:1` : unit === "%" ? `${fmt(v)}%` : unit === "factor" ? fmt(v) : `${fmt(v)} ${unit === "inches" ? "in" : unit}`;

/** Font size of the strip's numbers on a shrunken page, in viewBox units (.value-strip in globals.css), at the usual chart width. */
const LARGE = 18;
/** Keeps the labels, in order of importance, that don't overlap one already kept when drawn at LARGE. */
function fitLarge(labels: Array<{ v: number; x: number; text: string }>): Set<number> {
  const width = (t: string) => t.length * LARGE * 0.58;
  const kept: typeof labels = [];
  for (const l of labels) {
    if (kept.every((o) => Math.abs(o.x - l.x) >= (width(o.text) + width(l.text)) / 2 + 6)) kept.push(l);
  }
  return new Set(kept.map((l) => l.v));
}

export function ValueStrip({ label, unit, values, mode }: Props) {
  if (!values.length) return null;
  const max = Math.max(...values.map((v) => v.value));
  const min = Math.min(...values.map((v) => v.value));
  const counts = new Map<number, number>();
  for (const v of values) counts.set(v.value, (counts.get(v.value) ?? 0) + 1);
  const tallest = Math.max(...counts.values());
  // Stack step shrinks for tall columns so the strip stays under ~110 px.
  const step = Math.max(2.2, Math.min(7, 96 / tallest));
  const r = Math.min(3.5, Math.max(1.6, step / 2));
  const x0 = 24, x1 = 560, base = 26 + tallest * step;
  const sx = (v: number) => x0 + (max ? (v / max) * (x1 - x0) : 0);
  // Label the min, the max and the three tallest columns (value under the axis,
  // count over the column), skipping any that would collide with one already placed.
  const peaks = [...counts.entries()].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 3).map(([v]) => v);
  if (mode != null && !peaks.includes(mode)) peaks.unshift(mode);
  const axisLabels: number[] = [];
  for (const v of [...(mode != null ? [mode] : []), ...peaks, min, max]) {
    if (axisLabels.includes(v)) continue;
    if (axisLabels.some((u) => Math.abs(sx(u) - sx(v)) < 34)) continue;
    axisLabels.push(v);
  }
  const axisText = (v: number) => (v === max ? withUnit(v, unit) : fmt(v));
  // The highest value goes second: its label carries the unit.
  const byImportance = [...new Set([...axisLabels.filter((v) => v === mode), ...axisLabels.filter((v) => v === max), ...axisLabels])];
  const axisLarge = fitLarge(byImportance.map((v) => ({ v, x: sx(v), text: axisText(v) })));
  const countLarge = fitLarge(peaks.map((v) => ({ v, x: sx(v), text: String(counts.get(v)) })));
  const seen = new Map<number, number>();
  return (
    <div className="value-strip">
      <svg viewBox={`0 0 640 ${base + 26}`} role="img" aria-label={`${label}: ${values.length} manuals, ${fmt(min)} to ${fmt(max)} ${unit}`} className="h-auto w-full max-w-2xl">
        <line x1={x0} x2={x1} y1={base} y2={base} className="stroke-edge-strong" strokeWidth={1} />
        {values.map((v, i) => {
          const k = seen.get(v.value) ?? 0;
          seen.set(v.value, k + 1);
          const hit = mode != null && v.value === mode;
          return (
            <circle key={`${v.name}-${i}`} cx={sx(v.value)} cy={base - 6 - k * step} r={r} className={hit ? "fill-water" : "fill-fg-faint"} opacity={hit ? 1 : 0.55}>
              <title>{`${v.name}: ${withUnit(v.value, unit)}`}</title>
            </circle>
          );
        })}
        {axisLabels.map((v) => (
          <text key={`a${v}`} data-tight={axisLarge.has(v) ? undefined : ""} x={sx(v)} y={base + 18} textAnchor="middle" className={v === mode ? "fill-water" : "fill-fg-subtle"} fontSize={12} fontWeight={v === mode ? 600 : 400}>{axisText(v)}</text>
        ))}
        {peaks.map((v) => (
          <text key={`c${v}`} data-tight={countLarge.has(v) ? undefined : ""} x={sx(v)} y={base - 6 - ((counts.get(v) ?? 1) - 1) * step - r - 4} textAnchor="middle" className={v === mode ? "fill-water" : "fill-fg-subtle"} fontSize={11} fontWeight={v === mode ? 600 : 400}>{counts.get(v)}</text>
        ))}
      </svg>
    </div>
  );
}

/** One plain sentence describing a set of values. */
export function describeValues(label: string, unit: string, values: number[], mode: number | null): string {
  if (!values.length) return `${label}: no manual states a value.`;
  const n = values.length;
  const min = Math.min(...values), max = Math.max(...values);
  const atMode = mode == null ? 0 : values.filter((v) => v === mode).length;
  const range = min === max ? `all ${withUnit(min, unit)}` : unit === "ratio" ? `${fmt(min)}:1 to ${fmt(max)}:1` : `${fmt(min)}–${withUnit(max, unit)}`;
  const common = mode != null && atMode >= 2 ? `; most common ${withUnit(mode, unit)} (${atMode} manuals)` : "";
  return `${label}: ${n} manual${n === 1 ? "" : "s"}, ${range}${common}.`;
}
