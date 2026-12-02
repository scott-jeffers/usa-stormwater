# Program results

What agencies have tried for problems the design manuals don't cover — street
sweeping, catch basin cleaning, trash control, funding, incentives, outreach,
maintenance — what it cost and what it achieved. Published at
<https://www.stormwateratlas.com/programs/>; schema in `lib/programs.ts`.

## One record, three depths

| Layer | Fields | Who it's for |
|---|---|---|
| Headline | `title`, `summary` | Anyone: is this worth reading? |
| Structured | `kind`, `topics`, `evidence`, `place`, `period`, `driver`, `scale`, `cost`, `results` | Filtering and comparing; scripts and AI tools |
| Depth | `what_they_did`, `lessons`, `caveats`, `quotes`, `sources`, `related`, `check` | The engineer writing a permit plan |

Every figure in `results` and `cost.figures` gives its value as the source states it
and a `cite` (source id plus page, table or section).

## Comparable measures

The figures in `results` and `cost` are sentences, written as the source states them.
`metrics` pulls a number out of one of those figures so records can be lined up on
one axis at [/programs/compare/](https://www.stormwateratlas.com/programs/compare/).
The measures are defined in `METRICS` in `lib/programs.ts` (cost per greened acre,
cost per pound of phosphorus removed, monthly stormwater fee, salt reduction and so on).

- Add a measure point only where the record already quotes the number, and cite the
  same page. Give `value`, or `low` and `high` (both when the source gives a central
  value and a range).
- `basis: "stated"` when the number is in the source; `"derived"` when it is a plain
  division, sum or difference of numbers the source gives (say how in `note`). Never
  estimate.
- Dollar measures need `dollar_year`, the year the dollars are in (the report's cost
  year, or its publication year when it gives none). The site restates them in the
  latest year of the CPI table in `lib/cpi.ts`; add a year there each January.
- `label` names the point in a few words ("Public land and right-of-way"); the chart
  shows the record's title under it.
- A point's colour and shape come from the record's evidence level.
- To add a new measure, add it to `METRICS` with its unit, scale and question, and
  backfill it on every existing record that quotes such a number.

## Evidence levels

| Level | Means |
|---|---|
| `measured` | Monitored before and after, sampled, or a formal study with data |
| `calculated` | Estimated with an accepted method or crediting formula |
| `reported` | The agency or regulator reports results with numbers |
| `anecdotal` | Described, no data |

A record takes the level of its main result, not its best one.

## Adding a record

1. Copy an existing record in `programs.json` and give it a kebab-case `id`.
2. Fill the summary last, in two plain sentences: what was done, what it achieved.
3. Keep quotes short (under 25 words) and only where the exact wording matters.
4. Set `check.status` to `to_check`. A second, independent read of each cited source
   that confirms every figure (or corrects it) moves a record to `second_read`, with
   `by: "second read"`, the date and any corrections in `notes`. Only a person who has
   read every figure against its source page sets `checked`, with their name.
5. Add `metrics` for any figure that answers one of the comparable measures (see above).
6. Run `npm test` (the schema and source references are tested).

**Topics** are listed in `TOPICS` in `lib/programs.ts`; add one there before using it.
**Related practices** use the keys in `data/ontology/bmp-aliases.json`, so records
link to the design archive.

**Ownership.** The reports belong to the agencies that publish them. The atlas links
to them and hosts no copies. The records themselves are CC BY 4.0 like the rest of
the atlas data.
