/**
 * A track from the lowest to the highest value with a dot at the most common one.
 * "inline" puts the end labels beside the track; "stacked" puts them under it,
 * for narrow columns.
 */
export function RangeBar({
  min,
  max,
  mode,
  lo,
  hi,
  label,
  variant = "inline",
}: {
  min: number;
  max: number;
  mode: number;
  lo: string;
  hi: string;
  label: string;
  variant?: "inline" | "stacked";
}) {
  const pos = max > min ? Math.min(100, Math.max(0, ((mode - min) / (max - min)) * 100)) : 50;
  const track = (
    <span className="relative block h-1.5 flex-1 rounded-full bg-mist-strong">
      <span className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-water" style={{ left: `${pos}%` }} />
    </span>
  );
  if (variant === "stacked")
    return (
      <div className="num text-xs text-fg-subtle" role="img" aria-label={label}>
        {track}
        <div className="mt-2 flex justify-between gap-2">
          <span>{lo}</span>
          <span className="whitespace-nowrap">{hi}</span>
        </div>
      </div>
    );
  return (
    <div className="num flex items-center gap-2.5 text-[13px] text-fg-subtle" role="img" aria-label={label}>
      <span className="w-14 shrink-0 text-right">{lo}</span>
      {track}
      <span className="w-24 shrink-0 whitespace-nowrap">{hi}</span>
    </div>
  );
}
