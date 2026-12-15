# Full Atlas review, December 2026 (working files)

Working files for the December 2026 full review. Not read by the site.

- `inventory-values.csv`: every value (V#### ids), its source document, edition and whether it is one of the paper's 436 analyzed values.
- `source-manuals.json`: the 244 own/issuer source manuals with PDF and landing URLs.
- `flagged-values.json`: 314 values a first pass flagged when reading each value against its stored quote (no PDFs available in that pass). Sorted paper values first, then by severity.
- `currency-findings.json`: manuals, permits and programs whose edition may be out of date (`superseded`, `newer_draft`, `cited_draft_now_final`) or that could not be checked (`unclear`).

## Second pass, run on a machine that can open agency sites

1. **Values.** For each entry in `flagged-values.json` (all paper=true first, then high, then medium; low only if time allows), open the source PDF (`data/corpus/<slug>/pages.json` if present, else download `pdf_url` from `source-manuals.json`) and read the page cited. Decide: `confirmed` (the first pass is right; give the correct value/qualifier/field and a verbatim quote with page), `rejected` (the Atlas value is right; give the verbatim quote that supports it) or `unsure`. Write `rc-values.json`: `[{"id","verdict","correct_value","correct_qualifier","correct_field","quote","page","note"}]`.
2. **Currency.** For each entry in `currency-findings.json`, open the agency landing page / permit page and decide `current`, `superseded` (title, date, URL of the newer edition), `newer_draft`, `cited_draft_now_final`, or `retired`. Write `rc-currency.json` in the same shape as the input with `status`, `newer`, `evidence_url`, `note` filled in.
3. Also run `npm run qa:freshness` and `npm run qa:training` and keep their outputs.
4. **Usage of the API and MCP server.** If Cloudflare access is available (wrangler login or dashboard), report for the last 30 days: requests to `/mcp` (by day, status, user agent / client), requests to `/data/*` files (which files, how many, user agents), and total site requests for scale. Write `rc-usage.md`. If not available, say so.

Commit outputs to this branch only. Never change data/documents or other data files in this pass.
