"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export interface LibraryItem {
  id: string;
  title: string;
  number: string | null;
  type: string;
  typeLabel: string;
  source: string;
  sourceName: string;
  kind: string;
  state: string | null;
  level: number;
  preview?: string;
  formats: string[];
}

const IN = "h-9 w-full rounded-md border border-edge-strong bg-surface px-2 text-sm focus:border-water-link focus:outline-none focus:ring-2 focus:ring-water-link/30";
const KIND: Record<string, string> = { federal: "Federal", state_dot: "State DOT", city: "City", county: "County", manufacturer: "Manufacturer" };

export function DetailsLibrary({ items, types }: { items: LibraryItem[]; types: Array<{ id: string; label: string; n: number }> }) {
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [kind, setKind] = useState("");
  const [state, setState] = useState("");
  const states = useMemo(() => [...new Set(items.map((i) => i.state).filter(Boolean) as string[])].sort(), [items]);
  const shown = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return items.filter(
      (i) =>
        (!type || i.type === type) &&
        (!kind || i.kind === kind) &&
        (!state || i.state === state) &&
        (!ql || `${i.title} ${i.number ?? ""} ${i.sourceName} ${i.typeLabel}`.toLowerCase().includes(ql))
    );
  }, [items, q, type, kind, state]);

  return (
    <div className="space-y-5">
      <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(e) => e.preventDefault()} aria-label="Filter details">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-fg-muted">Search</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. planter, curb inlet, SW-208" className={IN} type="search" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-fg-muted">Type of detail</span>
          <select value={type} onChange={(e) => setType(e.target.value)} className={IN}>
            <option value="">All types</option>
            {types.map((t) => <option key={t.id} value={t.id}>{t.label} ({t.n})</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-fg-muted">Published by</span>
          <select value={kind} onChange={(e) => setKind(e.target.value)} className={IN}>
            <option value="">All publishers</option>
            {Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-fg-muted">State</span>
          <select value={state} onChange={(e) => setState(e.target.value)} className={IN}>
            <option value="">All states</option>
            {states.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      </form>
      <p className="text-sm text-fg-muted" aria-live="polite">{shown.length} of {items.length} details</p>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {shown.map((i) => (
          <li key={i.id} className="flex flex-col overflow-hidden rounded-lg border border-edge bg-surface">
            <Link href={`/details/${i.id}/`} className="group flex flex-1 flex-col">
              <div className="flex aspect-[4/3] items-center justify-center overflow-hidden border-b border-edge bg-white">
                {i.preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={i.preview} alt="" loading="lazy" className="h-full w-full object-contain" />
                ) : (
                  <span className="px-4 text-center text-xs text-fg-muted">{i.level >= 3 ? "Link to the owner's drawing" : `No preview yet (${i.formats.join(", ").toUpperCase() || "file"})`}</span>
                )}
              </div>
              <div className="space-y-1 p-3">
                <p className="text-sm font-medium text-ink group-hover:underline">{i.number ? `${i.number} ` : ""}{i.title}</p>
                <p className="text-xs text-fg-secondary">{i.sourceName}</p>
                <p className="text-xs text-fg-muted">{i.typeLabel}{i.state ? ` · ${i.state}` : ""}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
