# Changelog

Dataset versions use `YEAR.MONTH.PATCH`. The site always serves the latest version; the files listed on [/data/](https://www.stormwateratlas.com/data/) are rebuilt on every deploy.

## 2026.12.58 — 2026-12-16: counts in dataset.json labeled correctly

- **`records_with_own_rules`** in `dataset.json` and `dictionary.json` now counts records with their own rules (coverage basis `own` or `issuer`). It used to count every record except stand-ins; that number is now `records_excluding_stand_ins`, and it stays the base of the dictionary's fill rates.
- **`ai_reviewed_values`** now counts the values in `values.csv` that carry a verdict from the second AI review pass. The 249 rows of `ai-reviews.csv` (state-level values reviewed by AI for the model manual) are now `model_manual_evidence_values`; `hand_checked_values` keeps that old number as a deprecated alias.
- **MCP `search_requirements`** results now carry the AI review verdict as `ai_review`; `hand_review` stays as a deprecated alias with the same value.
- No values changed.

## 2026.12.57 — 2026-12-16: clearer names for AI-reviewed values

- **`ai_reviewed_only` replaces `hand_checked_only`** in the MCP tool `search_requirements`. The filter returns values that a second AI pass re-read against their source quote; no person checked them, so the old name misled. `hand_checked_only` still works as an alias.
- **`/data/ai-reviews.csv` replaces `/data/hand-checks.csv`** (same content). The old file name is still written so existing links keep working. `dataset.json` gains `ai_reviewed_values`; `hand_checked_values` stays as an alias.
- **Model manual, grade E1:** now defined as the most common value among the state manuals reviewed, not "the value most states use". The count printed beside each E1 value shows how many states use it, and for several criteria that is fewer than half.
- No values changed.

## 2026.12.56 — 2026-12-16: permits being reissued

- **New page, [What's changing](https://www.stormwateratlas.com/changes/):** EPA's proposed 2027 Construction General Permit (key dates, what the proposal would change, which records depend on it) and 10 state construction permits that are in draft, about to expire or administratively continued (FL, ID, IN, MO, MS, NE, NJ, NV, WI, WY). The list is in `data/regulatory/tracker.json`.
- **`depends_on` tags:** training records that rely on a permit being reissued now name it. DC, MA, NH and NM (which quote the EPA 2022 CGP) and the EPA inspector course carry `epa-cgp-2022`; CT, ID, IL, TN and UT, whose permits accept the EPA course, carry `epa-cgp-inspector-course`. No values changed.
- **Weekly regulatory watch** (`.github/workflows/regulatory-watch.yml`): checks the EPA and state permit pages and the Federal Register, and opens a `regulatory-watch` issue when something changes. It never edits data.

## 2026.12.55 — 2026-12-16: Tennessee training link

- **TNEPSC (`tn-tnepsc`):** the program link now goes to https://tnepsc.org/index.asp?vp=1. The bare tnepsc.org address set in 2026.12.53 redirects to the old tnstormwatertraining.org portal.

## 2026.12.54 — 2026-12-16: hand-downloaded files; NH state manual

- **Own standards now shown instead of stand-ins:** Gary (2004 City Infrastructure Standards and Specifications Manual, storm water Section 2; 2 values), Polk County (Land Development Code Ch. 7, Sec. 740; 1 value), Broward County (Code Ch. 27 Art. V, Sec. 27-200; design storms only) and Tallahassee (LDC Ch. 5, Sec. 5-86; 2 values). The city and county code prints came from Municode.
- **New state records:** the New Hampshire Stormwater Manual (NHDES, February 2025; 11 values). Nashua is now linked to it, since its Land Use Code names that manual. The SDDOT Water Quality Enhancement Program Design Manual is also new, with no post-construction values because it covers construction-phase controls only. Pierre's code requires it, so Pierre now links to it.
- **Adoption confirmed:** Hollywood FL's zoning code requires drainage reports to comply with SFWMD criteria, so it is now a regional link.
- **Newer edition:** the Contra Costa C.3 Guidebook record is rebuilt from the June 2025 revision of the 9th Edition. Its values are unchanged and now cite the new pages. The Concord CA and Contra Costa County member records follow it.
- **Checked, not changed:**
  - Pearland: the 2021 council packet is a discussion item, not the adopted amendment.
  - Laredo: the compare report is between two drafts.
  - Augusta: the file is the ordinance, not the Technical Standards Handbook.
  - Flint: the stormwater program document has no numbers.
  - Cheyenne: neither file has design criteria.
  - New Haven: the permit application names no manual.
- **Stand-ins left: 13.**

## 2026.12.53 — 2026-12-16: Tennessee and Utah training links

- **TNEPSC (`tn-tnepsc`):** the program link now goes to https://tnepsc.org/, run by the Tennessee Water Resources Research Center at the University of Tennessee, instead of the stale tnstormwatertraining.org portal.
- **Utah RSI (`ut-rsi`):** the program link now goes to USU LTAP's page on the Registered Stormwater Inspector requirements instead of the list of registered inspectors, and the provider reads "Utah State University LTAP".

## 2026.12.52 — 2026-12-16: stand-ins replaced, adoptions confirmed, newer editions

- **Own manuals now shown instead of stand-ins (13 places, 54 values):** Los Angeles (LID Handbook 2016), Albuquerque (Development Process Manual 2020, Ch. 6), Billings (2018 manual with 2025 addendum), Bakersfield (Design Manual Division 3, 2021; scanned, OCR text checked against page images), El Monte (LID ordinance; OCR), Sterling Heights (2023 standards), Montgomery County MD (DPS design specifications), Boston (BWSC 2013 guidance), Orange County FL (LID Manual 2023), Tarrant County (Engineering Standards Manual 2023), Salt Lake City (2012 design manual), Concord NH (Subdivision Regulations Sec. 23), and a new Macomb County record (2024 stormwater standards) that Warren adopts by code.
- **Adoption confirmed from the place's own code:** Irving (NCTCOG iSWM), Henderson (Clark County regional manual), Lee County (SFWMD), Jersey City (NJ BMP Manual), Warren (Macomb County). These are now regional or state links instead of stand-ins.
- **Relinks:** Scranton and Harrisburg now point to the 2006 Pennsylvania BMP Manual that their ordinances name.
- **Newer editions:** Colorado Springs adds the July 2025 Chapter 8 (4-Step Process); the Central Oregon manual adds its Chapter 2.
- **Still stand-ins (19):** places whose code names no manual already in the Atlas, or whose code or manual sites block downloads (list kept for a later pass). Glendale CA stays a stand-in because its code only says the LA County manual "may" be referenced.
- Every new quote was checked against its source text; new records are marked for review.

## 2026.12.51 — 2026-12-15: Brownsville's own drainage policy

- **Brownsville** now shows its own Drainage Policy (Engineering Department; approved by the City Commission on June 20, 2023) instead of the San Antonio stand-in. It sets detention for the 2-, 10-, 25- and 50-year storms (release at the 10-year pre-development rate), storm sewers for the 10-year storm checked at the 50-year, and the Rational / SCS unit hydrograph methods. It has no water-quality volume or practice design values, so no numeric parameters are recorded. Every quote was checked against the PDF and the record is marked for review.

## 2026.12.50 — 2026-12-15: Coverage gaps, follow-up (manuals saved by hand, Vermont 2017, code checks)

- **Places that now show their own manual** (saved by hand from sites that block scripts; same checks as batch B, every record marked for review): Montgomery (Post Construction Stormwater Management Technical Memorandum, January 2026; the scanned 1981 manual was read with OCR but is not cited by the memo), Pearland (Engineering Design Criteria Manual, October 2020), Franklin TN (BMP Manual 2021), Yuma (Drainage Policy, Ordinances 1670 and 1836) and Asheville (Standard Specifications and Details Manual, Section 8 Stormwater, revised June 2025).
- **Vermont** now shows the adopted 2017 Vermont Stormwater Management Manual Rule and Design Guidance instead of the 2016 legislative draft. Length-to-width (3:1) and swale slope (5%) change; permeable pavement storage, wetland detention, green roof slope and the device verification programs are added. Burlington and Montpelier follow.
- **Brownsville** is a clean stand-in for the San Antonio manual (its record had a Brownsville title on San Antonio's PDF). Its stormwater ordinance (Ch. 46 Art. V) was read and sets no design criteria; its 2023 Drainage Policy is not yet in the Atlas.
- **City codes read:** Evansville adopts the Indiana Storm Water Quality Manual (§ 16.20.140), now state manual; Jefferson City requires the APWA/MARC BMP manual (Sec. 31-200), now regional manual; Jackson MS and Cleveland set their own rules or only the state construction permit and stay stand-ins.

## 2026.12.49 — 2026-12-15: Coverage gaps, batch D (scanned manuals, Gilbert, Bridgeport, 27 coverage rechecks)

- **Scanned manuals, read with OCR (Tesseract 5.4):** ARDOT Drainage Manual (1982, new state record; design storms and methods only, its stormwater-management chapter was never issued), City of Cincinnati Stormwater Management Design Manual (1990) and City of Casper Stormwater Management Design Manual. Quotes are copied from the OCR text and every number was checked against the page image.
- **Gilbert** now shows its own Public Works and Engineering Standards (January 2026, Chapter 3 Storm Drainage) instead of the Maricopa County stand-in, and **Bridgeport** its own Stormwater Management Manual (revised June 2022) instead of the Connecticut manual.
- **27 places whose adoption could not be checked before were rechecked** against their own codes and sites:
  - Confirmed as adopting the state manual, with the adopting text: Scranton, Harrisburg, Newark, Paterson, Nashua, Portland ME, Cary, Youngstown and Burlington.
  - Now stand-ins, because the place has its own manual not yet in the Atlas: Montgomery, Asheville, Augusta, Concord NH and Tarrant County (Franklin, Yuma, Pearland and Brownsville were already stand-ins).
  - Now stand-ins, because adoption could not be confirmed: Akron, Cleveland, Evansville, Gastonia, Jackson MS and Jefferson City (Flint and Springfield IL stay stand-ins).

## 2026.12.48 — 2026-12-15: Coverage gaps, batch C (manuals that block scripted downloads)

10 manuals that the agencies' sites block from scripts were downloaded by hand from the official sites and added the same way as batch B: verbatim quote and PDF page for every value, checked against the page text and re-read against the PDF (47 values, all in `data/qa/value-review.json`; every record has `needs_human_review`).

- **New records:** Central Oregon Stormwater Manual (2010 revision; Bend adopts it through its 2026 Design Standards, so `bend-or` now shows it as a regional manual) and the City of Oceanside BMP Design Manual (January 2022).
- **Places that now show their own manual:** Fort Collins (Stormwater Criteria Manual, November 2026), Greensboro (April 2025), Stamford (2020), Waco (January 2025), Port St. Lucie (Engineering Standards, 2nd edition 2026), Gainesville (EDCM 2022), Bryan/College Station (Unified Stormwater Design Guidelines 2020) and Laredo (UDC Article 4 Section 24.4.6, Draft 6; marked as a draft).
- Not added: Gilbert (the downloaded 2026 supplement is a construction specification with no design criteria), and three scanned manuals with no text layer (ARDOT drainage manual, Cincinnati, Casper), which need OCR.

## 2026.12.47 — 2026-12-15: Coverage gaps, batch B (missing manuals added)

42 manuals that were missing from the Atlas are added from their official PDFs. Every value has a verbatim quote and PDF page, was checked against the page text, and was re-read against the PDF before it went in (229 values, all marked for review in `data/qa/value-review.json`; every record has `needs_human_review`).

- **16 new records:** Orange County (Santa Ana Region) TGD, County of San Diego BMP Design Manual, Escondido, Contra Costa C.3 Guidebook, Sacramento Region Stormwater Quality Design Manual, Modesto, Pueblo, Abilene, Oklahoma City, Little Rock, Multnomah County, Utah DEQ LID guide, and the CDOT, MoDOT (EPG Category 748), NDOT and VTrans drainage/hydraulics manuals.
- **26 places get their own manual** in place of a stand-in or another body's manual: Indianapolis, Tempe, Glendale AZ, Pierce County, Snohomish County, Greenville County, Richland County, Juneau, Fayetteville, Dallas, Colorado Springs, Davenport, Gwinnett County, Birmingham, Missoula, Chula Vista, Lafayette LA, Olympia, Las Cruces, Greenville SC, Grand Prairie, Tampa, Cambridge, Helena, Sioux Falls and Huntsville.
- **Issuer records:** the iSWM record moves from `dallas-tx` to `nctcog-iswm-tx` and the Alabama LID Handbook from `huntsville-al` to `al-adem-lid-handbook`, keeping all values; places that adopt them follow.
- **8 places linked:** Irvine, Santa Ana, Fullerton, Garden Grove, Huntington Beach and Orange (North Orange County TGD), and Concord and Contra Costa County (C.3 Guidebook), each with the adopting text.
- Aliases that counted Irvine, Santa Ana and Multnomah County as covered by other records are removed.
- Not added (blocked to scripts, scanned without text, or no manual found): Salt Lake County, Fort Collins, Central Oregon Stormwater Manual, Laredo, Gilbert, Gainesville, Oceanside, ARDOT, Cincinnati, Casper, Greensboro, Stamford, Waco, College Station and Port St. Lucie. Those places keep their current entries.

## 2026.12.46 — 2026-12-15: Coverage gaps, batch A (places linked to manuals already in the Atlas)

This version closes the coverage gaps that need no new manual (completeness lists in `data/qa/review-2026-12/second-pass/completeness.json` on the `full-review-2026-12` branch). Each new place was checked on its own code or website for a sentence adopting the manual; where that sentence could not be read, the place is shown with the manual as a stand-in, which does not count as covered.

- 58 places added as shared-manual members (copies of the representative's values): 17 adopt a state manual (for example Virginia Beach, Hampton, Newport News, Portsmouth, Henrico, Chesterfield and Prince William counties on the Virginia handbook; Anne Arundel, Baltimore and Howard counties on the Maryland manual; Cobb and Clayton counties and Columbus on the Georgia manual), 20 adopt a regional manual (for example St. Petersburg, Hillsborough, Pasco, Manatee and Sarasota counties on the SWFWMD handbook; Fort Lauderdale and Palm Beach County on SFWMD; Riverside and Moreno Valley on the Santa Ana WQMP; Berkeley and Hayward on the Alameda C.3 guidance; Lakewood and Arapahoe County on the MHFD manual; Kansas City, Kansas and Kansas City, Missouri on the MARC BMP manual), and 21 are stand-ins (the place has its own manual not yet in the Atlas, such as Indianapolis, Tempe, Pierce and Snohomish counties and Greenville and Richland counties, or the adopting text could not be read, such as Henderson, Irving and Montgomery County).
- Records under the wrong name: the County of Los Angeles LID manual moves to `los-angeles-county-ca`, the Bernalillo County guide to `bernalillo-county-nm`, the South Broward Drainage District manual to `south-broward-drainage-district-fl` and the Montana MS4 post-construction manual to `mt-postconstruction-bmp`; the City of Los Angeles, Albuquerque, Broward County and Billings pages now show them as stand-ins (each city has its own manual). The Washtenaw County Water Resources Commissioner rules move to `washtenaw-county-mi` (Ann Arbor adopts them, regional manual) and the Kern County drainage standards to `kern-county-ca` (Bakersfield has its own manual and shows them as a stand-in). Boston, Salt Lake City and Jersey City are stand-ins (plans and reports, not design manuals). CASQA is no longer coded as a state agency, DC's guidebook is state level, and the KYTC manual is noted as a construction-phase manual. Values were kept in every case.
- West Palm Beach, Boca Raton, Hialeah and Port St. Lucie now use the adopted 2024 SFWMD Applicant's Handbook Volume II already in the Atlas instead of a 2010 draft.
- Coverage aliases that counted Henderson, North Las Vegas, Irving, St. Petersburg, Fort Lauderdale, Hollywood, Broward, Hillsborough, Montgomery (MD), Riverside, Berkeley, Hayward, Gilbert, Glendale, Tempe, Los Angeles County and Bernalillo County as covered by another place's record were removed; those places now have their own entries.

## 2026.12.45 — 2026-12-15: Full review, batch 5 (second pass of the other databases)

This version applies the December 2026 second pass, which re-read the criteria check tables, program results, the credential map, the design library and the shared-manual basis of 114 places (verdicts in `data/qa/review-2026-12/second-pass/` on the `full-review-2026-12` branch). No manuals, programs or detail sources were added; the completeness gap lists are pending a decision. `npm run qa:evidence`: 0 records fail.

- Criteria check tables (1,406 values): 16 values corrected (for example Charleston open channels 25-year, not 10); 83 labels fixed (65 requirements are recommendations, marked typical; 18 recommendations are requirements, marked ok); 31 rows that quote a different criterion (worked examples, sanitary sewers, construction sediment basins, driveway culverts) are now excluded with the reason; 174 page references or quotes corrected. Left as they are: 21 values whose quote is not in the stored text (mostly records that hold only part of a manual: New Jersey, Iowa Section 1, Cook County, Memphis), 13 marked unsure and 4 that could not be opened. The criterion classifications were rebuilt.
- Programs (733 figures): 76 page or section cites corrected, 16 misleading labels rewritten (Los Angeles' 96.4% and 88% are the share of catch basins with full-capture devices, not trash reduction; the Massachusetts MS4 cost memo is about the 2014 permit; Seattle's 42% is out of compliance within 3 years), Seattle RainWise corrected (the infographic does list 758 rain gardens), and 15 dead source links moved to the current or archived copy. 13 figures whose source could not be opened are unchanged.
- Credentials: 9 states moved to the permit now in force (AK, CT, IA, NV, OK, RI, OR, SC, KY), with new quotes; Connecticut no longer accepts five years' experience alone. Tennessee now lists all four accepted routes (credential options); DC's rainwater-harvesting inspector routes to ASSE 21000; Houston joins the local rules (a Texas PE certifies the annual Storm Water Quality permit renewal). Montana and Ohio links fixed; 6 roles added (RI, CA and OR inspectors or preparers, AL QCP, VT engineer); EnviroCert, Utah, New York and Charlotte program links updated.
- Design library: Chattanooga SD-310.01 is an Odor Control Structure and the Gastonia headwall sheet is 71C-23, a single pipe headwall; 5 more titles and MnDOT 4161F corrected; 10 Colorado Springs links now go to the PDF instead of a landing page; DDOT's green infrastructure sheets link the standards PDF (the page returns 404); 28 GDOT sheets (404, no new location) and 28 CTDOT sheets (link is the standards index, not the sheet) are marked so the site does not offer them as the owner's file.
- Shared manuals: 28 places that publish their own manual now show the shared manual as a stand-in (for example Dallas, Colorado Springs, Fort Collins, Gwinnett County, Birmingham, Huntsville, Greensboro, Tampa); New Haven and Tallahassee set their own criteria (stand-in); Des Moines adopts the Iowa manual by code (state manual); Bend and Pierre notes name the manual they actually use.
- Model manual: the state counts now describe this version. 3.2: 2 states use 1.2 in (was 3); 5.4: 24 in is 8 of 23 states (was 9 of 24); 6.0.1: 72 h is 11 of 25 states and 9 use 48 h, and the regional drawdown pattern is no longer suggestive (p = 0.26, was 0.09), so Section 11 and Appendix A say so; 6.1.1: 4 more states require 27–48 in. `data/national/hand-checks.json` takes the 10 state values corrected or removed in batches 2-4.

## 2026.12.44 — 2026-12-15: Full review, batch 4 (full pass of every reviewed value)

This version applies the December 2026 full pass, which re-read 1,316 values in 242 records against their source PDFs (verdicts in `data/qa/review-2026-12/rc-full-pass.json` on the `full-review-2026-12` branch: 975 verified, 307 partly right, 22 wrong, 6 not found, 4 unsure, 2 could not be opened). Every new or replaced quote was checked against the text of the cited document (`npm run qa:evidence`: 0 records fail). 181 records changed directly and 23 shared-manual places follow them.

- Values corrected: Kansas City MARC BMP manual drawdown 72 h maximum (was 40; Independence follows), Clarksville water-quality depth 1.1 in (was 1.11), VDOT length-to-width 2:1 minimum (was 3), Connecticut swale slope 2% maximum (was 5), Long Beach swale slope 1% minimum (was 2); Pennsylvania's 18 in permeable-pavement storage removed (it belongs to another row of Table 3-90).
- Partly right numbers (42, plus copies) keep their value and are marked weak with the reviewer's note, e.g. Houston's 48 in separation applies to infiltration trenches only and Peoria's 42 in to combined-sewer areas only.
- Criteria rewritten from the PDF: 84 peak-flow method lists now name methods only (many held chapter topics, criteria or design storms, e.g. Bellevue, Fairfax County, Winston-Salem); 59 design-storm lists and 45 sets of storm purposes, 63 BMP category lists, 16 software lists and 14 water-quality-volume descriptions were corrected, with items the manual requires added and unsupported ones dropped.
- Quotes: 626 quotes replaced and 282 page references corrected with the passage the reviewer found, 318 copies in places that share those manuals updated, and 21 values that had no quote now have one.
- Links: South Salt Lake, WVDOH, Lawrence and San Antonio point at the current copy of the same edition (the old links return 404); NYSDOT Chapter 8 now cites Revision 104 (April 2026); KDOT cites the full Drainage Design Manual page (Sections 1-7) instead of Section 1 only; FHWA HDS-4, HEC-14, HEC-15, HEC-21, HEC-22 and HEC-24 were read from official mirrors because fhwa.dot.gov did not respond. St. Louis now records that MSD adopted Chapters 3 and 5 of the 2000 Maryland Stormwater Design Manual for BMP design.
- Correction to the review itself: the first read of 161 values in 33 records used superseded PDF links from an older source list; they were re-read against each record's current edition before any fix was made.
- Not changed: New Jersey's BMP categories and its 1.25 in / 2-hour water-quality storm (Chapter 5 could not be opened), Austin (the Environmental Criteria Manual is behind a bot check), and practices with no key in the BMP ontology (filter strips, dry wells, rainwater harvesting), which were left out rather than given new keys. The model manual's state counts (5.2, 5.4, 6.0.1, 6.1) still describe 2026.12.41.

## 2026.12.43 — 2026-12-15: Full review, batch 3 (new editions, quotes, remaining fixes)

This version finishes the December 2026 full review. It moves records to manuals that have been superseded since they were ingested, adds quotes to values that had none, and applies the remaining confirmed flags. Every new or replaced quote was checked against the text of the cited edition (`npm run qa:evidence`: 0 records fail, up from 199 passed / 157 warnings to 233 passed / 123 warnings). The paper's analyzed set (own and issuer records, by its qualifier rules) goes from 419 to 429 values.

- New editions: 36 records now cite the current edition of their manual, and 6 records that copy one of them follow it (Tampa follows SWFWMD; Akron, Cincinnati, Cleveland, Toledo and Youngstown follow Ohio's reissued Rainwater and Land Development chapters). Among them are Houston (IDM Chapter 9, March 2026), Ohio RLD, Virginia, SWFWMD Applicant's Handbook Vol. II (adopted 10-31-25), Lacey, Tacoma, Memphis (Third Edition), Peoria, Fargo, Anchorage, Charlotte, Cook County, Iowa SUDAS Chapter 1, Illinois Urban Manual, Portland, Oregon, Sacramento, Phoenix, Mesa, Milwaukee, Norfolk, Winston-Salem and several DOT drainage manuals. Lakeland, which cites the same SWFWMD handbook, joins its shared-manual group; Seattle keeps its 2021 record because the July 2026 manual is already in the Atlas as its own record.
- Values read from the new editions: New Jersey separation to seasonal high water 12 in (was 24; Paterson follows); Ohio water-quality depth 0.9 in and bioretention media 24 in (were 0.75 and 30); Houston water-quality depth 1.0 in of rainfall (was 0.5), ponding 9 in (was 6) and media 24 in; Peoria separation 42 in and water-quality depth 1.0 in of runoff; St. Louis water-quality depth 1.25 in (was 1.14; MSD's 2027 rules take effect 2027-01-01); Virginia extended detention 24 h is a design value, not a minimum; Fargo extended detention 24 h minimum and drawdown 72 h maximum added; Lacey media 18 in and separation 60 in added; Memphis drawdown removed (the Third Edition sets none). Tacoma's manual is now deemed equivalent to Ecology's 2024 Western Washington manual.
- In all, 112 values changed, 28 removed and 10 added across 204 records; 54 records' design storms and their purposes were corrected; 51 practice mentions the manual does not support were removed.
- Quotes: 382 fields that had no quote now have one, and 703 quotes were added or replaced in all (including per-practice quotes for practice mentions). Quotes taken from a superseded edition were replaced from the new one or removed.
- Qualifiers fixed from the PDF: Reno extended detention is a minimum and Las Vegas and Santa Barbara design values (were ranges); Spokane ponding is a maximum; Minnesota 2008 media depth is a minimum.
- Programs: Seattle RainWise period, Seattle inspection rate, Maryland caveats, Prior Lake, NYC green infrastructure totals ($2.83B against the $3.5B milestone by 2040), Massachusetts MS4, WKU survey year, Boston 2024 figures, Baltimore (over 1 million lb in 2023) and Philadelphia Green City, Clean Waters Year 15 updated from their sources.
- Not changed, pending a decision or access: the MARC/Kansas City BMP manual (APWA 5600 is a different publication and MARC still lists the 2012 manual as adopted), ODOT drainage (the newer file is only in an archive folder), Tahoe (only Chapter 5 was reissued), Rochester MN (no newer edition), the Minnesota Stormwater Manual (the current edition is a wiki behind a bot check) and 15 flags marked unsure. The model manual's state counts (5.2, 5.4, 6.0.1, 6.1) still describe 2026.12.41.

## 2026.12.42 — 2026-12-15: Full review, batch 2 (the paper's analyzed values)

The paper cites 2026.12.41; that version is kept unchanged on the branch `dataset-2026.12.41` (commit 0838711) so its numbers can be reproduced. This version corrects values in the seven parameters the paper analyzes, each read against the cited PDF page in the December 2026 full review. The analyzed set (own and issuer records, by the paper's qualifier rules) goes from 436 to 419 values.

- 56 of the paper's values corrected, requalified or removed, and 11 more values in the same seven parameters that were outside the analyzed set. Records that adopt a corrected manual (21 copies, e.g. the New York, Washington, Mississippi and Massachusetts cities) follow it.
- Numbers that did not match their own quotes: El Paso drawdown 72 h (was 24), Fremont drawdown 72 h and separation 60 in, Western Washington drawdown 48 h, Lansing drawdown 48 h, Mississippi drawdown 120 h and infiltration 0.52 in/hr, Ohio separation 36 in, Maine separation 36 in.
- Practice-specific numbers replaced by the general rule: Fort Wayne media 48 in, New York media 30 in, Springfield media 24 in, Tacoma separation 60 in, Raleigh separation 24 in, Clean Water Services media 18 in, Pinellas media 24 in, New York water-quality depth 1.0 in minimum (1.2 in was a worked example).
- Removed as not this requirement: engineered-media rates filed as native-soil infiltration (Fremont, San José, Harris County and its adopters, Long Beach, San Bernardino, Vancouver, Eugene), construction sediment basins (Caltrans, Denton), flood detention (Topeka, Oakland, Chesapeake), fee credits and pool sizing (Lancaster, Pennsylvania 1.2 in), Orlando's pavement-base clearance, Madison's green-infrastructure capture, Las Vegas's WEF input depth, RG-348's swale depth below grade.
- Qualifiers and bases fixed: NJDOT, Massachusetts draft, Fort Worth and Clarksville extended detention are minimums; Michigan and Pennsylvania 2006 depths are runoff; Wichita, VDOT (now 1.0 in), Boston and Hawaii DOT depths are rainfall; Columbia and Alabama ponding are design values, not maximums; Tacoma's 3 in/hr is a maximum.
- Kept with a better quote or marked weak: Montana DEQ-8, Chattanooga, Frisco, West Virginia (quotes replaced); Lincoln, Portland, Amarillo, Wichita channel protection and Tahoe (practice-specific, verdict weak).
- Not yet done: the 26 superseded manuals that hold paper values are being reread from their new editions, and the model manual's state counts (5.2, 5.4, 6.0.1, 6.1) still describe 2026.12.41.

## Data, 2026-12-15: Full review, batch 1 (values outside the paper's analysis)

A full review read each value against its stored quote, then reread every flagged value against the source PDF. This batch fixes the flags the PDF confirmed, limited to fields the paper does not analyze. The paper's 436 analyzed values are unchanged; this was checked against values.csv before and after.

- Numbers corrected: Chattanooga green roof media minimum 2.5 in (was 2); Lexington and Vermont wet-pond length-to-width 3:1 (was 2:1, the wetland or sand-filter rule); MARC/KC BMP manual wet-pond permanent pool max 12 ft (18 in was the wetland pool; Independence follows); Louisville green roof media minimum 3 in (was 6); Arlington TX swale slope is a 2% minimum, not a maximum.
- Removed as the wrong requirement: Lancaster SWMF length-to-width (downspout disconnection area), Lexington green roof 12 in (a credit cap), Oakland and Phoenix 4 ft swale widths (conveyance ditches), Fort Worth 4 ft pool depth (low-relief note; also on Dallas, Grand Prairie, College Station and Waco).
- Water-quality method text rewritten from the PDF for Albuquerque, Overland Park, Jersey City, MassDOT, Louisville and Las Vegas; Ohio's runoff-coefficient formula is now cubic as printed; cleared where the manual has no water-quality volume method (MDOT SHA, Rockford, Shreveport, FL inspector manual, Anaheim, Bakersfield).
- Design storms: MassDOT 2, 10, 100 (no 5- or 25-year); Salem 2, 10, 25, 100; Broward adds the 10-year; South Carolina BMP field manual and West Virginia manual cleared (no design storms set).
- Methods and software: Georgia (and its 7 adopting places) lists Rational, NRCS TR-55 and USGS regression; Caltrans construction uses the Rational formula (RUSLE2 is a soil-loss equation); Anchorage and KYTC list models as examples, not required software, so they are cleared.
- Programs: Tulsa is CRS Class 1 (45%) since 2021; Washington behavior-change synthesis notes the source's 57% does not match 18 of 35; Charlotte buyouts scale and caveat match the county page; Seattle sweeping scale no longer says citywide; Prince George's Clean Water Partnership adds the 2022 figures.

## Site, 2026-12-15: MCP search covers the reviewed tables; tool-call logging

- The MCP tool `search_requirements` now also searches the criterion tables reviewed against the source manuals for the model manual (det, conv, hyd, sd, pt, fp and esc checks, about 1,400 values), not only values.csv. Each result says which table it came from, its model-manual clause and whether the manual states it as a requirement (`ok`) or a recommendation (`typical`); excluded rows and stand-in records are left out as before. Values whose requirement name matches the query come first. A search for "freeboard" now finds 152 values instead of 2.
- `search_model_manual` no longer returns nothing when no provision contains every word: it falls back to the provisions with the most of the words and says so. Its own example, "drawdown bioretention", now returns results.
- New file /data/criteria.json: label, unit, group and model-manual clause for every criterion key used in the *-checks.csv files.
- The Worker logs one line per MCP tool call with the tool name, the argument names (not their values) and whether it succeeded, so Workers Logs show which tools are used.

## Data, 2026-12-15: Vermont construction permit updated to 2025

- Vermont's credential entry (/data/training/requirements.json) now cites Construction General Permit 3-9020 effective June 20, 2025, which replaced the 2020 permit. The On-Site Plan Coordinator rule moved from Subpart 4.2.A to 3.3.1.A and still names no credential, so Vermont stays "No credential named". A note records the 2025 permit's new line that a moderate-risk EPSC Plan is to be prepared by a certified engineer.

## Site, 2026-12-10: Blind inter-rater check on the review page

- The private /review/ page has a second tab, "Blind check (20)" (or open the review link with `?blind`). Each reviewer reads the manual and records the value for 20 sampled requirements before seeing what the AI extracted; the answer locks on submit, then the extracted value and quote are shown and the reviewer gives the usual verdict. Each reviewer's answers stay hidden from the other until both have done all 20; then the tab shows percent agreement and Cohen's kappa (blind outcome against the AI value, and verdicts) and a CSV download.
- The 20 values are new: drawn from the 336 analyzed values not in the 100-value check, stratified by parameter (4 drawdown, 4 water-table separation, 3 water-quality depth, 3 extended-detention, 2 infiltration rate, 2 media depth, 2 ponding; seed 20261210, `scripts/qa/draw-blind-sample.ts`). The extracted values are kept out of the page's JavaScript and served by the Worker only after a reviewer submits. Answers are stored under `blind/` in the same KV namespace; the 100-value answers are untouched.

## Site, 2026-12-10: Richer error reports and a weekly flag check

- "Report an error in this value" now prefills the GitHub issue with the value the site shows, the cited PDF page and a link to it, and the record page's address; the form has a new "Suggested correction" box and a "Page in the source manual" field. Reports still go straight to GitHub, so they cost nothing on Cloudflare.
- New weekly GitHub Action (`flag-check.yml`, Mondays; `npm run qa:flags` locally) re-checks each open `data-error` issue against the source PDF, comments with what it found, and labels it `flag: likely correct`, `flag: likely wrong`, `flag: needs review` or `flag: could not check`. It never edits the dataset.

## 2026.12.41 — 2026-12-10: Corrections from the human check

- Two values the paper's human check found wrong are corrected. Clean Water Services (oregon-manual) maximum bioretention ponding depth is 6 in, not 3 in (manual page 31; the old value had no quote). Mississippi (ms-state-vol2) separation to the seasonal high water table is 24 in, not 36 in: the manual states "a minimum depth to groundwater of 2 feet", and the earlier AI correction to 3 ft had taken the narrower dry-retention rule. Both fixes are in data/qa/value-review.json, so `qa:apply-review` keeps them. The model manual now reads 9 of 24 states for the 24 in separation (5.4) and a ponding range of 6 to 24 in (6.1.2).
- Working PDF links for Carson City (carsoncity.gov), Riverside County (the Moreno Valley copy, now on moval.org) and Anchorage (the December 2017 final of Stormwater Manual Volume 1 on muni.org; the 2015 draft link is gone). Clean Water Services' ponding value now carries its page-31 quote.
- Requirement statistics leave out water-quality depths stated as runoff, so the water-quality rainfall depth range on the home page and /requirements/ no longer includes Pittsburgh's 2 in runoff depth.
- The home page says what it counts: requirement values, plus the total of extracted values that /data/dataset.json and the paper report.
- CITATION.cff now names this version and describes the second pass as an AI review.

## Site, 2026-12-07: Two reviewers on the review page

- The private review page now takes one key per reviewer and stores each person's answers separately (`reviewer/S001` in the store), so two people can review at once. Each page skips values someone else has done, shows both reviewers' progress, refreshes every 45 seconds, and lets a reviewer add their own verdict to an item the other has done (both are kept, for an agreement check). Answers saved before this change stay with the first reviewer. The CSV download has a reviewer column.

## Site, 2026-12-07: Private human review page

- New unlisted page /review/ for the paper's human-checked sample (100 values). The reviewer opens it from a private link, records a verdict for each value against the manual, and every answer is saved as it is made (Netlify Blobs, through netlify/functions/review.mts at /api/review). Answers need the reviewer's key; only its SHA-256 hash is in the code. The page is left out of the sitemap, search index and robots, and AI review verdicts are not shown.

## Site, 2026-12-04: Review wording

- The site, the model manual, /llms.txt and the MCP server no longer say values were "read by hand" or "checked by eye". All extraction, review and audit work was done by AI; the second review pass that re-read every numeric value against its quote is now described as an AI review. File and field names (hand-checks.csv, hand_review, hand_checked_values) are unchanged so existing links and scripts keep working.

## Site, 2026-12-04: MCP server for AI assistants (dataset unchanged, 2026.12.40)

- New read-only Model Context Protocol server at https://www.stormwateratlas.com/mcp (Streamable HTTP, no key), served by a Netlify Function (`netlify/functions/mcp.mts`, logic in `lib/mcp/`). Eight tools: search_jurisdictions, get_jurisdiction, search_requirements, compare_jurisdictions, get_training_requirements, search_design_details, search_model_manual, get_dataset_info. It reads the published /data files, so it always matches the current dataset, leaves out stand-in records by default and tells assistants to check coverage basis and quote checks.
- /data/ explains how to connect (custom connector, Claude Code, `mcp-remote`) and lists the tools; /about/ and /llms.txt point to it.
- /data/ now lists training/requirements.json and training/materials.json with the other downloads.

## 2026.12.40 — 2026-12-04: Training, local requirements and post-construction for 49 states

- New local layer (`local` in requirements.json): 8 cities, counties and utilities that set who may inspect permanent stormwater practices, each quoted and linked — Charlotte, Wake County and Chapel Hill (NC), Louisville MSD (KY), Omaha (NE), San Antonio and Arlington (TX), Spokane (WA). Two local credentials added: MSD's Qualified Post-Construction Inspector and Charlotte's SCM inspector certification. Nine more programs were checked and name no qualification; they are listed so the hit rate is visible.
- Oklahoma and Wyoming checked: no post-construction credential. Iowa, Kansas and Nebraska have no MS4 general permit and are shown as set city by city.
- Post-construction now covers every state except Texas and West Virginia.
- The monthly source check also re-reads the local quotes.

## 2026.12.39 — 2026-12-04: Training, post-construction coverage for 44 states

- New York (training on MS4 procedures and a DEC-endorsed program before any post-construction inspection, refreshed every five years), Colorado, Idaho, Montana, Oregon and Rhode Island require training or qualified staff for post-construction inspections; 13 jurisdictions now set some qualification.
- Alaska, Arizona, Georgia, Hawaii, Illinois, Mississippi, New Mexico, Utah and Wisconsin were checked and name no credential (31 in all).
- The training page lists the seven states not yet checked (Iowa, Kansas, Nebraska, Oklahoma, Texas, West Virginia, Wyoming).
- The source check now matches quotes where a PDF splits a hyphenated word across lines ("Post- Construction").

## 2026.12.38 — 2026-12-04: Training, post-construction coverage for 29 states

- Kentucky, Minnesota and Nevada MS4 permits require training for staff who inspect long-term stormwater practices (no named credential); seven states now set some qualification for post-construction inspections (Maine, Florida, DC, Washington, Kentucky, Minnesota, Nevada).
- Alabama, Arkansas, California, Indiana, Louisiana, Massachusetts, Michigan, Missouri, North Dakota, Ohio and South Dakota were checked and name no credential; 22 states are now listed as checked with none.

## 2026.12.37 — 2026-12-04: Training, more post-construction states and exact quotes

- Post-construction: Washington's Phase II MS4 permit requires annual facility inspections by Qualified Personnel with professional stormwater training (no named credential). Connecticut, New Jersey, Pennsylvania, South Carolina, Tennessee and Vermont were checked and name no statewide credential; 11 states are now listed as checked with none.
- Michigan and Texas quotes now match their sources exactly (Texas from UT Austin's copy of the 2023 permit, since TCEQ's site fails certificate checks). Florida's post-construction entry now states the rule's terms from Applicant's Handbook Vol. I, 12.5(c).

## 2026.12.36 — 2026-12-04: Training sources baseline and more post-construction coverage

- First run of the training source check (`npm run qa:training`) from a local machine: all 109 sources read or reported, every quote still found, nothing changed. The baseline is committed in data/qa/training-freshness.json; the report is data/qa/TRAINING.md. The script gains `--skip` to run in batches.
- Minnesota's quote now matches the source exactly. The CISEC link now points to IECA, which runs the program.
- Post-construction: Delaware, Maryland, New Hampshire, North Carolina and Virginia were checked and name no statewide credential for long-term inspections; the page now lists them.

## 2026.12.35 — 2026-12-04: Post-construction inspection credentials

- /training/ adds "After construction: inspecting and maintaining practices". Statewide requirements found: Maine (MS4 municipalities require a qualified Post-Construction Stormwater Inspector; DEP certification recommended for 5-year recertification), Florida (the 2024 stormwater rule requires a qualified inspector: a PE, someone a PE supervises, or someone with stormwater inspection training) and DC (ARCSA-certified Inspector Specialist for rainwater harvesting systems).
- Seven credentials for this work: NGICP, ARCSA Inspector Specialist, Maine DEP BMP inspection and maintenance certification, UF/IFAS SQuInT, NC State SCM inspection and maintenance certification, Clemson Post-Construction BMP Inspector and University of Minnesota MS4701.

## 2026.12.34 — 2026-12-04: Training and certification, all states checked

- Checked the last six states, reading permits that block automated requests in a browser: Idaho (EPA inspector course or a current inspection certification), Kansas (SWPPP prepared under a licensed Kansas professional or a CPESC), Montana (DEQ-approved SWPPP Preparer and Administrator certification, valid up to 3 years), and New Jersey, Ohio and Wyoming (no credential named). All 50 states and DC are now checked.
- New Jersey's draft 2027 permit would add required training for site inspectors; noted for recheck.
- Status labels on /training/ are shorter and wrap on narrow screens; the home page map's selected tab is readable in dark mode.

## 2026.12.33 — 2026-12-03: Training and certification, 8 more states

- Checked Colorado, Illinois, North Carolina, North Dakota, Rhode Island, South Dakota, West Virginia and Wisconsin against their current construction permits: 45 of 51 are now checked.
- Rhode Island requires the erosion and sediment control plan to be stamped by a PE, CPESC, CPSWQ or Registered Landscape Architect. The other seven name no credential; Illinois lists example credentials (PE, CPESC, CESSWI, CSI, EPA's course) but accepts any knowledgeable person.
- Illinois's permit is a scanned PDF; its quote was read by OCR and is marked as not machine-checkable.
- Still to check: Idaho, Kansas, Montana, New Jersey, Ohio and Wyoming (their permit files could not be opened by our tools; notes on the page say why).

## 2026.12.32 — 2026-12-03: Training and certification

- New page, /training/: which credential each state requires to inspect a construction site, write a SWPPP or act as the responsible person on site. Every answer quotes the state's construction general permit or statute and links to it. 37 of 51 (the 50 states and DC) are checked; the other 14 are listed as not yet checked.
- Statuses: state credential required (12), credential or training required with several accepted (11), training required with no named credential (1), optional state credential (1), no credential named (12).
- 28 credentials named in the permits (national certifications, EPA's free inspector course, and state programs), and a short curated list of free training materials, using the design library's license levels. Detail pages for practices with inspection and maintenance training now link to it.
- A monthly check (`npm run qa:training`, run with the source freshness workflow) re-reads every cited source, confirms each quote is still there and reports changed permits, broken links and blocked sites in data/qa/TRAINING.md and the freshness issue.
- Downloads: /data/training/requirements.json and /data/training/materials.json.

## 2026.12.31 — 2026-12-02: New Whiteland, IN stormwater details

- Added the Town of New Whiteland Stormwater Construction Standards details (May 2020): 39 sheets of erosion control (filtration tubes, check dams, construction entrance, inlet protection, pumping bags, silt fence), swales, armored ditches, detention ponds, pipe trench bedding, hybrid ditches, end sections, trash guard, storm manholes, inlets and underdrains.
- The book's bookmark for SW-01 points at the wrong page and title; book sources can now carry hand-checked fixes, and SW-01 is corrected to Drainage Swale with Underdrain.
- Filtration tubes, dam-and-pump and pumping bags are typed as erosion control; trash guards as trash capture.

## 2026.12.30 — 2026-12-02: Lancaster, PA green infrastructure details

- Added the City of Lancaster Green Infrastructure Design Manual standard details (Appendix B, June 2024): 23 sheets of bioretention (bumpouts, planters, rain gardens), porous pavement, green roofs, subsurface infiltration and detention (stone trench, tree trench, modular storage), cisterns, and naturalized wet ponds and treatment wetlands. Numbers and titles are read from each sheet's title block.
- Treatment wetlands, stone trenches and modular storage now have types.

## 2026.12.29 — 2026-12-02: MMSD green infrastructure plan templates

- Added the Milwaukee Metropolitan Sewerage District Green Infrastructure Standard Specifications and Plan Templates typical details (2017): 28 sheets covering bioretention and bioswales (plans, sections, overflow, cleanout, observation well, plant spacing), anti-seep collar, trench drain, splash pad, pretreatment basin, filter strip, permeable pavers, pervious concrete and porous asphalt, rain gardens, stormwater trees, native landscaping and soil amendment.
- Titles come from the report's bookmarks; the last sheet stops before the specifications appendix.

## 2026.12.28 — 2026-12-02: Tucson / Pima County green stormwater details

- Added the City of Tucson and Pima County Regional Flood Control District Green Stormwater Infrastructure and Low Impact Development Standard Details (February 2022): 17 details for stormwater harvesting basins, domed overflows, curb openings, flush curb inlets, bioretention, infiltration trenches, sediment traps, vegetated swales, check dams, one-rock dams, Zuni bowls, sheet flow spreaders, cisterns, traffic-circle and chicane basins and tree planting.
- Each section opens with a page of guidance, so the thumbnail now shows the section's drawing page instead (book sources can ask for this).
- One-rock dams, Zuni bowls and flow spreaders are typed as energy dissipation.

## 2026.12.27 — 2026-12-02: SFPUC green infrastructure details

- Added the SFPUC Green Infrastructure Typical Details (Stormwater Management Requirements Appendix B, v3.0, January 2023): 103 sheets of permeable pavement, bioretention planters and basins, bioretention components (inlets, outlets, underdrains, check dams, monitoring), infiltration galleries, vegetated roofs and general components (liners, utility crossings, observation ports, cleanouts).
- Sheets are titled from the book's sheet index and typed by series (PP/PC permeable pavement, BP/BB/BC bioretention, IG infiltration, VR vegetated roof).
- Book sources can now set a sheet type by sheet-number series.

## 2026.12.26 — 2026-12-02: Iowa SUDAS figures

- Added 40 figures from the Iowa SUDAS Specifications Manual: concrete and metal pipe aprons, subdrains, intakes (open-throat curb, area and grate intakes), area intake castings, and the full Section 9040 erosion and sediment control set. Each comes with its PDF and DWG.
- Figures that are the same drawing as an Iowa DOT standard road plan already in the library (shared SW- codes) are skipped, so nothing is listed twice.

## 2026.12.25 — 2026-12-02: San Diego, Saint Paul and Little Rock

- Added City of San Diego Standard Drawings, 2021 edition: 84 drainage and stormwater sheets (SDD, regional D series and SDSW bioretention details), placed by the book's bookmarks.
- Added City of Saint Paul Standard Plates, sewers and appurtenances: 25 catch basin, storm manhole, casting, pipe and temporary sediment control plates. Sanitary-only plates were left out.
- Added City of Little Rock Standard Details (2015): 13 inlet, junction box, headwall, frame and cover, sub-drain, backfill and riprap sheets, titled from the index sheet.
- A few more sheet types are sorted (sub-drains, spillways, curb outlets, bioretention liners).

## 2026.12.24 — 2026-12-02: Burlington, VT and Lenexa, KS

- Added City of Burlington Stormwater Standard Details (D-2-BURL), a single combined sheet.
- Added City of Lenexa Standard Details: 13 sheets covering storm sewer inlets, manholes and junction boxes, storm sewer, BMP notes, drainage, underdrains and erosion and sediment control.
- New states: KS, VT.

## 2026.12.23 — 2026-12-02: Sorting fixes

- Twenty sheets that were filed under Other now have a type: rock filter dams, construction access, topsoil stabilization and slopewalls under erosion control; combination drains and draintile under underdrains; pipe collars, branch connections and anchors under culverts and pipe.
- Removed a stale duplicate INDOT source record left over from an earlier refused attempt.

## 2026.12.22 — 2026-12-02: Rhode Island DOT and Sheridan, WY

- Added RIDOT Rhode Island Standard Details: 78 sheets covering underdrains, headwalls, manholes, catch basins, castings, ditches and erosion control, titled from the book's bookmarks.
- Added City of Sheridan, WY standard details: 11 erosion control, storm inlet and storm manhole sheets. The sheets carry no text, so titles come from the book's section list.
- New states: RI, WY.

## 2026.12.21 — 2026-12-02: New Jersey, Indiana and Connecticut DOTs

- Added NJDOT Standard Roadway Construction Details: 20 erosion control and drainage sheets, placed by the book's table of contents.
- Added INDOT Standard Drawings: 189 sheets across erosion control, paved ditches, slopewalls, box culverts, pipe, underdrains, catch basins, inlets and manholes.
- Added CTDOT Highway Standard Sheets: 28 drainage sheets pulled from the department's signed PDF package; entries link to the standards page.
- The collector now writes the catalog atomically, so a stopped run can't leave it half-written.
- New states: CT, IN, NJ.

## 2026.12.20 — 2026-12-02: Mississippi DOT

- Added MDOT (Mississippi) Roadway Design Standard Drawings: 82 erosion control, drainage and headwall sheets, titled from the book's three-column index.
- New state: MS.

## 2026.12.19 — 2026-12-02: Design library: Alabama and Louisiana DOT, Monroe County NY

Adds ALDOT 2026 special and standard drawings for drainage and erosion control (82 sheets, placed page by page from ALDOT's index where the section page counts match), LADOTD standard plans for drainage and erosion control (21 sheets, read from the June 2026 Engineering Bulletin's links) and Monroe County DOT (NY) drainage details (26). File-name labels are now cleaned and title-cased.

## 2026.12.18 — 2026-12-02: Design library: Arkansas, Nebraska and Missouri DOT drainage drawings

Adds ARDOT standard roadway drawings (23 drainage and erosion sheets, titles read from each sheet's title block), Nebraska DOT standard plans (30 sheets) and Missouri standard plans (48 sheets, collected through the hyperlinks in MoDOT's table of contents). The collector can now read sheet titles from title blocks and follow linked PDF indexes.

## 2026.12.17 — 2026-12-02: Design library: North Dakota, Alaska, Oklahoma and Delaware DOT drainage drawings

Adds NDDOT drainage and erosion-control standard drawings (29), Alaska Standard Plans drainage and erosion sheets (22), the Oklahoma DOT 2026 roadway standards book (47 drainage and erosion sheets, placed by bookmark) and DelDOT 2024 standard construction details for drainage and erosion (45 sheets).

## 2026.12.16 — 2026-12-02: Design library: Kentucky and Idaho DOT drainage drawings

Adds the KYTC 2025 standard drawings (roadway drainage and headwall sections, 220 sheets) and Idaho Transportation Department drainage and erosion-control drawings (36 sheets, PDF and DGN). Listing tables with a fixed column layout can now be read cell by cell, so only the current edition of each sheet is linked.

## 2026.12.15 — 2026-12-02: Design library: Montana DOT and 3 more publishers

Adds Montana DOT detailed drawings (drainage sections of the January 2026 set, placed section by section), the City of Dublin OH 2026 storm and erosion-control drawings and the City of Washougal WA drainage details. The book collector now joins index titles that wrap onto two lines and keeps acronyms in titles.

## 2026.12.14 — 2026-12-02: Design library: table-row listings, index-driven books, 5 new publishers

The collector now reads sheet tables and repeated listing blocks, takes sheet placement from bookmarks or printed indexes (including page counts), and keeps titles current without refetching. Adds SC DES sediment control details, Denver wastewater (storm items), Ann Arbor MI, Addison TX and Pinellas County FL. 2,018 detail sheets from 59 publishers in 25 states and DC.

## 2026.12.13 — 2026-12-02: Design library: generic book collector and 8 new publishers

Adds a configurable collector for combined standard-detail PDFs (bookmarks or a printed index), honours <base href> on listing pages, and catalogues Tulsa OK, Reno NV, Portsmouth NH, Gresham OR, Sumner WA, Yakima WA, Draper UT and Springville UT. 1,914 detail sheets from 54 publishers in 23 states and DC.

## 2026.12.12 — 2026-12-02: generic collector and 11 city publishers (1,793 detail sheets)

- **A generic collector** reads any agency page that lists its details as links ("D-12 Flared End Section (PDF)"), configured per publisher in `data/details/sources.json`, with a scout mode (`collect.py --scout URL`) to test candidate pages. It skips non-drawing documents (manuals, checklists, forms) and non-stormwater sheets (water, sanitary sewer, lighting, sidewalks, curb ramps).
- **New publishers:** City of Waco (35), City of Gastonia NC (31), Fulton County GA (27), Vandalia OH (25), Arlington TX (24), Dublin CA (40, including its green stormwater infrastructure set), Round Rock TX (19), Metro Nashville green infrastructure practices (18), Colorado Springs (12), Scottsdale LID details (10) and Albuquerque (9).
- Owners who link to a download page rather than the file itself are shown with an "Owner's download page" link.
- The library now holds 1,793 detail sheets from 46 publishers in 19 states and DC.

## 2026.12.11 — 2026-12-02: Cincinnati and Chattanooga (1,569 detail sheets)

- **Cincinnati Stormwater Management Utility:** 34 drawings from the standard drawing package (gutter, combination and ditch inlets, wingwall intakes, headwalls, manholes, trash racks, perforated underdrains, trench drains, a detention basin, castings and grates), each linked to its pages in the owner's package.
- **City of Chattanooga:** 23 drainage and storm sewer construction standard drawings (manholes, trench bedding and check dams, curb inlets, catch basins, pervious pavers, oil skimmer). Sanitary sewer, sidewalk and decorative paver sheets are left out.
- **Not collected yet:** Indiana DOT, Arizona DOT and Tennessee DOT refused the collector (HTTP 403), and Michigan DOT serves its standard plans through a document viewer. They are listed as publishers not yet catalogued.

## 2026.12.10 — 2026-12-02: Wisconsin DOT and MassDOT (1,512 detail sheets)

- **Wisconsin DOT:** 35 Standard Detail Drawings from Group 8, Drainage (catch basins, manholes, inlets, covers, curb and gutter at inlets, endwalls, edgedrains, erosion control such as turbidity barriers and tracking pads). Curb ramp sheets in the same group are left out.
- **MassDOT:** 43 current Construction Standard Details from Section 200, Drainage (catch basins and tubs, manholes, leaching basins, frames, hook lock grates, hoods, collars, pipe ends, subdrains, paved waterways), plus erosion control details from Section 100.
- The library now holds 1,512 detail sheets from 33 publishers in 15 states and DC.

## 2026.12.9 — 2026-12-02: Oregon DOT and Chicago MWRD (1,434 detail sheets)

- **Oregon DOT:** 107 current standard drawings and details: the RD300 drainage series (pipe bedding, inlets, manholes, end slopes, slotted drains, field markers), the RD1000 temporary erosion and sediment control series, and the hydro and environmental details (water quality outlet structures, bio-engineered slopes, live stakes, coir rolls, large woody debris, fish passage). The drawing pages load their lists with JavaScript, so the collector reads the same lists from the site's data feed.
- **Metropolitan Water Reclamation District of Greater Chicago:** 42 standard details from Appendix C of the Technical Guidance Manual (bioretention, bioswales, drywells, green roofs, permeable pavement, constructed wetlands, outlet control structures, vortex restrictors, parking lot detention, underground vaults, cisterns), PDF and DWG. Sanitary sewer and water main details on the same page are left out.
- **New types:** channels, stream crossings and fish passage (8.6); rainwater harvesting and cisterns (6.10).

## 2026.12.8 — 2026-12-02: five queued libraries catalogued (1,285 detail sheets)

- **Maryland Department of the Environment:** 52 standard erosion and sediment control details (2011), PDF and DWG.
- **City of Edmonds (WA):** 33 LID storm details (SD-600 series): rain gardens, bioretention with and without underdrains, overflow structures, porous asphalt, pervious concrete and permeable pavers, dispersion trenches and splash blocks, downspout infiltration, planting zones, soil quality and a detention tank, PDF and DWG.
- **Wake County (NC):** 31 sediment and erosion control details, PDF and CAD.
- **Town of Concord (MA):** 12 erosion and sedimentation control details.
- **Southeast Metro Stormwater Authority (CO):** 6 permanent water quality standard detail sets (bioretention, grass buffer, grass swale, extended detention basin, sand filter, general details).
- Details from erosion-control-only libraries are filed under erosion and sediment control. The collector now encodes links that contain spaces. These five no longer appear in the not-yet-catalogued list.

## 2026.12.7 — 2026-12-02: one design library

- **The design archive and the standard details library are now one design library** (/details/). A single search covers the 1,151 standard detail sheets and the 955 drawings printed in 128 design manuals, with one list of types and filters for source (detail sheets or manual figures), publisher and state. Manual figures open the manual's PDF at their page. Filters can be set in a link, for example `/details/?type=bioretention&origin=figure`, and program records now link to the matching type.
- **Agency detail libraries** that are already catalogued sheet by sheet (Portland, Savannah, Philadelphia's two sets, Boston, Tacoma and Colorado DOT) are no longer listed twice; the other 17 are listed on the design library page as not yet catalogued.
- **Worked examples and sample plans** have their own page (/examples/). The old /archive/ address redirects to the design library.

## 2026.12.6 — 2026-12-02: smaller thumbnails

- **Details previews are now 400 px browse thumbnails** (about 12 KB each, 13 MB for the whole library instead of 50 MB). They show what kind of detail a sheet is; selecting one opens the owner's own drawing, at the exact page when the sheet is part of a book. The collector makes thumbnails at this size, and a test keeps them at or under 400 px and 40 KB so the library can grow to tens of thousands of details without bloating the repository.

## 2026.12.5 — 2026-12-02: Tacoma (1,151 details)

- **City of Tacoma:** 61 green stormwater infrastructure plans, typical details and homeowner figures (soil quality and depth options, bioretention sections with and without underdrains and liners, walled bioretention with and without parking, curb bulbouts and curb cuts, forebays, presettling cells, overflow and outlet control structures, boulder weirs, planting zones, rain gardens, dispersion trenches, splash blocks and permeable driveways), plus 9 storm sewer plans.
- **New type:** soil restoration and amendment (model manual 3.8.4). Downspout disconnection now also covers dispersion trenches, splash blocks and sheet-flow dispersion.
- The library now holds 1,151 details from 24 publishers in 14 states and DC.

## 2026.12.4 — 2026-12-02: Georgia DOT, Oakland and Boston (1,081 details)

- **Georgia DOT:** 107 drainage construction standards and details (headwalls, catch basins, manholes, drop inlets, safety grates, edge drains, flumes and erosion control). Titles come from GDOT's own document library; each links to its own PDF and to its page in the 2025 Construction Standards and Details book. Traffic signal and ITS sheets are left out.
- **City of Oakland:** the 19 green stormwater infrastructure details of Appendix F (October 2025): bioretention in parking lanes, bulbouts and medians, sloped and walled sections, inlets, tree wells and designer notes.
- **City of Boston:** 33 green infrastructure standards (G series): curb cut inlets, splash pads, trench drains, porous asphalt and concrete sections, forebays, stone diaphragms, bioretention and bioswale sections, infiltration trenches, weirs, check dams and planting. Most are published as CAD (ZIP) only, so they have no preview yet.
- The library now holds 1,081 details from 23 publishers in 14 states and DC.

## 2026.12.3 — 2026-12-02: DDOT green infrastructure standards (920 details)

- **District Department of Transportation (DC):** the 40 sheets of Standard Drawings 621 from the 2014 Green Infrastructure Standards: pervious concrete, porous asphalt and permeable pavers; bioretention in open areas, planters with and without step-out zones and curb extensions; edge treatments; curb cuts with splash pads and trench drains; overflow risers and underdrain connections; check dams; and tree spaces with expanded soil volume. The library now holds 920 details from 20 publishers in 13 states and DC.
- Check dams drawn for inside bioretention and permeable pavement are filed under bioretention, not construction erosion control. The New York City publications portal also refused automated access; NYC DEP's green infrastructure details remain marked for collection by hand.

## 2026.12.2 — 2026-12-02: green infrastructure and four more publishers (880 details)

- **Philadelphia Water GSI Typical Details:** 53 green stormwater infrastructure sheets (tree trenches, planters, bumpouts, rain gardens, green inlets, domed risers, slow-release orifices, infiltration columns, observation wells, planting), one entry per sheet of the owner's book.
- **City of Savannah:** 36 drainage details with PDF and DWG, including bioretention with and without underdrains, grass channels, bioslopes, pervious concrete, infiltration practices and wet and dry ponds.
- **Ohio DOT:** 38 hydraulic standard construction drawings (catch basins, inlets, manholes, miscellaneous drainage and water quality basins).
- **Iowa DOT:** 83 standard road plans from the DR drainage and SW sewer series (pipe culverts, aprons, subdrains, intakes and letdowns).
- **New types:** detention, retention and water quality ponds; planting and landscaping; infiltration trenches and columns. The City of Loveland's site refused automated access, so it is registered as link only.
- The library now holds 880 details from 19 publishers in 12 states.

## 2026.12.1 — 2026-12-02: details library grows to 670

- **Four more publishers:** Caltrans (98 sheets of the 2025 Standard Plans, the whole D drainage series plus temporary erosion control), North Carolina DOT (99 roadway standard drawings: pipe installation, end sections, endwalls, catch basins, drop inlets, grates, ditches and riprap), Seattle Public Utilities (65 Standard Plans in the 200 sewer and drainage series, including bioretention curb cuts and flow control) and Colorado DOT (26 M-Standards for ditches, culverts, inlets, manholes, subsurface drains and the M-208 erosion control sheets). The library now holds 670 details from 15 publishers in 9 states.
- **Combined books.** These publishers issue one PDF for the whole set. The collector reads the book's bookmarks and table of contents, makes one entry per sheet, and links to that page of the owner's book (and to the owner's single-sheet file where there is one).
- **New detail types:** trash capture and gross solids removal (Caltrans GSRDs), and detention pipes, vaults and flow control. Classification rules were reviewed by hand again; 7 details remain "other."

## 2026.12.0 — 2026-12-02: standard details library (pilot)

- **New standard details library** (/details/): 373 standard stormwater details from Florida DOT, Maryland SHA, Minnesota DOT, Washington State DOT, Portland Environmental Services and the Philadelphia Water Department, plus 9 link-only manufacturer and Texas DOT entries. Each detail has its own page with a preview (where the publisher's terms allow), links to the owner's PDF and CAD files, the model manual clause it carries out, values read automatically from the drawing (marked as not yet checked), and the same kind of detail from other publishers. Filters by type, publisher kind, state and text.
- **Licensing rules.** Every publisher is in a sources registry (`data/details/sources.json`, `/data/details-sources.json`) with the basis for its license level: public agency drawings get a reduced grayscale preview and a link to the owner's file; copyrighted collections (Texas DOT) and manufacturers are link only until permission is recorded. The site hosts no original drawing files.
- **Collected politely.** The collector identifies itself, obeys robots.txt, waits between requests and does not retry a refusal. FHWA Federal Lands and NYC DEP refused automated download and are marked for collection by hand; Tennessee DOT (certificate error), Colorado DOT (pages moved), Caltrans, NCDOT and Seattle are not collected yet.
- **New download:** `/data/details-catalog.csv`, one row per detail with links to the owner's files.

## 2026.11.9 — 2026-11-24: floodplains, bridges and tidal outfalls

- **Model manual Draft 0.10.** Section 8 adds floodplains (8.8): lowest floor 2 ft above the base flood elevation (open; states split evenly between 1 ft and 2 ft), 1 ft above stormwater ponding and overflow paths, compensatory storage at 1:1 band by band, no rise in floodways and at most 1.0 ft in the flood fringe. Bridges (8.9) pass the 100-year flood with 2 ft of freeboard or the velocity head, with scour checked by HEC-18. Tidal outfalls (8.10) start from MHHW plus a sea-level-rise allowance over the facility's service life, with backflow prevention. New Appendix I works a floodplain fill, an access bridge and a tidal outfall and is part of the automated tests. Two new open questions.
- **New hand-read evidence:** 96 floodplain and bridge values from 58 state and local manuals in 26 states (`data/national/fp-checks.json`, `/data/fp-checks.csv`), classified in `fp-classification.json`. Key results: 1:1 compensatory storage in 8 of 9 states; 1 ft of freeboard above stormwater ponding in 6 of 9; a 1.0 ft fringe rise in 7 of 11; 100-year bridges in 9 of 13 with 2 ft of freeboard in 8 of 11. Sea-level rise and tidal tailwater rules appear in too few manuals to grade and are drawn from Texas DOT, Corpus Christi, Florida DOT, Pinellas County and Charleston.
- **Six new requirement pages** (Floodplains and bridges group) on /requirements/.
- **Floodplain, bridge and tidal outfall calculator** (/tools/floodplain/): compensatory storage by elevation band with a chart, floor and bridge freeboard, allowable rise and a tidal design tailwater with a sea-level-rise allowance, with shareable links. Engine in `lib/floodplain/engine.ts`, tested in `tests/floodplain.test.ts` against Texas DOT and Corpus Christi examples. The hydraulics calculator's HGL tab gains a tidal tailwater option.

## 2026.11.8 — 2026-11-24: treatment targets, media and materials

- **Model manual Draft 0.9.** New 3.10 sets targets where receiving waters are impaired or sensitive: 50% annual phosphorus removal (3.10.1, open), nitrogen (3.10.2), bacteria, temperature for cold-water fisheries and chloride. Bioretention (6.1) gains a tested media standard (sand at least 70%, clay at most 5%, organic matter 3–5%, P-index 10–30, conductivity 1–12 in/hr), a compost standard (at least 35% organic matter), sizing by Darcy's law and by storage (6.1.8) and underdrain rules (4 in minimum, choker course, no geotextile under the media). New 5.6.1 sets source controls at hotspots. New Appendix G works a bioretention design and its phosphorus removal and is part of the automated tests; new Appendix H lists materials and planting rules. Two new open questions.
- **New hand-read evidence:** 142 treatment and materials values from 70 state and local manuals in 36 states (`data/national/pt-checks.json`, `/data/pt-checks.csv`), classified in `pt-classification.json`. Key results: 4 in minimum underdrain in 10 of 16 states; 3% minimum media organic matter in 10 of 17; P-index of 30 as the media limit in 7 of 10; 35% compost organic matter in 7 of 11; only eight states set a phosphorus removal target (30–85%) and two a nitrogen target.
- **Nine new requirement pages** (Treatment and materials group) on /requirements/.
- **Bioretention and phosphorus calculator** (/tools/bioretention/): filter area by Darcy's law and by storage, drawdown, sump credit, underdrain size, media test checks and an annual phosphorus budget, with shareable links. Engine in `lib/bioretention/engine.ts`, tested in `tests/bioretention.test.ts` against published examples from Rhode Island, Clarksville and Tarrant County.

## 2026.11.7 — 2026-11-24: site design and volume credits

- **Model manual Draft 0.8.** Section 3 adds site design (3.8) and volume credits (3.9). A roof counts as disconnected with no more than 1,000 sq ft per downspout, discharging over at least 40 ft of pervious ground at 5% or less (3.8.2–3.8.3); compacted soils are restored by tilling to 12 in and amending the top 8 in (3.8.4); each tree offsets 100 sq ft of impervious area, up to 25% (3.8.5). The credit table (3.9) credits infiltrating practices at 100% of storage, underdrained practices at 40% plus any sump, green roofs and harvesting by tested or used volume, and disconnection, conservation areas and grass channels by a share of the runoff from their drainage area. New Appendix F works a site and is part of the automated tests. Three new open questions (flow-path length, credit basis, treatment by the flow path).
- **New hand-read evidence:** 97 site-design and credit values from 38 state and local manuals in 24 states (`data/national/sd-checks.json`, `/data/sd-checks.csv`), classified in `sd-classification.json`. Key results: 1,000 sq ft per downspout in 9 of 15 states; disconnection flow paths from 10 to 75 ft (median 40 ft); soil restoration depths in clusters at 6, 8 and 12 in; only four states (Georgia's coastal supplement, Missouri by the Runoff Reduction Method, New York and West Virginia) publish a retention credit for each practice, and they measure it in two different ways.
- **Thirteen new requirement pages** (Site design and credits group) on /requirements/.
- **Retention and volume credit calculator** (/tools/compliance/): site WQv, credit per measure capped at its drainage area's WQv, tree offset, the remainder to treat, and checks against 3.8 and 3.9, with shareable links. Engine in `lib/credits/engine.ts`, tested in `tests/credits.test.ts`.

## 2026.11.6 — 2026-11-24: hydrology standards

- **Model manual Draft 0.7.** Section 4 is now a full hydrology standard: rainfall source, distribution and duration (4.1), method selection with the rational method up to 200 acres for conveyance and hydrographs for all storage (4.3), time of concentration by segments with a 100 ft sheet-flow limit and 5-minute minimum (4.4), rational coefficients and frequency factors (4.5), curve numbers with impervious and pervious runoff computed separately, initial abstraction and unit hydrographs (4.6), routing (4.7) and continuous simulation (4.8). Future rainfall (4.1.1) waits for NOAA Atlas 15, with the factors New Jersey, Pittsburgh, Massachusetts and Lancaster already use recorded for the committee. New Appendix E works a site's hydrology and is part of the automated tests.
- **New hand-read evidence:** 229 hydrology values from 122 manuals in 44 states (`data/national/hyd-checks.json`, `/data/hyd-checks.csv`), classified in `hyd-classification.json`. Key results: 5-minute minimum Tc in 19 of 32 states; 100 ft sheet flow in 16 of 25; CN 98 for impervious area in all 26 states that state it; C = 0.90 for impervious area in 5 of 8; rational-method limits from 10 to 320 acres, most often 200 (13 of 34), with a regional pattern.
- **Five new requirement pages** (Hydrology group) on /requirements/.
- **Time of concentration and peak flow calculator** (/tools/hydrology/): Tc segments before and after development, rational and NRCS peaks, weighted versus separate curve numbers, hydrograph chart and CSV, shareable links. Engine tested against HEC-22 Examples 4.1–4.4 (`tests/hydrology.test.ts`).

## 2026.11.5 — 2026-11-24: conveyance standards

- **Model manual Draft 0.6.** New Section 8 sets conveyance standards: design storms for storm drains, inlets, culverts and channels with a 100-year overflow path (8.1), gutter spread and inlet interception on grade and in sags (8.2), storm drain size, roughness, velocity, cover and access spacing (8.3), the hydraulic grade line by the FHWA access-hole method with 1 ft of clearance (8.4), culvert headwater by HDS-5 with HW/D ≤ 1.5 (8.5), open channels with 1 ft of freeboard (8.6) and outfalls (8.7). New Appendix D works a street, storm drain, culvert and channel and is part of the automated tests. Five new open questions. Former Sections 8–16 are renumbered 9–17; requirement pages and the evidence page follow.
- **New hand-read evidence:** 379 conveyance values from 119 state, local and federal manuals in 44 states (`data/national/conv-checks.json`, `/data/conv-checks.csv`), classified in `conv-classification.json`. Key results: 10-year storm drains in 15 of 25 states and 10-year inlets in 7 of 11; 3 ft/s minimum velocity in 16 of 33; 1 ft HGL clearance in 11 of 14; HW/D ≤ 1.5 in 10 of 13; 18 in minimum culvert in 10 of 22; 1 ft channel freeboard in 7 of 10. Culvert design storms, minimum pipe size, maximum velocity, cover and manhole spacing divide states and are open questions.
- **Versioning and future rainfall.** The manual now states that it stays at version 0.x through community and professional review (no version 1 until outside reviewers have checked it). New clause 4.1.1 sets no future-rainfall factor and waits for NOAA Atlas 15; added as open question 11.
- **Fourteen new requirement pages** (Conveyance group) on /requirements/.
- **Storm drain, inlet, culvert and channel calculator** (/tools/hydraulics/): pipe sizing, gutter spread and inlet interception, HGL and EGL through a storm drain with a profile chart and CSV, culvert headwater with a performance curve, and channel normal depth, freeboard and shear, each checked against Section 8. Its engine (`lib/hydraulics/engine.ts`) reproduces the worked examples of HEC-22 chapters 5, 7 and 9 and HDS-5 culvert examples (`tests/hydraulics.test.ts`).

## 2026.11.4 — 2026-11-24: detention standards

- **Model manual Draft 0.5.** Section 7 is now a full detention standard: performance and pre-development baseline (7.2), downstream analysis to the 10% point (7.3), preliminary sizing and storage-indication routing (7.4), multi-stage outlets, barrels and risers (7.5), orifice and weir equations and coefficients (7.6–7.7), emergency spillways sized for the 100-year storm with the principal outlet blocked and 1 ft of freeboard (7.8), basin geometry (7.9), and underground and parking-lot storage (7.10). New Appendix C works a full design and is part of the automated tests. Three new open questions (pre-development baseline, minimum orifice, basin depth).
- **New hand-read evidence:** 309 detention, outlet and spillway values from 135 state, local and federal manuals in 45 states and DC (`data/national/det-checks.json`, `/data/det-checks.csv`), classified in `det-classification.json` (`npm run national:classify`). Key results: 100-year spillway storm in 28 of 30 states; 1 ft freeboard in 31 of 33; 10% downstream point in 12 of 16; orifice C 0.60 in 11 of 22; minimum orifice most often 3 in but 0.5–6 in by region.
- **Seven new requirement pages** (Detention outlets and spillways group) on /requirements/.
- **Detention and outlet calculator** (/tools/detention/): NRCS hydrographs, stage-storage-discharge with orifices, weirs, V-notches, riser and spillway, barrel check, storage-indication routing, clogged-outlet spillway check, hover chart, CSV, shareable links. Its engine (`lib/detention/engine.ts`) reproduces a published HEC-1 routing (Knoxville BMP Manual ST-12) within 1 cfs and 0.05 ft.

## Site redesign — 2026-11-19

No data changed (dataset stays 2026.11.3); the site was rebuilt around three jobs: search, look up a requirement, find a jurisdiction.

- **Search everywhere.** A search box in every page header (press `/`), with a full results page at /search/, built with Pagefind at deploy time. It covers requirements, jurisdictions, model-manual clauses and resources.
- **Requirements** (new, /requirements/): one page per design value (24) with the most common value, median and range, a dot strip, a state map that filters the table, every manual's value with its quote, PDF page and check, and a CSV of the rows shown. National figures count each manual with its own rules once.
- **Jurisdictions** (/jurisdictions/) replaces the 358-row home list: 50 rows a page, filters kept in the address so a view can be shared.
- **Home** is now a search box, three starting points and a six-line summary (36 KB, down from 3.2 MB).
- **Record pages** open with a requirement sheet: this manual's value beside the national most common value and the model-manual clause.
- **Compare** marks values that differ, can hide rows where all agree, and adds a national column.
- **Model manual**: find a clause by number or words; print or save as PDF. The evidence page moved to /manual/evidence/; the Markdown source is now /data/model-manual.md.
- **Retired:** the /national/ practice-synthesis reader (machine-drafted sections and practice pages), superseded by the model manual and the requirement pages. Old addresses redirect (301). The JSON under /data/national/ is unchanged.
- **Look:** flat surfaces, IBM Plex Sans with tabular numbers, two page widths, colour for links and data only, print stylesheet. The US map is served from the site instead of a CDN.
- **Checks:** 43 scripted interaction tests pass on desktop and mobile; axe finds no violations (including target size) on 16 sampled pages; no broken internal links in 393 sitemap pages.

## 2026.11.3 — 2026-11-18

**Design archive** (new, at /archive/)
- 25 agency libraries of standard drawings (CAD and PDF), for permanent practices and construction erosion and sediment control, each linked to the agency's own page (`data/archive/libraries.json`).
- 955 drawings found inside 128 atlas manuals (typical sections, plans, profiles, details), tagged by practice and linked to the PDF page (`drawings.json`, `drawings.csv`).
- 859 worked design examples, sample plans and plan-review checklists inside atlas manuals, tagged by practice or topic (`examples.json`, `examples.csv`), plus agency sample plan sets published separately.
- Built by `npm run archive:build`; spot checks: drawings 25 of 30 right (4 partly), examples 26 of 30 right (3 partly). The archive links to the agencies' files and hosts no copies.

## 2026.11.2 — 2026-11-18

**Data**
- New construction erosion and sediment control evidence: 154 values read by hand from 68 state and local manuals in 33 states, across nine criteria (basin threshold, trap and basin storage, stabilization deadline, inspection interval and storm trigger, silt fence limits, construction entrance length, natural buffer). `data/national/esc-checks.json`, download `esc-checks.csv`; classified with `npm run national:classify` into `esc-classification.json`.

**Model manual — Draft 0.4**
- New Part B, Sections 12–16: construction scope and plans, stabilization, sediment controls, inspection and closeout, and how construction controls hand over to permanent practices. Set against the federal construction permit (EPA CGP, 40 CFR 450).
- Near-consensus values: inspect every 7 days (21 of 23 states) and within 24 h of 0.5 in of rain; stabilize within 14 days; sediment basins above 5 acres; 3,600 cf of storage per acre.
- Two new open questions: a 7-day stabilization deadline for sensitive waters or wet seasons, and the 5-acre versus federal 10-acre basin threshold.

## 2026.11.1 — 2026-11-18

**Data**
- Every numeric design parameter (1,107 values) read by hand against its quote: 48 corrected, 52 removed (construction practices, pond maintenance drains, extended-detention times filed as drawdown, siting tests), 57 flagged as weak quotes. Review in `data/qa/value-review.json`, applied by `npm run qa:apply-review`.
- New `design_parameters.value_qualifiers` (min / max / design / typical / range / average) and `wqv_basis` (rainfall or runoff).
- New `design_parameters.design_storms`: each design storm with its purpose (water quality, channel protection, peak control, conveyance, flood), from the manual's own requirement sentences. New download `design-storms.csv`.
- `values.csv` gains `qualifier`, `basis` and `hand_review` columns.
- Hand-checked evidence updated from the review: 216 of 249 values kept; water-quality depths given as runoff are counted separately.
- Accuracy audit round 2: numeric values 13 of 14 correct; prose and list fields remain weaker.
- Data license stated on /data/ and in CITATION.cff: CC BY 4.0 (it was already the license in NOTICE).

**Model manual — Draft 0.3**
- 3.2 counts rainfall and runoff depths separately: 1.0 in rainfall in 7 of 15 states; 4 more use 1.0 in of runoff.
- 3.4–3.6 rest on storms classified by purpose: 13 state manuals use the 1-year storm for channel protection, 20 the 2-year for peak control. 3.4 is now an open question.
- 6.0.1 drawdown shows a suggestive regional pattern again (p = 0.09 after corrections); new 10.4 lets arid-West states allow up to 96 h.

## 2026.11.0 — 2026-11-18

First versioned release.

**Data**
- 358 manual records from 255 source manuals; 287 of 309 coverage targets.
- 5,351 source quotes, every one machine-checked against its PDF (0 failing).
- New research downloads: `values.csv` (long format, one row per value with quote, page and check), `manuals.csv`, `hand-checks.csv`, `dictionary.json` and `dataset.json`.
- Hand-checked state-level evidence grew from 147 to 249 values (224 kept) across 39 states and 11 criteria (adds TSS target, extended-detention time, pond length-to-width, infiltration safety factor, bioretention ponding depth).
- Classification: the most common value is now the most frequent exact value (it was a ±10% window, which could report 85% for a criterion where 16 of 20 states use 80%).

**Model manual**
- Public Review Draft 0.2 published at [/manual/](https://www.stormwateratlas.com/manual/), with the Markdown source in `content/manual/model-manual.md`.
- 11 provisions now rest on hand-checked evidence (E1), up from 6.
- Maximum drawdown no longer shows a regional pattern with 27 states (p = 0.36, was 0.05 with 21), so the regional drawdown table was removed and drawdown became an open question.
- Extended-detention release time settled at 24 hours (12 of 19 states).

**Known limits**
- In a random audit of 27 values, 59% were fully correct, 33% partly right and 7% wrong (see 2026.11.1 for the follow-up).
- Arkansas and Nevada have no state manual in the atlas.
