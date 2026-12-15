# Second pass, part 6: model manual state counts after 2026.12.44

The model manual's state counts come from `data/national/hand-checks.json` (one value per state, median of the state's hand-checked manuals), last re-read 2026-11-18 against dataset 2026.12.41. Batches 1-4 of the December review (2026.12.42-.44) corrected or removed 10 of those state-level values. Re-counting with the current values (verdict "corrected" takes the corrected value; "removed" drops the value):

| Clause | Criterion | Manual text now | Count with 2026.12.44 values | Change needed |
|---|---|---|---|---|
| 5.2 | Minimum infiltration rate | 12 of 24 states use 0.5-0.52 in/hr | 12 of 24 | none |
| 5.4 | SHWT separation | 24 in, 9 of 24 states | 24 in, 8 of 23 states (36 in: 6; 48 in: 3); median 30 in | update to "8 of 23 states" |
| 6.0.1 | Maximum drawdown | 72 h, 12 of 27 states; 10 use 48 h | 72 h, 11 of 25 states; 9 use 48 h; median 72 h | update counts; the regional test re-run gives p = 0.26 (was 0.09), so the pattern is no longer suggestive |
| 6.1.1 | Bioretention media depth | 8 of 20 use 18 in, 8 use 24 in; 4 more 30-48 in | 18 in: 8, 24 in: 8 of 20; 4 more at 27-48 in | "30-48 in" becomes "27-48 in" |
| 6.1.2 | Ponding depth | 3 of 7 states | 3 of 7 | none |
| 3.2 | Water-quality depth | (state counts in 3.2) | 15 states; 1.0 in: 7; 1.2 in: 2 (was 3) | update the 1.2 in count |

State-level values that changed since 2026.12.41:
- Ohio (ohio-rainwater) bioretention media 30 -> 24 in; water-quality depth 0.75 -> 0.9 in.
- Maine SHWT 18 -> 36 in; New Jersey SHWT 24 -> 12 in; Edwards Aquifer (TX) SHWT 48 in removed.
- Drawdown removed: Alabama 72 h, Caltrans construction 96 h, Maryland 48 h.
- Indiana water-quality depth 1.0 -> 0.5 in; New York 1.2 -> 1.0 in.

Recommended: after the fix batch merges, update hand-checks.json from value-review.json and rerun `npx tsx scripts/national/classify-criteria.ts` and the national export, then edit 5.4, 6.0.1, 6.1.1 and 3.2 from the regenerated tables. Values only; nothing was changed in this pass.

Applied in dataset 2026.12.45 (branch review-fixes-batch5).
