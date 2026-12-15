# Second pass, part 2: program results

Checked 2026-12-15. Every figure in `data/programs/programs.json` (results, metrics, quotes, cost; 733 figures in 143 programs) was read against its cited source at the cited place. Dead or blocked sources were read from the agency's other copy or a Wayback capture. Verdicts only; no data changed.

| Figures | verified | cite_wrong | misleading | wrong | not_found | could_not_open |
|---|---|---|---|---|---|---|
| 733 | 627 | 76 | 16 | 1 | 0 | 13 |

Sources: 108 programs with working links, 35 with at least one dead, moved or bot-blocked link (working or archived URL given in programs.json).

Most cite_wrong entries are page offsets (printed vs PDF page, often one page high across a whole report: Boston IDDE, Clear Roads, Prince William, Anne Arundel, Chesapeake Club). No figure was found to be absent from its source; one statement is wrong (Seattle RainWise: the infographic does list rain gardens).

## Figures that need a change

| figure | verdict | note |
|---|---|---|
| minnesota-smart-salting|results[4] | cite_wrong | St. Paul is not a row in the summary table; figures are in its narrative section. |
| minnesota-smart-salting|results[5] | cite_wrong | Waconia table row gives only $8,600 yearly savings; the 70% is in the narrative section. |
| minnesota-smart-salting|results[6] | cite_wrong | Dakota County is not a table row. 12% is computed (50/405=12.3%), not stated. |
| minnesota-smart-salting|metrics[4] | cite_wrong | Not in the table. |
| minnesota-smart-salting|metrics[5] | cite_wrong | Not in the table. |
| minnesota-smart-salting|metrics[6] | misleading | basis 'stated' but 12% is calculated from 405->355 (arithmetic OK, 12.3%); also cite is the Dakota County section, not the table. |
| ma-ms4-cost-evaluation|metrics[0] | misleading | Numbers right, but the memo costs the 2014 (draft) MA MS4 permit, not '2016 permit'. dollar_year 2015 is not stated for Tables 1-2 (only for the impaired-waters tables). |
| ma-ms4-cost-evaluation|metrics[1] | misleading | Same: labelled 2016 permit; source says 2014 MA MS4 permit. Rented-truck scenario (purchased trucks $566,000-$1,350,000). |
| ma-ms4-cost-evaluation|metrics[2] | misleading | Same: source says 2014 permit. Rented-truck scenario (purchased trucks $788,000-$1,940,000). |
| boston-idde-program|results[0] | cite_wrong | Figure correct; printed page is 2-2, not 2-3. Source calls them subcatchments inspected/sampled. |
| boston-idde-program|results[1] | cite_wrong | Figure correct; page is 2-10, not 2-11. |
| boston-idde-program|results[2] | cite_wrong | Figure correct; page is 2-11, not 2-12. Source says 'wastewater', label says sewage (fine). |
| boston-idde-program|results[3] | cite_wrong | Figures correct; page is 3-2, not 3-3. |
| boston-idde-program|metrics[0] | cite_wrong | Arithmetic OK: 52,754/7 = $7,536. Page is 2-11, not 2-12. |
| boston-idde-program|cost | cite_wrong | All values correct; pages are one lower than cited (2-11 not 2-12; 2-9 not 2-10). |
| tulsa-flood-program|results[1] | cite_wrong | Values right; the Class 2 / six-communities part is in tulsa-hwe, not the cited press release. |
| tulsa-flood-program|results[2] | cite_wrong | Values right; the 40%/$790 part is in tulsa-hwe, not the press release. Press release says policies 'in the city limits' are eligible for 45%. |
| roanoke-norfolk-southern-ruling|results[0] | could_not_open | District opinion (Justia) returns 403 to scripted clients; Wayback not usable. The 4th Cir. opinion confirms $416,748.28 for 2017 but not the 726-acre figure. |
| roanoke-norfolk-southern-ruling|results[1] | could_not_open | District opinion not reachable (Justia 403); exact words 'as much as fifty percent' not checked. Substance confirmed by the appellate opinion. |
| roanoke-norfolk-southern-ruling|results[2] | could_not_open | District opinion not reachable (Justia 403); holding and quote confirmed through the appellate opinion. |
| roanoke-norfolk-southern-ruling|results[3] | could_not_open | District opinion not reachable. The appellate opinion describes the CWA/MS4 scheme, the enterprise fund, impervious-surface basis and on-site-control credits, but cannot confirm these as the district court's own reasons. |
| prior-lake-sweeping-study|results[3] | cite_wrong | Figure right (it is coarse organic load, i.e. leaf litter); it is on printed p. 28, not p. 29. |
| prior-lake-sweeping-study|metrics[1] | cite_wrong | Figure right; printed page is 39, not 38. |
| prior-lake-sweeping-study|cost | cite_wrong | $21.42 and $270 verified at pp. 37–38; the $41 (route H2, October) is on p. 39, not p. 38. |
| seattle-private-facility-inspection-frequency|metrics[0] | cite_wrong | 20% out of compliance within 3 years is stated only in Table 5 (p. 7); pp. 1–2 give the 80% complement. Applies to the 1,046 sites with meaningful data. |
| seattle-private-facility-inspection-frequency|metrics[1] | misleading | 42% is stated directly (not only derived) and is the share out of compliance within THREE years; the label says "within 2 years". |
| seattle-rainwise|results[0] | wrong | The 2,189 and the three listed counts are right, but the infographic does list rain gardens (758); "the page does not list the other 767" is wrong. |
| chesapeake-club-fertilizer-campaign|results[0] | cite_wrong | Figures right; journal pages are 20–21 (PDF page n = printed page n+14), not 19–20. |
| chesapeake-club-fertilizer-campaign|results[1] | cite_wrong | Figures right; on p. 23 (and Table 2, p. 25), not p. 22. |
| chesapeake-club-fertilizer-campaign|results[2] | cite_wrong | Figures right; text is on p. 24 and Table 3 on p. 25, not pp. 23–24. |
| chesapeake-club-fertilizer-campaign|results[3] | cite_wrong | Figures right; pp. 24–25, not 23–24. |
| chesapeake-club-fertilizer-campaign|results[4] | cite_wrong | Figures right; text on p. 24 and Table 4 on p. 26, not p. 25. |
| chesapeake-club-fertilizer-campaign|cost | cite_wrong | Figure right; on p. 17, not p. 16. |
| anne-arundel-bmp-inspections-fy23|results[0] | cite_wrong | Figure right; printed page is 24, not 25. |
| anne-arundel-bmp-inspections-fy23|results[1] | cite_wrong | Figures right; p. 24, not 25. |
| anne-arundel-bmp-inspections-fy23|results[2] | cite_wrong | Figure right; p. 24, not 25. |
| anne-arundel-bmp-inspections-fy23|results[3] | cite_wrong | Statement right; p. 25, not 26. |
| anne-arundel-bmp-inspections-fy23|metrics[0] | cite_wrong | 757/6,061 = 12.5% checks; page is 24, not 25. |
| nc-stormwater-utilities-2023|results[0] | cite_wrong | The post has no "Key findings" section; figure is under "Trends in Fee Changes". The $0.08–$14.43 range is for residential increases. |
| nc-stormwater-utilities-2023|results[1] | cite_wrong | The post has no "Key findings" section; statement is under "Supplementary Utility Information". |
| nc-stormwater-utilities-2023|metrics[0] | cite_wrong | The post has no "Key findings" section; figure is under "Monthly Billing". |
| nc-stormwater-utilities-2023|cost | cite_wrong | The post has no "Key findings" section; all three sub-figures match, under "Monthly Billing". |
| nyc-ms4-idde|results[0] | cite_wrong | Figures right; Table 4 is on p. 14, not 15. The record's note is also off: footnote 1 on p. v says the City tracks illicit discharges in both MS4 and combined sewer areas (and that the 2024 summary mistakenly gave the citywide number), so the 1,701 is citywide |
| nyc-ms4-idde|results[2] | cite_wrong | Figures right; p. 14, not 15. DSNY summonses are for vehicle spillage and extrusion of noxious liquids. |
| wa-catch-basin-cost-study|results[0] | cite_wrong | Figure right; the second location is p. 10, not p. 11. |
| gi-maintenance-programs-survey-2013|results[0] | misleading | Source says most programs had no estimates at all, not that most had initial unconfirmed ones. Pages: Section 9 starts on printed p. 16 and Table 10 is on p. 17 (TOC lists 15, but the pages are numbered 16–17). |
| gi-maintenance-programs-survey-2013|results[1] | cite_wrong | Figures right; crew counts are in Table 8 on p. 14 (Table 7, p. 12, covers administrative staff only), not pp. 12–13. |
| gi-maintenance-programs-survey-2013|cost | cite_wrong | All sub-figures match; Table 10 is on printed p. 17, not p. 15 (the table of contents puts Section 9 on p. 15, but the page itself is numbered 17). |
| clear-roads-application-methods-synthesis|results[0] | cite_wrong | Figure right; it is on printed p. 15, not p. 16. All cites in this program run one page high. |
| clear-roads-application-methods-synthesis|results[1] | cite_wrong | Figure right (Ontario field test); on printed p. 15, not p. 16. |
| clear-roads-application-methods-synthesis|results[2] | misleading | Source says 'sometimes', not 'often'; also on printed p. 17, not p. 18. |
| clear-roads-application-methods-synthesis|results[3] | cite_wrong | Both figures right; pages are 17 and 24, not 18 and 25. |
| clear-roads-application-methods-synthesis|metrics[0] | cite_wrong | Figure right; page 15 not 16. |
| clear-roads-application-methods-synthesis|metrics[1] | cite_wrong | Figure right; page 15 not 16. |
| clear-roads-application-methods-synthesis|metrics[2] | cite_wrong | Figure right; page 17 not 18. |
| clear-roads-application-methods-synthesis|metrics[3] | cite_wrong | Figure right; page 24 not 25. |
| clear-roads-application-methods-synthesis|metrics[4] | cite_wrong | Figure right; page 21 not 22. |
| clear-roads-application-methods-synthesis|cost | cite_wrong | All figures right (Indiana 188,274 tons / $9,978,536 normalized, p. 21; $1,026 vs $73/ton, p. 5). Pages are 21 and 5, not 22 and 6. Spreader-control savings are described as 'potential', so 'credited with savings' slightly overstates. |
| prince-william-swm-inspections|results[0] | cite_wrong | Figures right; table is on p. 19 (printed and PDF), not p. 20. |
| prince-william-swm-inspections|results[1] | cite_wrong | Figure right; p. 19 not p. 20. Note 527 completed exceeds the 489 needing it in FY22 (carry-over work). |
| prince-william-swm-inspections|results[2] | cite_wrong | Figures right; p. 20 not p. 21. |
| prince-william-swm-inspections|results[3] | cite_wrong | Right, but these are privately-maintained facilities, on p. 19 not p. 20. |
| prince-william-swm-inspections|metrics[0] | cite_wrong | 489/1034 = 47.3% checks; table on p. 19 not p. 20. |
| prince-william-swm-inspections|metrics[1] | cite_wrong | 152/235 = 64.7% checks; table on p. 20 not p. 21. |
| prince-william-swm-inspections|cost | cite_wrong | Figure right (FY22 adopted, also in Appendix V p. 491); Table 18 is on p. 36, not p. 37. |
| philadelphia-green-city-clean-waters|results[5] | misleading | Number is in the source, but the sentence sits in a passage saying observed storage use was 'consistently less than' simulated; the label 'meeting design storage use' read literally means systems perform as designed, which contradicts the record's own note and |
| nj-blue-acres-buyouts|results[3] | cite_wrong | All values and the closed-BA note right (Sayreville 149/25, Little Falls 148/78). Table 1 is on printed p. 11 (PDF p. 13); p. 12 matches neither numbering (text introducing it is printed p. 10 / PDF p. 12). |
| iowa-stormwater-fees-2023|results[0] | cite_wrong | Figures right. The report has no printed page 12; '12' is a section marker repeated on pp. 14-19. The 72% is on p. 17 and the $3.80 on p. 14. |
| iowa-stormwater-fees-2023|results[1] | cite_wrong | Figures right; on p. 21, not p. 11 (p. 11 is the water/wastewater version of this text). |
| iowa-stormwater-fees-2023|metrics[0] | cite_wrong | Values right; Table 4 is on p. 18. |
| iowa-stormwater-fees-2023|cost | cite_wrong | All values right (median $3.00 / $4.00, ranges $0.50-$15.33 and $0.50-$30.66; ERU ~3,200 sq ft, $5.26). Pages are 18 and 16, not 12. |
| cambridge-idde|results[2] | cite_wrong | Figure right (estimate), but the 55 Broadway row is on p. 2, not p. 6. |
| california-trash-amendments-costs|metrics[2] | misleading | Label calls it '(assumed)'; the source reports it as a measured study result (Black & Veatch 2012 for City of Los Angeles, 2012 vs 2007 baseline), not an assumption used in the cost model. |
| california-trash-amendments-costs|cost | cite_wrong | All values verified; three page cites are off by one page. |
| international-bmp-database-2020|results[3] | cite_wrong | Cited p. 9; the statement is on p. 8. p. 9 only has the general conclusion. |
| international-bmp-database-2020|results[4] | cite_wrong | Cited pp. 6-7; 20% is only on p. 5, p. 7 is phosphorus. HDS data from 1996-2011 studies. |
| bay-area-trash-capture-demonstration|cost | cite_wrong | Values verified. p. 1 also lists Urban Stormwater (Prop 40) $107,792.78 among funding sources. |
| wa-idde-regional-data|results[0] | cite_wrong | Cited p. 46; printed page is 45 (PDF page minus 3). |
| wa-idde-regional-data|results[2] | misleading | '1,843 of 2,913 records' implies 63% timely; the source says the vast majority of incidents were investigated within 7 days and only 24 were late. The 2,913 total includes 351 no-incident records and ~500 records lacking date data. Page also off by one (p. 37, |
| wa-idde-regional-data|results[3] | cite_wrong | Cited p. 47. 'Enforcement used more by Phase I' is loosely supported: enforcement is second for Phase I, tied second with referral for Phase II. |
| wa-idde-regional-data|results[4] | cite_wrong | Cited p. 11. |
| maryland-storm-drain-cleaning-credit|results[0] | cite_wrong | Cited p. 13; Table 7 is on p. 12 (TOC agrees). Units lbs/ton/yr. |
| maryland-storm-drain-cleaning-credit|results[1] | cite_wrong | Cited p. 13. |
| maryland-storm-drain-cleaning-credit|results[2] | cite_wrong | Cited p. 13. |
| maryland-storm-drain-cleaning-credit|results[3] | cite_wrong | Cited p. 13. |
| new-england-stormwater-funding-outreach|results[0] | cite_wrong | Cited p. 24 (that page holds Table 4). Lewiston did hold one-on-one meetings with key commercial stakeholders, so 'little or no engagement' fits Newton and Warren County better than Lewiston. |
| new-england-stormwater-funding-outreach|results[2] | cite_wrong | Cited p. 23. |
| la-river-ballona-trash-tmdl|metrics[0] | misleading | 96.4% is the percent of LA County catch basins fitted with full capture systems (% FCS), not a percent trash reduction; metric trash_reduction_pct mislabels it. |
| la-river-ballona-trash-tmdl|metrics[1] | misleading | 88.0% is % of catch basins with full capture systems (% FCS) for LA County in Ballona Creek, rated not in compliance; not a percent trash reduction. |
| la-river-ballona-trash-tmdl|cost | misleading | Figures are staff estimates (MFAC program for nonpoint source jurisdictions). Note says 'across 42 sites' but the total covers 44 locations. The $800/$342 catch basin insert figures in the summary are not in this source (not checked). |
| ceds-greater-baltimore-bmp-survey|results[1] | cite_wrong | Figure correct; pp. 19-25 cover survey methods, not this finding. |
| ceds-greater-baltimore-bmp-survey|results[2] | cite_wrong | Figure correct; it is on printed p. 4, not pp. 2-3. Source does not attribute the loss specifically to 'sediment and vegetation' in that sentence, though the paragraph discusses both. |
| san-diego-catch-basin-pilot|results[3] | misleading | Source says the first clean-out had the greatest amount, not that most material came out then; the first clean-out also reflected an unknown (90 days to a year) prior accumulation period. |
| wa-sam-bmp-maintenance|cost | misleading | Range is right, but the budgets are for all stormwater-related O&M, not BMP O&M as the summary says. 'Most' means the most frequent answer, not a majority. |
| minnesota-pond-phosphorus-treatment-costs|results[0] | cite_wrong | Statement correct; it is on p. D-17, not D-18. Based on the Taguchi et al. (2022) modelling study. |
| minnesota-pond-phosphorus-treatment-costs|cost | cite_wrong | All values match (alum, iron filings, aeration, >$10,000/kg cases, Langton alum N/A). Pages are one off: Table D.5 is on D-18/D-19 not D-20, Kertesz figures on D-20 not D-21. Costs are simulated estimates in 2021 USD. |
| la-county-stormwater-campaign-pilot|results[2] | misleading | Base is respondents who changed habits in the past two months (~28% of sample), small n. |
| seattle-adopt-a-drain-evaluation|results[0] | could_not_open | Source not reachable: original URL 404 (curl, browser UA) and 403 via WebFetch; no Wayback snapshot; tried relocated seattle.gov HISTORICAL-CONTENT paths (404). URL: https://seattle.gov/documents/Departments/SPU/Documents/Plans/StormwaterManagement/2023/Questi |
| seattle-adopt-a-drain-evaluation|results[1] | could_not_open | Source not reachable: original URL 404 (curl, browser UA) and 403 via WebFetch; no Wayback snapshot; tried relocated seattle.gov HISTORICAL-CONTENT paths (404). URL: https://seattle.gov/documents/Departments/SPU/Documents/Plans/StormwaterManagement/2023/Questi |
| seattle-adopt-a-drain-evaluation|results[2] | could_not_open | Source not reachable: original URL 404 (curl, browser UA) and 403 via WebFetch; no Wayback snapshot; tried relocated seattle.gov HISTORICAL-CONTENT paths (404). URL: https://seattle.gov/documents/Departments/SPU/Documents/Plans/StormwaterManagement/2023/Questi |
| seattle-adopt-a-drain-evaluation|results[3] | could_not_open | Source not reachable: original URL 404 (curl, browser UA) and 403 via WebFetch; no Wayback snapshot; tried relocated seattle.gov HISTORICAL-CONTENT paths (404). URL: https://seattle.gov/documents/Departments/SPU/Documents/Plans/StormwaterManagement/2023/Questi |
| seattle-adopt-a-drain-evaluation|results[4] | could_not_open | Source not reachable: original URL 404 (curl, browser UA) and 403 via WebFetch; no Wayback snapshot; tried relocated seattle.gov HISTORICAL-CONTENT paths (404). URL: https://seattle.gov/documents/Departments/SPU/Documents/Plans/StormwaterManagement/2023/Questi |
| ma-dcr-idde-program|results[0] | could_not_open | Permit Year 8 report could not be retrieved: mass.gov URL returns 403 to curl (browser UA) and WebFetch; both Wayback snapshots (2025-12-27, 2026-08-16, same digest) are the Permit Year 7 report (Sept 3, 2025), whose Table 1 gives different cumulative values ( |
| ma-dcr-idde-program|results[1] | could_not_open | Permit Year 8 report could not be retrieved: mass.gov URL returns 403 to curl (browser UA) and WebFetch; both Wayback snapshots (2025-12-27, 2026-08-16, same digest) are the Permit Year 7 report (Sept 3, 2025), whose Table 1 gives different cumulative values ( |
| ma-dcr-idde-program|results[2] | could_not_open | Permit Year 8 report could not be retrieved: mass.gov URL returns 403 to curl (browser UA) and WebFetch; both Wayback snapshots (2025-12-27, 2026-08-16, same digest) are the Permit Year 7 report (Sept 3, 2025), whose Table 1 gives different cumulative values ( |
| ma-dcr-idde-program|results[3] | could_not_open | Permit Year 8 report could not be retrieved: mass.gov URL returns 403 to curl (browser UA) and WebFetch; both Wayback snapshots (2025-12-27, 2026-08-16, same digest) are the Permit Year 7 report (Sept 3, 2025), whose Table 1 gives different cumulative values ( |

## Sources with link problems

| program | note |
|---|---|
| minnesota-smart-salting | mpca-stories URL is live but serves a Radware bot CAPTCHA to automated clients (stored text_file is the CAPTCHA page); content read from Wayback 20260711. mpca-2025 OK. |
| ma-czm-bmp-performance-review | mass.gov returns 403 'Not allowed' to scripted clients (likely bot block; may work in a browser). Wayback copy is the titled report (June 27, 2006). |
| prince-georges-anacostia-trash | pg-2025 county URL returns 403 to scripted clients (Akamai block); Wayback copy (id_) downloaded and matches (187 pp.). epa-anacostia-2016 snapshot URL OK. |
| nibs-mitigation-saves-flood | nibs.org URL now 404 (site reorganized); Wayback copy is the titled fact sheet. No current official URL found. |
| roanoke-norfolk-southern-ruling | Both Justia URLs return 403 to scripted clients (may open in a browser). Official 4th Cir. opinion available from the court; no working copy of the district opinion found (GovInfo package page errored). |
| kirkland-pet-waste-campaign | City URL returns 403 to scripted clients (may open in a browser); Wayback copy is the titled report. |
| seattle-sweeping-effectiveness | seattle.gov URL now 404; Wayback copy (2024-07-19) is the titled report (SPU, March 2012). |
| fema-loss-avoidance-buyouts-drainage | fema-lav-mo: Correct document. Last updated Feb 11, 2021.; fema-lav-bham: Correct document.; fema-lav-nc: Correct document.; fema-lav-ca: Correct document.; fema-lav-or: Correct document.; gema-lav: Correct document. |
| caltrans-gsrd-pilot | caltrans-gsrd-2005: Correct document (Final Report, Phase III GSRD Pilot Study, Nov 2005). |
| seattle-private-facility-inspection-frequency | spu-2015: Dead link; archived PDF is the Cascadia memo dated Sept 22, 2015. |
| seattle-rainwise | rw-2021: Dead link; archived PDF is the 2021 RainWise by the Numbers infographic. |
| greensboro-private-scm-inspections | gso-swmp-fy25: Correct document (SWMP 2024/2025 Annual Report, Sept 26, 2025).; gso-scm-page: Correct page. |
| york-county-stormwater-consortium | york-cbprp-2017: Dead link; archived PDF (28 MB) is the plan as titled.; most-york-2018: Correct page. |
| montgomery-rainscapes-oig-review | mc-oig-2025: Dead link; archived PDF is OIG Publication 25-05 (Jan 21, 2025). |
| fort-collins-spring-creek-flood-program | fema-ftc: Correct story (Spanish-path node of the English article). |
| minnesota-adopt-a-drain | hamline-2023: Correct page.; mpls-2025: Stored text_file is the news index, not the release; verified from Wayback. |
| oak-park-leaf-bagging-transition | oakpark-faq-2024: Correct document.; oakpark-2025: Correct memo (Jan 13, 2026).; oakpark-2026: Live and correct (memo July 24, 2026); not in Wayback. |
| mercer-island-pet-waste-campaign | mi-2024: Dead link; archived PDF is the Pet Waste behavior-change report. |
| saint-paul-leaf-litter-winter-phosphorus | bratt-2017: Correct record (abstract page). |
| prince-georges-clean-water-partnership | epa-pg: Live EPA URL returns 404 (page existed as of Jan 2026, archived 2026-06-06). Figures read from the Wayback copy. ww-2019: Corvias/Business Wire press release reprinted by WaterWorld; partner claims, not independent. wol-2022: Corvias press release on Water Online; no figure cites it. Record  |
| seattle-gsi-700-million-gallons | spu-gsi-2020: Live URL returns 404. Wayback PDF (16 pp., Spring 2020 Overview and Accomplishment Report) matches the title; all figures read from it. Record text contains mojibake (e.g. cite ranges shown as â€“). |
| harris-county-project-recovery-buyouts | Stored URL (no www, no trailing slash) returns 404; the brief now lives at /insights/. |
| cwp-idde-guidance-costs | www3.epa.gov/npdes/pubs/idde_manual.pdf is 404 (Wayback also blocked). Same CWP 2004 manual, with appendices, is on epa.gov. |
| state-street-sweeping-crediting-survey | URL is the right page but the live site serves a Radware bot CAPTCHA to automated clients (stored text_file is the CAPTCHA page). Content verified from Wayback capture. |
| fema-issaquah-stanwood-loss-avoidance | fema.gov returns 403 to scripted requests (Akamai); page content confirmed via Wayback. |
| shepherd-creek-reverse-auction | core.ac.uk download returns 403 to scripted requests; same article is open access at MDPI (Sustainability 2012, 4(8), 1669-1682). |
| austin-waller-creek-tunnel | ULI developingresilience page returns 403 to scripted requests (Wayback copy works); City of Austin page live. |
| ann-arbor-phosphorus-ordinance | informahealthcare.com URL is a defunct publisher domain (403); Taylor & Francis also 403s scripted requests. Use the DOI link. Abstract verified via OpenAlex. ENN page live. |
| austin-flood-buyout-audit-2017 | Original URL returns 404 (HTML page). Wayback Machine copy works and is the titled February 2017 audit report. |
| gao-fema-acquisitions-2022 | Cited URL (d22106037.pdf) returns 403 to scripted requests and has no Wayback snapshot; the report is archived at the GAO path gao-22-106037.pdf. GAO product page: https://www.gao.gov/products/gao-22-106037. |
| wayne-county-idep | URL returns 403 (Akamai 'Access Denied') to curl with a browser user agent; no Wayback snapshot. WebFetch did retrieve the PDF, so the document exists and is the titled 2016 annual report; access is bot-blocked. |
| seattle-adopt-a-drain-evaluation | URL returns 404 (curl) / 403 (WebFetch); no Wayback snapshot; search engines still index it at the same URL. Related later SPU document (Question-82a strategy, July 2025) is at seattle.gov .../stormwater-management_HISTORICAL-CONTENT/ but the evaluation report itself was not found there. |
| austin-scm-inspection | Original URL returns 404 (city 'page not found'). Wayback snapshot 20251211034900 exists but the archived PDF is truncated at 5 MB (opens with 0 pages; text recoverable from streams). |
| ma-dcr-idde-program | URL returns 403 to scripted access (mass.gov bot block). It is a rolling 'latest report' link: archived copies are the Permit Year 7 report, not the Permit Year 8 report cited (dated 2026-09-03), so the cited version has no stable archived copy. |
| vermont-ms4-regionalization | curl with browser UA times out (000, as in fetch_code); WebFetch retrieved the PDF, so the URL is live but unreliable for scripted access. No Wayback snapshot. |
