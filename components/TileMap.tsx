"use client";

import Link from "next/link";
import { STATE_CODE_TO_NAME } from "@/lib/usStates";

/**
 * Tile atlas: every state and DC as an equal square on a 12 x 8 grid, roughly
 * where it sits on the map, with its value printed on it. Small states get the
 * same room as large ones, values read without hovering, and every tile is a
 * full-size tap target on a phone.
 */
const GRID: Record<string, [number, number]> = {
  AK: [0, 0], ME: [11, 0],
  VT: [10, 1], NH: [11, 1],
  WA: [1, 2], ID: [2, 2], MT: [3, 2], ND: [4, 2], MN: [5, 2], IL: [6, 2], WI: [7, 2], MI: [8, 2], NY: [9, 2], RI: [10, 2], MA: [11, 2],
  OR: [1, 3], NV: [2, 3], WY: [3, 3], SD: [4, 3], IA: [5, 3], IN: [6, 3], OH: [7, 3], PA: [8, 3], NJ: [9, 3], CT: [10, 3],
  CA: [1, 4], UT: [2, 4], CO: [3, 4], NE: [4, 4], MO: [5, 4], KY: [6, 4], WV: [7, 4], VA: [8, 4], MD: [9, 4], DE: [10, 4],
  AZ: [2, 5], NM: [3, 5], KS: [4, 5], AR: [5, 5], TN: [6, 5], NC: [7, 5], SC: [8, 5], DC: [9, 5],
  OK: [4, 6], LA: [5, 6], MS: [6, 6], AL: [7, 6], GA: [8, 6],
  HI: [0, 7], TX: [4, 7], FL: [9, 7],
};

/** White or ink text, whichever has more contrast on the fill (fills are hex ramp colours). */
function inkFor(hex: string): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "var(--foreground)";
  const n = parseInt(m[1]!, 16);
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  const onWhite = 1.05 / (L + 0.05);
  const onInk = (L + 0.05) / 0.0644; // #0a1f33 has relative luminance ~0.0144
  return onWhite >= onInk ? "#ffffff" : "#0a1f33";
}

export type Tile = {
  /** Fill colour as #rrggbb; undefined when the state has no value. */
  fill?: string;
  /** Short value printed on the tile, e.g. "72 h" or "12". */
  value?: string;
  /** Full description for screen readers and the tooltip. */
  label: string;
};

export function TileMap({
  tiles,
  ariaLabel,
  hrefFor,
  onSelect,
  selected,
  onHover,
}: {
  tiles: Record<string, Tile>;
  ariaLabel: string;
  /** Tiles with a value link here, when given. */
  hrefFor?: (code: string) => string;
  /** Tiles with a value act as toggle buttons, when given (and no hrefFor). */
  onSelect?: (code: string) => void;
  selected?: string | null;
  onHover?: (code: string | null) => void;
}) {
  return (
    <div role="group" aria-label={ariaLabel} className="grid grid-cols-12 gap-[3px] sm:gap-1">
      {Object.entries(GRID).map(([code, [c, r]]) => {
        const t = tiles[code];
        const has = !!t?.fill;
        const name = STATE_CODE_TO_NAME[code] ?? code;
        const style = {
          gridColumn: c + 1,
          gridRow: r + 1,
          background: has ? t!.fill : "var(--surface-muted)",
          color: has ? inkFor(t!.fill!) : "var(--fg-faint)",
        };
        const sel = selected === code;
        const cls = `flex aspect-square flex-col items-center justify-center rounded leading-tight ${has ? "cursor-pointer hover:outline hover:outline-2 hover:outline-[var(--foreground)]" : "border border-edge"} ${sel ? "outline outline-2 outline-offset-1 outline-[var(--foreground)]" : ""}`;
        const body = (
          <>
            <span className="text-[11px] font-semibold sm:text-[13px]">{code}</span>
            {has && t!.value ? <span className="num hidden text-[11px] sm:block sm:text-xs">{t!.value}</span> : null}
          </>
        );
        const events = { onMouseEnter: () => onHover?.(code), onMouseLeave: () => onHover?.(null), onFocus: () => onHover?.(code), onBlur: () => onHover?.(null) };
        if (has && hrefFor) {
          return (
            <Link key={code} href={hrefFor(code)} aria-label={`${name}: ${t!.label}`} title={`${name}: ${t!.label}`} className={cls} style={style} {...events}>
              {body}
            </Link>
          );
        }
        if (has && onSelect) {
          return (
            <button key={code} type="button" aria-pressed={sel} aria-label={`${name}: ${t!.label}. Select to filter the table`} title={`${name}: ${t!.label}`} onClick={() => onSelect(code)} className={cls} style={style} {...events}>
              {body}
            </button>
          );
        }
        return (
          <div key={code} aria-label={`${name}: ${t?.label ?? "no value yet"}`} role="img" title={`${name}: no value yet`} className={cls} style={style}>
            {body}
          </div>
        );
      })}
    </div>
  );
}
