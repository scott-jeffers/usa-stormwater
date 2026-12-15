# Second pass, part 7: completeness

Checked 2026-12-15. Gap lists only; no data was added. Details and reference URLs are in completeness.json. Note: the shared web-search budget ran out late in the credentials part, so six state credential leads there are marked unconfirmed.

## Manuals coverage


Gap lists only. No Atlas data was added or edited. Full lists: `out/cp-manuals.json`.
Atlas snapshot: 358 document records, 44 shared-manual groups (usa-stormwater/data, read-only).

## Reference sources
- Population ranking (top 100 places): US Census Bureau Vintage 2024 subcounty estimates, https://www2.census.gov/programs-surveys/popest/datasets/2020-2024/cities/totals/sub-est2024.csv (SUMLEV 162, POPESTIMATE2024; Urban Honolulu CDP is rank 56).
- Phase I MS4 list: 40 CFR Part 122 Appendices F, G, H, I (eCFR, fetched 2026-12-01 version). There are 236 entries; NYC counts as its 5 boroughs.
- State DOT and state-agency manuals: agency pages cited per item in the JSON (ARDOT, CDOT, MoDOT EPG, NDOT, VTrans, Caltrans HDM, SDDOT, SCDOT, WSDOT, UDEQ, FDEP, DOEE, WDNR).

## Status definitions
covered_own = a record with basis issuer. covered_state_regional = basis state_manual or regional_manual. covered_caveat = a record exists, but it is another body's document, covers only part of a manual, or is not a design manual. gap_stand_in = the only record is a stand_in. gap_no_record = no record. A gap is called "linkable" when an applicable state or regional manual is already in the Atlas and only a shared-manuals membership is missing.

## (a) States + DC (51)
- **State-agency manual:** 30 present. 21 are not present:
  - 14 have no state-agency record, and none is known to exist: AR, AZ, HI, KS, KY, LA, ND, NE, NM, NV, OK, OR, SD, WY.
  - 1 is a true gap. UT: the UDEQ "A Guide to Low Impact Development within Utah" (2018, rev. 2020) exists but is not in the Atlas.
  - 1 comes from a non-agency issuer. CA: the record is CASQA (a non-profit) but is coded as a state DEQ.
  - 5 are partial:
    - DE: only the draft §13 Wet Ponds.
    - FL: only the inspector manual; FDEP ERP Applicant's Handbook Vol I (2024 statewide rule) is missing.
    - TX: only the Edwards Aquifer RG-348.
    - WA: Eastern Washington has no state-level record.
    - WI: only standard 1001.
- **DOT drainage manual:** 39 present. 12 are not present:
  - Missing: AR, CO, MO, NV, VT.
  - Record is not a drainage manual: CA (the Highway Design Manual Ch. 800 is missing), DC, HI, SD (the SDDOT Drainage Manual is missing), WY.
  - Partial: SC (Requirements for Hydraulic Design Studies is missing), WA (WSDOT Hydraulics Manual M 23-03 is missing).

## (b) 100 most populous cities
Status counts: 66 covered_own, 13 covered_state_regional, 6 covered_caveat, 3 gap_stand_in, 12 gap_no_record. **15 gaps in total; 9 of them are linkable.**
- Stand-ins: Colorado Springs, Chula Vista, Laredo.
- No record: Indianapolis, Oklahoma City, Virginia Beach, Henderson, Riverside, Irvine, Santa Ana, North Las Vegas, Gilbert, St. Petersburg, Glendale AZ, Irving.
- Covered with a caveat:
  - Los Angeles: the record is the county manual.
  - Nashville: Vol 4 §1 only.
  - Boston: the record is a BWSC report.
  - Albuquerque: the record is the Bernalillo County guide.
  - Kansas City MO: only the MARC regional manual.
  - Wichita: Vol 2 Ch 1 only.

## (c) Phase I MS4s (40 CFR 122 App. F-I, 236 entries)
Status counts: 100 covered_own, 49 covered_state_regional, 11 covered_caveat, 6 gap_stand_in, 70 gap_no_record. **76 gaps in total; 52 of them are linkable.**
- Stand-ins: Chula Vista, Colorado Springs, Flint, Laredo, Pasadena TX, Waco.
- Clusters of unlinked records:
  - 10 Florida counties sit inside WMDs whose AH Vol II is already in the Atlas.
  - Hampton Roads cities and counties: Virginia Beach, Hampton, Newport News, Portsmouth, Chesterfield, Henrico, Prince William.
  - MD counties: Anne Arundel, Baltimore, Montgomery, Howard.
  - Some Georgia counties: Clayton, Cobb.
- Documents missing from the Atlas altogether:
  - Orange County CA Technical Guidance Document (WQMP). This affects 6 Phase I cities and the county.
  - San Diego Region Model BMP Design Manual / County BMP Design Manual.
  - Contra Costa C.3 Guidebook.
  - Sacramento Region SWQ Design Manual.
  - Pierce County Stormwater Manual and Snohomish County Drainage Manual.
  - Greenville County and Richland County SC manuals.
  - Salt Lake County, Multnomah, Little Rock, Pueblo, Abilene, Modesto.

## (d) Missing volumes / editions (45 records)
- **State manuals held only in part. These matter most because member records inherit them:**
  - NCDEQ C-0 only (6 members).
  - NJ Ch 5 and 9.7 only (4 members).
  - Ohio RLD, 4 chapters only (6 members).
  - DE §13 draft (2 members).
  - WDNR 1001 only.
  - ISWMM §1.04/1.05 only.
  - Maine Vol III only.
  - MD Vol One only.
  - MS Vol 2 only.
  - AL Blue Book Vol I only.
- **Draft or superseded editions held:**
  - VT Vol I (2016 draft).
  - NH (2025 draft).
  - MA (2023 draft).
  - PA PCSM (2023 draft).
  - MN (2008 PDF, superseded by the online manual).
  - DC (2013; the 2020 SWMG is missing).
  - The 4 SFWMD cities point at the 2010 draft AH Vol II, although the 2024 version is in the Atlas.
  - seattle-wa (2021) is kept alongside seattle-wa-2026.
- **Regional and city manuals held in part:** MHFD USDCM Vol 3 Ch 1 only (4 dependents), Nashville, Wichita, Anchorage, Anaheim, Cape Coral, Mobile, Jacksonville, MWRD TGM, Omaha, Roanoke, Round Rock, Vancouver, Frankfort.
- **DOT manuals held as single chapters:** ADOT, MDOT, MDT, NDOT-NE, ODOT-OK, ODOT-OR, TDOT, VDOT, WisDOT, Iowa DOT, INDOT, KYTC BMP.

## Questionable attribution (14)
- los-angeles-ca is the county manual, not the city's.
- albuquerque-nm-gsi is Bernalillo County's guide.
- billings-mt holds the statewide Montana manual under a city slug.
- ann-arbor-mi is a Washtenaw County document with no regional basis set.
- bakersfield-ca is Kern County's document.
- CASQA is coded as a state agency.
- dc-guidebook is coded as municipality level.
- broward-county-fl is the South Broward Drainage District.
- These records are plans or reports, not design manuals: Boston, Salt Lake City, Jersey City.
- aliases.json maps St. Petersburg to Pinellas County and Miami-Dade to Miami. This can hide gaps in the automated coverage.


## Credentials, criteria tables, programs, design library


These are gap lists only. No Atlas data was changed. The full lists, quotes and URLs are in `cp-other.json`.

**Limitation.** The shared web-search budget ran out during this pass. ADEM (HTTP 502), TDEC (connection reset) and EGLE (HTTP 403) did not serve pages. Six of the state-statute leads in (a) are therefore from desk knowledge and are marked unconfirmed.

## (a) Credentials (training/requirements.json)
- **CGP coverage:** all 51 entries (50 states and DC) are present, and each has a construction general permit named.
- **Named statutes already recorded:** MD RPC, DE CCR and CTP, VA RLD and the DEQ certifications, GA GSWCC levels, CA QSD/QSP, WA CESCL, SC CEPSCI, UT RSI/RSW, MI CSWO, ME ECP. NJ is correctly recorded as having no credential under the current 5G3.
- **12 state gaps.** Six are unconfirmed leads:
  - AL: CBMPP preparer must be a QCP.
  - TN: SWPPP preparer needs the Level II course.
  - GA: plan designers need Level II, but it is recorded only for inspectors.
  - MI: Part 91 certification for enforcing-agency staff.
  - NY: Qualified Professional SWPPP preparer.
  - CT: only CPESC is linked among the accepted certifications.

  The other six are open items:
  - MN and IN have `programs: []`. For MN, the UMN Erosion and Stormwater Management Certification Program is not in programs.
  - NC: NCDOT certification levels.
  - DC: DOEE erosion and sediment control rules.
  - VT: the "certified engineer" plan-preparer line.
  - NJ: the 2027 draft adds inspector training.
- **30 largest cities (Census V2024):**
  - 3 are in `local`: Charlotte, San Antonio, Louisville.
  - 4 are in `local_checked_none`: Houston, Philadelphia, Denver, Nashville. Columbus GA is in that list too, but Columbus OH has not been examined.
  - 23 have not been examined.
  - Austin, Seattle and Portland have inspection programs in programs.json but no entry in either list.

## (b) Criteria check tables
- **Method:** a stratified sample of 40 own-rule manuals that have corpus text (20 municipal, 8 state, 6 county/district, 6 DOT). Regexes were run on every family where a manual has no rows, and each hit was read by hand.
- **Results:** 27 confirmed family gaps across 18 manuals. Regex recall is limited, so these counts are a floor.

| family | no rows (of 40) | regex hits | confirmed |
|---|---|---|---|
| conv | 19 | 11 | 5 |
| det | 19 | 10 | 6 |
| hyd | 17 | 4 | 4 |
| fp | 25 | 8 | 4 |
| esc | 34 | 11 | 3 |
| pt | 32 | 10 | 4 |
| sd | 34 | 2 | 1 |

**Examples:**
- flint-mi p17: "Minimum Velocity 2 fps Maximum Velocity 10 fps ... Minimum Pipe Size 12-inches" (conv).
- lafayette-la p34: "The tc should not be less than 5 minutes" (hyd). Lafayette also has gaps in conv, det and fp.
- ny-nysdot-drainage p94: "The minimum round pipe size shall be 15 inches" (conv).
- raleigh-nc p121: "Stabilization is required within 14 calendar days" (esc).
- rochester-mn p88: "Total phosphorus removal should be greater than 65 percent" (pt).
- everett-wa p1066: tree credit of at least 100 SF per evergreen tree (sd).

## (c) Programs
There are 34 candidates that are not in programs.json. Each has an official URL and an HTTP check result. They include:
- LA County Measure W
- NYC Cloudburst
- Chicago Space to Grow
- MWRD flood-prone property acquisition
- KC Smart Sewer
- Onondaga Save the Rain
- PWSA stormwater fee
- Detroit drainage charge
- ReBuild Houston
- SFPUC GI grants
- Buffalo Rain Check
- Lick Run
- St. Louis MSD Project Clear
- Nashville buyouts
- Tucson GSI fund
- Gentilly Resilience District
- Norfolk Ohio Creek
- Virginia Beach Flood Protection Program
- Rebuild by Design Hoboken
- Iowa Watershed Approach
- MD WPRP fee reports
- VA SLAF
- WA Ecology stormwater financial assistance
- Texas Flood Infrastructure Fund
- DC Water Clean Rivers green infrastructure

## (d) Design library (details/sources.json)
- **14 state DOTs missing:** HI, IL, KS, ME, NV, NH, NM, SC, SD, UT, VA, VT, WV, WY. A URL was found for all 14 and 11 of them loaded.
- **Large cities missing:** 44 were checked and a URL was found for 39. No page was found for Fort Worth, Austin (storm details), Miami, Bakersfield or Wichita.
