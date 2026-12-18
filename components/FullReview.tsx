"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FULL, FULL_OVERLAP, type FullAgreement, type FullAnswer, type FullItem, type FullMeta, type FullReveal, type FullStats } from "@/lib/review/full";
import { VERDICT_LABEL, VERDICTS, type Verdict } from "@/lib/review/core";

const ITEMS: FullItem[] = FULL.items;
const API = "/api/review?set=full";
const QUALIFIER: Record<string, string> = {
  max: "maximum",
  min: "minimum",
  design: "design value",
  typical: "typical value",
  range: "range",
  average: "average",
};
const BASIS: Record<string, string> = {
  own: "the place's own manual",
  issuer: "the issuing agency's manual",
  state_manual: "the state manual this place adopts",
  regional_manual: "the regional manual this place adopts",
  stand_in: "a stand-in manual shown for this place (check the value against that manual)",
};
const DOT: Record<Verdict, string> = {
  correct: "bg-emerald-500 text-white",
  partly: "bg-amber-400 text-black",
  wrong: "bg-rose-500 text-white",
  not_found: "bg-slate-500 text-white",
};

type Reviewer = { id: string; name: string };
type Loaded = {
  you: Reviewer;
  reviewers: Reviewer[];
  blind: boolean;
  total: number;
  status: Record<string, Record<string, FullMeta>>;
  stats: FullStats;
  reveals?: Record<string, FullReveal>;
  overlap: { ids: string[]; paired: number; unlocked: boolean };
  agreement?: FullAgreement;
};

/** Active seconds on the current item: counts only while the tab is visible. */
function useActiveSeconds() {
  const since = useRef<number | null>(null);
  const banked = useRef(0);
  useEffect(() => {
    since.current = document.visibilityState === "visible" ? Date.now() : null;
    const onVis = () => {
      if (document.visibilityState === "visible") since.current = Date.now();
      else if (since.current !== null) {
        banked.current += (Date.now() - since.current) / 1000;
        since.current = null;
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);
  return () => {
    let s = banked.current;
    if (since.current !== null) s += (Date.now() - since.current) / 1000;
    banked.current = 0;
    since.current = document.visibilityState === "visible" ? Date.now() : null;
    return Math.min(Math.round(s), 6 * 60 * 60);
  };
}

async function post(reviewKey: string, body: unknown): Promise<{ answer: FullAnswer; reveal?: FullReveal }> {
  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Review-Key": reviewKey },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as {
    answer?: FullAnswer;
    reveal?: FullReveal;
    error?: string;
  };
  if (!res.ok || !data.answer) throw new Error(data.error ?? `Save failed (${res.status})`);
  return { answer: data.answer, reveal: data.reveal };
}

const pct = (x: number) => `${(100 * x).toFixed(1)}%`;

export function FullReview({ reviewKey }: { reviewKey: string }) {
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState("");
  const [index, setIndex] = useState(0);
  const [skipOthers, setSkipOthers] = useState(true);
  const first = useRef(true);

  const load = useCallback(async () => {
    try {
      const res = await fetch(API, {
        headers: { "X-Review-Key": reviewKey },
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`Could not load the full check (${res.status})`);
      const d = (await res.json()) as Loaded;
      setData(d);
      setError("");
      if (first.current) {
        first.current = false;
        const mineV = (id: string) => !!d.status[id]?.[d.you.id]?.v;
        const othersDone = (id: string) => Object.entries(d.status[id] ?? {}).some(([r, m]) => r !== d.you.id && (m.v || m.d));
        const open = ITEMS.findIndex((i) => !mineV(i.id) && (FULL_OVERLAP.has(i.id) || !othersDone(i.id)));
        setIndex(open === -1 ? 0 : open);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the full check");
    }
  }, [reviewKey]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    const i = window.setInterval(() => void load(), 60_000);
    return () => {
      window.clearTimeout(t);
      window.clearInterval(i);
    };
  }, [load]);

  const me = data?.you.id ?? "";
  const mineDone = useCallback((id: string) => !!data?.status[id]?.[me]?.v, [data, me]);
  const anyDone = useCallback((id: string) => Object.values(data?.status[id] ?? {}).some((m) => m.v || m.d), [data]);
  /** Another reviewer finished it, and it is not a second-reader item (those need both). */
  const skippable = useCallback((id: string) => !FULL_OVERLAP.has(id) && Object.entries(data?.status[id] ?? {}).some(([r, m]) => r !== me && (m.v || m.d)), [data, me]);
  const mineCount = useMemo(() => ITEMS.filter((i) => mineDone(i.id)).length, [mineDone]);
  const judged = useMemo(() => ITEMS.filter((i) => anyDone(i.id)).length, [anyDone]);

  const onSaved = (answer: FullAnswer, advance: boolean) => {
    setData((d) => {
      if (!d) return d;
      const m: FullMeta = {
        ...(answer.verdict ? { v: answer.verdict } : {}),
        ...(answer.found !== undefined ? { b: 1 as const } : {}),
      };
      return {
        ...d,
        status: {
          ...d.status,
          [answer.id]: { ...(d.status[answer.id] ?? {}), [answer.reviewer]: m },
        },
      };
    });
    if (advance) {
      const open = (i: FullItem) => i.id !== answer.id && !mineDone(i.id) && !(skipOthers && skippable(i.id));
      const next = ITEMS.findIndex((i, j) => j > index && open(i));
      const any = ITEMS.findIndex(open);
      if (next !== -1 || any !== -1) setIndex(next !== -1 ? next : any);
    }
    void load();
  };

  const download = async () => {
    const res = await fetch(`${API}&format=csv`, {
      headers: { "X-Review-Key": reviewKey },
      cache: "no-store",
    });
    if (!res.ok) return setError(`Could not build the CSV (${res.status})`);
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement("a");
    a.href = url;
    a.download = `full-atlas-check-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!data) return <p className="text-sm text-fg-secondary">{error || "Loading the full check…"}</p>;

  const item = ITEMS[index]!;
  const others = data.reviewers.filter((r) => r.id !== me);
  const s = data.stats;
  const d = FULL.design;

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <p className="text-sm text-fg-secondary">
          <span className="font-semibold text-foreground">{judged}</span> of {ITEMS.length} items have a verdict · you {mineCount}
          {others.map((r) => ` · ${r.name} ${ITEMS.filter((i) => data.status[i.id]?.[r.id]?.d).length}`).join("")} · second-reader items with two verdicts {data.overlap.paired} of {data.overlap.ids.length}
        </p>
        <div className="h-2 overflow-hidden rounded-full bg-surface-muted" role="progressbar" aria-label="Full check progress" aria-valuemin={0} aria-valuemax={ITEMS.length} aria-valuenow={judged}>
          <div className="h-full bg-water transition-all" style={{ width: `${(judged / ITEMS.length) * 100}%` }} />
        </div>
        <div className="rounded-[10px] bg-surface-muted px-4 py-3 text-sm text-fg-secondary">
          <p className="font-medium text-foreground">How this check works</p>
          <p className="mt-1">
            {data.blind
              ? "For each item, open the manual, find what it says about the requirement shown, and write it down before you see what the Atlas has. Your reading locks when you submit; then the Atlas value is shown and you give a verdict on it. Please do not open the Atlas record or the dataset for an item until you have submitted it. "
              : "For each item, open the manual, compare it with the Atlas value and give a verdict. "}
            One main reviewer can do all {ITEMS.length} items. The {data.overlap.ids.length} items marked &ldquo;Second reader&rdquo; are also read, blind and independently, by a second reviewer, to measure how well two readers agree; neither sees the other&rsquo;s answers, and disagreements go to a third person. A second reviewer only needs those {data.overlap.ids.length}. Items another reviewer has finished (other than second-reader items) are skipped unless you turn that off. Lists (design storms, methods, practices) count as Correct when every entry is
            right and nothing important is missing; use Partly right for a small omission or extra.
          </p>
        </div>
      </header>

      <FullCard
        key={item.id}
        item={item}
        index={index}
        me={me}
        blind={data.blind}
        reviewKey={reviewKey}
        upfront={data.reveals?.[item.id]}
        othersDone={others.filter((r) => data.status[item.id]?.[r.id]?.d).map((r) => r.name)}
        onSaved={onSaved}
        onStep={(dx) => setIndex((i) => Math.min(Math.max(i + dx, 0), ITEMS.length - 1))}
      />

      <section className="space-y-3" aria-label="All items">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold text-ink">All items</h2>
          <label className="inline-flex items-center gap-2 text-sm text-fg-secondary">
            <input type="checkbox" checked={skipOthers} onChange={(e) => setSkipOthers(e.target.checked)} /> Skip items another reviewer has finished
          </label>
        </div>
        <div className="grid grid-cols-10 gap-1 sm:grid-cols-20">
          {ITEMS.map((i, j) => {
            const mine = data.status[i.id]?.[me];
            const other = Object.entries(data.status[i.id] ?? {}).find(([r, m]) => r !== me && (m.v || m.d));
            const second = FULL_OVERLAP.has(i.id);
            const state = mine?.v ? DOT[mine.v] : mine?.b ? "bg-water text-white" : other ? "bg-surface-muted text-fg-muted" : "border border-edge-strong bg-background text-fg-muted";
            return (
              <button
                key={i.id}
                type="button"
                onClick={() => setIndex(j)}
                title={`${i.id} · ${i.label} · ${i.jurisdiction}${second ? " · second-reader item" : ""}${mine?.v ? ` · ${VERDICT_LABEL[mine.v]}` : mine?.b ? " · reading submitted, verdict to give" : other ? " · done by another reviewer" : ""}`}
                aria-current={j === index ? "true" : undefined}
                className={`h-7 rounded text-[10px] font-medium ${state} ${second ? "underline decoration-2 underline-offset-2" : ""} ${j === index ? "ring-2 ring-water ring-offset-1 ring-offset-background" : ""}`}
              >
                {j + 1}
              </button>
            );
          })}
        </div>
        <p className="text-sm text-fg-muted">Blue: your reading submitted, verdict still to give. Colored: your verdict. Grey fill: done by another reviewer. Underlined: second-reader item.</p>
      </section>

      <section className="space-y-3" aria-label="Reader agreement">
        <h2 className="text-lg font-semibold text-ink">Reader agreement</h2>
        {data.agreement ? (
          <AgreementView ag={data.agreement} nameOf={(id) => data.reviewers.find((r) => r.id === id)?.name ?? id} onOpen={(id) => setIndex(ITEMS.findIndex((i) => i.id === id))} />
        ) : (
          <p className="text-sm text-fg-muted">
            Shown once all {data.overlap.ids.length} second-reader items have verdicts from two reviewers ({data.overlap.paired} so far).
          </p>
        )}
        <p className="text-sm text-fg-muted">
          Second-reader items: a simple random {FULL.overlap.size} of the {ITEMS.length}, seed {FULL.overlap.seed}. Cohen&rsquo;s κ with an approximate 95% interval.
        </p>
      </section>

      <section className="space-y-3" aria-label="Results so far">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold text-ink">Results so far</h2>
          <button type="button" onClick={() => void download()} className="text-sm font-medium text-water-link hover:underline">
            Download all answers (CSV)
          </button>
        </div>
        {s.judged ? (
          <div className="overflow-x-auto rounded-lg border border-edge bg-surface">
            <table className="data-table w-full text-sm">
              <tbody>
                <tr>
                  <td className="px-3 py-2">Items with a verdict</td>
                  <td className="px-3 py-2 text-right">
                    {s.judged} of {s.n}
                  </td>
                </tr>
                {VERDICTS.map((v) => (
                  <tr key={v}>
                    <td className="px-3 py-2">{VERDICT_LABEL[v]}</td>
                    <td className="px-3 py-2 text-right">{s.counts[v]}</td>
                  </tr>
                ))}
                {s.correct ? (
                  <tr>
                    <td className="px-3 py-2 font-medium">Share correct (95% interval)</td>
                    <td className="px-3 py-2 text-right font-medium">
                      {pct(s.correct.p)} ({pct(s.correct.lo)}–{pct(s.correct.hi)})
                    </td>
                  </tr>
                ) : null}
                {s.usable ? (
                  <tr>
                    <td className="px-3 py-2">Correct or partly right (95% interval)</td>
                    <td className="px-3 py-2 text-right">
                      {pct(s.usable.p)} ({pct(s.usable.lo)}–{pct(s.usable.hi)})
                    </td>
                  </tr>
                ) : null}
                {s.double ? (
                  <tr>
                    <td className="px-3 py-2">Items both reviewers judged, same verdict</td>
                    <td className="px-3 py-2 text-right">
                      {s.double_agree} of {s.double}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-fg-muted">Shown here once the first verdict is saved.</p>
        )}
        <p className="text-sm text-fg-muted">
          Sample: {s.n} of the {d.N.toLocaleString("en-US")} values published in dataset {FULL.dataset} (every field and every coverage basis), drawn by simple random sampling, seed {d.seed}. Size: n = n₀ / (1 + (n₀ − 1)/N) with n₀ = 1.96²
          × 0.5 × 0.5 / 0.05² = {d.n0}, for ±5 percentage points at 95% confidence. Intervals are Wilson score intervals with the finite population correction; until all {s.n} are judged they are wider than ±5 points. Where two reviewers
          judged the same item, the first reviewer&rsquo;s verdict counts.
        </p>
      </section>
    </div>
  );
}

const kappaText = (k: { kappa: number | null; lo: number | null; hi: number | null }) => (k.kappa === null ? "n/a" : `${k.kappa.toFixed(2)} (${k.lo!.toFixed(2)} to ${k.hi!.toFixed(2)})`);

function AgreementView({ ag, nameOf, onOpen }: { ag: FullAgreement; nameOf: (id: string) => string; onOpen: (id: string) => void }) {
  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-lg border border-edge bg-surface">
        <table className="data-table w-full text-sm">
          <thead>
            <tr>
              <th className="px-3 py-2 text-left">
                {nameOf(ag.a)} vs {nameOf(ag.b)} ({ag.paired} items)
              </th>
              <th className="px-3 py-2 text-right">Agree</th>
              <th className="px-3 py-2 text-right">Percent</th>
              <th className="px-3 py-2 text-right">Cohen&rsquo;s κ (95% CI)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="px-3 py-2">Verdict (correct / partly / wrong / not found)</td>
              <td className="px-3 py-2 text-right">{ag.verdict.agree}</td>
              <td className="px-3 py-2 text-right">{pct(ag.verdict.po)}</td>
              <td className="px-3 py-2 text-right">{kappaText(ag.verdict)}</td>
            </tr>
            <tr>
              <td className="px-3 py-2">Correct vs not correct</td>
              <td className="px-3 py-2 text-right">{ag.correct.agree}</td>
              <td className="px-3 py-2 text-right">{pct(ag.correct.po)}</td>
              <td className="px-3 py-2 text-right">{kappaText(ag.correct)}</td>
            </tr>
            <tr>
              <td className="px-3 py-2">Blind number, numeric items (same number or both not found)</td>
              <td className="px-3 py-2 text-right">
                {ag.reading_numeric.agree} of {ag.reading_numeric.n}
              </td>
              <td className="px-3 py-2 text-right">{ag.reading_numeric.n ? pct(ag.reading_numeric.agree / ag.reading_numeric.n) : "–"}</td>
              <td className="px-3 py-2 text-right">–</td>
            </tr>
          </tbody>
        </table>
      </div>
      <h3 className="font-semibold text-ink">For a third reader ({ag.disagreements.length})</h3>
      {ag.disagreements.length ? (
        <ul className="space-y-1 text-sm">
          {ag.disagreements.map((d) => (
            <li key={d.id}>
              <button type="button" onClick={() => onOpen(d.id)} className="font-medium text-water-link hover:underline">
                {d.id}
              </button>{" "}
              {d.reasons.join(", ")}:{" "}
              {Object.entries(d.by)
                .map(([r, a]) => `${nameOf(r)} ${a.verdict}${a.found === false ? " (not found)" : a.reading ? ` (read “${a.reading.slice(0, 60)}”)` : ""}`)
                .join("; ")}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-fg-muted">None.</p>
      )}
    </div>
  );
}

function FullCard({
  item,
  index,
  me,
  blind,
  reviewKey,
  upfront,
  othersDone,
  onSaved,
  onStep,
}: {
  item: FullItem;
  index: number;
  me: string;
  blind: boolean;
  reviewKey: string;
  upfront: FullReveal | undefined;
  othersDone: string[];
  onSaved: (a: FullAnswer, advance: boolean) => void;
  onStep: (d: number) => void;
}) {
  const [answer, setAnswer] = useState<FullAnswer | null>(null);
  const [reveal, setReveal] = useState<FullReveal | null>(upfront ?? null);
  const [loading, setLoading] = useState(true);
  const [found, setFound] = useState(true);
  const [reading, setReading] = useState("");
  const [where, setWhere] = useState("");
  const [notes, setNotes] = useState("");
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [actual, setActual] = useState("");
  const [verdictNotes, setVerdictNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const take = useActiveSeconds();

  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const res = await fetch(`${API}&id=${item.id}`, {
          headers: { "X-Review-Key": reviewKey },
          cache: "no-store",
        });
        const d = (await res.json()) as {
          answer: FullAnswer | null;
          reveal: FullReveal | null;
          error?: string;
        };
        if (!live) return;
        if (!res.ok) throw new Error(d.error ?? `Could not load ${item.id}`);
        setAnswer(d.answer);
        if (d.reveal) setReveal(d.reveal);
        setVerdict(d.answer?.verdict ?? null);
        setActual(d.answer?.actual ?? "");
        setVerdictNotes(d.answer?.verdict_notes ?? "");
      } catch (err) {
        if (live) setError(err instanceof Error ? err.message : "Could not load the item");
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
  }, [item.id, reviewKey, me]);

  const numeric = item.type === "number";
  const readingOk = !numeric || Number.isFinite(Number(reading.trim()));
  const canSubmit = !busy && (!found || (reading.trim() !== "" && readingOk));
  const submittedBlind = !blind || (answer?.found !== undefined && answer?.found !== null);

  const submitBlind = async () => {
    if (!canSubmit) return;
    setBusy(true);
    setError("");
    try {
      const r = await post(reviewKey, {
        step: "blind",
        id: item.id,
        found,
        reading: found ? reading.trim() : "",
        where,
        notes,
        seconds: take(),
      });
      setAnswer(r.answer);
      if (r.reveal) setReveal(r.reveal);
      onSaved(r.answer, false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  };

  const submitVerdict = async () => {
    if (!verdict || busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await post(reviewKey, {
        step: "verdict",
        id: item.id,
        verdict,
        actual,
        notes: verdictNotes,
        seconds: take(),
      });
      setAnswer(r.answer);
      onSaved(r.answer, true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  };

  const input = "h-10 w-full rounded-[10px] border border-edge-strong bg-background px-3 text-foreground";
  const what = [QUALIFIER[item.qualifier], item.label.toLowerCase()].filter(Boolean).join(" ");

  return (
    <section className="rounded-lg border border-edge bg-surface" aria-label={`Item ${item.id}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-edge bg-surface-muted px-5 py-3">
        <p className="font-semibold text-ink">
          {item.id} · {item.label}
          {item.unit ? ` (${item.unit})` : ""}
          {FULL_OVERLAP.has(item.id) ? <span className="ml-2 rounded bg-water px-2 py-0.5 text-xs font-medium text-white">Second reader</span> : null}
        </p>
        <p className="text-sm text-fg-muted">
          {index + 1} / {ITEMS.length}
        </p>
      </div>
      <div className="space-y-4 px-5 py-5">
        <p className="text-foreground">
          <span className="font-semibold">
            {item.jurisdiction}, {item.state}
          </span>{" "}
          · {item.manual}
          {item.manual_owner ? <span className="text-fg-secondary"> ({item.manual_owner})</span> : null}
        </p>
        <p className="text-sm text-fg-secondary">Source: {BASIS[item.coverage_basis] ?? item.coverage_basis}.</p>
        <p className="text-foreground">
          <span className="font-medium">Find: </span>
          the {what}
          {item.basis ? ` (${item.basis} basis)` : ""}. <span className="text-fg-secondary">{item.meaning}</span>
        </p>
        <div className="flex flex-wrap items-center gap-3">
          {item.pdf_url ? (
            <a href={item.pdf_url} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center rounded-[10px] border border-edge-strong px-3 text-sm font-medium text-water-link hover:bg-surface-muted">
              Open PDF
              {/^\d+$/.test(item.pdf_page) ? ` at page ${item.pdf_page}` : ""} ↗
            </a>
          ) : null}
          {item.page_or_section ? <span className="text-sm text-fg-muted">Cited at: {item.page_or_section}</span> : null}
        </div>
        {othersDone.length && !answer ? <p className="text-sm text-fg-muted">Already judged by {othersDone.join(" and ")}. You can still answer it as a second reader.</p> : null}

        {loading ? (
          <p className="text-sm text-fg-secondary">Loading…</p>
        ) : !submittedBlind ? (
          <div className="space-y-3 rounded-[10px] border border-edge p-4">
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="inline-flex items-center gap-2">
                <input type="radio" checked={found} onChange={() => setFound(true)} /> I found it
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="radio" checked={!found} onChange={() => setFound(false)} /> The manual does not state this
              </label>
            </div>
            {found ? (
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block space-y-1 text-sm sm:col-span-2">
                  <span className="font-medium text-foreground">{numeric ? `Value in ${item.unit}` : "What the manual says"}</span>
                  {numeric ? (
                    <input inputMode="decimal" value={reading} onChange={(e) => setReading(e.target.value)} placeholder="e.g. 24" className={input} />
                  ) : (
                    <textarea value={reading} onChange={(e) => setReading(e.target.value)} maxLength={2000} rows={3} className="w-full rounded-[10px] border border-edge-strong bg-background px-3 py-2 text-foreground" />
                  )}
                  <span className="text-xs text-fg-muted">
                    {numeric ? "One number, converted if needed (2 ft = 24 in, 3 days = 72 h). Note a range in Notes." : item.type === "list" ? "List the entries, separated by semicolons." : "A short summary in your own words."}
                  </span>
                </label>
                <label className="block space-y-1 text-sm">
                  <span className="font-medium text-foreground">Where (page or section)</span>
                  <input value={where} onChange={(e) => setWhere(e.target.value)} maxLength={2000} className={input} />
                </label>
              </div>
            ) : null}
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-foreground">Notes</span>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} rows={2} className="w-full rounded-[10px] border border-edge-strong bg-background px-3 py-2 text-foreground" />
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => void submitBlind()} disabled={!canSubmit} className="h-10 rounded-[10px] bg-ink px-5 text-sm font-medium text-background disabled:opacity-40">
                {busy ? "Submitting…" : "Submit and show the Atlas value"}
              </button>
              <span className="text-xs text-fg-muted">Your reading locks when you submit.</span>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {blind && answer ? (
              <div className="rounded-[10px] bg-surface-muted px-4 py-3 text-sm">
                <p className="font-medium text-foreground">Your reading (locked)</p>
                <p className="mt-1 whitespace-pre-wrap text-foreground">
                  {answer.found ? `${answer.reading}${numeric && item.unit ? ` ${item.unit}` : ""}` : "Not stated in the manual"}
                  {answer.where ? ` · ${answer.where}` : ""}
                </p>
                {answer.notes ? <p className="mt-1 text-fg-secondary">{answer.notes}</p> : null}
              </div>
            ) : null}
            {reveal ? (
              <div className="space-y-2">
                <p className="text-lg text-foreground">
                  Atlas value:{" "}
                  <span className="font-semibold">
                    {reveal.value}
                    {numeric && item.unit ? ` ${item.unit}` : ""}
                  </span>
                  {reveal.qualifier || reveal.basis ? <span className="text-fg-secondary"> ({[QUALIFIER[reveal.qualifier] ?? reveal.qualifier, reveal.basis ? `${reveal.basis} basis` : ""].filter(Boolean).join(", ")})</span> : null}
                </p>
                {reveal.quote ? <blockquote className="border-l-4 border-edge-strong pl-4 italic text-foreground">&ldquo;{reveal.quote}&rdquo;</blockquote> : <p className="text-sm text-fg-muted">No quote recorded for this value.</p>}
                <p className="text-sm text-fg-muted">
                  Where: {reveal.page_or_section || "not stated"} ·{" "}
                  <a href={reveal.atlas_url} target="_blank" rel="noopener noreferrer" className="text-water-link hover:underline">
                    Atlas record ↗
                  </a>
                </p>
              </div>
            ) : null}
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-foreground">Your verdict on the Atlas value</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {VERDICTS.map((v) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={verdict === v}
                    onClick={() => setVerdict(v)}
                    className={`h-11 rounded-[10px] border text-sm font-medium transition-colors ${verdict === v ? `${DOT[v]} border-transparent` : "border-edge-strong bg-background text-foreground hover:bg-surface-muted"}`}
                  >
                    {VERDICT_LABEL[v]}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-fg-muted">
                Correct: the manual says this. Partly right: close but incomplete, wrong qualifier, or a small extra or omission. Wrong: the manual says something else. Not found: you could not find it in the manual.
              </p>
            </fieldset>
            {verdict && verdict !== "correct" ? (
              <label className="block space-y-1 text-sm">
                <span className="font-medium text-foreground">What the manual actually says</span>
                <input value={actual} onChange={(e) => setActual(e.target.value)} maxLength={2000} className={input} />
              </label>
            ) : null}
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-foreground">Verdict notes</span>
              <textarea value={verdictNotes} onChange={(e) => setVerdictNotes(e.target.value)} maxLength={2000} rows={2} className="w-full rounded-[10px] border border-edge-strong bg-background px-3 py-2 text-foreground" />
            </label>
            <button type="button" onClick={() => void submitVerdict()} disabled={!verdict || busy} className="h-10 rounded-[10px] bg-ink px-5 text-sm font-medium text-background disabled:opacity-40">
              {busy ? "Saving…" : answer?.verdict ? "Update verdict and next" : "Save verdict and next"}
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => onStep(-1)} disabled={index === 0} className="h-9 rounded-[10px] border border-edge-strong px-4 text-sm text-foreground disabled:opacity-40">
            ← Previous
          </button>
          <button type="button" onClick={() => onStep(1)} disabled={index === ITEMS.length - 1} className="h-9 rounded-[10px] border border-edge-strong px-4 text-sm text-foreground disabled:opacity-40">
            Next →
          </button>
          {error ? <span className="text-sm font-medium text-rose-600 dark:text-rose-400">{error}</span> : null}
        </div>
      </div>
    </section>
  );
}
