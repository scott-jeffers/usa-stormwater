/**
 * Server-rendered dot chart for one comparable measure: one row per point, the
 * record named beside it, its evidence level shown by colour AND shape
 * (measured = filled circle, calculated = filled square, reported = open circle).
 * A range is a bar between low and high. No averages: each point is one record.
 */
import Link from "next/link";
import { EVIDENCE, METRICS, type Evidence, type MetricKey } from "@/lib/programs";
import { asStated, axisFor, formatPoint, formatSpread, type MetricPoint } from "@/lib/programMetrics";

const EV_VAR: Record<Evidence, string> = {
  measured: "var(--ev-measured)",
  calculated: "var(--ev-calculated)",
  reported: "var(--ev-reported)",
  anecdotal: "var(--fg-faint)",
};

export function EvidenceMark({ level, size = 12 }: { level: Evidence; size?: number }) {
  const c = EV_VAR[level];
  const common = { width: size, height: size, viewBox: "0 0 12 12", "aria-hidden": true } as const;
  if (level === "calculated") return <svg {...common}><rect x="1.5" y="1.5" width="9" height="9" rx="1.5" fill={c} /></svg>;
  if (level === "reported" || level === "anecdotal") return <svg {...common}><circle cx="6" cy="6" r="4.2" fill="var(--surface)" stroke={c} strokeWidth="2.2" /></svg>;
  return <svg {...common}><circle cx="6" cy="6" r="5" fill={c} /></svg>;
}

export function EvidenceLegend() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-fg-secondary" aria-label="Evidence levels">
      {(["measured", "calculated", "reported"] as Evidence[]).map((e) => (
        <li key={e} className="inline-flex items-center gap-1.5" title={EVIDENCE[e].meaning}>
          <EvidenceMark level={e} /> {EVIDENCE[e].label}
        </li>
      ))}
      <li className="inline-flex items-center gap-1.5">
        <span aria-hidden="true" className="font-semibold text-fg-muted">†</span> worked out from the source&rsquo;s numbers
      </li>
    </ul>
  );
}

export function MetricChart({ metric, points }: { metric: MetricKey; points: MetricPoint[] }) {
  const axis = axisFor(points, metric);
  const def = METRICS[metric];
  return (
    <div className="space-y-1">
      {/* axis labels, aligned with the tracks below */}
      <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-[minmax(0,15rem)_1fr_6.5rem]" aria-hidden="true">
        <div className="hidden sm:block" />
        <div className="relative h-5 text-xs text-fg-subtle">
          {axis.ticks.map((t, i) => (
            <span
              key={t.v}
              className="absolute top-0 whitespace-nowrap tabular-nums"
              style={{ left: `${axis.pos(t.v)}%`, transform: i === 0 ? "none" : i === axis.ticks.length - 1 ? "translateX(-100%)" : "translateX(-50%)" }}
            >
              {t.label}
            </span>
          ))}
        </div>
        <div className="hidden sm:block" />
      </div>
      <ol className="divide-y divide-edge/70 border-y border-edge" aria-label={`${def.label}, ${points.length} points`}>
        {points.map((p, i) => {
          const ev = p.program.evidence;
          const tip = `${p.m.label} — ${p.program.title}. ${asStated(p.m)}${def.dollars ? ` (${formatPoint(p, metric)} today)` : ""}. ${EVIDENCE[ev].label}${p.m.basis === "derived" ? "; worked out from the source's numbers" : ""}${p.m.note ? `. ${p.m.note}` : ""}.`;
          const lo = p.low != null ? axis.pos(p.low) : null;
          const hi = p.high != null ? axis.pos(p.high) : null;
          const x = p.value != null ? axis.pos(p.value) : null;
          return (
            <li key={`${p.program.id}-${i}`} className="grid grid-cols-1 items-center gap-x-4 py-1.5 sm:grid-cols-[minmax(0,15rem)_1fr_6.5rem]">
              <div className="min-w-0 text-sm leading-snug">
                <span className="text-ink">{p.m.label}</span>
                {p.m.basis === "derived" && <span className="ml-0.5 font-semibold text-fg-muted" title="Worked out from the source's numbers">†</span>}
                <Link href={`/programs/${p.program.id}/`} className="block truncate text-xs text-water-link hover:underline">{p.program.title}</Link>
              </div>
              <div className="relative h-7" title={tip}>
                {axis.ticks.map((t) => (
                  <span key={t.v} aria-hidden="true" className="absolute inset-y-1 w-px bg-edge/80" style={{ left: `${axis.pos(t.v)}%` }} />
                ))}
                {"reference" in def && (
                  <span aria-hidden="true" className="absolute inset-y-0 w-0.5 bg-fg-faint" style={{ left: `${axis.pos(def.reference.value)}%` }} />
                )}
                {lo != null && hi != null && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full opacity-70"
                    style={{ left: `${lo}%`, width: `max(${hi - lo}%, 4px)`, background: EV_VAR[ev] }}
                  />
                )}
                {x != null && (
                  <span aria-hidden="true" className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 leading-none" style={{ left: `${x}%` }}>
                    <EvidenceMark level={ev} size={14} />
                  </span>
                )}
              </div>
              <div className="text-sm font-medium tabular-nums text-ink sm:text-right">
                {formatPoint(p, metric)}
                {formatSpread(p, metric) && <span className="block text-xs font-normal text-fg-muted">{formatSpread(p, metric)}</span>}
                <span className="sr-only">. {EVIDENCE[ev].label}. {asStated(p.m)}.</span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
