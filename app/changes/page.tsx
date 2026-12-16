import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/site";
import { SearchMeta } from "@/components/SiteSearch";
import { STATE_CODE_TO_NAME } from "@/lib/usStates";
import { loadTrainingRequirements } from "@/lib/training";
import { TRACKER_STATUS_LABEL, allDependents, loadTracker, type TrackerItem, type TrackerStatus } from "@/lib/regulatory";

export const metadata: Metadata = pageMeta(
  "/changes/",
  "What's changing",
  "Permits the Stormwater Atlas cites that are being reissued: EPA's 2027 Construction General Permit and state construction permits, with key dates, what is expected to change and which Atlas records depend on each."
);

const REPO = "https://github.com/scott-jeffers/usa-stormwater";
const WATCH_ISSUES = `${REPO}/issues?q=label%3Aregulatory-watch`;
const REPORT_CHANGE = `${REPO}/issues/new?template=permit-change.yml`;
const REPORT_ERROR = `${REPO}/issues/new?template=data-error.yml`;

const STATUS_CLASS: Record<TrackerStatus, string> = {
  proposed: "status-regional",
  draft: "status-regional",
  expiring: "status-strong",
  continued: "status-neutral",
  final: "status-good",
  watch: "status-neutral",
};

function Chip({ status }: { status: TrackerStatus }) {
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium leading-snug ${STATUS_CLASS[status]}`}>{TRACKER_STATUS_LABEL[status]}</span>;
}

const fmt = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

export default function ChangesPage() {
  const tracker = loadTracker();
  const deps = allDependents();
  const req = loadTrainingRequirements();
  const permitOf = (code: string) => req.states.find((s) => s.state === code)?.permit;
  const stateName = (code: string) => STATE_CODE_TO_NAME[code] ?? code;
  const federal = tracker.items.filter((i) => !i.state);
  const states = tracker.items.filter((i) => i.state).sort((a, b) => stateName(a.state!).localeCompare(stateName(b.state!)));
  const cgp = federal.find((i) => i.id === "epa-cgp-2022");
  const upcoming = tracker.items
    .flatMap((i) => i.dates.filter((d) => d.expected).map((d) => ({ ...d, item: i })))
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <main className="w-read space-y-10">
      <SearchMeta type="Resource" />
      <header className="space-y-3">
        <h1 className="text-4xl sm:text-5xl lg:text-[3.25rem]">What&rsquo;s changing</h1>
        <p className="text-fg-secondary">
          Stormwater permits are reissued every few years, and the Atlas quotes them. This page tracks the permits we cite that are being rewritten right now, what is
          expected to change, and which Atlas records will be rechecked when each one is final.
        </p>
        <p className="draft-note">
          Checked {fmt(tracker.checked)}. An automated check looks at the agency pages below every week and opens a{" "}
          <a href={WATCH_ISSUES} className="text-water-link underline">public GitHub issue</a> when something changes. A person reads the new permit and updates the
          records; nothing here changes automatically. Proposed changes are summaries of drafts and can still change.
        </p>
      </header>

      {upcoming.length > 0 && (
        <section aria-labelledby="dates" className="space-y-3">
          <h2 id="dates" className="text-xl font-semibold text-ink">Coming up</h2>
          <ol className="divide-y divide-edge border-y border-edge text-sm">
            {upcoming.map((d) => (
              <li key={`${d.item.id}-${d.date}`} className="grid gap-x-4 py-2 sm:grid-cols-[10rem_minmax(0,1fr)]">
                <span className="font-medium text-ink">{fmt(d.date)}</span>
                <span className="text-fg-secondary">
                  <a href={`#${d.item.id}`} className="text-water-link underline">{d.item.state ? stateName(d.item.state) : d.item.title}</a>: {d.what}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {cgp && <FederalItem item={cgp} deps={deps.get(cgp.id) ?? []} courseDeps={deps.get("epa-cgp-inspector-course") ?? []} />}

      {federal.filter((i) => i !== cgp).map((i) => (
        <section key={i.id} id={i.id} aria-labelledby={`${i.id}-h`} className="scroll-mt-24 space-y-2">
          <h2 id={`${i.id}-h`} className="flex flex-wrap items-center gap-3 text-lg font-semibold text-ink">
            {i.title} <Chip status={i.status} />
          </h2>
          <p className="text-sm text-fg-secondary">{i.status_text}</p>
          {i.scope && <p className="text-sm text-fg-secondary">{i.scope}</p>}
          {(deps.get(i.id) ?? []).some((d) => d.kind === "state") && (
            <p className="text-sm text-fg-secondary">
              Atlas records:{" "}
              {(deps.get(i.id) ?? []).filter((d) => d.kind === "state").map((d, j) => <span key={d.id}>{j ? ", " : ""}<Link href={d.href} className="text-water-link underline">{stateName(d.id)}</Link></span>)}.
            </p>
          )}
          {i.current && <p className="text-xs text-fg-muted"><a href={i.current.url} className="text-water-link underline">{i.current.name}</a></p>}
        </section>
      ))}

      <section aria-labelledby="states" className="space-y-4">
        <h2 id="states" className="text-xl font-semibold text-ink">State permits being reissued</h2>
        <p className="text-sm text-fg-secondary">
          State construction permits the Atlas cites on <Link href="/training/" className="text-water-link underline">Training and certification</Link> that are in draft,
          about to expire, or expired and kept in force until the state reissues them.
        </p>
        <ul className="border-t border-edge-strong text-sm">
          {states.map((i) => {
            const permit = permitOf(i.state!);
            return (
              <li key={i.id} id={i.id} className="grid scroll-mt-24 gap-x-4 gap-y-1 border-b border-edge py-3 md:grid-cols-[11rem_minmax(0,1fr)]">
                <h3 className="flex flex-wrap items-center gap-2 font-medium text-ink md:block md:space-y-1">
                  <span className="md:block">{stateName(i.state!)}</span> <Chip status={i.status} />
                </h3>
                <div className="min-w-0 space-y-1">
                  <p className="text-ink">{i.title}</p>
                  <p className="text-fg-secondary">{i.status_text}</p>
                  {i.changes.length > 0 && <p className="text-fg-secondary">Expected change: {i.changes.join(" ")}</p>}
                  <p className="text-xs text-fg-muted">
                    {i.authority}
                    {permit ? (
                      <>
                        {" · "}
                        <a href={permit.url} className="text-water-link underline">Permit page</a>
                      </>
                    ) : null}
                    {" · "}
                    <Link href={`/training/#${i.state!.toLowerCase()}`} className="text-water-link underline">Atlas record</Link>
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="help" className="space-y-3">
        <h2 id="help" className="text-xl font-semibold text-ink">Help keep this current</h2>
        <p className="text-fg-secondary">
          The Atlas is open source and open data. If you work with one of these permits, you will often hear about a change before any automated check does.
        </p>
        <ul className="list-disc space-y-1 pl-5 text-fg-secondary">
          <li>
            <a href={REPORT_CHANGE} className="text-water-link underline">Tell us about a permit change</a>: a new final permit, a draft, a hearing or a date we have wrong.
          </li>
          <li>
            <a href={REPORT_ERROR} className="text-water-link underline">Report a data error</a> on any record, or use the <strong>Report an error</strong> link on its page.
          </li>
          <li>
            Open a pull request on <a href={REPO} className="text-water-link underline">GitHub</a>. Permit status lives in{" "}
            <a href={`${REPO}/blob/main/data/regulatory/tracker.json`} className="text-water-link underline">data/regulatory/tracker.json</a>, and records that depend on a
            permit carry its id in <code>depends_on</code>.
          </li>
          <li>
            Follow the <a href={WATCH_ISSUES} className="text-water-link underline">weekly watch log</a> to see what the automated check has found.
          </li>
        </ul>
        <p className="text-sm text-fg-muted">
          Other questions: see <Link href="/about/" className="text-water-link underline">About</Link> for how to reach us.
        </p>
      </section>
    </main>
  );
}

function FederalItem({ item, deps, courseDeps }: { item: TrackerItem; deps: { kind: string; id: string; label: string; href: string }[]; courseDeps: { kind: string; id: string; label: string; href: string }[] }) {
  const stateName = (code: string) => STATE_CODE_TO_NAME[code] ?? code;
  const depStates = deps.filter((d) => d.kind === "state");
  const depOther = deps.filter((d) => d.kind !== "state");
  const courseStates = courseDeps.filter((d) => d.kind === "state");
  return (
    <section id={item.id} aria-labelledby={`${item.id}-h`} className="scroll-mt-24 space-y-5">
      <div className="space-y-2">
        <h2 id={`${item.id}-h`} className="flex flex-wrap items-center gap-3 text-xl font-semibold text-ink">
          {item.title} <Chip status={item.status} />
        </h2>
        <p className="text-ink">{item.status_text}</p>
        {item.scope && <p className="text-sm text-fg-secondary">Applies to: {item.scope}</p>}
        <p className="text-sm text-fg-muted">
          {item.current && <a href={item.current.url} className="text-water-link underline">{item.current.name}</a>}
          {item.next && (
            <>
              {" · "}
              <a href={item.next.url} className="text-water-link underline">{item.next.name}</a>
            </>
          )}
        </p>
      </div>

      <div className="space-y-2">
        <h3 className="font-semibold text-ink">Timeline</h3>
        <ol className="space-y-1 border-l-2 border-edge pl-4 text-sm">
          {item.dates.map((d) => (
            <li key={d.date}>
              <span className="font-medium text-ink">{fmt(d.date)}</span>
              {d.expected ? <span className="text-fg-muted"> (scheduled)</span> : null}: <span className="text-fg-secondary">{d.what}</span>
              {d.source ? (
                <>
                  {" "}
                  <a href={d.source} className="text-xs text-water-link underline">source</a>
                </>
              ) : null}
            </li>
          ))}
          {item.status !== "final" && <li className="text-fg-muted">Final permit: not yet published.</li>}
        </ol>
      </div>

      {item.changes.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-semibold text-ink">What the proposal would change</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-fg-secondary">
            {item.changes.map((c) => <li key={c}>{c}</li>)}
          </ul>
          {item.changes_source && (
            <p className="text-xs text-fg-muted">
              Summarized from EPA&rsquo;s <a href={item.changes_source} className="text-water-link underline">Federal Register notice</a> (section IV). The final permit may differ.
            </p>
          )}
        </div>
      )}

      <div className="space-y-2">
        <h3 className="font-semibold text-ink">Atlas records that depend on it</h3>
        <p className="text-sm text-fg-secondary">These will be rechecked against the final permit, and updated in one dataset release.</p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-fg-secondary">
          {depStates.length > 0 && (
            <li>
              Construction inspector requirements quoted from the CGP itself:{" "}
              {depStates.map((d, j) => <span key={d.id}>{j ? ", " : ""}<Link href={d.href} className="text-water-link underline">{stateName(d.id)}</Link></span>)}.
            </li>
          )}
          {courseStates.length > 0 && (
            <li>
              State permits that accept EPA&rsquo;s CGP inspector course:{" "}
              {courseStates.map((d, j) => <span key={d.id}>{j ? ", " : ""}<Link href={d.href} className="text-water-link underline">{stateName(d.id)}</Link></span>)}.
            </li>
          )}
          {depOther.map((d) => (
            <li key={d.id}>
              <Link href={d.href} className="text-water-link underline">{d.label}</Link> ({d.kind === "program" ? "credential" : "training material"})
            </li>
          ))}
          {(item.also_affects ?? []).map((a) => (
            <li key={a.href}>
              <Link href={a.href} className="text-water-link underline">{a.label}</Link>: {a.why}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
