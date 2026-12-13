"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

/** One row in the design library: a standard detail sheet or a figure printed in a design manual. */
export interface LibraryItem {
  id: string;
  origin: "sheet" | "figure";
  title: string;
  number: string | null;
  types: string[];
  source: string;
  sourceName: string;
  kind: string;
  state: string | null;
  level: number;
  preview?: string;
  formats: string[];
  /** Figures open the manual's PDF at their page; sheets open their own page here. */
  href: string;
  page?: number;
}

export interface ManualRef { slug: string; name: string; state: string | null; kind: string }
type Figure = { id: string; slug: string; page: number; title: string; kind: string[]; practices: string[]; pdf: string | null };

const IN = "h-9 w-full rounded-[10px] border border-edge-strong bg-surface px-2 text-sm focus:border-water-link focus:outline-none focus:ring-2 focus:ring-water-link/30";
const PAGE = 60;

export function DetailsLibrary({
  items,
  typeLabels,
  kindLabels,
  manuals,
  practiceToType,
}: {
  items: LibraryItem[];
  typeLabels: Record<string, string>;
  kindLabels: Record<string, string>;
  manuals: ManualRef[];
  practiceToType: Record<string, string>;
}) {
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [kind, setKind] = useState("");
  const [state, setState] = useState("");
  const [origin, setOrigin] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [figures, setFigures] = useState<LibraryItem[]>([]);

  // filters can arrive in the link (?type=bioretention&origin=figure&q=underdrain)
  useEffect(() => {
    const u = new URLSearchParams(window.location.search);
    /* eslint-disable react-hooks/set-state-in-effect -- one-time read of the URL on mount */
    if (u.get("type")) setType(u.get("type")!);
    if (u.get("origin")) setOrigin(u.get("origin")!);
    if (u.get("q")) setQ(u.get("q")!);
    if (u.get("state")) setState(u.get("state")!);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  // figures in design manuals load after the page, from the same file /data/archive/ publishes
  useEffect(() => {
    let live = true;
    const bySlug = new Map(manuals.map((m) => [m.slug, m]));
    fetch("/data/archive/drawings.json")
      .then((r) => r.json())
      .then((j: { drawings: Figure[] }) => {
        if (!live) return;
        setFigures(
          j.drawings
            .filter((f) => f.pdf)
            .map((f) => {
              const m = bySlug.get(f.slug);
              const types = [...new Set(f.practices.map((p) => practiceToType[p] ?? "other"))];
              return {
                id: `fig-${f.id}`,
                origin: "figure" as const,
                title: f.title.replace(/\s*Source:.*$/i, "").trim(),
                number: null,
                types: types.length ? types : ["other"],
                source: f.slug,
                sourceName: m?.name ?? f.slug,
                kind: m?.kind ?? "state_agency",
                state: m?.state ?? null,
                level: 3,
                formats: ["pdf"],
                href: `${f.pdf}#page=${f.page}`,
                page: f.page,
              };
            })
        );
      })
      .catch(() => live && setFigures([]));
    return () => {
      live = false;
    };
  }, [manuals, practiceToType]);

  const all = useMemo(() => [...items, ...figures], [items, figures]);
  const states = useMemo(() => [...new Set(all.map((i) => i.state).filter(Boolean) as string[])].sort(), [all]);
  const kinds = useMemo(() => Object.entries(kindLabels).filter(([k]) => all.some((i) => i.kind === k)), [all, kindLabels]);
  const types = useMemo(() => {
    const n = new Map<string, number>();
    for (const i of all) for (const t of i.types) n.set(t, (n.get(t) ?? 0) + 1);
    return [...n].map(([id, c]) => ({ id, c, label: typeLabels[id] ?? id })).sort((a, b) => a.label.localeCompare(b.label));
  }, [all, typeLabels]);
  const shown = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return all.filter(
      (i) =>
        (!origin || i.origin === origin) &&
        (!type || i.types.includes(type)) &&
        (!kind || i.kind === kind) &&
        (!state || i.state === state) &&
        (!ql || `${i.title} ${i.number ?? ""} ${i.sourceName} ${i.types.map((t) => typeLabels[t] ?? t).join(" ")}`.toLowerCase().includes(ql))
    );
  }, [all, q, type, kind, state, origin, typeLabels]);
  const reset = (f: (v: string) => void) => (v: string) => {
    f(v);
    setLimit(PAGE);
  };

  return (
    <div className="space-y-5">
      <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5" onSubmit={(e) => e.preventDefault()} aria-label="Filter the design library">
        <label className="flex flex-col gap-1">
          <span className="text-[13px] font-medium text-fg-subtle">Search</span>
          <input value={q} onChange={(e) => reset(setQ)(e.target.value)} placeholder="e.g. planter, curb inlet, SW-208" className={IN} type="search" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[13px] font-medium text-fg-subtle">Type</span>
          <select value={type} onChange={(e) => reset(setType)(e.target.value)} className={IN}>
            <option value="">All types</option>
            {types.map((t) => <option key={t.id} value={t.id}>{t.label} ({t.c})</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[13px] font-medium text-fg-subtle">Source</span>
          <select value={origin} onChange={(e) => reset(setOrigin)(e.target.value)} className={IN}>
            <option value="">Sheets and manual figures</option>
            <option value="sheet">Standard detail sheets</option>
            <option value="figure">Figures in design manuals</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[13px] font-medium text-fg-subtle">Published by</span>
          <select value={kind} onChange={(e) => reset(setKind)(e.target.value)} className={IN}>
            <option value="">All publishers</option>
            {kinds.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[13px] font-medium text-fg-subtle">State</span>
          <select value={state} onChange={(e) => reset(setState)(e.target.value)} className={IN}>
            <option value="">All states</option>
            {states.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      </form>
      <p className="text-sm text-fg-muted" aria-live="polite">
        {shown.length.toLocaleString()} of {all.length.toLocaleString()} drawings
        {figures.length === 0 ? " (loading figures from design manuals…)" : ""}
      </p>
      <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {shown.slice(0, limit).map((i) => {
          const body = (
            <>
              <div className={`flex items-center justify-center overflow-hidden rounded-xl border border-edge ${i.origin === "figure" ? "h-14 bg-surface-muted" : "aspect-[4/3] bg-white p-2"}`}>
                {i.preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={i.preview} alt="" loading="lazy" className="h-full w-full object-contain" />
                ) : (
                  <span className="px-4 text-center text-[13px] text-fg-subtle">
                    {i.origin === "figure" ? `Figure in a design manual · opens the PDF at page ${i.page} ↗` : i.level >= 3 ? "Link to the owner's drawing" : `No preview yet (${i.formats.join(", ").toUpperCase() || "file"})`}
                  </span>
                )}
              </div>
              <div className="space-y-1 pt-3">
                <p className="text-[15px] font-bold leading-snug text-ink group-hover:text-water-link">{i.number ? `${i.number} ` : ""}{i.title}</p>
                <p className="text-[13px] text-fg-secondary">{i.sourceName}{i.origin === "figure" ? ` (manual, p. ${i.page})` : ""}</p>
                <p className="text-[13px] text-fg-subtle">{i.types.map((t) => typeLabels[t] ?? t).join(", ")}{i.state ? ` · ${i.state}` : ""}</p>
              </div>
            </>
          );
          return (
            <li key={i.id} className="flex flex-col">
              {i.origin === "figure" ? (
                <a href={i.href} target="_blank" rel="noreferrer" className="group flex flex-1 flex-col">{body}</a>
              ) : (
                <Link href={i.href} className="group flex flex-1 flex-col">{body}</Link>
              )}
            </li>
          );
        })}
      </ul>
      {shown.length > limit && (
        <button type="button" onClick={() => setLimit(limit + PAGE * 2)} className="h-10 rounded-[10px] border border-edge-strong px-4 text-sm font-semibold text-ink hover:border-water hover:text-water-link">
          Show more ({(shown.length - limit).toLocaleString()} left)
        </button>
      )}
    </div>
  );
}
