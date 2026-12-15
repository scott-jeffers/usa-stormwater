# Full pass progress

Values checked: 1316 of 1316 (242 of 242 records touched).

| Priority | Total | Done | verified | partly | wrong | not_found | unsure | could_not_open |
|---|---|---|---|---|---|---|---|---|
| 1 paper values | 364 | 364 | 337 | 24 | 2 | 0 | 1 | 0 |
| 2 other numeric | 209 | 209 | 159 | 45 | 4 | 1 | 0 | 0 |
| 3 lists and text | 743 | 743 | 479 | 238 | 16 | 5 | 3 | 2 |
| All | 1316 | 1316 | 975 | 307 | 22 | 6 | 4 | 2 |

## Open-items retry (rc-full-pass-open-items.json)

- quote_not_found:found: 53
- quote_not_found:not_found: 8
- quote_not_found:value_wrong: 6
- unsure_flag:confirmed: 6
- unsure_flag:could_not_open: 2
- unsure_flag:rejected: 7

## Values marked wrong, not_found, unsure or could_not_open

| id | priority | slug | field | value | verdict | correct value |
|---|---|---|---|---|---|---|
| F0019 | 1 | arlington-county-va | design_infiltration_rate_in_per_hr | 0.5 | unsure |  |
| F0065 | 1 | clarksville-tn | wqv_depth_inches | 1.11 | wrong | 1.1 |
| F0160 | 1 | kansas-city-marc-bmp | max_drawdown_hours | 40 | wrong | 72 |
| F0407 | 2 | ct-state | swale_longitudinal_slope_percent | 5 | wrong | 2 |
| F0447 | 2 | ks-kdot-drainage | practice_mentions | extended_detention | not_found |  |
| F0464 | 2 | long-beach-ca | swale_longitudinal_slope_percent | 2 | wrong | 1 |
| F0519 | 2 | pa-state | permeable_pavement_storage_depth_inches | 18 | wrong |  |
| F0565 | 2 | va-vdot-drainage | length_to_width_ratio | 3 | wrong | 2 |
| F0606 | 3 | arlington-tx | peak_flow_calculation_method | 100-year fully developed floodplain easement criteria for na | wrong | NRCS unit hydrograph method (any size; required for final storage design); Rational Method |
| F0613 | 3 | austin-tx-ecm | approved_bmp_categories | Sedimentation/filtration systems; Wet ponds; Retention/irrig | could_not_open |  |
| F0614 | 3 | austin-tx-ecm | design_storm_return_periods_years | 100 | could_not_open |  |
| F0615 | 3 | az-adot-drainage | approved_bmp_categories | Retention Basin | not_found |  |
| F0625 | 3 | baltimore-md | wqv_basis | rainfall | unsure |  |
| F0634 | 3 | bellevue-wa | peak_flow_calculation_method | Minimum Requirement #7 Flow Control (duration matching per D | wrong | Rational Method (conveyance peak flows, limited use); Single Event Hydrograph Method (SBUH |
| F0635 | 3 | bellevue-wa | water_quality_volume_method | Implements Ecology DOE Manual-aligned Minimum Requirements # | wrong | Water quality design storm volume = simulated daily volume that is the upper limit of dail |
| F0662 | 3 | cape-coral-fl | peak_flow_calculation_method | Storm drain sizing criteria (Section 9.1–9.3); Catch basin t | not_found |  |
| F0668 | 3 | charleston-sc | peak_flow_calculation_method | Stormwater quantity / conveyance design criteria; Post-const | wrong | (Modified) Rational Method (0-2 acres, not for storage design); NRCS Method (TR-55) (0-2,0 |
| F0691 | 3 | clarksville-tn | water_quality_volume_method | WQv = (1.11") (Rv) (A) / 12 with Rv = 0.05 + 0.009(I). Chapt | wrong | WQv = (P)(Rv)(A)/12 with P = 85% rainfall event = 1.1 inches; Rv = 0.05 + 0.009(I); BMPs s |
| F0707 | 3 | corpus-christi-tx | peak_flow_calculation_method | Detention analysis and design rainfall events for detention  | wrong | Rational Method (drainage areas up to 200 ac); HEC-HMS unit hydrograph analysis (drainage  |
| F0718 | 3 | dc-ddot-stormwater | wqv_basis | rainfall | unsure |  |
| F0749 | 3 | fairfax-county-va | peak_flow_calculation_method | Chapter 6 Storm Drainage — adequate drainage policy; Detenti | wrong | NRCS hydrology (TR-20, TR-55, NEH Part 630; HEC-1/HEC-HMS) - recommended; Rational Formula |
| F0759 | 3 | fhwa-hec-15 | peak_flow_calculation_method | Manning's equation combined with the continuity equation for | wrong | none stated (field should be empty or moved to hydraulic method) |
| F0900 | 3 | las-vegas-nv | peak_flow_calculation_method | Minor storm: 10-year (§304.2); Major storm: 100-year (§304.2 | wrong | A < 150 acres: Modified Rational Formula Method, SCS TR-55, or HEC-1 (SCS unit hydrograph  |
| F0911 | 3 | lincoln-ne | peak_flow_calculation_method | Lincoln Drainage Criteria Manual hydrology / detention; BMP  | not_found |  |
| F0914 | 3 | long-beach-ca | peak_flow_calculation_method | LID volume/flow management via infiltration, ET, capture/use | not_found |  |
| F0935 | 3 | madison-wi | peak_flow_calculation_method | Public stormwater system additions generally convey upstream | wrong | TR-55 runoff curve numbers (vegetated-area CNs per 37.09(2)(e)) with 24-hour storms on the |
| F0992 | 3 | mobile-al | water_quality_volume_method | Optional LID water-quality practices (LID-WQPs) guidance for | wrong | Water quality storm = first 1.2 inches of rainfall after 72 hours of dry conditions ('firs |
| F1035 | 3 | nj-state | water_quality_volume_method | NJDEP Water Quality Design Storm (WQDS): 1.25 inches of rain | unsure |  |
| F1076 | 3 | orange-county-ca | peak_flow_calculation_method | Local drainage facility hydraulic design (Chapters 3–9); Det | wrong | Rational Method per the Orange County Hydrology Manual for peak runoff (drainage areas < 6 |
| F1109 | 3 | pinellas-county-fl | peak_flow_calculation_method | Water quantity attenuation and storage criteria (Chapters 1– | wrong | Rational Method (sites/drainage areas <= 1 acre); more precise methods acceptable to the C |
| F1155 | 3 | round-rock-tx | peak_flow_calculation_method | On-site SWM pond peak-rate matching (2/10/25-year); Detentio | wrong | Flow routing with detailed hydrographs for all detention ponds; SCS hydrologic methods (TR |
| F1156 | 3 | round-rock-tx | water_quality_volume_method | On-site SWM ponds reduce post-development peaks to pre-devel | not_found |  |
| F1161 | 3 | saint-paul-mn | peak_flow_calculation_method | Volume control and water quality thresholds (Section 3.1.1); | wrong | Hydrograph method of analysis with Atlas 14 24-hr depths and MSE 3 distributions; rate con |
| F1312 | 3 | winston-salem-nc | peak_flow_calculation_method | Storm drain system design standards (Section IV); Stormwater | wrong | Storm drains per NCDOT Guidelines for Drainage Studies and Hydraulic Design; stormwater st |

## Notes on sources

- Correction (Dec 15): the work list took pdf_url from an older source list. For 33 records that batch 3 had already moved to a newer edition, the first read used the old document; those 161 values were re-read against each record's current source (document_url) and the re-read verdicts replace the first ones. The earlier "link problems" for Houston, Lacey, Ohio, VA, Memphis and Portland, and the Peoria/Norfolk/Portland "wrong" values, came from that mistake.
- ks-kdot-drainage: the record links only Section 1 (Introduction). Scott downloaded Sections 2-7 from ksdot.gov; KDOT values were re-read against Sections 1-7.
- st-louis-mo: checked against MSD Rules and Regulations effective 2027-01-01 (downloaded by Scott). MSD adopted Chapters 3 and 5 of the 2000 Maryland Stormwater Design Manual in 2006 for BMP design, adapted through the MSD BMP toolbox.
- Dead or moved links: south-salt-lake-ut (404; July 2020 manual at sslc.gov/Archive.aspx?ADID=397), wv-wvdoh-drainage (404; now on the webapps.transportation.wv.gov document store), lawrence-ks (moved to lawrenceks.gov/files/assets/...), san-antonio-tx (now sa.gov), ny-nysdot-drainage (Chapter 8 Rev. 104, April 2026).
- FHWA manuals: fhwa.dot.gov does not answer from this network (traced: the connection dies at FHWA's own network); copies were taken from the DOT National Transportation Library (rosap.ntl.bts.gov).
- Draft sources: pa-state (Jan 2023 DRAFT PCSM manual), vt-state (Mar 2016 draft), nh-state (May 2025 draft model standards), ma-state-draft (Dec 2023 draft).
- Pattern in priority 3: many peak_flow_calculation_method / water_quality_volume_method values hold chapter topics or criteria instead of the method; many design-storm and BMP lists omit items the manual requires (see partly verdicts' missing/extra).

Verdicts: see README section "Full pass". Results: rc-full-pass.json. No data file is changed by this pass.
