# Second pass, part 4: design library (detail sheets)

Checked 2026-12-15. Two checks: (1) every unique detail-sheet URL in `data/details/catalog.json` (2850 URLs for the 3,514 sheets) was requested with a browser user agent; (2) a stratified sample of 252 sheets (about 3 per source) was opened at the cataloged page and compared with the catalog number and title, by page text where the PDF has text and by eye on a rendered image where it does not. Verdicts only; no data changed.

## Links

| Result | URLs |
|---|---|
| bot_blocked_403 | 71 |
| dead_404_gdot | 28 |
| rate_limited | 15 |
| dead_404 | 1 |
| PDF URL that serves an HTML page | 14 |

- GDOT: 28 sheets under `mydocs.dot.ga.gov/info/gdotpubs//` return 404; no new location was found. These are real breaks.
- 403s are sites that refuse scripted requests (Arlington TX, Waco, Lenexa, Oakland, Addison, Tucson, mass.gov, one GDOT page); they open in a browser. MDE's 429s are rate limiting, not breaks.
- PDF URLs that return HTML: Colorado Springs and Boston (viewer or landing pages).

## Label spot check

| Verdict | Sheets |
|---|---|
| match | 225 |
| could_not_check | 18 |
| unreadable | 7 |
| wrong_label | 2 |

Sheets that need a change:

| sheet | verdict | note |
|---|---|---|
| addison-tx--sd-d26 | could_not_check | cached file is a bot-check HTML page |
| addison-tx--sd-d10 | could_not_check | cached file is a bot-check HTML page |
| addison-tx--sd-d35 | could_not_check | cached file is a bot-check HTML page |
| cdot--m-603-10 | unreadable | cached file is a Hyland OnBase docpop HTML viewer page, not the PDF (rendered blank) |
| chattanooga--sd-310-01 | wrong_label | number matches, but sheet title is Odor Control Structure (baffle in curb inlet/manhole), not Oil Skimmer; URL filename says Oil_Skimmer |
| ctdot--hw-586-09 | unreadable | URL is the CTDOT highway standards index web page (portal.ct.gov), cached file is HTML, no drawing |
| ctdot--hw-586-02 | unreadable | URL is the CTDOT highway standards index web page (portal.ct.gov), cached file is HTML, no drawing |
| ctdot--hw-586-10c | unreadable | URL is the CTDOT highway standards index web page (portal.ct.gov), cached file is HTML, no drawing |
| gastonia--dimensions-for-single-multi-plate-arch-headwalls | wrong_label | sheet (box culvert size table) is titled Dimensions for a Single Pipe Headwall, file 71C-23; not multi-plate arch. 1-page PDF, arch sheet not in this file |
| lenexa--erosion-and-sediment-control-2 | could_not_check | cached file is a bot-check HTML page |
| lenexa--storm-sewer-manholes-junction-boxes | could_not_check | cached file is a bot-check HTML page |
| lenexa--storm-sewer-2 | could_not_check | cached file is a bot-check HTML page |
| mde-esc--h-6 | unreadable | cached file is a bot-check page ("Enable JavaScript and cookies to continue"), not the PDF |
| mde-esc--g-2-9 | unreadable | cached file is a bot-check page ("Enable JavaScript and cookies to continue"), not the PDF |
| mde-esc--e-9-5 | unreadable | cached file is a bot-check page ("Enable JavaScript and cookies to continue"), not the PDF |
| njdot--cd-158-3 | could_not_check | very large PDF that PyMuPDF opened with 0 pages |
| njdot--cd-602-10 | could_not_check | very large PDF that PyMuPDF opened with 0 pages |
| njdot--cd-602-1 | could_not_check | very large PDF that PyMuPDF opened with 0 pages |
| oakland--gi-7 | could_not_check | cached file is a bot-check HTML page |
| oakland--gi-3b | could_not_check | cached file is a bot-check HTML page |
| oakland--gi-11 | could_not_check | cached file is a bot-check HTML page |
| okdot--r-29 | could_not_check | very large PDF that PyMuPDF opened with 0 pages |
| okdot--r-37 | could_not_check | very large PDF that PyMuPDF opened with 0 pages |
| okdot--r-60 | could_not_check | very large PDF that PyMuPDF opened with 0 pages |
| reno--r122 | match | catalog title missing slash |
| roundrock--wt-18 | match | catalog title has stray leading ". " |
| tucson-gsi--3-13 | could_not_check | cached file is a bot-check HTML page |
| tucson-gsi--3-9 | could_not_check | cached file is a bot-check HTML page |
| tucson-gsi--3-6 | could_not_check | cached file is a bot-check HTML page |
| vandalia--pipe-cradle-and-concrete-easement | match | right drawing, but catalog title typo: "Easement" should be "Encasement" |

## Link problems (full list)

| URL | HTTP | category |
|---|---|---|
| http://mydocs.dot.ga.gov/info/gdotpubs//1030P_1030p.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//2401-1_2401-1_1.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//2401-3_2401-3.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//2402-1_2402-1.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//2402-3_2402-3.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//2403-1_2403-1.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//2403-3_2403-3_1.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//2406-1_2406-1.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//2406-2_2406-2.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//D-22A_D-22A.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//D-22B_D-22B.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//D-24A_D-24A.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//D-24C_D-24C.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//D-44_D-44.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//D-45_D-45.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//D-56_D-56.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//D20_D-20.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//D51_D-51.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//D53_D-53.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//D55A_D-55A.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//D55B_D-55B.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//EC-L1_EC-L1.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//EC-L2_EC-L2.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//EC-L3_EC-L3.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//EC-L4_EC-L4.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//EC-L5_EC-L5.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//EC-L6_EC-L6.pdf | 404 | dead_404_gdot |
| http://mydocs.dot.ga.gov/info/gdotpubs//EC-L7_EC-L7.pdf | 404 | dead_404_gdot |
| https://addisontx.gov/files/sharedassets/main/v/1/public-works/documents/stdet_drainage.pdf | 403 | bot_blocked_403 |
| https://ddot.dc.gov/page/green-infrastructure-standards | 404 | dead_404 |
| https://lenexa.com/Business-Development/Design-Construction/Construction-Criteria-Specifications-Details | 403 | bot_blocked_403 |
| https://lenexa.com/files/sharedassets/city/v/1/business-development/design-construction/documents/2025-standard-details-final.pdf | 403 | bot_blocked_403 |
| https://mde.maryland.gov/programs/water/StormwaterManagementProgram/Documents/erosion%20sediment%20control%20details/Sect%20B%20Grading/B-2%20Wash%20Rack%20Option-Model-Mirror.dwg | 429 | rate_limited |
| https://mde.maryland.gov/programs/water/StormwaterManagementProgram/Documents/erosion%20sediment%20control%20details/Sect%20B%20Grading/B-3-1_Benching.dwg | 429 | rate_limited |
| https://mde.maryland.gov/programs/water/StormwaterManagementProgram/Documents/erosion%20sediment%20control%20details/Sect%20B%20Grading/B-3-2_Serrated%20Slopes.dwg | 429 | rate_limited |
| https://mde.maryland.gov/programs/water/StormwaterManagementProgram/Documents/erosion%20sediment%20control%20details/Sect%20C%20Water%20Conveyance/C-2_Temporary%20Swale.dwg | 429 | rate_limited |
| https://mde.maryland.gov/programs/water/StormwaterManagementProgram/Documents/erosion%20sediment%20control%20details/Sect%20C%20Water%20Conveyance/C-3_Perimeter%20Dike%20Swale.dwg | 429 | rate_limited |
| https://mde.maryland.gov/programs/water/StormwaterManagementProgram/Documents/erosion%20sediment%20control%20details/Sect%20C%20Water%20Conveyance/C-7_Temporary%20Barrier%20Diversion.dwg | 429 | rate_limited |
| https://mde.maryland.gov/programs/water/StormwaterManagementProgram/Documents/erosion%20sediment%20control%20details/Sect%20C%20Water%20Conveyance/C-8_Mountable%20Berm.dwg | 429 | rate_limited |
| https://mde.maryland.gov/programs/water/StormwaterManagementProgram/Documents/erosion%20sediment%20control%20details/Sect%20C%20Water%20Conveyance/PDF%20Files/C-6_Clear%20Water%20Diversion%20Pipe.pdf | 429 | rate_limited |
| https://mde.maryland.gov/programs/water/StormwaterManagementProgram/Documents/erosion%20sediment%20control%20details/Sect%20C%20Water%20Conveyance/PDF%20Files/C-7_Temporary%20Barrier%20Diversion.pdf | 429 | rate_limited |
| https://mde.maryland.gov/programs/water/StormwaterManagementProgram/Documents/erosion%20sediment%20control%20details/Sect%20D%20Erosion%20Control/D-1_Pipe%20Slope%20Drain.dwg | 429 | rate_limited |
| https://mde.maryland.gov/programs/water/StormwaterManagementProgram/Documents/erosion%20sediment%20control%20details/Sect%20D%20Erosion%20Control/D-2_Stone%20Check%20Dam.dwg | 429 | rate_limited |
| https://mde.maryland.gov/programs/water/StormwaterManagementProgram/Documents/erosion%20sediment%20control%20details/Sect%20D%20Erosion%20Control/D-4-2_Plunge%20Pool.dwg | 429 | rate_limited |
| https://mde.maryland.gov/programs/water/StormwaterManagementProgram/Documents/erosion%20sediment%20control%20details/Sect%20D%20Erosion%20Control/PDF%20Files/D-1_Pipe%20Slope%20Drain%201OF2.pdf | 429 | rate_limited |
| https://mde.maryland.gov/programs/water/StormwaterManagementProgram/Documents/erosion%20sediment%20control%20details/Sect%20D%20Erosion%20Control/PDF%20Files/D-3-1_Riprap%20Inflow%20Protection.pdf | 429 | rate_limited |
| https://mde.maryland.gov/programs/water/StormwaterManagementProgram/Documents/erosion%20sediment%20control%20details/Sect%20D%20Erosion%20Control/PDF%20Files/D-3-2_Gabion%20Inflow%20Protection.pdf | 429 | rate_limited |
| https://mydocs.dot.ga.gov/info/gdotpubs/ConstructionStandardsAndDetails/Forms/AllItems.aspx | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/City-Services/Transportation-Streets-Traffic/Streets-and-Traffic/Engineers-Builders-Contractors/PavingDrainageWaterSewer-Details | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/erosion-control/area-inlet-protection.dwg | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/erosion-control/area-inlet-protection.pdf | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/erosion-control/curb-inlet-protection.dwg | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/erosion-control/curb-inlet-protection.pdf | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/erosion-control/filter-bag-for-dewatering.dwg | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/erosion-control/filter-bag-for-dewatering.pdf | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/erosion-control/filter-fabric-curb-inlet-protection.dwg | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/erosion-control/filter-fabric-curb-inlet-protection.pdf | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/erosion-control/rock-check-dam.dwg | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/erosion-control/rock-check-dam.pdf | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/miscellaneous/curb-drain.dwg | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/miscellaneous/curb-drain.pdf | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/miscellaneous/overflow-flume.dwg | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/miscellaneous/overflow-flume.pdf | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/miscellaneous/subdrains.dwg | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/miscellaneous/subdrains.pdf | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/pipes-and-connections/pipe-collars.dwg | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/pipes-and-connections/pipe-collars.pdf | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/pipes-and-connections/rcp-storm-pipe-embedment.dwg | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/pipes-and-connections/rcp-storm-pipe-embedment.pdf | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/pipes-and-connections/storm-drain-connection-to-existing-drainage-structure.dwg | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/pipes-and-connections/storm-drain-connection-to-existing-drainage-structure.pdf | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/pipes-and-connections/storm-drain-connection-to-existing.dwg | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/pipes-and-connections/storm-drain-connection-to-existing.pdf | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/structures/curb-inlet.dwg | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/structures/curb-inlet.pdf | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/structures/drop-inlet.dwg | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/structures/drop-inlet.pdf | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/structures/recessed-inlet.dwg | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/structures/recessed-inlet.pdf | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/structures/storm-drain-junction-box.dwg | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/structures/storm-drain-junction-box.pdf | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/structures/storm-drain-manhole-cover-and-frame.dwg | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/drainage/structures/storm-drain-manhole-cover-and-frame.pdf | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/paving/curb-and-gutter/valley-gutter.dwg | 403 | bot_blocked_403 |
| https://www.arlingtontx.gov/files/assets/city/v/1/public-works/documents/pavingdrainagewatersewer-details/pavingdrainage/paving/curb-and-gutter/valley-gutter.pdf | 403 | bot_blocked_403 |
| https://www.mass.gov/lists/construction-details | 403 | bot_blocked_403 |
| https://www.oaklandca.gov/Public-Safety-Streets/Engineering-Public-Infrastructure-Permits/Standard-Details-for-Public-Works-Construction | 403 | bot_blocked_403 |
| https://www.oaklandca.gov/files/assets/city/v/1/public-works/documents/watershed/app-f-gsi-details_10242025_final.pdf | 403 | bot_blocked_403 |
| https://www.tucsonaz.gov/files/sharedassets/public/v/1/transportation-and-mobility/dtm/documents/divisions/floodplain/stormwater/cot_pcrfcd_gi_lid_site_guidance_final_draft.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/Departments/Engineering/Standard-Details-Listing | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/1/departments/engineering/stormwater-drainage/sd-17-pazd-cip-reinforced-concrete-apron.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/1/departments/engineering/street/st-45-manhole-ht-adj-preservation-projects-only.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/12/departments/engineering/general/g-10-trench-backfill-guidelines.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/2/departments/engineering/general/g-20-pipe-through-casing-detail.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/2/departments/engineering/watershed-protection/wp-8-erosion-control-blanket-details.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/2/departments/engineering/watershed-protection/wp-9a-sedimentation-outlet-structure.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/2/departments/engineering/watershed-protection/wp-9b-sedimentation-outlet-structure.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/4/departments/engineering/sidewalks/sw-20-tree-grate-details.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/4/departments/engineering/watershed-protection/wp-3-rock-check-dam.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/4/departments/engineering/watershed-protection/wp-4-stone-outlet-sediment-trap.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/5/departments/engineering/stormwater-drainage/sd-15-concrete-pilot-channel.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/5/departments/engineering/stormwater-drainage/sd-4-standard-inlet-side-section.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/5/departments/engineering/stormwater-drainage/sd-7-standard-inlet-trough.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/5/departments/engineering/stormwater-drainage/sd-8-concrete-collar-for-storm-pipe.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/5/departments/engineering/street/st-11-manhole-lid-height-adjustment-a.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/6/departments/engineering/stormwater-drainage/sd-16-concrete-sloping-channel-drop-structure.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/6/departments/engineering/stormwater-drainage/sd-2-standard-inlet-plan-view.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/6/departments/engineering/stormwater-drainage/sd-3-standard-inlet-front-section-view.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/6/departments/engineering/stormwater-drainage/sd-5-standard-recessed-inlet-plan-view.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/6/departments/engineering/street/st-12-manhole-lid-height-adjustment-b.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/6/departments/engineering/street/st-31-trench-bkfill-with-clsm-embdmnt.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/7/departments/engineering/stormwater-drainage/sd-6-standard-recessed-inlet-side-section.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/7/departments/engineering/watershed-protection/wp-7a-inlet-protection-general-notes.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/7/departments/engineering/watershed-protection/wp-7b-filter-weir-curb-inlet-protection.pdf | 403 | bot_blocked_403 |
| https://www.waco-texas.com/files/sharedassets/public/v/8/departments/engineering/stormwater-drainage/sd-14-concrete-lined-channel.pdf | 403 | bot_blocked_403 |
