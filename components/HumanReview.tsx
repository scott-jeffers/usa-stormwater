"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { answersCsv, SAMPLE, VERDICT_LABEL, VERDICTS, type Answer, type SampleItem, type Verdict } from "@/lib/review/core";

const STORAGE_KEY = "atlas-review-key";
const ITEMS: SampleItem[] = SAMPLE.items;

const QUALIFIER: Record<string, string> = { max: "maximum", min: "minimum", design: "design value", typical: "typical", range: "range", average: "average" };

const DOT: Record<Verdict, string> = {
  correct: "bg-emerald-500 text-white",
  partly: "bg-amber-400 text-black",
  wrong: "bg-rose-500 text-white",
  not_found: "bg-slate-500 text-white",
};

type SaveState = { kind: "idle" } | { kind: "saving" } | { kind: "saved"; at: string } | { kind: "error"; message: string };
type Status = "idle" | "loading" | "denied" | "ready" | "offline";

function readStoredKey(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function storeKey(key: string) {
  try {
    if (key) localStorage.setItem(STORAGE_KEY, key);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* private window: the key lasts for this visit only */
  }
}

/** The key from the private link (#key=…), else the one this browser remembered. */
function keyFromLinkOrStorage(): string {
  const m = /key=([^&]+)/.exec(window.location.hash);
  return m ? decodeURIComponent(m[1]!) : readStoredKey();
}

function onHashChange(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}

function formatMinutes(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)} s`;
  const m = Math.round(seconds / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}

async function fetchAnswers(key: string): Promise<{ status: Status; answers?: Answer[] }> {
  try {
    const res = await fetch("/api/review", { headers: { "X-Review-Key": key }, cache: "no-store" });
    if (res.status === 401) return { status: "denied" };
    if (!res.ok) return { status: "offline" };
    const data = (await res.json()) as { answers: Answer[] };
    return { status: "ready", answers: data.answers };
  } catch {
    return { status: "offline" };
  }
}

export function HumanReview() {
  // null on the server render (unknown), "" when this browser has no key.
  const startKey = useSyncExternalStore(onHashChange, keyFromLinkOrStorage, () => null);
  const [key, setKey] = useState("");
  const [keyInput, setKeyInput] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [answers, setAnswers] = useState<Map<string, Answer>>(new Map());
  const [index, setIndex] = useState(0);
  const tried = useRef("");

  const apply = useCallback((k: string, result: { status: Status; answers?: Answer[] }) => {
    setStatus(result.status);
    if (result.status === "denied") storeKey("");
    if (result.status !== "ready" || !result.answers) return;
    const map = new Map(result.answers.map((a) => [a.id, a]));
    setAnswers(map);
    const firstOpen = ITEMS.findIndex((i) => !map.has(i.id));
    setIndex(firstOpen === -1 ? 0 : firstOpen);
    storeKey(k);
    setKey(k);
  }, []);

  // Open with the key from the link or this browser, once. The address bar is
  // cleaned so the key is not shared by accident when the URL is copied.
  useEffect(() => {
    if (!startKey || tried.current === startKey) return;
    tried.current = startKey;
    storeKey(startKey);
    if (window.location.hash) history.replaceState(null, "", window.location.pathname);
    void fetchAnswers(startKey).then((r) => apply(startKey, r));
  }, [startKey, apply]);

  const openWith = (k: string) => {
    setStatus("loading");
    void fetchAnswers(k).then((r) => apply(k, r));
  };

  const onSaved = (answer: Answer, advance: boolean) => {
    const next = new Map(answers);
    next.set(answer.id, answer);
    setAnswers(next);
    if (!advance) return;
    const after = ITEMS.findIndex((i, j) => j > index && !next.has(i.id));
    const target = after !== -1 ? after : ITEMS.findIndex((i) => !next.has(i.id));
    if (target !== -1) setIndex(target);
  };

  // ← → step through items when not typing.
  useEffect(() => {
    if (status !== "ready") return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === "TEXTAREA" || t.tagName === "INPUT" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight") setIndex((i) => Math.min(i + 1, ITEMS.length - 1));
      else if (e.key === "ArrowLeft") setIndex((i) => Math.max(i - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [status]);

  const tally = useMemo(() => {
    const t: Record<Verdict, number> = { correct: 0, partly: 0, wrong: 0, not_found: 0 };
    let seconds = 0;
    for (const a of answers.values()) {
      t[a.verdict]++;
      seconds += a.seconds;
    }
    return { ...t, seconds };
  }, [answers]);

  const byParam = useMemo(() => {
    const rows = new Map<string, { n: number } & Record<Verdict, number>>();
    for (const i of ITEMS) {
      const r = rows.get(i.param) ?? { n: 0, correct: 0, partly: 0, wrong: 0, not_found: 0 };
      r.n++;
      const a = answers.get(i.id);
      if (a) r[a.verdict]++;
      rows.set(i.param, r);
    }
    return [...rows.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [answers]);

  const download = () => {
    const blob = new Blob([answersCsv([...answers.values()])], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `human-review-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (status !== "ready") {
    const busy = status === "loading" || (status === "idle" && startKey !== "");
    return (
      <div className="mx-auto max-w-md space-y-4 rounded-lg border border-edge bg-surface p-6">
        <h1 className="text-xl font-semibold text-ink">Human review</h1>
        {busy ? (
          <p className="text-sm text-fg-secondary">Loading your review…</p>
        ) : status === "offline" ? (
          <>
            <p className="text-sm text-fg-secondary">Could not reach the review store. Check your connection and try again.</p>
            <button type="button" onClick={() => openWith(keyInput.trim() || readStoredKey())} className="h-10 rounded-md bg-ink px-4 text-sm font-medium text-background">
              Try again
            </button>
          </>
        ) : (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (keyInput.trim()) openWith(keyInput.trim());
            }}
          >
            <p className="text-sm text-fg-secondary">
              {status === "denied" ? "That key did not work. " : ""}This page is private. Open it from your review link, or paste the review key.
            </p>
            <input
              type="password"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="Review key"
              aria-label="Review key"
              className="h-10 w-full rounded-md border border-edge-strong bg-background px-3 text-sm text-foreground"
            />
            <button type="submit" className="h-10 rounded-md bg-ink px-4 text-sm font-medium text-background">
              Open review
            </button>
          </form>
        )}
      </div>
    );
  }

  const item = ITEMS[index]!;
  const done = answers.size;

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl font-semibold text-ink">Human review</h1>
          <p className="text-sm text-fg-secondary">
            <span className="font-semibold text-foreground">{done}</span> of {ITEMS.length} done · {formatMinutes(tally.seconds)} so far
          </p>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-surface-muted" role="progressbar" aria-label="Review progress" aria-valuemin={0} aria-valuemax={ITEMS.length} aria-valuenow={done}>
          <div className="h-full bg-water transition-all" style={{ width: `${(done / ITEMS.length) * 100}%` }} />
        </div>
        <p className="text-sm text-fg-muted">
          Check each value against the manual: the number and unit, the kind (minimum, maximum or design value) and that it is the requirement named. Answers save as you go. Keys: 1–4 pick a verdict, Enter saves and moves on, ← → step through.
        </p>
      </header>

      <ItemCard key={item.id} item={item} index={index} answer={answers.get(item.id)} reviewKey={key} onSaved={onSaved} onStep={(d) => setIndex((i) => Math.min(Math.max(i + d, 0), ITEMS.length - 1))} />

      <section className="space-y-3" aria-label="All items">
        <h2 className="text-lg font-semibold text-ink">All items</h2>
        <div className="grid grid-cols-10 gap-1.5 sm:grid-cols-20">
          {ITEMS.map((i, j) => {
            const a = answers.get(i.id);
            return (
              <button
                key={i.id}
                type="button"
                onClick={() => setIndex(j)}
                title={`${i.id} · ${i.param} · ${i.jurisdiction}${a ? ` · ${VERDICT_LABEL[a.verdict]}` : ""}`}
                aria-label={`${i.id}${a ? `, ${VERDICT_LABEL[a.verdict]}` : ", not done"}`}
                aria-current={j === index ? "true" : undefined}
                className={`h-8 rounded text-[11px] font-medium ${a ? DOT[a.verdict] : "border border-edge-strong bg-background text-fg-muted"} ${j === index ? "ring-2 ring-water ring-offset-1 ring-offset-background" : ""}`}
              >
                {j + 1}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-fg-secondary">
          {VERDICTS.map((v) => (
            <span key={v} className="inline-flex items-center gap-1.5">
              <span className={`inline-block h-3 w-3 rounded-sm ${DOT[v]}`} />
              {VERDICT_LABEL[v]} {tally[v]}
            </span>
          ))}
        </div>
      </section>

      <section className="space-y-3" aria-label="Tally">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold text-ink">Tally by parameter</h2>
          <button type="button" onClick={download} className="text-sm font-medium text-water-link hover:underline">
            Download answers (CSV)
          </button>
        </div>
        <div className="overflow-x-auto rounded-lg border border-edge bg-surface">
          <table className="data-table w-full text-sm">
            <thead>
              <tr>
                <th className="px-3 py-2 text-left">Parameter</th>
                <th className="px-3 py-2 text-right">Values</th>
                {VERDICTS.map((v) => (
                  <th key={v} className="px-3 py-2 text-right">
                    {VERDICT_LABEL[v]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {byParam.map(([p, r]) => (
                <tr key={p}>
                  <td className="px-3 py-2">{p}</td>
                  <td className="px-3 py-2 text-right">{r.n}</td>
                  {VERDICTS.map((v) => (
                    <td key={v} className="px-3 py-2 text-right">
                      {r[v] || ""}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-fg-muted">
          Sample: {ITEMS.length} of the 436 values analyzed in the paper, drawn at random in proportion to each parameter (dataset {SAMPLE.dataset}, seed {SAMPLE.seed}). The AI&rsquo;s own verdicts are not shown, so they cannot influence yours.
        </p>
      </section>
    </div>
  );
}

/** One sample item. Keyed by id, so its draft and timer start fresh for each item. */
function ItemCard({
  item,
  index,
  answer,
  reviewKey,
  onSaved,
  onStep,
}: {
  item: SampleItem;
  index: number;
  answer: Answer | undefined;
  reviewKey: string;
  onSaved: (a: Answer, advance: boolean) => void;
  onStep: (delta: number) => void;
}) {
  const [verdict, setVerdict] = useState<Verdict | null>(answer?.verdict ?? null);
  const [actual, setActual] = useState(answer?.actual ?? "");
  const [notes, setNotes] = useState(answer?.notes ?? "");
  const [save, setSave] = useState<SaveState>(answer ? { kind: "saved", at: answer.saved_at } : { kind: "idle" });
  const [savedSeconds, setSavedSeconds] = useState(answer?.seconds ?? 0);

  // Active time on this item: counts only while the tab is visible.
  const activeSince = useRef<number | null>(null);
  const banked = useRef(0);

  useEffect(() => {
    activeSince.current = document.visibilityState === "visible" ? Date.now() : null;
    const onVis = () => {
      if (document.visibilityState === "visible") activeSince.current = Date.now();
      else if (activeSince.current !== null) {
        banked.current += (Date.now() - activeSince.current) / 1000;
        activeSince.current = null;
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const takeSeconds = () => {
    let s = banked.current;
    if (activeSince.current !== null) s += (Date.now() - activeSince.current) / 1000;
    banked.current = 0;
    activeSince.current = document.visibilityState === "visible" ? Date.now() : null;
    return Math.min(Math.round(s), 6 * 60 * 60);
  };

  const submit = async (advance: boolean) => {
    if (!verdict || save.kind === "saving") return;
    setSave({ kind: "saving" });
    const seconds = takeSeconds();
    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Review-Key": reviewKey },
        body: JSON.stringify({ id: item.id, verdict, actual, notes, seconds }),
      });
      const data = (await res.json().catch(() => ({}))) as { answer?: Answer; error?: string };
      if (!res.ok || !data.answer) throw new Error(data.error ?? `Save failed (${res.status})`);
      setSave({ kind: "saved", at: data.answer.saved_at });
      setSavedSeconds(data.answer.seconds);
      onSaved(data.answer, advance);
    } catch (err) {
      banked.current += seconds;
      setSave({ kind: "error", message: err instanceof Error ? err.message : "Save failed" });
    }
  };

  // 1–4 pick a verdict; Enter saves and moves on.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const typing = t.tagName === "TEXTAREA" || t.tagName === "INPUT";
      if (!typing && /^[1-4]$/.test(e.key)) {
        setVerdict(VERDICTS[Number(e.key) - 1]!);
        e.preventDefault();
      } else if (e.key === "Enter" && t.tagName !== "TEXTAREA" && t.tagName !== "BUTTON" && t.tagName !== "A") {
        void submit(true);
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const kind = QUALIFIER[item.qualifier] ?? item.qualifier;

  return (
    <section className="rounded-lg border border-edge bg-surface" aria-label={`Item ${item.id}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-edge bg-surface-muted px-5 py-3">
        <p className="font-semibold text-ink">
          {item.id} · {item.param}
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
        <p className="text-lg text-foreground">
          Extracted value:{" "}
          <span className="font-semibold">
            {item.value} {item.unit}
          </span>{" "}
          <span className="text-fg-secondary">
            ({kind}
            {item.basis ? `, ${item.basis} depth` : ""})
          </span>
        </p>
        <blockquote className="border-l-4 border-edge-strong pl-4 italic text-foreground">&ldquo;{item.quote}&rdquo;</blockquote>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <span className="text-fg-muted">Where: {item.page_or_section || "not stated"}</span>
          <a href={item.pdf_url} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center rounded-md border border-edge-strong px-3 font-medium text-water-link hover:bg-surface-muted">
            Open PDF{/^\d+$/.test(item.pdf_page) ? ` at page ${item.pdf_page}` : ""} ↗
          </a>
          <a href={item.atlas_url} target="_blank" rel="noopener noreferrer" className="text-water-link hover:underline">
            Atlas record ↗
          </a>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-foreground">Verdict</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {VERDICTS.map((v, i) => {
              const on = verdict === v;
              return (
                <button
                  key={v}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setVerdict(v)}
                  className={`h-11 rounded-md border text-sm font-medium transition-colors ${on ? `${DOT[v]} border-transparent` : "border-edge-strong bg-background text-foreground hover:bg-surface-muted"}`}
                >
                  <span className="mr-1 opacity-60">{i + 1}</span> {VERDICT_LABEL[v]}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-fg-muted">
            Partly right: the number is in the manual but the kind or scope is off. Wrong: the manual says a different number, or it is not this requirement.
          </p>
        </fieldset>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-foreground">What the manual actually says{verdict && verdict !== "correct" ? "" : " (if different)"}</span>
            <input value={actual} onChange={(e) => setActual(e.target.value)} maxLength={2000} className="h-10 w-full rounded-md border border-edge-strong bg-background px-3 text-foreground" />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-foreground">Notes</span>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} rows={2} className="w-full rounded-md border border-edge-strong bg-background px-3 py-2 text-foreground" />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => void submit(true)} disabled={!verdict || save.kind === "saving"} className="h-10 rounded-md bg-ink px-5 text-sm font-medium text-background disabled:opacity-40">
            {save.kind === "saving" ? "Saving…" : "Save and next"}
          </button>
          <button type="button" onClick={() => onStep(-1)} disabled={index === 0} className="h-10 rounded-md border border-edge-strong px-4 text-sm text-foreground disabled:opacity-40">
            ← Previous
          </button>
          <button type="button" onClick={() => onStep(1)} disabled={index === ITEMS.length - 1} className="h-10 rounded-md border border-edge-strong px-4 text-sm text-foreground disabled:opacity-40">
            Skip →
          </button>
          <span className="text-sm" aria-live="polite">
            {save.kind === "saved" ? (
              <span className="text-fg-muted">
                Saved {new Date(save.at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} · {formatMinutes(savedSeconds)} on this item
              </span>
            ) : save.kind === "error" ? (
              <span className="font-medium text-rose-600 dark:text-rose-400">{save.message}. Your answer is still here; press Save again.</span>
            ) : null}
          </span>
        </div>
      </div>
    </section>
  );
}
