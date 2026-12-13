"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { STATE_CODE_TO_NAME } from "@/lib/usStates";
import { TileMap, type Tile } from "@/components/TileMap";

export type MapLayer = {
  key: string;
  tab: string;
  title: string;
  /** "count" for coverage, otherwise the requirement's unit. */
  unit: string;
  /** Per-state value: a manual count for coverage, the median value for a requirement. */
  byState: Record<string, number>;
  /** Per-state manual count behind the value. */
  nByState: Record<string, number>;
  href: string;
  /** Where a state click goes; {state} is replaced. */
  stateHref: string;
  note: string;
};

const RAMP = ["#bfe3ea", "#86c7d4", "#45a8ba", "#17788b", "#0c5568"];

function fmt(v: number, unit: string) {
  const n = Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100);
  if (unit === "count") return `${n} manual${v === 1 ? "" : "s"}`;
  if (unit === "ratio") return `${n}:1`;
  if (unit === "%") return `${n}%`;
  if (unit === "cf/acre") return `${Number(n).toLocaleString("en-US")} cf/acre`;
  return `${n} ${unit}`;
}

/** Value as printed on a tile: short units, no "manuals". */
function short(v: number, unit: string) {
  const n = Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100);
  if (unit === "count") return n;
  const u: Record<string, string> = { hours: "h", days: "d", inches: "in", feet: "ft", minutes: "min" };
  if (unit === "ratio") return `${n}:1`;
  if (unit === "%") return `${n}%`;
  if (unit === "cf/acre") return Number(n).toLocaleString("en-US");
  return `${n} ${u[unit] ?? unit}`;
}

/** Colour classes: one per distinct value when there are few, otherwise quantiles. */
function classes(vals: number[]) {
  const d = [...new Set(vals)].sort((a, b) => a - b);
  if (d.length <= RAMP.length) {
    const step = d.length > 1 ? (RAMP.length - 1) / (d.length - 1) : 0;
    return { color: (v: number) => RAMP[Math.round(d.indexOf(v) * step)]!, legend: d.map((v) => ({ v, label: null as string | null })) };
  }
  const sorted = [...vals].sort((a, b) => a - b);
  const cuts = [...new Set([1, 2, 3, 4].map((i) => sorted[Math.floor((i * sorted.length) / RAMP.length)]!))];
  const idx = (v: number) => {
    let i = 0;
    while (i < cuts.length && v >= cuts[i]!) i++;
    return i;
  };
  const scale = (RAMP.length - 1) / Math.max(1, cuts.length);
  const color = (v: number) => RAMP[Math.round(idx(v) * scale)]!;
  const lo = [sorted[0]!, ...cuts];
  return { color, legend: lo.map((v, i) => ({ v, label: i === lo.length - 1 ? "≥" : null })) };
}

export function HomeMap({ layers }: { layers: MapLayer[] }) {
  const [k, setK] = useState(layers[0]!.key);
  const [hover, setHover] = useState<string | null>(null);
  const layer = layers.find((l) => l.key === k)!;
  const cls = useMemo(() => classes(Object.values(layer.byState)), [layer]);
  const f = (v: number) => fmt(v, layer.unit);
  const shown = hover && layer.byState[hover] !== undefined ? hover : null;
  const tiles = useMemo(() => {
    const out: Record<string, Tile> = {};
    for (const [code, v] of Object.entries(layer.byState)) {
      out[code] = { fill: cls.color(v), value: short(v, layer.unit), label: layer.unit === "count" ? fmt(v, "count") : `${fmt(v, layer.unit)}, median of ${layer.nByState[code] ?? 0} manuals` };
    }
    return out;
  }, [layer, cls]);

  return (
    <section aria-labelledby="map-h" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="map-h" className="text-base font-semibold text-ink">{layer.title}</h2>
        <div role="group" aria-label="Map layer" className="flex max-w-full gap-0.5 overflow-x-auto rounded-md border border-edge bg-surface p-1 text-[13px]">
          {layers.map((l) => (
            <button
              key={l.key}
              type="button"
              aria-pressed={l.key === k}
              onClick={() => {
                setK(l.key);
                setHover(null);
              }}
              className={`shrink-0 whitespace-nowrap rounded px-2 py-1.5 font-medium ${l.key === k ? "bg-water-link text-surface" : "text-fg-secondary hover:bg-surface-muted hover:text-ink"}`}
            >
              {l.tab}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-md border border-edge bg-surface">
        <div aria-live="polite" className="flex h-10 items-center gap-3 border-b border-edge px-4 text-sm">
          {shown ? (
            <>
              <span className="font-semibold text-ink">{STATE_CODE_TO_NAME[shown]}</span>
              <span className="num font-semibold text-water-link">{f(layer.byState[shown]!)}</span>
              {layer.unit !== "count" && <span className="text-xs text-fg-muted">median of {layer.nByState[shown]} manual{layer.nByState[shown] === 1 ? "" : "s"}</span>}
              <Link href={layer.stateHref.replace("{state}", shown)} className="ml-auto text-xs font-medium text-water-link underline">
                Open {STATE_CODE_TO_NAME[shown]}
              </Link>
            </>
          ) : hover ? (
            <span className="text-fg-muted">{STATE_CODE_TO_NAME[hover]}: no value read yet</span>
          ) : (
            <span className="text-fg-muted">Select a state to open it</span>
          )}
        </div>
        <div className="p-3 sm:p-4">
          <TileMap tiles={tiles} ariaLabel={`${layer.title}. Select a state to open it.`} hrefFor={(code) => layer.stateHref.replace("{state}", code)} onHover={setHover} />
        </div>

      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-fg-muted">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {cls.legend.map((b, i) => (
            <span key={i} className="flex items-center gap-1">
              <span className="inline-block h-3 w-4 rounded-sm" style={{ background: cls.color(b.v) }} />
              <span className="num">{b.label ? `${b.label} ` : ""}{f(b.v)}</span>
            </span>
          ))}
          <span className="flex items-center gap-1">
            <span className="inline-block h-3 w-4 rounded-sm border border-edge bg-surface-muted" /> none yet
          </span>
        </div>
        <span>
          {layer.note}{" "}
          <Link href={layer.href} className="font-medium text-water-link underline">
            {layer.unit === "count" ? "All jurisdictions" : "Every value"}
          </Link>
        </span>
      </div>
    </section>
  );
}
