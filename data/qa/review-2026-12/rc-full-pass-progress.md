# Full pass progress

Values checked: 1316 of 1316 (242 of 242 records touched).

| Priority | Total | Done | verified | partly | wrong | not_found | unsure | could_not_open |
|---|---|---|---|---|---|---|---|---|
| 1 paper values | 364 | 364 | 336 | 25 | 3 | 0 | 0 | 0 |
| 2 other numeric | 209 | 209 | 155 | 48 | 4 | 2 | 0 | 0 |
| 3 lists and text | 743 | 743 | 465 | 235 | 16 | 6 | 5 | 16 |
| All | 1316 | 1316 | 956 | 308 | 23 | 8 | 5 | 16 |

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
| F0065 | 1 | clarksville-tn | wqv_depth_inches | 1.11 | wrong | 1.1 |
| F0160 | 1 | kansas-city-marc-bmp | max_drawdown_hours | 40 | wrong | 72 |
| F0269 | 1 | peoria-il | shwt_separation_inches | 42 | wrong | 36 |
| F0407 | 2 | ct-state | swale_longitudinal_slope_percent | 5 | wrong | 2 |
| F0446 | 2 | ks-kdot-drainage | design_storms | 10-yr: other; 100-yr: other | not_found |  |
| F0464 | 2 | long-beach-ca | swale_longitudinal_slope_percent | 2 | wrong | 1 |
| F0519 | 2 | pa-state | permeable_pavement_storage_depth_inches | 18 | wrong |  |
| F0520 | 2 | peoria-il | wqv_depth_inches | 1 | not_found |  |
| F0565 | 2 | va-vdot-drainage | length_to_width_ratio | 3 | wrong | 2 |
| F0606 | 3 | arlington-tx | peak_flow_calculation_method | 100-year fully developed floodplain easement criteria for na | wrong | NRCS unit hydrograph method (any size; required for final storage design); Rational Method |
| F0615 | 3 | az-adot-drainage | approved_bmp_categories | Retention Basin | not_found |  |
| F0625 | 3 | baltimore-md | wqv_basis | rainfall | unsure |  |
| F0662 | 3 | cape-coral-fl | peak_flow_calculation_method | Storm drain sizing criteria (Section 9.1–9.3); Catch basin t | not_found |  |
| F0668 | 3 | charleston-sc | peak_flow_calculation_method | Stormwater quantity / conveyance design criteria; Post-const | wrong | (Modified) Rational Method (0-2 acres, not for storage design); NRCS Method (TR-55) (0-2,0 |
| F0691 | 3 | clarksville-tn | water_quality_volume_method | WQv = (1.11") (Rv) (A) / 12 with Rv = 0.05 + 0.009(I). Chapt | wrong | WQv = (P)(Rv)(A)/12 with P = 85% rainfall event = 1.1 inches; Rv = 0.05 + 0.009(I); BMPs s |
| F0707 | 3 | corpus-christi-tx | peak_flow_calculation_method | Detention analysis and design rainfall events for detention  | wrong | Rational Method (drainage areas up to 200 ac); HEC-HMS unit hydrograph analysis (drainage  |
| F0718 | 3 | dc-ddot-stormwater | wqv_basis | rainfall | unsure |  |
| F0753 | 3 | fhwa-hds-4 | design_storm_return_periods_years | 10; 50 | could_not_open |  |
| F0754 | 3 | fhwa-hds-4 | peak_flow_calculation_method | Rational Method; regional regression equations; statistical  | could_not_open |  |
| F0755 | 3 | fhwa-hds-4 | required_hydrologic_hydraulic_software | National Streamflow Statistics (NSS) program; HEC-RAS; HY-8 | could_not_open |  |
| F0756 | 3 | fhwa-hec-14 | required_hydrologic_hydraulic_software | HEC-RAS; HY8; BCAP | could_not_open |  |
| F0757 | 3 | fhwa-hec-15 | approved_bmp_categories | vegetation; rock riprap; wire-enclosed riprap (gabions); tur | could_not_open |  |
| F0758 | 3 | fhwa-hec-15 | design_storm_return_periods_years | 2; 5; 10 | could_not_open |  |
| F0759 | 3 | fhwa-hec-15 | peak_flow_calculation_method | Manning's equation combined with the continuity equation for | could_not_open |  |
| F0760 | 3 | fhwa-hec-21 | approved_bmp_categories | retention ponds; detention ponds | could_not_open |  |
| F0761 | 3 | fhwa-hec-21 | design_storm_return_periods_years | 2; 5; 10; 50 | could_not_open |  |
| F0762 | 3 | fhwa-hec-21 | peak_flow_calculation_method | Rational Method | could_not_open |  |
| F0763 | 3 | fhwa-hec-21 | required_hydrologic_hydraulic_software | HYDRAIN; HYDRO | could_not_open |  |
| F0764 | 3 | fhwa-hec-22 | approved_bmp_categories | detention basins; retention basins; water quality control fa | could_not_open |  |
| F0765 | 3 | fhwa-hec-22 | design_storm_return_periods_years | 2; 10; 25; 50; 100 | could_not_open |  |
| F0766 | 3 | fhwa-hec-22 | peak_flow_calculation_method | Rational Method; Statistical analysis (log-Pearson type III) | could_not_open |  |
| F0767 | 3 | fhwa-hec-22 | required_hydrologic_hydraulic_software | HEC-HMS; SWMM; WinTR-20; WinTR-55; NSS | could_not_open |  |
| F0768 | 3 | fhwa-hec-22 | water_quality_volume_method | First-flush / water quality volume (WQV) commonly estimated  | could_not_open |  |
| F0881 | 3 | ks-kdot-drainage | design_storm_return_periods_years | 10; 100 | not_found |  |
| F0882 | 3 | ks-kdot-drainage | peak_flow_calculation_method | NRCS / SCS Curve Number (TR-55); HEC-HMS; USGS regression eq | unsure |  |
| F0883 | 3 | ks-kdot-drainage | required_hydrologic_hydraulic_software | HEC-HMS; HY-8 | unsure |  |
| F0900 | 3 | las-vegas-nv | peak_flow_calculation_method | Minor storm: 10-year (§304.2); Major storm: 100-year (§304.2 | wrong | A < 150 acres: Modified Rational Formula Method, SCS TR-55, or HEC-1 (SCS unit hydrograph  |
| F0911 | 3 | lincoln-ne | peak_flow_calculation_method | Lincoln Drainage Criteria Manual hydrology / detention; BMP  | not_found |  |
| F0914 | 3 | long-beach-ca | peak_flow_calculation_method | LID volume/flow management via infiltration, ET, capture/use | not_found |  |
| F0935 | 3 | madison-wi | peak_flow_calculation_method | Public stormwater system additions generally convey upstream | wrong | TR-55 runoff curve numbers (vegetated-area CNs per 37.09(2)(e)) with 24-hour storms on the |
| F0992 | 3 | mobile-al | water_quality_volume_method | Optional LID water-quality practices (LID-WQPs) guidance for | wrong | Water quality storm = first 1.2 inches of rainfall after 72 hours of dry conditions ('firs |
| F1035 | 3 | nj-state | water_quality_volume_method | NJDEP Water Quality Design Storm (WQDS): 1.25 inches of rain | unsure |  |
| F1042 | 3 | norfolk-va | water_quality_volume_method | VRRM per Part II B / 9VAC25-875-590 and -580: new developmen | wrong | New development total phosphorus load shall not exceed 0.41 lb/acre/yr (per 9VAC25-875-590 |
| F1076 | 3 | orange-county-ca | peak_flow_calculation_method | Local drainage facility hydraulic design (Chapters 3–9); Det | wrong | Rational Method per the Orange County Hydrology Manual for peak runoff (drainage areas < 6 |
| F1097 | 3 | peoria-il | design_storm_return_periods_years | 2; 10; 25; 100 | wrong | 1; 10; 100 |
| F1099 | 3 | peoria-il | water_quality_volume_method | Volume control storage = first 1 inch of runoff from the imp | wrong | 24-hour detention of 100% of runoff from the 1-year event (water quality volume); 1-year r |
| F1109 | 3 | pinellas-county-fl | peak_flow_calculation_method | Water quantity attenuation and storage criteria (Chapters 1– | wrong | Rational Method (sites/drainage areas <= 1 acre); more precise methods acceptable to the C |
| F1123 | 3 | portland-or | water_quality_volume_method | Water quality treatment: remove 80% of TSS from the runoff f | wrong | 70% TSS removal from runoff from 90% of average annual rainfall; WQ design storm 1.61 inch |
| F1155 | 3 | round-rock-tx | peak_flow_calculation_method | On-site SWM pond peak-rate matching (2/10/25-year); Detentio | wrong | Flow routing with detailed hydrographs for all detention ponds; SCS hydrologic methods (TR |
| F1156 | 3 | round-rock-tx | water_quality_volume_method | On-site SWM ponds reduce post-development peaks to pre-devel | not_found |  |
| F1161 | 3 | saint-paul-mn | peak_flow_calculation_method | Volume control and water quality thresholds (Section 3.1.1); | wrong | Hydrograph method of analysis with Atlas 14 24-hr depths and MSE 3 distributions; rate con |
| F1312 | 3 | winston-salem-nc | peak_flow_calculation_method | Storm drain system design standards (Section IV); Stormwater | wrong | Storm drains per NCDOT Guidelines for Drainage Studies and Hydraulic Design; stormwater ma |

## Source-link problems found (pdf_url does not hold the stored values)

- ks-kdot-drainage: pdf_url is Section 1 (Introduction) only; design storms, methods and software cannot be checked from it (F0446, F0881-F0883, open items V1492/V1493/V1495).
- peoria-il: stored values come from the City Code (Sec. 9.5-27/29/303); pdf_url is the 2012 Manual of Practice Ch. 17 (F0268-F0269, F0520, F1097-F1099).
- lacey-wa: values are in the 2022 Lacey SDM, not the 2010 chapters 1-5 at pdf_url (F0170-F0171, F0448-F0451, F0886-F0889).
- houston-tx: values match the 03-02-2026 IDM (media/6371), not the 2022 Ch. 9 at pdf_url (media/7596).
- ohio (oh-state / ohio-rainwater): values are in the current EPA chapter PDFs (Ch 2.9, 2.16), not ARCHIVE-RaLD-2006.pdf.
- va-state: quotes come from the 2024 VA Stormwater Handbook v1.2 (townhall GDoc_DEQ_7941), not the 2013/2018 Ch. 8.
- memphis-tn: text is in the 2024 SWMM-Final.pdf, not the Shelby County Vol. 1 policy manual.
- portland-or: stored WQ text (80% TSS, 36 h) and page numbers are from an older manual; the 2020 pdf_url says 70% TSS, 24 h.
- alabama-handbook, fl-swfwmd-erp-ah2, tacoma-wa, phoenix-az, ne-ndot-stf, nj-state: stored pages/quotes match a newer or different edition than pdf_url (values still verified).
- Dead or moved links: south-salt-lake-ut (404; July 2020 manual at sslc.gov/Archive.aspx?ADID=397), wv-wvdoh-drainage (404; now on webapps.transportation.wv.gov document store), lawrence-ks (moved to lawrenceks.gov/files/assets/...), san-antonio-tx (now sa.gov), ny-nysdot-drainage (now an HTML chapter, Rev. 104 April 2026), st-louis-mo (no pdf_url; MSD 2027 Rules and Regulations).
- Draft sources: pa-state (Jan 2023 DRAFT PCSM manual), vt-state (Mar 2016 draft), nh-state (May 2025 draft model standards), ma-state-draft (Dec 2023 draft).
- Pattern in priority 3: many peak_flow_calculation_method / water_quality_volume_method values hold chapter topics or criteria instead of the method; many design-storm and BMP lists omit items the manual requires (see partly verdicts' missing/extra).

Verdicts: see README section "Full pass". Results: rc-full-pass.json. No data file is changed by this pass.
