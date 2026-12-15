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
## Full pass (started Dec 15 2026): every remaining value against its PDF

Goal: full QA/QC. Every own/issuer value not already checked against its PDF in the passes above.

- `full-pass-todo.json`: 1,316 values in 242 records (dataset 2026.12.43). `priority` 1 = one of the paper's 429 analyzed values (364), 2 = other numeric parameters (209), 3 = lists and text (design storms, methods, practice lists, software; 743). Work in priority order, record by record (open each PDF once and check all of that record's values in that priority).
- `open-items.json`: 15 `unsure_flags` and 67 `quotes_not_found` from the earlier passes. Try them again after priority 1.

For each value, open the PDF (`data/corpus/<slug>/pages.json` if present, else `pdf_url`; if that is dead, find the current file from `landing_url`) at `page_or_section` and decide:

- `verified`: the manual states this value, unit, kind (`qualifier`) and requirement. Give the verbatim quote and PDF page if the stored quote is missing, wrong or on another page.
- `wrong`: the manual states a different number or kind, or the number is for another requirement. Give `correct_value`, `correct_qualifier`, verbatim `quote`, `page`.
- `partly`: the number is real but narrower than the field (one practice, one condition, a range). Say what it applies to.
- `not_found`: the value is not in the document.
- `unsure` or `could_not_open` (give the URL and the error).

For list fields (design storms, return periods, methods, BMP categories, software, practice mentions), `verified` means every item is supported; otherwise give `missing` and `extra` items.

Write `rc-full-pass.json` as a list of `{"id","slug","field","verdict","correct_value","correct_qualifier","quote","page","note"}`. Commit and push to this branch after every ~20 records so progress is never lost; keep `rc-full-pass-progress.md` with counts by priority and verdict. Never change data/documents or other data files in this pass.
