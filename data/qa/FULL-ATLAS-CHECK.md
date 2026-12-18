# Full-Atlas human check: sampling design

A statistically sized human check of every value the Stormwater Atlas publishes,
run on the private review page (`/review/?full`, tab "Full Atlas check"). The
earlier checks (first 100, blind 20, second 100) were drawn from the paper's
analyzed set only; this one covers the whole Atlas. The blind 20-value check
stays as a pilot.

## Population and sample

- **Population (N):** every non-empty row of `public/data/values.csv` in
  dataset **2026.12.58**: **N = 4,299** values, all 24 fields (numbers, lists and
  text) and all coverage bases (own, issuer, state_manual, regional_manual,
  stand_in).
- **Design:** simple random sample without replacement.
- **Size:** ±5 percentage points at 95% confidence, worst case p = 0.5, with the
  finite population correction:

  n0 = z² · p(1 − p) / e² = 1.96² × 0.5 × 0.5 / 0.05² = 384.16

  n = ⌈ n0 / (1 + (n0 − 1) / N) ⌉ = ⌈ 384.16 / (1 + 383.16 / 4,299) ⌉ = **353**

- **Seed:** **20261218**. PRNG mulberry32; Fisher–Yates shuffle of the population
  sorted by (slug, field, qualifier, basis, value, quote); the first n are taken.
  `npm run export:data && npm run review:draw-full` reproduces the draw.
- **Mix drawn:** 201 list, 104 number, 48 text values; 196 own, 33 issuer,
  71 state_manual, 42 regional_manual, 11 stand_in. 21 items had also appeared in
  an earlier check; they were kept so the estimate is unbiased.

## Protocol

Blind (Scott's choice, Dec 18 2026). For each item the reviewer opens the manual,
records what it says (a number for numeric fields, the entries for lists, a
summary for text) and where, then submits. That reading locks; the Atlas value
and its quote are then shown and the reviewer gives a verdict: Correct, Partly
right, Wrong or Not found.

## Reader agreement

One main reviewer can do all 353. A simple random subset of **50** of the 353
item ids (seed **20261219**, same PRNG) is read again, blind and independently,
by a second reviewer. Neither sees the other's answers on the page. Once all 50
have two verdicts the page shows percent agreement and Cohen's kappa with an
approximate 95% interval (SE = √(p_o(1 − p_o) / (n(1 − p_e)²))) for the verdict
(4 categories) and for correct vs not correct, plus blind-number agreement on
numeric items. Items where the two disagree are listed for a third reader and
flagged `needs_adjudication` in the CSV.

## Estimate

Share correct (and correct or partly right) among the judged items, with a
Wilson score 95% interval using the finite population correction (effective
n = n(N − 1)/(N − n)). On an item two reviewers judged, the main estimate uses
the first reviewer's verdict until a third reader adjudicates.

Files: `lib/review/full-sample.json` (items, design, overlap ids; no values),
`lib/review/full-answers.json` (Atlas values, server only),
`scripts/qa/draw-full-sample.ts`. Answers are stored in Workers KV under
`full/<reviewer>/<id>`, not in the repository.
