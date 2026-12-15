# Evidence QA report

Generated: 2026-12-15T10:28:09.071Z by `npm run qa:evidence`

Strict check: each excerpt must appear in the source manual (exact, or a close
in-order match with **every number identical**), and each extracted number must
be stated in its own excerpt.

## Records (356)

| Status | Count |
|--------|------:|
| Passed | 233 |
| Warnings only | 123 |
| Failed (excerpt not in source) | 0 |

## Excerpts (5486)

| Result | Count | Share |
|--------|------:|------:|
| Exact | 5141 | 93.7% |
| Close match, numbers identical | 338 | 6.2% |
| Can't check: PDF text lost the numbers | 7 | 0.1% |
| … of which checked by eye on the page image (`data/qa/visual-checks.json`) | 5 | 0.1% |
| Not found in source / different number | 0 | 0.0% |

## Warnings

| Kind | Count |
|------|------:|
| no_evidence | 152 |
| value_not_in_excerpt | 48 |

## National drafts and practice pages

exact: 1554 · fuzzy: 445 · unverifiable: 6 · fail: 0 · unchecked: 0

## Records needing attention (worst first, top 60)

| Record | Not found | Warnings | Fields |
|--------|----------:|---------:|--------|
| `akron-oh` | 0 | 6 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories, design_parameters.shwt_separation_inches |
| `cleveland-oh` | 0 | 5 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories, design_parameters.max_drawdown_hours |
| `erie-pa` | 0 | 5 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories, design_parameters.bioretention_ponding_depth_inches |
| `harrisburg-pa` | 0 | 5 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories, design_parameters.bioretention_ponding_depth_inches |
| `youngstown-oh` | 0 | 5 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories, design_parameters.shwt_separation_inches |
| `allentown-pa` | 0 | 4 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories, design_parameters.green_roof_media_depth_inches |
| `cincinnati-oh` | 0 | 4 | design_criteria.design_storm_return_periods_years, design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories |
| `reading-pa` | 0 | 4 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories, design_parameters.green_roof_media_depth_inches |
| `brownsville-tx` | 0 | 3 | design_criteria.water_quality_volume_method, design_criteria.approved_bmp_categories, design_criteria.design_storm_return_periods_years |
| `independence-mo` | 0 | 3 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method, design_criteria.design_storm_return_periods_years |
| `lafayette-la` | 0 | 3 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories |
| `laredo-tx` | 0 | 3 | design_criteria.water_quality_volume_method, design_criteria.approved_bmp_categories, design_criteria.design_storm_return_periods_years |
| `scranton-pa` | 0 | 3 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories |
| `toledo-oh` | 0 | 3 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories |
| `wilmington-de` | 0 | 3 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories |
| `asheville-nc` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method |
| `bend-or` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.approved_bmp_categories |
| `boca-raton-fl` | 0 | 2 | design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories |
| `carson-city-nv` | 0 | 2 | design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories |
| `cedar-rapids-ia` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.approved_bmp_categories |
| `concord-nc` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method |
| `davenport-ia` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.approved_bmp_categories |
| `duluth-mn` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.approved_bmp_categories |
| `elizabeth-nj` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method |
| `fayetteville-ar` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.approved_bmp_categories |
| `flint-mi` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.approved_bmp_categories |
| `fremont-ca` | 0 | 2 | design_parameters.max_drawdown_hours, design_parameters.shwt_separation_inches |
| `gastonia-nc` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method |
| `greensboro-nc` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method |
| `gulfport-ms` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.approved_bmp_categories |
| `hialeah-fl` | 0 | 2 | design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories |
| `huntsville-al` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method |
| `las-cruces-nm` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.approved_bmp_categories |
| `lawrence-ks` | 0 | 2 | design_criteria.approved_bmp_categories, design_criteria.design_storm_return_periods_years |
| `lincoln-ne` | 0 | 2 | design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories |
| `missoula-mt` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.approved_bmp_categories |
| `ms-state-vol2` | 0 | 2 | design_parameters.max_drawdown_hours, design_parameters.design_infiltration_rate_in_per_hr |
| `newark-nj` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method |
| `oregon-manual` | 0 | 2 | design_parameters.bioretention_media_depth_min_inches, design_parameters.green_roof_slope_percent |
| `paterson-nj` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method |
| `port-st-lucie-fl` | 0 | 2 | design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories |
| `santa-fe-nm` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.approved_bmp_categories |
| `springfield-il` | 0 | 2 | design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories |
| `st-louis-mo` | 0 | 2 | design_criteria.peak_flow_calculation_method, design_criteria.design_storm_return_periods_years |
| `tacoma-wa` | 0 | 2 | design_criteria.design_storm_return_periods_years, design_parameters.shwt_separation_inches |
| `wa-state-western` | 0 | 2 | design_criteria.design_storm_return_periods_years, design_parameters.max_drawdown_hours |
| `west-palm-beach-fl` | 0 | 2 | design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories |
| `yuma-az` | 0 | 2 | design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories |
| `anaheim-ca` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `az-adot-drainage` | 0 | 1 | design_criteria.approved_bmp_categories |
| `bakersfield-ca` | 0 | 1 | design_criteria.approved_bmp_categories |
| `bellingham-wa` | 0 | 1 | design_criteria.water_quality_volume_method |
| `boulder-co` | 0 | 1 | design_criteria.water_quality_volume_method |
| `burlington-vt` | 0 | 1 | design_criteria.approved_bmp_categories |
| `ca-caltrans-construction` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `ca-caltrans-project-planning` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `casper-wy` | 0 | 1 | design_criteria.approved_bmp_categories |
| `charlotte-nc` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `cheyenne-wy` | 0 | 1 | design_criteria.approved_bmp_categories |
| `chula-vista-ca` | 0 | 1 | design_criteria.water_quality_volume_method |
