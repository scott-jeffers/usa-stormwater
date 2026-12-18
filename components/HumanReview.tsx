"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { BlindReview } from "@/components/BlindReview";
import { FullReview } from "@/components/FullReview";
import { FULL } from "@/lib/review/full";
import { answersCsv, reviewerName, SAMPLE, SAMPLE2, VERDICT_LABEL, VERDICTS, type Answer, type SampleItem, type Verdict } from "@/lib/review/core";

const STORAGE_KEY = "atlas-review-key";

const QUALIFIER: Record<string, string> = { max: "maximum", min: "minimum", design: "design value", typical: "typical", range: "range", average: "average" };

const DOT: Record<Verdict, string> = {
  correct: "bg-emerald-500 text-white",
  partly: "bg-amber-400 text-black",
  wrong: "bg-rose-500 text-white",
  not_found: "bg-slate-500 text-white",
};

type SaveState = { kind: "idle" } | { kind: "saving" } | { kind: "saved"; at: string } | { kind: "error"; message: string };
type Status = "idle" | "loading" | "denied" | "ready" | "offline";
type Reviewer = { id: string; name: string };
type Loaded = { status: Status; answers?: Answer[]; you?: Reviewer };

const REFRESH_MS = 45_000;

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

async function fetchAnswers(key: string): Promise<Loaded> {
  try {
    const res = await fetch("/api/review", { headers: { "X-Review-Key": key }, cache: "no-store" });
    if (res.status === 401) return { status: "denied" };
    if (!res.ok) return { status: "offline" };
    const data = (await res.json()) as { answers: Answer[]; you: Reviewer };
    return { status: "ready", answers: data.answers, you: data.you };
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
  const [all, setAll] = useState<Answer[]>([]);
  const [you, setYou] = useState<Reviewer>({ id: "", name: "" });
  const [index, setIndex] = useState(0);
  // ?blind opens the blind inter-rater check; ?second the second 100-value check; ?full the full-Atlas check.
  const [tab, setTab] = useState<"sample" | "second" | "blind" | "full">(() => {
    if (typeof window === "undefined") return "sample";
    const q = new URLSearchParams(window.location.search);
    return q.has("full") ? "full" : q.has("blind") ? "blind" : q.has("second") ? "second" : "sample";
  });
  const SET = tab === "second" ? SAMPLE2 : SAMPLE;
  const ITEMS: SampleItem[] = SET.items;
  const tried = useRef("");
  // The review store can take a few seconds to wake up; after 3 s say so and offer the key form.
  const [slow, setSlow] = useState(false);

  // Your own answers, and everyone else's, by item.
  const answers = useMemo(() => new Map(all.filter((a) => a.reviewer === you.id).map((a) => [a.id, a])), [all, you.id]);
  const others = useMemo(() => {
    const m = new Map<string, Answer[]>();
    for (const a of all) if (a.reviewer !== you.id) m.set(a.id, [...(m.get(a.id) ?? []), a]);
    return m;
  }, [all, you.id]);
  const isDone = useCallback((id: string, mine = answers) => mine.has(id) || others.has(id), [answers, others]);

  const apply = useCallback((k: string, result: Loaded) => {
    setStatus(result.status);
    if (result.status === "denied") storeKey("");
    if (result.status !== "ready" || !result.answers || !result.you) return;
    const me = result.you;
    setAll(result.answers);
    setYou(me);
    const done = new Set(result.answers.map((a) => a.id));
    const firstOpen = ITEMS.findIndex((i) => !done.has(i.id));
    setIndex(firstOpen === -1 ? 0 : firstOpen);
    storeKey(k);
    setKey(k);
  }, [ITEMS]);

  // Pick up the other reviewer's work every so often, so you skip what they have done.
  const refresh = useCallback(async () => {
    if (!key) return;
    const r = await fetchAnswers(key);
    if (r.status === "ready" && r.answers) setAll(r.answers);
  }, [key]);

  useEffect(() => {
    if (status !== "ready") return;
    const t = window.setInterval(() => void refresh(), REFRESH_MS);
    return () => window.clearInterval(t);
  }, [status, refresh]);

  // Open with the key from the link or this browser, once. The address bar is
  // cleaned so the key is not shared by accident when the URL is copied.
  useEffect(() => {
    if (!startKey || tried.current === startKey) return;
    tried.current = startKey;
    storeKey(startKey);
    if (window.location.hash) history.replaceState(null, "", window.location.pathname + window.location.search);
    void fetchAnswers(startKey).then((r) => apply(startKey, r));
  }, [startKey, apply]);

  useEffect(() => {
    if (status === "ready") return;
    const busy = status === "loading" || (status === "idle" && startKey !== "");
    if (!busy) return;
    const t = window.setTimeout(() => setSlow(true), 3000);
    return () => window.clearTimeout(t);
  }, [status, startKey]);

  const openWith = (k: string) => {
    setStatus("loading");
    void fetchAnswers(k).then((r) => apply(k, r));
  };

  const onSaved = (answer: Answer, advance: boolean) => {
    setAll((prev) => [...prev.filter((a) => !(a.id === answer.id && a.reviewer === answer.reviewer)), answer]);
    void refresh();
    if (!advance) return;
    const mine = new Map(answers).set(answer.id, answer);
    const after = ITEMS.findIndex((i, j) => j > index && !isDone(i.id, mine));
    const target = after !== -1 ? after : ITEMS.findIndex((i) => !isDone(i.id, mine));
    if (target !== -1) setIndex(target);
  };

  // ← → step through items when not typing.
  useEffect(() => {
    if (status !== "ready" || tab === "blind" || tab === "full") return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === "TEXTAREA" || t.tagName === "INPUT" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight") setIndex((i) => Math.min(i + 1, ITEMS.length - 1));
      else if (e.key === "ArrowLeft") setIndex((i) => Math.max(i - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [status, tab, ITEMS]);

  // One verdict per item for the tallies: yours where you gave one, else the other reviewer's.
  const verdictFor = useCallback((id: string) => answers.get(id) ?? others.get(id)?.[0], [answers, others]);

  const tally = useMemo(() => {
    const t: Record<Verdict, number> = { correct: 0, partly: 0, wrong: 0, not_found: 0 };
    for (const i of ITEMS) {
      const a = verdictFor(i.id);
      if (a) t[a.verdict]++;
    }
    let seconds = 0;
    for (const a of answers.values()) seconds += a.seconds;
    const byReviewer = new Map<string, number>();
    for (const a of all) byReviewer.set(a.reviewer, (byReviewer.get(a.reviewer) ?? 0) + 1);
    return { ...t, seconds, byReviewer };
  }, [answers, all, verdictFor, ITEMS]);

  const byParam = useMemo(() => {
    const rows = new Map<string, { n: number } & Record<Verdict, number>>();
    for (const i of ITEMS) {
      const r = rows.get(i.param) ?? { n: 0, correct: 0, partly: 0, wrong: 0, not_found: 0 };
      r.n++;
      const a = verdictFor(i.id);
      if (a) r[a.verdict]++;
      rows.set(i.param, r);
    }
    return [...rows.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [verdictFor, ITEMS]);

  const download = () => {
    const blob = new Blob([answersCsv(all, undefined, ITEMS)], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `human-review-${tab === "second" ? "second-" : ""}${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (status !== "ready") {
    const busy = status === "loading" || (status === "idle" && startKey !== "");
    const showForm = !busy || slow;
    return (
      <div className="mx-auto max-w-md space-y-4 rounded-lg border border-edge bg-surface p-6">
        <h1 className="text-xl font-semibold text-ink">Human review</h1>
        {busy && (
          <p className="text-sm text-fg-secondary" role="status">
            {slow ? "Still connecting to the review store. It can take a little while the first time." : "Loading your review…"}
          </p>
        )}
        {!showForm ? null : status === "offline" ? (
          <>
            <p className="text-sm text-fg-secondary">Could not reach the review store. Check your connection and try again.</p>
            <button type="button" onClick={() => openWith(keyInput.trim() || readStoredKey())} className="h-10 rounded-[10px] bg-ink px-4 text-sm font-medium text-background">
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
              {status === "denied" ? "That key did not work. " : ""}{busy ? "If it doesn't open, paste your review key here." : "This page is private. Open it from your review link, or paste the review key."}
            </p>
            <input
              type="password"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="Review key"
              aria-label="Review key"
              className="h-10 w-full rounded-[10px] border border-edge-strong bg-background px-3 text-sm text-foreground"
            />
            <button type="submit" className="h-10 rounded-[10px] bg-ink px-4 text-sm font-medium text-background">
              Open review
            </button>
          </form>
        )}
      </div>
    );
  }

  const tabs = (
    <nav className="flex gap-2 border-b border-edge" aria-label="Review sets">
      {(
        [
          ["sample", `100-value check`],
          ["blind", `Blind check (20)`],
          ["second", `Second check (100)`],
          ["full", `Full Atlas check (${FULL.items.length})`],
        ] as const
      ).map(([t, label]) => (
        <button
          key={t}
          type="button"
          onClick={() => {
            setTab(t);
            const items = t === "second" ? SAMPLE2.items : SAMPLE.items;
            const firstOpen = items.findIndex((i) => !isDone(i.id));
            setIndex(firstOpen === -1 ? 0 : firstOpen);
            history.replaceState(null, "", window.location.pathname + (t === "sample" ? "" : `?${t}`));
          }}
          aria-current={tab === t ? "page" : undefined}
          className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${tab === t ? "border-water text-ink" : "border-transparent text-fg-muted hover:text-foreground"}`}
        >
          {label}
        </button>
      ))}
    </nav>
  );

  if (tab === "full") {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl font-semibold text-ink">Full Atlas check</h1>
          <p className="text-sm text-fg-secondary">
            Signed in as <span className="font-semibold text-foreground">{you.name}</span>
          </p>
        </div>
        {tabs}
        <FullReview reviewKey={key} />
      </div>
    );
  }

  if (tab === "blind") {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl font-semibold text-ink">Blind check</h1>
          <p className="text-sm text-fg-secondary">
            Signed in as <span className="font-semibold text-foreground">{you.name}</span>
          </p>
        </div>
        {tabs}
        <BlindReview reviewKey={key} />
      </div>
    );
  }

  const item = ITEMS[index]!;
  const done = ITEMS.filter((i) => isDone(i.id)).length;
  const otherIds = [...tally.byReviewer.keys()].filter((r) => r !== you.id);
  const split = [`you ${answers.size}`, ...otherIds.map((r) => `${reviewerName(r)} ${tally.byReviewer.get(r)}`)].join(", ");

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl font-semibold text-ink">{tab === "second" ? "Second human check" : "Human review"}</h1>
          <p className="text-sm text-fg-secondary">
            Signed in as <span className="font-semibold text-foreground">{you.name}</span> · <span className="font-semibold text-foreground">{done}</span> of {ITEMS.length} done
            {otherIds.length ? ` (${split})` : ""} · your time {formatMinutes(tally.seconds)}
          </p>
        </div>
        {tabs}
        <div className="h-2 overflow-hidden rounded-full bg-surface-muted" role="progressbar" aria-label="Review progress" aria-valuemin={0} aria-valuemax={ITEMS.length} aria-valuenow={done}>
          <div className="h-full bg-water transition-all" style={{ width: `${(done / ITEMS.length) * 100}%` }} />
        </div>
        <p className="text-sm text-fg-muted">
          Check each value against the manual: the number and unit, the kind (minimum, maximum or design value) and that it is the requirement named. Answers save as you go, and values another reviewer has done are skipped. Keys: 1–4 pick a verdict, Enter saves and moves on, ← → step through.
        </p>
      </header>

      <ItemCard key={item.id} item={item} index={index} total={ITEMS.length} answer={answers.get(item.id)} others={others.get(item.id) ?? []} reviewKey={key} onSaved={onSaved} onStep={(d) => setIndex((i) => Math.min(Math.max(i + d, 0), ITEMS.length - 1))} />

      <section className="space-y-3" aria-label="All items">
        <h2 className="text-lg font-semibold text-ink">All items</h2>
        <div className="grid grid-cols-10 gap-1.5 sm:grid-cols-20">
          {ITEMS.map((i, j) => {
            const mine = answers.get(i.id);
            const a = mine ?? others.get(i.id)?.[0];
            const who = a ? (mine ? "you" : reviewerName(a.reviewer)) : "";
            return (
              <button
                key={i.id}
                type="button"
                onClick={() => setIndex(j)}
                title={`${i.id} · ${i.param} · ${i.jurisdiction}${a ? ` · ${VERDICT_LABEL[a.verdict]} (${who})` : ""}`}
                aria-label={`${i.id}${a ? `, ${VERDICT_LABEL[a.verdict]} by ${who}` : ", not done"}`}
                aria-current={j === index ? "true" : undefined}
                className={`h-8 rounded text-[11px] font-medium ${a ? `${DOT[a.verdict]}${mine ? "" : " opacity-45"}` : "border border-edge-strong bg-background text-fg-muted"} ${j === index ? "ring-2 ring-water ring-offset-1 ring-offset-background" : ""}`}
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
          {otherIds.length ? <span className="text-fg-muted">Faded squares were done by {otherIds.map((r) => reviewerName(r)).join(" and ")}.</span> : null}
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
          {tab === "second"
            ? `Sample: ${ITEMS.length} of the ${SAMPLE2.analyzed} values analyzed in dataset ${SAMPLE2.dataset}, after the December 2026 full review, drawn at random in proportion to each parameter (seed ${SAMPLE2.seed}). Values you already checked in the first or blind check are left out. Same steps as the first check.`
            : `Sample: ${ITEMS.length} of the 436 values analyzed in the paper, drawn at random in proportion to each parameter (dataset ${SAMPLE.dataset}, seed ${SAMPLE.seed}).`}{" "}
          The AI&rsquo;s own verdicts are not shown, so they cannot influence yours.
        </p>
      </section>
    </div>
  );
}

/** One sample item. Keyed by id, so its draft and timer start fresh for each item. */
function ItemCard({
  item,
  index,
  total,
  answer,
  others,
  reviewKey,
  onSaved,
  onStep,
}: {
  item: SampleItem;
  index: number;
  total: number;
  answer: Answer | undefined;
  others: Answer[];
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
          {index + 1} / {total}
        </p>
      </div>
      <div className="space-y-4 px-5 py-5">
        {others.length ? (
          <p className="rounded-[10px] bg-surface-muted px-3 py-2 text-sm text-fg-secondary">
            Already reviewed by {others.map((o) => `${reviewerName(o.reviewer)} (${VERDICT_LABEL[o.verdict]})`).join(", ")}. You can add your own verdict too; both are kept.
          </p>
        ) : null}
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
          <a href={item.pdf_url} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center rounded-[10px] border border-edge-strong px-3 font-medium text-water-link hover:bg-surface-muted">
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
                  className={`h-11 rounded-[10px] border text-sm font-medium transition-colors ${on ? `${DOT[v]} border-transparent` : "border-edge-strong bg-background text-foreground hover:bg-surface-muted"}`}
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
            <input value={actual} onChange={(e) => setActual(e.target.value)} maxLength={2000} className="h-10 w-full rounded-[10px] border border-edge-strong bg-background px-3 text-foreground" />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-foreground">Notes</span>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} rows={2} className="w-full rounded-[10px] border border-edge-strong bg-background px-3 py-2 text-foreground" />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => void submit(true)} disabled={!verdict || save.kind === "saving"} className="h-10 rounded-[10px] bg-ink px-5 text-sm font-medium text-background disabled:opacity-40">
            {save.kind === "saving" ? "Saving…" : "Save and next"}
          </button>
          <button type="button" onClick={() => onStep(-1)} disabled={index === 0} className="h-10 rounded-[10px] border border-edge-strong px-4 text-sm text-foreground disabled:opacity-40">
            ← Previous
          </button>
          <button type="button" onClick={() => onStep(1)} disabled={index === total - 1} className="h-10 rounded-[10px] border border-edge-strong px-4 text-sm text-foreground disabled:opacity-40">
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
