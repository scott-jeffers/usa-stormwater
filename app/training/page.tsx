import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/site";
import { SearchMeta } from "@/components/SiteSearch";
import { STATE_CODE_TO_NAME } from "@/lib/usStates";
import { DETAIL_TYPE_LABEL } from "@/lib/details";
import { loadTracker } from "@/lib/regulatory";
import { STATUS_LABEL, STATUS_ORDER, loadTrainingMaterials, loadTrainingRequirements, type TrainingStatus } from "@/lib/training";

export const metadata: Metadata = pageMeta(
  "/training/",
  "Training and certification",
  "Which stormwater credential each state requires to inspect a construction site, write a SWPPP or supervise erosion control, quoted from the permit, plus free federal and regional training materials."
);

/** Materials are listed as links for now; the level says what reuse the terms allow. */
const MATERIAL_LICENSE: Record<number, string> = {
  1: "public domain or permission recorded, free to reuse",
  2: "public agency material, no stated restriction",
  3: "link to the owner only",
};

const STATUS_CLASS: Record<TrainingStatus, string> = {
  state_credential: "status-strong",
  credential_options: "status-good",
  training_required: "status-regional",
  voluntary: "status-neutral",
  no_credential: "status-neutral",
  not_checked: "status-open",
};

function StatusChip({ status }: { status: TrainingStatus }) {
  return <span className={`inline-block max-w-full rounded-full px-2 py-0.5 text-xs font-medium leading-snug ${STATUS_CLASS[status]}`}>{STATUS_LABEL[status]}</span>;
}

export default function TrainingPage() {
  const req = loadTrainingRequirements();
  const mat = loadTrainingMaterials();
  const programs = new Map(req.programs.map((p) => [p.id, p]));
  const tracked = new Map(loadTracker().items.map((i) => [i.id, i.title]));
  const counts = STATUS_ORDER.map((s) => [s, req.states.filter((x) => x.status === s).length] as const);
  const checked = req.states.filter((s) => s.status !== "not_checked");
  const name = (code: string) => STATE_CODE_TO_NAME[code] ?? code;
  const states = [...req.states].sort((a, b) => name(a.state).localeCompare(name(b.state)));
  const construction = req.programs.filter((p) => p.phase !== "post_construction");
  const national = construction.filter((p) => p.scope === "national");
  const statePrograms = construction.filter((p) => p.scope !== "national");
  const postPrograms = req.programs.filter((p) => p.phase === "post_construction");
  const local = [...(req.local ?? [])].sort((a, b) => name(a.state).localeCompare(name(b.state)) || a.jurisdiction.localeCompare(b.jurisdiction));
  const localByState = new Map<string, typeof local>();
  for (const l of local) localByState.set(l.state, [...(localByState.get(l.state) ?? []), l]);
  const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const noneList = (req.post_construction_no_credential ?? []).filter((x) => x.basis !== "individual_permits");
  const cityByCity = (req.post_construction_no_credential ?? []).filter((x) => x.basis === "individual_permits");
  const postChecked = new Set([...states.filter((s) => s.roles.some((r) => r.role === "post_construction_inspector")).map((s) => s.state), ...(req.post_construction_no_credential ?? []).map((x) => x.state)]);
  const postUnchecked = states.map((s) => s.state).filter((c) => !postChecked.has(c));
  const postRules = states.flatMap((s) => s.roles.filter((r) => r.role === "post_construction_inspector").map((r) => ({ state: s.state, r })));
  return (
    <main className="w-data mx-auto space-y-10">
      <SearchMeta type="Resource" />
      <header className="w-read space-y-3">
        <h1 className="text-4xl sm:text-5xl lg:text-[3.25rem]">Training and certification</h1>
        <p className="text-fg-secondary">
          Who needs a credential to inspect a construction site, write a SWPPP or act as the responsible person on site, state by state. Each answer quotes the state&rsquo;s
          construction general permit or statute and links to it.{" "}
          {checked.length === req.states.length ? "All 50 states and DC are checked." : `${checked.length} of ${req.states.length} (the 50 states and DC) are checked so far.`}
        </p>
        <p className="draft-note">
          Version 0. The status for each state covers the construction phase; requirements for inspecting finished practices are in their own section below. A permit can change at reissuance, so open the
          source before relying on an answer; permits being reissued now, including EPA&rsquo;s 2027 CGP, are tracked on{" "}
          <Link href="/changes/" className="text-water-link underline">What&rsquo;s changing</Link>. Local programs and state DOT projects often add their own requirements; a first set of <a href="#local" className="text-water-link underline">local requirements</a> is listed below.
        </p>
      </header>

      <section aria-labelledby="by-state" className="space-y-4">
        <h2 id="by-state" className="text-xl font-semibold text-ink">State by state</h2>
        <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-fg-secondary">
          {counts.filter(([, n]) => n > 0).map(([s, n]) => (
            <li key={s} className="flex items-center gap-2" title={req.statuses[s]}><StatusChip status={s} /> {n}</li>
          ))}
        </ul>
        <ul className="border-t border-edge-strong text-sm">
              {states.map((s) => (
                <li key={s.state} id={s.state.toLowerCase()} className="grid scroll-mt-24 gap-x-4 gap-y-1 border-b border-edge py-3 md:grid-cols-[13rem_minmax(0,1fr)]">
                  <h3 className="flex flex-wrap items-center gap-2 font-medium text-ink md:block md:space-y-1">
                    <span className="md:block">{name(s.state)}</span> <StatusChip status={s.status} />
                  </h3>
                  <div className="min-w-0 space-y-2">
                    {s.headline ? <p className="text-ink">{s.headline}</p> : <p className="text-fg-muted">Not yet checked. Source: <a href={s.permit.url} className="text-water-link underline">{s.permit.name}</a>.</p>}
                    {(s.depends_on ?? []).filter((t) => tracked.has(t)).map((t) => (
                      <p key={t} className="text-xs text-fg-muted">
                        Depends on a permit being reissued:{" "}
                        <Link href={`/changes/#${t}`} className="text-water-link underline">{tracked.get(t)}</Link>
                      </p>
                    ))}
                    {s.roles.length > 0 && (
                      <details className="group">
                        <summary className="cursor-pointer text-water-link">Quotes and credentials</summary>
                        <div className="mt-2 space-y-3">
                          {s.roles.map((r, i) => (
                            <div key={i} className="space-y-1 border-l-2 border-edge pl-3">
                              <p className="text-xs font-medium text-fg-muted">{req.roles[r.role] ?? r.role}{r.applies_to ? ` · ${r.applies_to}` : ""}</p>
                              <p>{r.rule}</p>
                              <blockquote className="text-fg-secondary">&ldquo;{r.quote}&rdquo;</blockquote>
                              <p className="text-xs text-fg-muted">
                                <a href={r.source.url} className="text-water-link underline">{r.source.label}</a>
                                {r.quote_check === "reader" ? " · quote read through a web reader; exact check pending" : ""}
                              </p>
                              {r.programs.length > 0 && (
                                <p className="text-xs">
                                  Credentials:{" "}
                                  {r.programs.map((id, j) => {
                                    const p = programs.get(id);
                                    return (
                                      <span key={id}>
                                        {j > 0 ? ", " : ""}
                                        {p ? <a href={p.url} className="text-water-link underline">{p.name}</a> : id}
                                      </span>
                                    );
                                  })}
                                </p>
                              )}
                            </div>
                          ))}
                          {s.notes ? <p className="text-xs text-fg-muted">{s.notes}</p> : null}
                          {(localByState.get(s.state) ?? []).length > 0 && (
                            <p className="text-xs text-fg-muted">
                              Local requirements: {(localByState.get(s.state) ?? []).map((l, j) => <span key={l.jurisdiction}>{j ? ", " : ""}<a href={`#local-${l.state.toLowerCase()}-${slug(l.jurisdiction)}`} className="text-water-link underline">{l.jurisdiction}</a></span>)}
                            </p>
                          )}
                          <p className="text-xs text-fg-muted">Permit: <a href={s.permit.url} className="text-water-link underline">{s.permit.name}</a>. Checked {s.checked}.</p>
                        </div>
                      </details>
                    )}
                    {s.roles.length === 0 && s.notes ? <p className="text-xs text-fg-muted">{s.notes}</p> : null}
                  </div>
                </li>
              ))}
        </ul>
      </section>

      <section aria-labelledby="credentials" className="w-read space-y-4">
        <h2 id="credentials" className="text-xl font-semibold text-ink">Credentials named in the permits</h2>
        <h3 className="font-semibold text-ink">National</h3>
        <ul className="space-y-1 text-sm">
          {national.map((p) => (
            <li key={p.id}>
              <a href={p.url} className="text-water-link underline">{p.name}</a> <span className="text-fg-muted">({p.provider}{p.free ? ", free" : ""})</span>
              {p.notes ? <span className="text-fg-secondary"> {p.notes}</span> : null}
            </li>
          ))}
        </ul>
        <h3 className="font-semibold text-ink">State</h3>
        <ul className="space-y-1 text-sm">
          {statePrograms.map((p) => (
            <li key={p.id}>
              <span className="text-fg-muted">{p.scope}</span> <a href={p.url} className="text-water-link underline">{p.name}</a> <span className="text-fg-muted">({p.provider})</span>
              {p.notes ? <span className="text-fg-secondary"> {p.notes}</span> : null}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="post" className="w-read space-y-4">
        <h2 id="post" className="text-xl font-semibold text-ink">After construction: inspecting and maintaining practices</h2>
        <p className="text-sm text-fg-secondary">
          Most states leave long-term inspection of ponds, bioretention and other permanent practices to the owner and the local program, and name no credential. These are the
          statewide rules found so far that set a qualification, and the credentials offered for this work. Many cities and counties set their own requirements.
        </p>
        <ul className="divide-y divide-edge border-y border-edge text-sm">
          {postRules.map(({ state, r }) => (
            <li key={state} className="space-y-1 py-3">
              <p className="font-medium text-ink">{name(state)}{r.applies_to ? <span className="font-normal text-fg-muted"> · {r.applies_to}</span> : null}</p>
              <p>{r.rule}</p>
              <blockquote className="text-fg-secondary">&ldquo;{r.quote}&rdquo;</blockquote>
              <p className="text-xs text-fg-muted"><a href={r.source.url} className="text-water-link underline">{r.source.label}</a></p>
            </li>
          ))}
        </ul>
        {noneList.length ? (
          <p className="text-sm text-fg-secondary">
            Checked and found no statewide credential for these inspections:{" "}
            {noneList.map((x, i) => (
              <span key={x.state}>{i ? ", " : ""}<a href={x.source.url} className="text-water-link underline" title={x.note}>{name(x.state)}</a></span>
            ))}
            .{postUnchecked.length ? <> Not yet checked: {postUnchecked.map(name).join(", ")}.</> : null}
          </p>
        ) : null}
        {cityByCity.length ? (
          <p className="text-sm text-fg-secondary">
            No statewide MS4 general permit, so each city sets its own:{" "}
            {cityByCity.map((x, i) => (
              <span key={x.state}>{i ? ", " : ""}<a href={x.source.url} className="text-water-link underline" title={x.note}>{name(x.state)}</a></span>
            ))}
            .
          </p>
        ) : null}
        {local.length ? (
          <div className="space-y-3">
            <h3 id="local" className="font-semibold text-ink">Local requirements</h3>
            <p className="text-sm text-fg-secondary">
              Where the state is silent, cities, counties and utilities often decide who may inspect a permanent practice. This is a first set drawn from large programs, not a
              complete list; {local.length} of the {local.length + (req.local_checked_none?.length ?? 0)} programs checked so far set a qualification.
            </p>
            <ul className="divide-y divide-edge border-y border-edge text-sm">
              {local.map((l) => (
                <li key={`${l.state}-${l.jurisdiction}`} id={`local-${l.state.toLowerCase()}-${slug(l.jurisdiction)}`} className="scroll-mt-24 space-y-1 py-3">
                  <p className="font-medium text-ink">{l.jurisdiction}, {name(l.state)}</p>
                  <p>{l.rule}</p>
                  <blockquote className="text-fg-secondary">&ldquo;{l.quote}&rdquo;</blockquote>
                  <p className="text-xs text-fg-muted">
                    <a href={l.source.url} className="text-water-link underline">{l.source.label}</a>
                    {l.programs.length > 0 && <> · Credential: {l.programs.map((id, j) => { const p = programs.get(id); return <span key={id}>{j ? ", " : ""}{p ? <a href={p.url} className="text-water-link underline">{p.name}</a> : id}</span>; })}</>}
                  </p>
                </li>
              ))}
            </ul>
            {req.local_checked_none?.length ? (
              <p className="text-xs text-fg-muted">Checked and found no named qualification: {req.local_checked_none.map((x) => `${x.jurisdiction}, ${x.state}`).join("; ")}.</p>
            ) : null}
          </div>
        ) : null}
        <h3 className="font-semibold text-ink">Credentials for post-construction inspection and maintenance</h3>
        <ul className="space-y-1 text-sm">
          {postPrograms.map((p) => (
            <li key={p.id}>
              <span className="text-fg-muted">{p.scope === "national" ? "National" : p.scope}</span> <a href={p.url} className="text-water-link underline">{p.name}</a> <span className="text-fg-muted">({p.provider})</span>
              {p.notes ? <span className="text-fg-secondary"> {p.notes}</span> : null}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="materials" className="w-read space-y-4">
        <h2 id="materials" className="text-xl font-semibold text-ink">Free training materials</h2>
        <p className="text-sm text-fg-secondary">
          A short, chosen list rather than a catalog: free federal courses and fact sheets, and the best regional material for people who inspect and maintain stormwater practices.
          Licenses use the same levels as the <Link href="/details/" className="text-water-link underline">design library</Link>.
        </p>
        <ul className="divide-y divide-edge border-y border-edge">
          {mat.materials.map((m) => (
            <li key={m.id} className="space-y-1 py-3">
              <a href={m.url} className="font-medium text-water-link underline">{m.title}</a>
              <p className="text-sm text-fg-secondary">{m.summary}</p>
              <p className="text-xs text-fg-muted">
                {m.publisher}{m.state ? ` (${m.state})` : ""} · {mat.kinds[m.kind] ?? m.kind} · For {m.audience.map((a) => (mat.audiences[a] ?? a).toLowerCase()).join(", ")} · Level {m.license_level}: {MATERIAL_LICENSE[m.license_level]}
                {m.practices.length ? <> · {m.practices.map((p, i) => <span key={p}>{i ? ", " : ""}<Link href={`/details/?type=${p}`} className="text-water-link underline">{DETAIL_TYPE_LABEL[p] ?? p}</Link></span>)}</> : null}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="method" className="w-read space-y-2 border-t border-edge pt-6 text-sm text-fg-secondary">
        <h2 id="method" className="text-base font-semibold text-ink">How this is checked and kept current</h2>
        <p>
          Each state is read from its construction general permit or statute, and the deciding sentence is quoted. A few agency sites refuse automated requests; quotes from those
          were read through a web reader and are marked until an exact check confirms them. Once a month a script re-reads every source, confirms each quote is still there and lists
          pages that changed or broke, so a reissued permit is caught. Download the data as{" "}
          <a href="/data/training/requirements.json" className="text-water-link underline">requirements.json</a> and{" "}
          <a href="/data/training/materials.json" className="text-water-link underline">materials.json</a>.
        </p>
      </section>
    </main>
  );
}
