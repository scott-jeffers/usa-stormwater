"use client";

import { useState } from "react";
import { ComposableMap, Geographies, Geography } from "react-simple-maps";
import { FIPS_TO_STATE_CODE, STATE_CODE_TO_NAME } from "@/lib/usStates";

export type StateFill = { fill: string; label: string };

/**
 * Geographic state map: each state with a value is filled and can be selected
 * (click, Enter or Space). The line above the map names the state under the
 * pointer or keyboard focus, so values read without a tooltip.
 */
export function StateMap({
  states,
  ariaLabel,
  selected,
  onSelect,
}: {
  states: Record<string, StateFill>;
  ariaLabel: string;
  selected: string | null;
  onSelect: (code: string) => void;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const show = hover ?? selected;
  return (
    <div className="space-y-2">
      <p aria-live="polite" className="flex h-6 items-center gap-2 text-sm">
        {show ? (
          <>
            <span className="font-semibold text-ink">{STATE_CODE_TO_NAME[show]}</span>
            <span className="num font-semibold text-water-link">{states[show]?.label ?? "no value yet"}</span>
          </>
        ) : (
          <span className="text-fg-subtle">Point at or tap a state</span>
        )}
      </p>
      <ComposableMap projection="geoAlbersUsa" width={960} height={560} className="h-auto w-full" aria-label={ariaLabel}>
        <Geographies geography="/geo/states-10m.json">
          {({ geographies }) =>
            geographies.map((geo) => {
              const code = FIPS_TO_STATE_CODE[String(geo.id).padStart(2, "0")];
              const st = code ? states[code] : undefined;
              const on = !!code && (selected === code || hover === code);
              const fill = st?.fill ?? "var(--edge)";
              return (
                <Geography
                  key={geo.rsmKey}
                  geography={geo}
                  tabIndex={st ? 0 : -1}
                  role={st ? "button" : undefined}
                  aria-pressed={st ? selected === code : undefined}
                  aria-label={st && code ? `${STATE_CODE_TO_NAME[code]}: ${st.label}` : undefined}
                  onMouseEnter={() => code && setHover(code)}
                  onMouseLeave={() => setHover((h) => (h === code ? null : h))}
                  onFocus={() => code && setHover(code)}
                  onBlur={() => setHover((h) => (h === code ? null : h))}
                  onClick={() => st && code && onSelect(code)}
                  onKeyDown={(e) => {
                    if (st && code && (e.key === "Enter" || e.key === " ")) {
                      e.preventDefault();
                      onSelect(code);
                    }
                  }}
                  style={{
                    default: { fill, stroke: on ? "var(--foreground)" : "var(--surface)", strokeWidth: on ? 2 : 0.75, outline: "none", cursor: st ? "pointer" : "default" },
                    hover: { fill, stroke: st ? "var(--foreground)" : "var(--surface)", strokeWidth: st ? 2 : 0.75, outline: "none" },
                    pressed: { fill, stroke: "var(--foreground)", strokeWidth: 2, outline: "none" },
                  }}
                />
              );
            })
          }
        </Geographies>
      </ComposableMap>
    </div>
  );
}
