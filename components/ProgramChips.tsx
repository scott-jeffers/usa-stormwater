import { EVIDENCE, KINDS, type Evidence, type Program } from "@/lib/programs";

/* Evidence strength is the one status here, so it is the only chip with colour. */
const EVIDENCE_STYLE: Record<Evidence, string> = {
  measured: "bg-emerald-50 text-emerald-800 ring-emerald-700/15 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-400/20",
  calculated: "bg-sky-50 text-sky-900 ring-sky-700/15 dark:bg-sky-950/50 dark:text-sky-200 dark:ring-sky-400/20",
  reported: "bg-amber-50 text-amber-900 ring-amber-700/15 dark:bg-amber-950/50 dark:text-amber-200 dark:ring-amber-400/20",
  anecdotal: "bg-surface-muted text-fg-secondary ring-edge-strong/40",
};

export function EvidenceChip({ level }: { level: Evidence }) {
  return (
    <span
      title={EVIDENCE[level].meaning}
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${EVIDENCE_STYLE[level]}`}
    >
      {EVIDENCE[level].label}
    </span>
  );
}

export function KindChip({ kind }: { kind: Program["kind"] }) {
  return (
    <span className="inline-flex items-center rounded-full bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-fg-secondary ring-1 ring-inset ring-edge-strong/40">
      {KINDS[kind]}
    </span>
  );
}
