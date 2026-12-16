# Stormwater Atlas

**[stormwateratlas.com](https://stormwateratlas.com)** — a zero-cost, one-stop shop for U.S. stormwater design manual requirements. **Cursor agents** extract structured, evidence-cited data from PDF manuals (no Gemini / cloud API key). A statically-exported Next.js dashboard on **Cloudflare Workers** lets you search, filter, and browse everything that's been ingested.

The project is intentionally split into two decoupled halves:

1. **Local prepare + Cursor extract** — download a PDF, extract plain text locally (`unpdf`), then have a Cursor agent write validated JSON into `data/documents/`.
2. **Static web dashboard** (`app/`) — reads every JSON file in `data/documents/` at build time and renders a searchable, filterable, map-based dashboard plus a detail page per manual (`output: 'export'` → Cloudflare Workers static assets).

## Setup

```bash
npm install
npm run export:data   # sync public/data/ after clone or data changes
npm run dev           # Next.js only — does not re-export on every start
```

When documents or national drafts change, either re-run `npm run export:data` or use `npm run dev:sync` (export + dev). Production builds still run `prebuild` → `export:data` automatically.

Open [http://localhost:3000](http://localhost:3000). No API keys required for the site.

Before pushing, `npm run check` runs lint + typecheck + a full static build (the same steps CI runs on Ubuntu).

### Windows, Linux and macOS

The project runs on all three with Node 22 (`.nvmrc`). Every pipeline script uses Node path APIs and CLI flags, so the commands in this README work in any shell; the only differences are setting env vars:

| | PowerShell | bash / zsh |
|---|---|---|
| Set the LLM mode | `$env:PIPELINE_LLM='cursor'` | `export PIPELINE_LLM=cursor` |
| One-off | — | `PIPELINE_LLM=heuristic npm run pipeline:corpus -- <id>` |

`node_modules` is **platform-specific**: several dependencies (esbuild for `tsx`, Next's SWC compiler, Tailwind's oxide engine, lightningcss) ship native binaries for the OS that ran `npm install`. Don't share one `node_modules` between Windows and Linux/WSL or a container — run `npm ci` in each environment (or use a separate clone per OS). If you see *"You installed esbuild for another platform"*, that is the cause.

## Secrets / API keys

- The published site is a **static export** plus one read-only function (`/mcp`). Builds need **no** environment variables beyond the two Cloudflare deploy secrets.
- Keep any local secrets in `.env.local` (gitignored). Never commit `.env` / `.env.local`.
- Do **not** add `GEMINI_API_KEY`, `CURSOR_API_KEY`, or any AI key to the hosting or GitHub Actions settings.
- Never name a secret `NEXT_PUBLIC_*` — that prefix embeds the value in client JavaScript.
- For local Cursor SDK automation, run `npm run pipeline:cursor-login` once (paid Cursor account browser login). No Integrations API key required.

## Operational flow (Cursor agents)

1. Add a job to `data/queue/manifest.json` (PDF URL + landing page + optional city coords), or use an existing pending id.
2. Prepare local text (download + PDF extract, no AI):

   ```bash
   npm run prepare:queue -- portland-or
   # or prepare all pending:
   npm run prepare:queue
   ```

   Writes `samples/queue/<id>.pdf` and `samples/queue/<id>.txt` (gitignored).
3. Ask Cursor to extract: read `samples/queue/<id>.txt` (and `lib/schema.ts`), write `data/documents/<id>.json` with verbatim evidence excerpts. Only report values explicitly in the text; leave missing fields null and list them in `fields_not_found`.
4. Optional validate/save helper if the agent wrote a draft elsewhere:

   ```bash
   npm run save -- path/to/draft.json --slug=portland-or "--url=https://..." "--landing-page=https://..."
   ```
5. For cities, add coords to `lib/cityCoords.generated.ts` so map dots appear.
6. Commit and push `data/documents/` (and queue notes) when ready — GitHub Actions redeploys from `main`.

## Overnight / batch download

```bash
npm run prepare:queue
# same as: npm run overnight
```

This only downloads PDFs and extracts text. Structured extraction is always done by Cursor agents (resume-safe via `data/queue/progress.json`).

## Automated pipeline (set and forget)

After manuals are in the queue (and ideally many atlas JSON files exist), run the resume-safe automation pipeline. It tracks every stage in `data/pipeline/progress.json` and regenerates `data/pipeline/STATUS.md`.

```bash
# one-time: npm run pipeline:cursor-login  (paid Cursor account, browser sign-in)
npm run pipeline:status          # bootstrap + show where you are
npm run pipeline:run             # prepare → corpus → extract → verify → outline → draft
npm run pipeline:corpus -- portland-or   # one manual, corpus only (preferred on Windows)
npx tsx scripts/pipeline/run.ts --stage=corpus --dry-run portland-or
npx tsx scripts/pipeline/run.ts --force portland-or
```

### Practice parameters (overnight enrich)

Leave-running Cursor enrich → bioretention + permeable pavement matrices → export:

```powershell
npm run pipeline:cursor-login   # once
npm run overnight:enrich
# offline fallback: npx tsx scripts/pipeline/overnight-enrich.ts --heuristic
```

Fills missing / stale (schema v1) / heuristic `design_parameters`, rebuilds bioretention + permeable pavement, writes `data/pipeline/OVERNIGHT.md`. Resume-safe.

### Full overnight go (the sleep command)

One leave-running command over the **existing** queue only (never auto-adds manuals). Uses **Cursor** (`composer-2.5` by default) for enrich + practice synthesis — same account/usage pool as the IDE, not a separate API product.

```powershell
npm run pipeline:cursor-login   # once, browser; skip if already logged in
npm run overnight:go            # then sleep
# offline fallback: npx tsx scripts/pipeline/overnight-go.ts --heuristic
```

Runs prepare → pipeline → repair-excerpts → force-verify → schema-v2 enrich → matrix/synthesize for every canonical practice → export. Status: `data/pipeline/GO.md`. Resume-safe — re-run the same command after a crash.

Hard-fail: missing Cursor login, enrich failures, export failure, practice matrix/synth failure. Pipeline/verify leftover failures (exit 2) are **warnings**, not overnight hard-fails. Dead PDF URLs (HTTP 404/410) are skipped, not retried. Existing `data/documents/` extracts are **not** `--force` overwritten.

Morning checks: `data/pipeline/GO.md` should show Cursor `enrich_model` (not `heuristic`); practice matrices should differ by practice-specific fields (ponding, pool depth, swale slope, etc.), not just the same WQv/drawdown/SHWT stats.

On Windows PowerShell, prefer the stage shortcuts (`pipeline:corpus`, etc.) or `npx tsx ... --stage=corpus` — bare `--flags` after `npm run` are often stripped.
Stage shortcuts: `pipeline:corpus`, `pipeline:extract`, `pipeline:verify`, `pipeline:outline`, `pipeline:draft`.

| Stage | What it does |
|-------|----------------|
| prepare | Download PDF to `samples/queue/` |
| corpus | Per-page text + AI structure/chunks/tags → `data/corpus/{slug}/` (gitignored) |
| extract | Atlas JSON from chunks → `data/documents/` |
| verify | Fuzzy-match evidence excerpts against corpus |
| outline | National outline → `data/national/outline.json` |
| draft | Section drafts → `data/national/draft/{section_id}.json` |

Crash mid-run? Re-run the same command — completed substeps are skipped. Existing `data/documents/` records are bootstrapped as `extract: done` so curated atlas data is not overwritten unless you pass `--force`.

By default the corpus stage runs **offline heuristics** (`PIPELINE_LLM=heuristic`). `npm run overnight:go` forces Cursor unless you pass `--heuristic`. For a one-off richer corpus/tagging pass, set `PIPELINE_LLM=cursor` after `pipeline:cursor-login`. Model default: `composer-2.5` (`PIPELINE_MODEL`). Delay between AI calls: `PIPELINE_DELAY_MS` (default 2000).

## Model manual and research data

- **Model manual:** `content/manual/model-manual.md` is the single source for the draft model stormwater manual, rendered at `/manual/`. Clauses are written `**3.2 Title.** [Default, E1] text`; rationale lines are `> Why: ...` (or `> Why (6.0.1): ...` after a list). `tests/manual.test.ts` checks clause numbers are unique and that every hand-checked criterion's clause exists.
- **Part B evidence (construction erosion and sediment control):** `data/national/esc-checks.json`, values read by hand from state and local manuals; `npm run national:classify` also writes `data/national/esc-classification.json`. Clause mapping in `ESC_CRITERION_CLAUSE` (`lib/national/modelManual.ts`).
- **Site-design and credit evidence (3.8–3.9):** `data/national/sd-checks.json`, values read by hand from state and local manuals; `npx tsx scripts/national/classify-criteria.ts --part=sd` (part of `npm run national:classify`) writes `sd-classification.json`. Clause mapping in `SD_CRITERION_CLAUSE` (`lib/national/modelManual.ts`).
- **Treatment and materials evidence (3.10, 6.1):** `data/national/pt-checks.json`; `--part=pt` writes `pt-classification.json`. Clause mapping in `PT_CRITERION_CLAUSE`.
- **Floodplain and bridge evidence (8.8–8.9):** `data/national/fp-checks.json`; `--part=fp` writes `fp-classification.json`. Clause mapping in `FP_CRITERION_CLAUSE`.
- **AI-reviewed evidence:** `data/national/hand-checks.json` (one entry per value re-read by a second AI pass against its source text; no person checked these, despite the file's historical name; corpus finds carry `source: "corpus"`, page and quote). Rebuild the classification with `npm run national:classify`, then update the numbers quoted in the manual.
- **Value review:** `data/qa/value-review.json` holds the hand reading of every numeric parameter (qualifier, verdict, corrections); `npm run qa:apply-review` applies it to `data/documents/` (CI checks it is applied). `npm run qa:storms` records each design storm's purpose from the local corpus into `design_parameters.design_storms` and `data/qa/design-storms.json`.
- **Design archive:** `data/archive/` (see its README). `npm run archive:build` rebuilds drawings and examples from the local corpus; `libraries.json` is curated by hand. Copied to `public/data/archive/` by the research export. Since 2026-12-02 the drawings are served in the design library (`/details/`, loaded client-side from `drawings.json` and filtered with the detail types through `PRACTICE_TO_TYPE` in `lib/details.ts`), the worked examples and sample plans at `/examples/`, and `/archive/` redirects to `/details/`. A library in `libraries.json` with `details_source` is catalogued sheet by sheet; the rest are listed on `/details/` as not yet catalogued.
- **Research downloads:** `npm run export:data` also runs `scripts/export-research.ts`, which writes `values.csv`, `manuals.csv`, `ai-reviews.csv` (also written as `hand-checks.csv`, its old name), `dictionary.json` and `dataset.json` to `public/data/` (served at `/data/`). Bump `DATASET_VERSION` in `lib/dataset.ts`, `CITATION.cff` and `CHANGELOG.md` together.

## Citation QA (strict evidence check)

Every excerpt is re-checked against the source PDF's page text, and every extracted number must be stated in its own excerpt:

```bash
npm run qa:evidence            # all records with a local corpus (data/corpus/, gitignored)
npm run qa:evidence -- ga-state
```

For a second, independent reading of each PDF (recommended — some PDFs lose digits in the pipeline's extractor), run `npm run qa:alt-text` first; it needs poppler's `pdftotext` and the local PDFs in `samples/queue/`, and `qa:evidence` then keeps the best result across both readings. Quotes that still fail can be repaired with `npm run qa:repair -- --dry-run` (then without `--dry-run`): it only ever copies verbatim source text that states the value, or removes the quote and flags the record; every change is logged in `data/qa/REPAIR.md`. National draft and practice-page citations are checked too. For values that have no quote, `npm run qa:find-quotes` (with `--dry-run` first) searches the manual for a sentence that clearly states the value — number next to its unit and the parameter's own wording, each named storm, method or practice — and adds it, labelled "found by QA search"; log in `data/qa/FIND-QUOTES.md`.

A quote passes only if it is verbatim, or a close in-order match with **every number identical**. Text whose numbers were dropped by the PDF's text layer is marked *couldn't check* instead of passing or failing. Results go to `data/qa/evidence.json` (committed; the site shows a per-quote label and a link to the PDF page) and `data/qa/EVIDENCE.md`. Re-run it after any extraction, enrichment or excerpt repair, then commit both files. The pipeline's `verify` stage uses the same matcher (`lib/qa/evidenceMatch.ts`, tested in `tests/`).

### Routine QA (run monthly, or after any data change)

```bash
npm run qa              # alt-text → evidence check → repair & find-quotes (dry runs) → coverage report
npm run qa:freshness    # are the source PDFs still there, and have any changed?
```

`npm run qa` changes nothing except the reports in `data/qa/` and `data/coverage/`; read `REPAIR.md` and `FIND-QUOTES.md`, then re-run the repair or find-quotes step without `--dry-run` if the proposed changes look right. `qa:freshness` sends one HEAD request per source PDF and compares status, `Last-Modified`, `ETag` and size with the last run (`data/qa/freshness.json`, committed); `data/qa/FRESHNESS.md` lists broken links and files that changed, which usually means a new edition to re-ingest. It also runs monthly on GitHub (`.github/workflows/freshness.yml`), commits the new baseline and keeps one open "Source freshness" issue listing what changed; sites that block GitHub's servers show up there as blocked, so re-check those from your own computer.

Quotes whose digits the PDF's text layer drops can be checked by eye against the rendered page and recorded in `data/qa/visual-checks.json`; the site then labels them "checked by eye on the page image". When one text reading drops a digit and the other shows a *different* number, the check reports a contradiction rather than "couldn't check".

Readers can report a wrong value with the "Report an error" links on each record page; they open a prefilled GitHub issue (`.github/ISSUE_TEMPLATE/data-error.yml`, label `data-error`) with the record, field, current value, cited PDF page and a "Suggested correction" box. Nothing goes through Cloudflare; reporters need a GitHub account.

```bash
npm run qa:flags -- --dry-run     # re-check open data-error issues, print the results
GITHUB_TOKEN=$(gh auth token) npm run qa:flags   # ...and comment + label them
```

`qa:flags` (also weekly on GitHub, Mondays, `.github/workflows/flag-check.yml`) re-matches the record's citation against the source PDF and looks for the suggested numbers next to words that name the field, converting units ("2 days" for an hours field). It comments on each issue and sets one label: `flag: likely correct`, `flag: likely wrong`, `flag: needs review` or `flag: could not check` (usually an agency site that blocks GitHub's servers: re-run from your own computer, which also uses `data/corpus/` when present). It never edits the data and only comments again when the issue, the record or the source changes.

## Finding missing manuals (coverage gaps)

The ingest queue is hand-curated. To find jurisdictions that should have a stormwater manual but are not in the atlas yet (e.g. San Francisco):

```bash
npm run coverage:report
# optional: only priority gaps
npm run coverage:report -- --tier p1
```

Writes `data/coverage/REPORT.md` and `data/coverage/gaps.json`. Coverage is split into **own manual**, **uses a state/regional manual**, and **stand-in** (another jurisdiction's manual used as a placeholder — counted as a gap). Those labels come from `data/coverage/shared-manuals.json`, which also groups records that share one PDF so the site shows one set of values per source document; a test fails if a newly shared PDF isn't grouped there. Targets are top-100 cities, state capitals, and MS4 permittees under `data/coverage/`. Refresh those lists occasionally with:

```bash
npm run coverage:fetch-targets
# optional: merge a local EPA/NMSA CSV export
npm run coverage:fetch-targets -- --epa-csv=path/to/export.csv
```

Pick a P1 gap, add a manifest job with PDF + landing page URLs, then run `prepare:queue`.

## Agency manuals (DOT + DEP/DEQ)

Coverage above is **jurisdiction-centric** (cities/capitals). To find missing **statewide agency** manuals (DOT drainage manuals, DEP/DEQ design handbooks):

```bash
npm run agency:report
npm run agency:report -- --category dot
npm run agency:report -- --state VA

npm run agency:discover -- --state TX --category dot
npm run agency:discover -- --limit 10 --dry-run
```

Writes `data/agency-targets/REPORT.md`, `gaps.json`, and (for discover) `candidates.json`. Review candidates, then add approved URLs to `data/queue/manifest.json` with optional `agencyHint` (`dot` | `dep_deq`) and `scopeHint`. Do **not** auto-ingest.

Cursor agents: use the project skill `.cursor/skills/agency-manual-discovery/SKILL.md` for the state-by-state research loop.

Backfill agency tags on existing documents:

```bash
npm run agency:backfill -- --dry-run
npm run agency:backfill
```

DOT manuals show an amber highway badge in the dashboard; filter with **Agency → DOT**.

## Hosting (Cloudflare Workers, deployed from GitHub Actions)

The site is built in GitHub Actions (`.github/workflows/deploy.yml`) and deployed to the Cloudflare Worker `stormwater-atlas` with `wrangler deploy`: the static export in `out/` is served as Workers static assets, and `worker/index.ts` handles the dynamic routes. Pushes to `main` go to production; pull requests from this repo upload a preview version at `pr-<number>-stormwater-atlas.<subdomain>.workers.dev` (the link is in the run summary).

- **Config:** `wrangler.jsonc` (Worker name, assets directory, the `REVIEW` KV binding). Redirects and headers are `public/_redirects` and `public/_headers`, which the build copies into `out/` and Workers static assets apply.
- **Worker:** `worker/mcp.ts` serves `/mcp`; `worker/review.ts` serves `/api/review` (answers in the `stormwater-review` KV namespace; previews use a `preview:` key prefix); `worker/paper.ts` serves the paper's private reading page at `/paper/` and its reader notes at `/api/paper` (see below). Every other request is a static file, which never runs the Worker and is not billed.
- **Plan:** Workers Paid ($5/month), which allows 100,000 static files per version (the free plan's 20,000 is too few for this site). The workflow warns above 90,000.
- **Cost guards:** Billing → Spend limits blocks the Worker (not the static site) once Workers or Durable Objects usage passes $1 in a month, with an email at $0.50; an account-wide budget alert emails at $1. `wrangler.jsonc` caps CPU at 1 s per request, and `/api/review`, `/api/paper` and `/paper/` reject requests without a key before touching KV.
- **Secrets:** repository secrets `CLOUDFLARE_API_TOKEN` (account permissions Workers Scripts: Edit, Workers KV Storage: Edit) and `CLOUDFLARE_ACCOUNT_ID`. No other environment variables are needed.
- **Domain:** DNS for `stormwateratlas.com` is on Cloudflare (registrar: Porkbun). `www.stormwateratlas.com` is a Custom Domain on the Worker; the bare domain redirects to `www` with a Cloudflare redirect rule.
- **Local preview of the production setup:** `npm run build`, then `npx wrangler dev`.
- **Review answers from Netlify:** `.github/workflows/migrate-review.yml` (needs a `REVIEW_KEY` secret) copies them into KV; safe to re-run.
- **Paper reading page (`/paper/`):** the page, PDF and Word file are built in the private `stormwater-atlas-paper-submission` repo, whose Action uploads them to the same KV namespace under `paper:site:`; this repo only serves them (`lib/paper/core.ts`). Readers open `/paper/?k=<reader key>` once; the key goes into a cookie and the address bar drops it. Notes are saved under `paper:note:<id>` with their edit history (previews use `preview:paper:note:`). Scott's `/review/` key opens the page as owner, which shows every reader's notes and a CSV download (`/api/paper?format=csv`). Only key hashes are in the code.

`netlify.toml` and `netlify/functions/` are the previous Netlify setup, kept until the move is verified.

## Site

- **Search** (`/search/`, and in every header; press `/`): Pagefind index built by `postbuild` (`pagefind --site out`). Pages mark their type with `SearchMeta` (`components/SiteSearch.tsx`); search works only on a built site, not `next dev`.
- **Requirements** (`/requirements/`, `/requirements/{key}/`): one page per criterion in `lib/requirements.ts` (`CRITERIA`). Values come from record `design_parameters` plus the hand-read files `data/national/esc-checks.json`, `det-checks.json`, `conv-checks.json`, `hyd-checks.json`, `sd-checks.json`, `pt-checks.json` and `fp-checks.json`; national statistics count only `own` and `issuer` records.
- **Jurisdictions** (`/jurisdictions/`): every record, 50 a page; filters live in the query string (`?state=PA&level=county&q=...`).
- **Record pages** (`/{slug}/`): requirement sheet first, then the extracted design criteria with evidence.
- **Compare** (`/compare/?m=slug,slug`): up to four, differences marked, national column.
- **Model manual** (`/manual/`, evidence at `/manual/evidence/`), **Resources** (`/resources/`: data, compare, examples, about); federal manuals are under `/jurisdictions/?level=federal`.
- **PDF of the model manual** (`/downloads/model-manual.pdf`): paginated by Paged.js on `/manual/print/` and printed with Chrome by `npm run manual:pdf` after a build (set `CHROME_PATH` if needed). Commit the PDF with any manual change; a test fails if its version lags the manual.
- **Design library** (`/details/`, `/details/{id}/`): one search over standard detail sheets and the figures in design manuals (filter by type, source, publisher kind and state; filters can be set in the link, e.g. `/details/?type=bioretention&origin=figure`). Standard stormwater details from state DOTs, cities and manufacturers. Publishers and their terms are in `data/details/sources.json`; each gets a license level (1 host the file and preview, 2 host a preview and link to the owner's file, 3 link only, 4 excluded) and the registry's level overrides the catalog. `scripts/details/collect.py` builds `data/details/catalog.json` and grayscale 400 px browse thumbnails in `public/details/previews/` (about 12 KB each; a test fails above 40 KB or 400 px, so the repo stays small; the readable copy is always the owner's PDF, which the thumbnail opens) (run it on a machine that can reach the agency sites; it uses an honest User-Agent, obeys robots.txt, waits 1.5 s between requests, stops at a 401/403/429 and records the host as refused). `DETAILS_BUDGET` time-boxes a run and it resumes where it stopped; `--reclassify` re-applies the type rules offline. CAD files (DWG, DGN) are linked, never downloaded, unless `DETAILS_CAD=1`; originals go to the gitignored `data/details/originals/`. Link-only entries added by hand are in `data/details/manual-entries.json`. `tests/details.test.ts` checks sources, ids, clause links and that no link-only entry has a preview.
- **Calculation engines** (`lib/detention`, `lib/hydrology`, `lib/credits`, `lib/bioretention`, `lib/floodplain`, `lib/hydraulics`): compute the worked examples in model manual Appendices C–I and are tested against HEC-1, HEC-22, HDS-4, HDS-5 and published state examples (`tests/*.test.ts`). The interactive calculators that used them were removed as out of scope; `/tools/*` redirects to `/manual/`.
- **MCP server** (`/mcp`): a read-only Model Context Protocol server for AI assistants (Streamable HTTP, JSON responses, stateless, no key). It is the one dynamic part of the site: a Cloudflare Worker route (`worker/mcp.ts`), with the protocol and tools in `lib/mcp/server.ts`. It holds no data of its own and reads the deploy's own `/data/*` files (through the Worker's `ASSETS` binding, cached five minutes per function instance), so it needs no environment variables and always matches the published dataset. Tests: `tests/mcp.test.ts`. Setup for users is on `/data/#mcp`.
- Retired `/national/*` URLs redirect in `public/_redirects`.

## Project structure

```
app/                    Next.js App Router (dashboard + detail)
components/             Table, map, badges, evidence panel
lib/schema.ts           Zod schema — agent output + UI
lib/pipeline/           Pipeline types + resume progress store
scripts/prepare.ts      Download + local PDF text extract
scripts/pipeline/       Automated corpus → extract → outline → draft
scripts/save.ts         Validate JSON → data/documents/
data/documents/         Committed JSON "database"
data/queue/             Manifest, progress, NOTES for the scrub
data/pipeline/          Automation progress.json + STATUS.md
data/corpus/            Per-manual pages/chunks (gitignored)
data/national/          Model-manual evidence (hand checks, classification) + retired draft sections
data/coverage/          Target jurisdictions + gap reports
samples/                Local PDFs/text (gitignored)
lib/mcp/                MCP server (protocol + tools over /data files)
worker/                 Cloudflare Worker (mcp.ts → /mcp, review.ts → /api/review, paper.ts → /paper/ and /api/paper)
wrangler.jsonc          Cloudflare Worker config (assets, KV binding)
netlify/, netlify.toml  Previous Netlify setup (kept until the move is verified)
```

## License

Software is [MIT](LICENSE). Original structured data is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Verbatim excerpts and source manuals remain copyright of the issuing agencies. See [NOTICE](NOTICE) for the split, attribution, and the reminder that this atlas is a research aid — not official regulatory text.
