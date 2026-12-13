"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BLIND, blindCsv, KIND_LABEL, KINDS, OUTCOME_LABEL, outcome, REQUIREMENT, type BlindAnswer, type BlindItem, type BlindStats, type Kind, type Reveal } from "@/lib/review/blind";
import { VERDICT_LABEL, VERDICTS, type Verdict } from "@/lib/review/core";

const ITEMS: BlindItem[] = BLIND.items;
const API = "/api/review?set=blind";
const QUALIFIER: Record<string, string> = { max: "maximum", min: "minimum", design: "design value", typical: "typical", range: "range", average: "average" };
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
  mine: BlindAnswer[];
  reveals: Record<string, Reveal>;
  progress: Record<string, number>;
  unlocked: boolean;
  stats?: BlindStats;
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

async function post(reviewKey: string, body: unknown): Promise<{ answer: BlindAnswer; reveal?: Reveal }> {
  const res = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json", "X-Review-Key": reviewKey }, body: JSON.stringify(body) });
  const data = (await res.json().catch(() => ({}))) as { answer?: BlindAnswer; reveal?: Reveal; error?: string };
  if (!res.ok || !data.answer) throw new Error(data.error ?? `Save failed (${res.status})`);
  return { answer: data.answer, reveal: data.reveal };
}

const pct = (n: number, d: number) => (d ? `${Math.round((100 * n) / d)}%` : "–");
const kappa = (k: number | null) => (k === null ? "n/a" : k.toFixed(2));

export function BlindReview({ reviewKey }: { reviewKey: string }) {
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState("");
  const [index, setIndex] = useState(0);
  const first = useRef(true);

  const load = useCallback(async () => {
    try {
      const res = await fetch(API, { headers: { "X-Review-Key": reviewKey }, cache: "no-store" });
      if (!res.ok) throw new Error(`Could not load the blind check (${res.status})`);
      const d = (await res.json()) as Loaded;
      setData(d);
      setError("");
      if (first.current) {
        first.current = false;
        const done = new Set(d.mine.map((a) => a.id));
        const open = ITEMS.findIndex((i) => !done.has(i.id) || !d.mine.find((a) => a.id === i.id)?.verdict);
        setIndex(open === -1 ? 0 : open);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the blind check");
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

  const mine = useMemo(() => new Map((data?.mine ?? []).map((a) => [a.id, a])), [data]);

  const onSaved = (answer: BlindAnswer, reveal: Reveal | undefined, advance: boolean) => {
    setData((d) => (d ? { ...d, mine: [...d.mine.filter((a) => a.id !== answer.id), answer], reveals: reveal ? { ...d.reveals, [answer.id]: reveal } : d.reveals } : d));
    if (advance) {
      const next = ITEMS.findIndex((i, j) => j > index && !mine.get(i.id)?.verdict && i.id !== answer.id);
      const any = ITEMS.findIndex((i) => !mine.get(i.id)?.verdict && i.id !== answer.id);
      if (next !== -1 || any !== -1) setIndex(next !== -1 ? next : any);
    }
    void load();
  };

  if (!data) return <p className="text-sm text-fg-secondary">{error || "Loading the blind check…"}</p>;

  const item = ITEMS[index]!;
  const submitted = mine.size;
  const others = data.reviewers.filter((r) => r.id !== data.you.id);
  const nameOf = (id: string) => data.reviewers.find((r) => r.id === id)?.name ?? id;

  const download = () => {
    if (!data.stats) return;
    const blob = new Blob([blindCsv(data.stats, nameOf)], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `blind-check-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <p className="text-sm text-fg-secondary">
          You: <span className="font-semibold text-foreground">{submitted}</span> of {ITEMS.length} submitted
          {others.map((r) => ` · ${r.name}: ${data.progress[r.id] ?? 0} of ${ITEMS.length}`).join("")}
        </p>
        <div className="h-2 overflow-hidden rounded-full bg-surface-muted" role="progressbar" aria-label="Blind check progress" aria-valuemin={0} aria-valuemax={ITEMS.length} aria-valuenow={submitted}>
          <div className="h-full bg-water transition-all" style={{ width: `${(submitted / ITEMS.length) * 100}%` }} />
        </div>
        <div className="rounded-[10px] bg-surface-muted px-4 py-3 text-sm text-fg-secondary">
          <p className="font-medium text-foreground">How this check works</p>
          <p className="mt-1">
            For each item, find the requirement in the manual yourself and record the number before you see what the AI extracted. Your blind answer locks when you submit; then the extracted value is shown and you give a verdict on it, as in the 100-value check. Please do not open the Atlas record or the dataset for these items until you have submitted them, and do not compare notes with the other reviewer until you have both finished. Their answers stay hidden until you both have done all {ITEMS.length}.
          </p>
        </div>
      </header>

      <BlindCard key={item.id} item={item} index={index} answer={mine.get(item.id)} reveal={data.reveals[item.id]} reviewKey={reviewKey} onSaved={onSaved} onStep={(d) => setIndex((i) => Math.min(Math.max(i + d, 0), ITEMS.length - 1))} />

      <section className="space-y-3" aria-label="All blind items">
        <h2 className="text-lg font-semibold text-ink">All items</h2>
        <div className="grid grid-cols-10 gap-1.5">
          {ITEMS.map((i, j) => {
            const a = mine.get(i.id);
            const state = a?.verdict ? DOT[a.verdict] : a ? "bg-water text-white" : "border border-edge-strong bg-background text-fg-muted";
            return (
              <button
                key={i.id}
                type="button"
                onClick={() => setIndex(j)}
                title={`${i.id} · ${i.param} · ${i.jurisdiction}${a ? (a.verdict ? ` · ${VERDICT_LABEL[a.verdict]}` : " · submitted, verdict to give") : ""}`}
                aria-current={j === index ? "true" : undefined}
                className={`h-8 rounded text-[11px] font-medium ${state} ${j === index ? "ring-2 ring-water ring-offset-1 ring-offset-background" : ""}`}
              >
                {j + 1}
              </button>
            );
          })}
        </div>
        <p className="text-sm text-fg-muted">Blue: blind answer submitted, verdict still to give. Colored: verdict given.</p>
      </section>

      <section className="space-y-3" aria-label="Agreement">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold text-ink">Agreement</h2>
          {data.stats ? (
            <button type="button" onClick={download} className="text-sm font-medium text-water-link hover:underline">
              Download blind answers (CSV)
            </button>
          ) : null}
        </div>
        {data.stats ? <AgreementTable stats={data.stats} nameOf={nameOf} /> : <p className="text-sm text-fg-muted">Shown here once every reviewer has submitted all {ITEMS.length} items.</p>}
        <p className="text-sm text-fg-muted">
          Sample: {ITEMS.length} of the 336 analyzed values that were not in the 100-value check, drawn at random in proportion to each parameter (dataset {BLIND.dataset}, seed {BLIND.seed}). The PDF link opens the page the value was cited from.
        </p>
      </section>
    </div>
  );
}

function AgreementTable({ stats, nameOf }: { stats: BlindStats; nameOf: (id: string) => string }) {
  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-lg border border-edge bg-surface">
        <table className="data-table w-full text-sm">
          <thead>
            <tr>
              <th className="px-3 py-2 text-left">Reviewer</th>
              <th className="px-3 py-2 text-right">Same number as AI</th>
              <th className="px-3 py-2 text-right">…and same kind</th>
              <th className="px-3 py-2 text-right">Different number</th>
              <th className="px-3 py-2 text-right">Not found</th>
              <th className="px-3 py-2 text-left">Verdicts after reveal</th>
            </tr>
          </thead>
          <tbody>
            {stats.raters.map((r) => (
              <tr key={r.reviewer}>
                <td className="px-3 py-2">{nameOf(r.reviewer)}</td>
                <td className="px-3 py-2 text-right">
                  {r.match} / {r.answered} ({pct(r.match, r.answered)})
                </td>
                <td className="px-3 py-2 text-right">{r.kind_match}</td>
                <td className="px-3 py-2 text-right">{r.differs}</td>
                <td className="px-3 py-2 text-right">{r.not_found}</td>
                <td className="px-3 py-2">
                  {VERDICTS.filter((v) => r.verdicts[v])
                    .map((v) => `${VERDICT_LABEL[v]} ${r.verdicts[v]}`)
                    .join(", ")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {stats.pairs.map((p) => (
        <div key={`${p.a}-${p.b}`} className="overflow-x-auto rounded-lg border border-edge bg-surface">
          <table className="data-table w-full text-sm">
            <thead>
              <tr>
                <th className="px-3 py-2 text-left">
                  {nameOf(p.a)} vs {nameOf(p.b)} ({p.items} items)
                </th>
                <th className="px-3 py-2 text-right">Agree</th>
                <th className="px-3 py-2 text-right">Percent</th>
                <th className="px-3 py-2 text-right">Cohen&rsquo;s κ</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="px-3 py-2">Blind number (same number, or both not found)</td>
                <td className="px-3 py-2 text-right">{p.value_agree}</td>
                <td className="px-3 py-2 text-right">{pct(p.value_agree, p.items)}</td>
                <td className="px-3 py-2 text-right">–</td>
              </tr>
              <tr>
                <td className="px-3 py-2">Blind outcome vs AI (same / different / not found)</td>
                <td className="px-3 py-2 text-right">{p.outcome_agree}</td>
                <td className="px-3 py-2 text-right">{pct(p.outcome_agree, p.items)}</td>
                <td className="px-3 py-2 text-right">{kappa(p.outcome_kappa)}</td>
              </tr>
              <tr>
                <td className="px-3 py-2">Verdict after reveal ({p.verdict_items} items with both verdicts)</td>
                <td className="px-3 py-2 text-right">{p.verdict_agree}</td>
                <td className="px-3 py-2 text-right">{pct(p.verdict_agree, p.verdict_items)}</td>
                <td className="px-3 py-2 text-right">{kappa(p.verdict_kappa)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      ))}
      <p className="text-sm text-fg-muted">κ is undefined (n/a) when both reviewers gave the same answer on every item. With {stats.items} items, treat κ as indicative.</p>
    </div>
  );
}

function BlindCard({
  item,
  index,
  answer,
  reveal,
  reviewKey,
  onSaved,
  onStep,
}: {
  item: BlindItem;
  index: number;
  answer: BlindAnswer | undefined;
  reveal: Reveal | undefined;
  reviewKey: string;
  onSaved: (a: BlindAnswer, reveal: Reveal | undefined, advance: boolean) => void;
  onStep: (d: number) => void;
}) {
  const [found, setFound] = useState(true);
  const [value, setValue] = useState("");
  const [kind, setKind] = useState<Kind | "">("");
  const [where, setWhere] = useState("");
  const [notes, setNotes] = useState("");
  const [verdict, setVerdict] = useState<Verdict | null>(answer?.verdict ?? null);
  const [verdictNotes, setVerdictNotes] = useState(answer?.verdict_notes ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const take = useActiveSeconds();

  const canSubmit = !busy && (!found || (value.trim() !== "" && Number.isFinite(Number(value)) && kind !== ""));

  const submitBlind = async () => {
    if (!canSubmit) return;
    setBusy(true);
    setError("");
    const seconds = take();
    try {
      const r = await post(reviewKey, { step: "blind", id: item.id, found, value: found ? value.trim() : "", kind: found ? kind : "", where, notes, seconds });
      onSaved(r.answer, r.reveal, false);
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
      const r = await post(reviewKey, { step: "verdict", id: item.id, verdict, notes: verdictNotes, seconds: take() });
      onSaved(r.answer, undefined, true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  };

  const input = "h-10 w-full rounded-[10px] border border-edge-strong bg-background px-3 text-foreground";
  const res = answer && reveal ? outcome(answer, reveal) : null;

  return (
    <section className="rounded-lg border border-edge bg-surface" aria-label={`Blind item ${item.id}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-edge bg-surface-muted px-5 py-3">
        <p className="font-semibold text-ink">
          {item.id} · {item.param} ({item.unit})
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
        </p>
        <p className="text-foreground">
          <span className="font-medium">Find: </span>
          {REQUIREMENT[item.param] ?? item.param}
        </p>
        <a href={item.pdf_url} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center rounded-[10px] border border-edge-strong px-3 text-sm font-medium text-water-link hover:bg-surface-muted">
          Open PDF{/^\d+$/.test(item.pdf_page) ? ` at page ${item.pdf_page}` : ""} ↗
        </a>

        {!answer ? (
          <div className="space-y-3 rounded-[10px] border border-edge p-4">
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="inline-flex items-center gap-2">
                <input type="radio" checked={found} onChange={() => setFound(true)} /> I found it
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="radio" checked={!found} onChange={() => setFound(false)} /> The manual does not state this requirement
              </label>
            </div>
            {found ? (
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block space-y-1 text-sm">
                  <span className="font-medium text-foreground">Value in {item.unit}</span>
                  <input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} placeholder="e.g. 24" className={input} />
                  <span className="text-xs text-fg-muted">Convert if needed (2 ft = 24 in, 3 days = 72 h). One number; note a range in Notes.</span>
                </label>
                <label className="block space-y-1 text-sm">
                  <span className="font-medium text-foreground">Kind</span>
                  <select value={kind} onChange={(e) => setKind(e.target.value as Kind | "")} className={input}>
                    <option value="">Choose…</option>
                    {KINDS.map((k) => (
                      <option key={k} value={k}>
                        {KIND_LABEL[k]}
                      </option>
                    ))}
                  </select>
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
                {busy ? "Submitting…" : "Submit and show the AI value"}
              </button>
              <span className="text-xs text-fg-muted">Your answer locks when you submit.</span>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-[10px] bg-surface-muted px-4 py-3 text-sm">
              <p className="font-medium text-foreground">Your blind answer (locked)</p>
              <p className="mt-1 text-foreground">
                {answer.found ? `${answer.value} ${item.unit}, ${answer.kind ? KIND_LABEL[answer.kind].toLowerCase() : ""}` : "Not stated in the manual"}
                {answer.where ? ` · ${answer.where}` : ""}
              </p>
              {answer.notes ? <p className="mt-1 text-fg-secondary">{answer.notes}</p> : null}
            </div>
            {reveal ? (
              <div className="space-y-2">
                <p className="text-lg text-foreground">
                  AI extracted:{" "}
                  <span className="font-semibold">
                    {reveal.value} {item.unit}
                  </span>{" "}
                  <span className="text-fg-secondary">
                    ({QUALIFIER[reveal.qualifier] ?? reveal.qualifier}
                    {reveal.basis ? `, ${reveal.basis} depth` : ""})
                  </span>
                  {res ? <span className={`ml-2 rounded px-2 py-0.5 text-xs font-medium ${res === "match" ? "bg-emerald-500 text-white" : "bg-amber-400 text-black"}`}>{OUTCOME_LABEL[res]}</span> : null}
                </p>
                <blockquote className="border-l-4 border-edge-strong pl-4 italic text-foreground">&ldquo;{reveal.quote}&rdquo;</blockquote>
                <p className="text-sm text-fg-muted">
                  Where: {reveal.page_or_section || "not stated"} ·{" "}
                  <a href={reveal.atlas_url} target="_blank" rel="noopener noreferrer" className="text-water-link hover:underline">
                    Atlas record ↗
                  </a>
                </p>
              </div>
            ) : null}
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-foreground">Your verdict on the extracted value</legend>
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
              <p className="mt-2 text-xs text-fg-muted">Same meanings as the 100-value check. If seeing the AI&rsquo;s value changed your mind, say why in the notes; your blind answer stays as it was.</p>
            </fieldset>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-foreground">Verdict notes</span>
              <textarea value={verdictNotes} onChange={(e) => setVerdictNotes(e.target.value)} maxLength={2000} rows={2} className="w-full rounded-[10px] border border-edge-strong bg-background px-3 py-2 text-foreground" />
            </label>
            <button type="button" onClick={() => void submitVerdict()} disabled={!verdict || busy} className="h-10 rounded-[10px] bg-ink px-5 text-sm font-medium text-background disabled:opacity-40">
              {busy ? "Saving…" : answer.verdict ? "Update verdict and next" : "Save verdict and next"}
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
