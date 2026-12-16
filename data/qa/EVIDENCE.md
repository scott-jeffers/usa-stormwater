# Evidence QA report

Generated: 2026-12-16T01:15:31.789Z by `npm run qa:evidence`

Strict check: each excerpt must appear in the source manual (exact, or a close
in-order match with **every number identical**), and each extracted number must
be stated in its own excerpt.

## Records (444)

| Status | Count |
|--------|------:|
| Passed | 328 |
| Warnings only | 116 |
| Failed (excerpt not in source) | 0 |

## Excerpts (8080)

| Result | Count | Share |
|--------|------:|------:|
| Exact | 7705 | 95.4% |
| Close match, numbers identical | 357 | 4.4% |
| Can't check: PDF text lost the numbers | 18 | 0.2% |
| … of which checked by eye on the page image (`data/qa/visual-checks.json`) | 5 | 0.1% |
| Not found in source / different number | 0 | 0.0% |

## Warnings

| Kind | Count |
|------|------:|
| no_evidence | 77 |
| value_not_in_excerpt | 76 |

## National drafts and practice pages

exact: 1191 · fuzzy: 388 · unverifiable: 6 · fail: 280 · unchecked: 140

Not found in source:

- `vt-state` in draft\applicability.json: Vermont Stormwater Treatment Standards Section 6.0 Project – New development, expansion, redevelopment and or existing impervious surface that the Secretary is 
- `billings-mt` in draft\applicability.json: he project owner and/or design professional are responsible for determining the applicable regulatory requirements and associated permits for each individual pr
- `vt-state` in draft\applicability.json: Vermont Stormwater Treatment Standards Section 6.0 Project – New development, expansion, redevelopment and or existing impervious surface that the Secretary is 
- `vt-state` in draft\applicability.json: ly mimic predevelopment conditions. In addition, this manual makes explicit the applicability of a range of site planning and green stormwater infrastructure (G
- `billings-mt` in draft\applicability.json: he project owner and/or design professional are responsible for determining the applicable regulatory requirements and associated permits for each individual pr
- `billings-mt` in draft\applicability.json: reatment Evaluation Form Template Page 1 CITY OF [NAME] [NAME OF DEPARTMENT, IF APPLICABLE] OFFSITE TREATMENT EVALUATION FORM Template Instructions: In accordan
- `billings-mt` in draft\bmps.json: Infiltration Basin ... Bioretention ... Permeable Pavement Systems ... Dispersion ... Biofiltration Swale ... Extended Detention Basin ... Wet Detention Basin .
- `akron-oh` in draft\bmps.json: APPENDIX 2 NPDES Permits for Stormwater Discharges from Construction Sites 5 Maintenance Requirements All BMPs must be maintained in a functional condition unti
- `alabama-handbook` in draft\bmps.json: Chapter 2 20 July 2022 Filter strips, grass swales and stormwater wetlands Filter strips can be designed as landscape features within parking lots or other area
- `akron-oh` in draft\bmps.json: APPENDIX 2 NPDES Permits for Stormwater Discharges from Construction Sites 5 Maintenance Requirements All BMPs must be maintained in a functional condition unti
- `billings-mt` in draft\bmps.manufactured.json: Infiltration Basin ... Bioretention ... Permeable Pavement Systems ... Dispersion ... Biofiltration Swale ... Extended Detention Basin ... Wet Detention Basin .
- `billings-mt` in draft\bmps.manufactured.json: anual September 2017 | A-3 Appendix A – Glossary Proprietary Treatment Devices: Manufactured devices used to treat storm water runoff through various processes 
- `vt-state` in draft\bmps.manufactured.json: atment Standards Section 4.0 4.1.5. Proprietary Devices Proprietary devices are manufactured systems that use proprietary settling, filtration, absorption/adsor
- `billings-mt` in draft\bmps.manufactured.json: anual September 2017 | A-3 Appendix A – Glossary Proprietary Treatment Devices: Manufactured devices used to treat storm water runoff through various processes 
- `vt-state` in draft\bmps.manufactured.json: atment Standards Section 4.0 4.1.5. Proprietary Devices Proprietary devices are manufactured systems that use proprietary settling, filtration, absorption/adsor
- `billings-mt` in draft\bmps.manufactured.json: etary treatment devices are storm water BMPs that are commercially designed and manufactured by vendors. They may be used individually or with other BMPs as par
- `billings-mt` in draft\bmps.selection.json: Infiltration Basin ... Bioretention ... Permeable Pavement Systems ... Dispersion ... Biofiltration Swale ... Extended Detention Basin ... Wet Detention Basin .
- `billings-mt` in draft\bmps.selection.json: uirements (see the local jurisdiction’s engineering and development standards). BMP Selection and Sizing2.3 Each project has unique design goals and constraints
- `billings-mt` in draft\bmps.selection.json: uirements (see the local jurisdiction’s engineering and development standards). BMP Selection and Sizing2.3 Each project has unique design goals and constraints
- `billings-mt` in draft\bmps.sizing.json: Infiltration Basin ... Bioretention ... Permeable Pavement Systems ... Dispersion ... Biofiltration Swale ... Extended Detention Basin ... Wet Detention Basin .
- `billings-mt` in draft\bmps.sizing.json: filters storm water runoff through plants, engineered soil media, and often an underdrain system. Cation Exchange Capacity (CEC): The total amount of positively
- `billings-mt` in draft\bmps.sizing.json: filters storm water runoff through plants, engineered soil media, and often an underdrain system. Cation Exchange Capacity (CEC): The total amount of positively
- `billings-mt` in draft\channel-flood.json: infiltrate, evapotranspire, and/or capture for reuse the post-construction runoff generated from the first 0.5 inches of rainfall from a 24-hour storm preceded 
- `billings-mt` in draft\channel-flood.release.json: Generally, a 10- or 25-year return design storm is used to size storm drainage infrastructure and a 100-year return design storm is used to address upstream and
- `vt-state` in draft\channel-flood.release.json: annel protection standard. 2.2.5.5. Time of Concentration In order to calculate peak rates for compliance with the Extended Detention and flow attenuation stand
- `vt-state` in draft\construction-esc.json: plicable requirements set forth in the Vermont Standards and Specifications for Erosion Prevention and Sediment Control.  Level spreaders temporarily sized and
- `vt-state` in draft\construction-esc.json: plicable requirements set forth in the Vermont Standards and Specifications for Erosion Prevention and Sediment Control.  Level spreaders temporarily sized and
- `billings-mt` in draft\hydrology.design-storms.json: infiltrate, evapotranspire, and/or capture for reuse the post-construction runoff generated from the first 0.5 inches of rainfall from a 24-hour storm preceded 
- `billings-mt` in draft\hydrology.json: infiltrate, evapotranspire, and/or capture for reuse the post-construction runoff generated from the first 0.5 inches of rainfall from a 24-hour storm preceded 
- `vt-state` in draft\hydrology.json: The models TR-55 and TR-20 (or approved equivalent) will be used for determining peak discharge rates
- `charlotte-nc` in draft\hydrology.json: The City will typically use HEC software to verify designs submitted by the development community. In addition, the City may check designs using HydroCAD and St
- `los-angeles-ca` in draft\hydrology.json: LACPW developed a hydrologic calculator (HydroCalc)... Use of this program is encouraged
- `akron-oh` in draft\hydrology.json: (Pond) addressing issues such as: • Ponds must incorporate emergency spillways designed to safely convey flows exceeding design storm flows. • Outlet structures
- `akron-oh` in draft\hydrology.json: (Pond) addressing issues such as: • Ponds must incorporate emergency spillways designed to safely convey flows exceeding design storm flows. • Outlet structures
- `akron-oh` in draft\hydrology.json: tions or programs. Intended Audience This book should prove most useful to site designers as they attempt to maintain the integrity of Ohio’s rivers, creeks and
- `billings-mt` in draft\hydrology.methods.json: This procedure relies on the volume of runoff computed using Equation 3-1 and uses an adaptation of the NRCS TR-55 Graphical Peak Discharge Method
- `vt-state` in draft\hydrology.software.json: The models TR-55 and TR-20 (or approved equivalent) will be used for determining peak discharge rates
- `charlotte-nc` in draft\hydrology.software.json: The City will typically use HEC software to verify designs submitted by the development community. In addition, the City may check designs using HydroCAD and St
- `los-angeles-ca` in draft\hydrology.software.json: LACPW developed a hydrologic calculator (HydroCalc)... Use of this program is encouraged
- `vt-state` in draft\intro.json: groundwater recharge, overbank flood protection, and extreme flood control. The purpose of this manual is threefold:  To protect the waters of the State of Ver
- `vt-state` in draft\intro.json: groundwater recharge, overbank flood protection, and extreme flood control. The purpose of this manual is threefold:  To protect the waters of the State of Ver
- `billings-mt` in draft\regional.json: ssee Permanent Stormwater and Design Guidance Manual. December 2014. 9. Atlanta Regional Council. Georgia Stormwater Management Manual: Volume 2 Technical Handb
- `norfolk-va` in draft\regional.json: t. Slopes were calculated by applying the ArcGIS slope function to the Seamless Regional Digital Elevation Model documented in Appendix B of Hampton Roads Coast
- `billings-mt` in draft\regional.json: ssee Permanent Stormwater and Design Guidance Manual. December 2014. 9. Atlanta Regional Council. Georgia Stormwater Management Manual: Volume 2 Technical Handb
- `billings-mt` in draft\regional.json: Selection of Post-Construction BMPs  Need for Planning: The implementation of regional BMPs requires substantial planning, financing, and permitting; each of w
- `norfolk-va` in draft\regional.json: t. Slopes were calculated by applying the ArcGIS slope function to the Seamless Regional Digital Elevation Model documented in Appendix B of Hampton Roads Coast
- `billings-mt` in draft\submittals.json: Post-Construction Stormwater Management Plan Review Checklist Template Page 1 DATE RECEIVED CITY OF [NAME] [NAME OF DEPARTMENT, IF APPLICABLE] POST-CONSTRUCTION
- `billings-mt` in draft\submittals.json: Post-Construction Stormwater Management Plan Review Checklist Template Page 1 DATE RECEIVED CITY OF [NAME] [NAME OF DEPARTMENT, IF APPLICABLE] POST-CONSTRUCTION
- `billings-mt` in draft\submittals.json: Post-Construction Stormwater Management Plan Review Checklist Template Page 3 Project Name: Applicant: Calculations and Design Documentation (Continued) Complet
- `bellevue-wa` in draft\submittals.json: FACE WATER ENGINEERING STANDARDS JANUARY 2023 D2-1 CHAPTER D2 – PLAN AND REPORT SUBMITTAL D2-01 GENERAL Following these standards to design the stormwater syste
- `billings-mt` in draft\water-quality.json: infiltrate, evapotranspire, and/or capture for reuse the post-construction runoff generated from the first 0.5 inches of rainfall from a 24-hour storm preceded 
- `albuquerque-nm-gsi` in draft\water-quality.json: storm water treatment volumes (90% storm for new development, 80% storm for redevelopment) must be addressed within the boundaries of a proposed site developmen
- `boston-ma` in draft\water-quality.json: A volume of runoff equal to one inch of rainfall multiplied by the total impervious area on site must be infiltrated prior to discharge to a storm drain or a co
- `vt-state` in draft\water-quality.json: ture and treat the portion of runoff containing the majority of pollutants. The water quality volume (WQv) is the volume of runoff resulting from the 90th perce
- `ohio-rainwater` in draft\water-quality.json: ng Treatment Volume In most cases flows into the sand filter are limited to the water quality volume (WQv). Therefore other measures may be necessary to meet fl
- `vt-state` in draft\water-quality.json: ture and treat the portion of runoff containing the majority of pollutants. The water quality volume (WQv) is the volume of runoff resulting from the 90th perce
- `ohio-rainwater` in draft\water-quality.json: ng Treatment Volume In most cases flows into the sand filter are limited to the water quality volume (WQv). Therefore other measures may be necessary to meet fl
- `vt-state` in draft\water-quality.json: rage of the WQv).  The permanent pool volume of a wet swale may be included in water quality volume calculations.  The bioretention soil depth of dry swales m
- `billings-mt` in draft\water-quality.sizing.json: infiltrate, evapotranspire, and/or capture for reuse the post-construction runoff generated from the first 0.5 inches of rainfall from a 24-hour storm preceded 
- `albuquerque-nm-gsi` in draft\water-quality.sizing.json: storm water treatment volumes (90% storm for new development, 80% storm for redevelopment) must be addressed within the boundaries of a proposed site developmen
- `boston-ma` in draft\water-quality.sizing.json: A volume of runoff equal to one inch of rainfall multiplied by the total impervious area on site must be infiltrated prior to discharge to a storm drain or a co
- `vt-state` in draft\water-quality.sizing.json: ture and treat the portion of runoff containing the majority of pollutants. The water quality volume (WQv) is the volume of runoff resulting from the 90th perce
- `vt-state` in draft\water-quality.sizing.json: ture and treat the portion of runoff containing the majority of pollutants. The water quality volume (WQv) is the volume of runoff resulting from the 90th perce
- `vt-state` in draft\water-quality.sizing.json: rage of the WQv).  The permanent pool volume of a wet swale may be included in water quality volume calculations.  The bioretention soil depth of dry swales m
- `boston-ma` in practices\bioretention.matrix.json: A volume of runoff equal to one inch of rainfall multiplied by the total impervious area on site must be infiltrated prior to discharge
- `houston-tx` in practices\bioretention.matrix.json: At a minimum, the system must be designed to treat the first 1/2 inch of runoff, except as noted in the SWQGM or the MDC.
- `portland-or` in practices\bioretention.matrix.json: 70% removal of total suspended solids (TSS) is required from the runoff from 90% of the average annual rainfall (1.61 inches over 24 hours
- `dallas-tx` in practices\bioretention.matrix.json: The Water Quality Protection Volume (WQv) is the runoff from the first 1.5 inches of rainfall.
- `ia-state-ch1` in practices\bioretention.matrix.json: The design rainfall event that is recommended for computing the WQv is 1.25 inches and is equal to the 90% cumulative frequency rainfall depth for the area.
- `ohio-rainwater` in practices\bioretention.matrix.json: P = 0.75 inch precipitation depth
- `albuquerque-nm-gsi` in practices\bioretention.matrix.json: Requires permeable soils for infiltration in under 96 hours.
- `los-angeles-ca` in practices\bioretention.matrix.json: Bioretention areas must completely drain within 96 hours.
- `billings-mt` in practices\bioretention.matrix.json: The recommended maximum drawdown time for the design volume is 72 hours.
- `vt-state` in practices\bioretention.matrix.json: Maximum dewatering time for Tv of 48 hours
- `albuquerque-nm-gsi` in practices\bioretention.matrix.json: Bottom of trench should be at least 3' above seasonal high water table
- `portland-or` in practices\bioretention.matrix.json: minimum separation distance of 5 ft between the bottom of the facility and the seasonal high groundwater level
- `billings-mt` in practices\bioretention.matrix.json: A minimum vertical distance of 3 feet is recommended between the bottom of the infiltration basin and the seasonal high water table or bedrock layer
- `ohio-rainwater` in practices\bioretention.matrix.json: shallow enough to leave at least 3 feet between the seasonal high-water table or bedrock and the trench bottom
- `vt-state` in practices\bioretention.matrix.json: Vertical separation by at least three feet from the seasonally high groundwater table (SHGWT)
- `los-angeles-ca` in practices\bioretention.matrix.json: The planting soil depth must be a minimum of two feet, but three feet is preferred.
- `billings-mt` in practices\bioretention.matrix.json: Soil media is typically composed of a mixture of sand and organic matter, and ranges in depth from 18 to 36 inches.
- `ohio-rainwater` in practices\bioretention.matrix.json: ds = planting soil depth (2.5 feet minimum)
- `vt-state` in practices\bioretention.matrix.json: Filter Bed Depth 24-48 inches
- `houston-tx` in practices\bioretention.matrix.json: Depth of ponding limited to a maximum of 6 inches
- `los-angeles-ca` in practices\bioretention.matrix.json: Bioretention areas must be sized to capture and retain the SWQDv with an 18-inch maximum ponding depth.
- `vt-state` in practices\bioretention.matrix.json: Max. Ponding Depth 12 inches
- `albuquerque-nm-gsi` in practices\bioretention.matrix.json: If native soils have a minimum infiltration rate of < 0.1 inches per hour, supplemental drainage systems may be required.
- `portland-or` in practices\bioretention.matrix.json: BES requires a minimum design infiltration rate of 2 in/hr unless otherwise approved
- `dallas-tx` in practices\bioretention.matrix.json: Infiltration Trenches Infiltration rate > 0.5 inch/hr
- `ne-ndot-stf` in practices\bioretention.matrix.json: Recommended in soils with a minimum infiltration rate of 0.5 in/h
- `vt-state` in practices\bioretention.matrix.json: Infiltration rate of 0.2 in/hr or greater if exfiltrating
- `va-state` in practices\bioretention.matrix.json: Infiltration practices are suitable for use in residential and other urban areas where measured soil permeability rates exceed 0.5 inch per hour.
- `boston-ma` in practices\constructed_wetland.matrix.json: A volume of runoff equal to one inch of rainfall multiplied by the total impervious area on site must be infiltrated prior to discharge
- `houston-tx` in practices\constructed_wetland.matrix.json: At a minimum, the system must be designed to treat the first 1/2 inch of runoff, except as noted in the SWQGM or the MDC.
- `portland-or` in practices\constructed_wetland.matrix.json: 70% removal of total suspended solids (TSS) is required from the runoff from 90% of the average annual rainfall (1.61 inches over 24 hours
- `dallas-tx` in practices\constructed_wetland.matrix.json: The Water Quality Protection Volume (WQv) is the runoff from the first 1.5 inches of rainfall.
- `ia-state-ch1` in practices\constructed_wetland.matrix.json: The design rainfall event that is recommended for computing the WQv is 1.25 inches and is equal to the 90% cumulative frequency rainfall depth for the area.
- `ohio-rainwater` in practices\constructed_wetland.matrix.json: P = 0.75 inch precipitation depth
- `albuquerque-nm-gsi` in practices\constructed_wetland.matrix.json: Requires permeable soils for infiltration in under 96 hours.
- `los-angeles-ca` in practices\constructed_wetland.matrix.json: Bioretention areas must completely drain within 96 hours.
- `billings-mt` in practices\constructed_wetland.matrix.json: The recommended maximum drawdown time for the design volume is 72 hours.
- `vt-state` in practices\constructed_wetland.matrix.json: Maximum dewatering time for Tv of 48 hours
- `albuquerque-nm-gsi` in practices\constructed_wetland.matrix.json: Bottom of trench should be at least 3' above seasonal high water table
- `portland-or` in practices\constructed_wetland.matrix.json: minimum separation distance of 5 ft between the bottom of the facility and the seasonal high groundwater level
- `billings-mt` in practices\constructed_wetland.matrix.json: A minimum vertical distance of 3 feet is recommended between the bottom of the infiltration basin and the seasonal high water table or bedrock layer
- `ohio-rainwater` in practices\constructed_wetland.matrix.json: shallow enough to leave at least 3 feet between the seasonal high-water table or bedrock and the trench bottom
- `vt-state` in practices\constructed_wetland.matrix.json: Vertical separation by at least three feet from the seasonally high groundwater table (SHGWT)
- `dallas-tx` in practices\constructed_wetland.matrix.json: Wet Pond Limit maximum normal pool depth to about 4 ft (dugout)
- `va-state` in practices\constructed_wetland.matrix.json: max. normal pool depth of 4 feet
- `los-angeles-ca` in practices\constructed_wetland.matrix.json: The sediment forebay must be designed with a minimum length-to-width ratio of 2:1
- `ohio-rainwater` in practices\constructed_wetland.matrix.json: minimum recommended width of the landscaped ponded area shall be 10 feet, with the length generally exceeding 2:1 (length:width)
- `vt-state` in practices\constructed_wetland.matrix.json: Geometry (length to width ratio) 3:1 or more
- `va-state` in practices\constructed_wetland.matrix.json: Generally the goal is to hold the flows for at least 24 hours to maximize the opportunity of settling, adsorption, and transformation of pollutants
- `boston-ma` in practices\extended_detention.matrix.json: A volume of runoff equal to one inch of rainfall multiplied by the total impervious area on site must be infiltrated prior to discharge
- `houston-tx` in practices\extended_detention.matrix.json: At a minimum, the system must be designed to treat the first 1/2 inch of runoff, except as noted in the SWQGM or the MDC.
- `portland-or` in practices\extended_detention.matrix.json: 70% removal of total suspended solids (TSS) is required from the runoff from 90% of the average annual rainfall (1.61 inches over 24 hours
- `dallas-tx` in practices\extended_detention.matrix.json: The Water Quality Protection Volume (WQv) is the runoff from the first 1.5 inches of rainfall.
- `ia-state-ch1` in practices\extended_detention.matrix.json: The design rainfall event that is recommended for computing the WQv is 1.25 inches and is equal to the 90% cumulative frequency rainfall depth for the area.
- `ohio-rainwater` in practices\extended_detention.matrix.json: P = 0.75 inch precipitation depth
- `albuquerque-nm-gsi` in practices\extended_detention.matrix.json: Requires permeable soils for infiltration in under 96 hours.
- `los-angeles-ca` in practices\extended_detention.matrix.json: Bioretention areas must completely drain within 96 hours.
- `billings-mt` in practices\extended_detention.matrix.json: The recommended maximum drawdown time for the design volume is 72 hours.
- `vt-state` in practices\extended_detention.matrix.json: Maximum dewatering time for Tv of 48 hours
- `albuquerque-nm-gsi` in practices\extended_detention.matrix.json: Bottom of trench should be at least 3' above seasonal high water table
- `portland-or` in practices\extended_detention.matrix.json: minimum separation distance of 5 ft between the bottom of the facility and the seasonal high groundwater level
- `billings-mt` in practices\extended_detention.matrix.json: A minimum vertical distance of 3 feet is recommended between the bottom of the infiltration basin and the seasonal high water table or bedrock layer
- `ohio-rainwater` in practices\extended_detention.matrix.json: shallow enough to leave at least 3 feet between the seasonal high-water table or bedrock and the trench bottom
- `vt-state` in practices\extended_detention.matrix.json: Vertical separation by at least three feet from the seasonally high groundwater table (SHGWT)
- `billings-mt` in practices\extended_detention.matrix.json: An EDB has a minimum 48-hour drain time for the RTV, facilitating the removal of TSS
- `va-state` in practices\extended_detention.matrix.json: Provide long ED (> 48 hrs) for max. bacteria die-off
- `los-angeles-ca` in practices\extended_detention.matrix.json: The sediment forebay must be designed with a minimum length-to-width ratio of 2:1
- `ohio-rainwater` in practices\extended_detention.matrix.json: minimum recommended width of the landscaped ponded area shall be 10 feet, with the length generally exceeding 2:1 (length:width)
- `vt-state` in practices\extended_detention.matrix.json: Geometry (length to width ratio) 3:1 or more
- `boston-ma` in practices\green_roof.matrix.json: A volume of runoff equal to one inch of rainfall multiplied by the total impervious area on site must be infiltrated prior to discharge
- `houston-tx` in practices\green_roof.matrix.json: At a minimum, the system must be designed to treat the first 1/2 inch of runoff, except as noted in the SWQGM or the MDC.
- `portland-or` in practices\green_roof.matrix.json: 70% removal of total suspended solids (TSS) is required from the runoff from 90% of the average annual rainfall (1.61 inches over 24 hours
- `dallas-tx` in practices\green_roof.matrix.json: The Water Quality Protection Volume (WQv) is the runoff from the first 1.5 inches of rainfall.
- `ia-state-ch1` in practices\green_roof.matrix.json: The design rainfall event that is recommended for computing the WQv is 1.25 inches and is equal to the 90% cumulative frequency rainfall depth for the area.
- `ohio-rainwater` in practices\green_roof.matrix.json: P = 0.75 inch precipitation depth
- `albuquerque-nm-gsi` in practices\green_roof.matrix.json: Requires permeable soils for infiltration in under 96 hours.
- `los-angeles-ca` in practices\green_roof.matrix.json: Bioretention areas must completely drain within 96 hours.
- `billings-mt` in practices\green_roof.matrix.json: The recommended maximum drawdown time for the design volume is 72 hours.
- `vt-state` in practices\green_roof.matrix.json: Maximum dewatering time for Tv of 48 hours
- `albuquerque-nm-gsi` in practices\green_roof.matrix.json: Bottom of trench should be at least 3' above seasonal high water table
- `portland-or` in practices\green_roof.matrix.json: minimum separation distance of 5 ft between the bottom of the facility and the seasonal high groundwater level
- `billings-mt` in practices\green_roof.matrix.json: A minimum vertical distance of 3 feet is recommended between the bottom of the infiltration basin and the seasonal high water table or bedrock layer
- `ohio-rainwater` in practices\green_roof.matrix.json: shallow enough to leave at least 3 feet between the seasonal high-water table or bedrock and the trench bottom
- `vt-state` in practices\green_roof.matrix.json: Vertical separation by at least three feet from the seasonally high groundwater table (SHGWT)
- `boston-ma` in practices\infiltration_basin.matrix.json: A volume of runoff equal to one inch of rainfall multiplied by the total impervious area on site must be infiltrated prior to discharge
- `houston-tx` in practices\infiltration_basin.matrix.json: At a minimum, the system must be designed to treat the first 1/2 inch of runoff, except as noted in the SWQGM or the MDC.
- `portland-or` in practices\infiltration_basin.matrix.json: 70% removal of total suspended solids (TSS) is required from the runoff from 90% of the average annual rainfall (1.61 inches over 24 hours
- `dallas-tx` in practices\infiltration_basin.matrix.json: The Water Quality Protection Volume (WQv) is the runoff from the first 1.5 inches of rainfall.
- `ia-state-ch1` in practices\infiltration_basin.matrix.json: The design rainfall event that is recommended for computing the WQv is 1.25 inches and is equal to the 90% cumulative frequency rainfall depth for the area.
- `ohio-rainwater` in practices\infiltration_basin.matrix.json: P = 0.75 inch precipitation depth
- `albuquerque-nm-gsi` in practices\infiltration_basin.matrix.json: Requires permeable soils for infiltration in under 96 hours.
- `los-angeles-ca` in practices\infiltration_basin.matrix.json: Bioretention areas must completely drain within 96 hours.
- `billings-mt` in practices\infiltration_basin.matrix.json: The recommended maximum drawdown time for the design volume is 72 hours.
- `vt-state` in practices\infiltration_basin.matrix.json: Maximum dewatering time for Tv of 48 hours
- `albuquerque-nm-gsi` in practices\infiltration_basin.matrix.json: Bottom of trench should be at least 3' above seasonal high water table
- `portland-or` in practices\infiltration_basin.matrix.json: minimum separation distance of 5 ft between the bottom of the facility and the seasonal high groundwater level
- `billings-mt` in practices\infiltration_basin.matrix.json: A minimum vertical distance of 3 feet is recommended between the bottom of the infiltration basin and the seasonal high water table or bedrock layer
- `ohio-rainwater` in practices\infiltration_basin.matrix.json: shallow enough to leave at least 3 feet between the seasonal high-water table or bedrock and the trench bottom
- `vt-state` in practices\infiltration_basin.matrix.json: Vertical separation by at least three feet from the seasonally high groundwater table (SHGWT)
- `portland-or` in practices\infiltration_basin.matrix.json: BES requires a minimum design infiltration rate of 2 in/hr unless otherwise approved
- `ne-ndot-stf` in practices\infiltration_basin.matrix.json: Recommended in soils with a minimum infiltration rate of 0.5 in/h
- `vt-state` in practices\infiltration_basin.matrix.json: Infiltration rate of 0.2 in/hr or greater if exfiltrating
- `va-state` in practices\infiltration_basin.matrix.json: Infiltration practices are suitable for use in residential and other urban areas where measured soil permeability rates exceed 0.5 inch per hour.
- `boston-ma` in practices\infiltration_trench.matrix.json: A volume of runoff equal to one inch of rainfall multiplied by the total impervious area on site must be infiltrated prior to discharge
- `houston-tx` in practices\infiltration_trench.matrix.json: At a minimum, the system must be designed to treat the first 1/2 inch of runoff, except as noted in the SWQGM or the MDC.
- `portland-or` in practices\infiltration_trench.matrix.json: 70% removal of total suspended solids (TSS) is required from the runoff from 90% of the average annual rainfall (1.61 inches over 24 hours
- `dallas-tx` in practices\infiltration_trench.matrix.json: The Water Quality Protection Volume (WQv) is the runoff from the first 1.5 inches of rainfall.
- `ia-state-ch1` in practices\infiltration_trench.matrix.json: The design rainfall event that is recommended for computing the WQv is 1.25 inches and is equal to the 90% cumulative frequency rainfall depth for the area.
- `ohio-rainwater` in practices\infiltration_trench.matrix.json: P = 0.75 inch precipitation depth
- `albuquerque-nm-gsi` in practices\infiltration_trench.matrix.json: Requires permeable soils for infiltration in under 96 hours.
- `los-angeles-ca` in practices\infiltration_trench.matrix.json: Bioretention areas must completely drain within 96 hours.
- `billings-mt` in practices\infiltration_trench.matrix.json: The recommended maximum drawdown time for the design volume is 72 hours.
- `vt-state` in practices\infiltration_trench.matrix.json: Maximum dewatering time for Tv of 48 hours
- `albuquerque-nm-gsi` in practices\infiltration_trench.matrix.json: Bottom of trench should be at least 3' above seasonal high water table
- `portland-or` in practices\infiltration_trench.matrix.json: minimum separation distance of 5 ft between the bottom of the facility and the seasonal high groundwater level
- `billings-mt` in practices\infiltration_trench.matrix.json: A minimum vertical distance of 3 feet is recommended between the bottom of the infiltration basin and the seasonal high water table or bedrock layer
- `ohio-rainwater` in practices\infiltration_trench.matrix.json: shallow enough to leave at least 3 feet between the seasonal high-water table or bedrock and the trench bottom
- `vt-state` in practices\infiltration_trench.matrix.json: Vertical separation by at least three feet from the seasonally high groundwater table (SHGWT)
- `albuquerque-nm-gsi` in practices\infiltration_trench.matrix.json: If native soils have a minimum infiltration rate of < 0.1 inches per hour, supplemental drainage systems may be required.
- `portland-or` in practices\infiltration_trench.matrix.json: BES requires a minimum design infiltration rate of 2 in/hr unless otherwise approved
- `dallas-tx` in practices\infiltration_trench.matrix.json: Infiltration Trenches Infiltration rate > 0.5 inch/hr
- `ne-ndot-stf` in practices\infiltration_trench.matrix.json: Recommended in soils with a minimum infiltration rate of 0.5 in/h
- `vt-state` in practices\infiltration_trench.matrix.json: Infiltration rate of 0.2 in/hr or greater if exfiltrating
- `va-state` in practices\infiltration_trench.matrix.json: Infiltration practices are suitable for use in residential and other urban areas where measured soil permeability rates exceed 0.5 inch per hour.
- `boston-ma` in practices\manufactured_treatment.matrix.json: A volume of runoff equal to one inch of rainfall multiplied by the total impervious area on site must be infiltrated prior to discharge
- `houston-tx` in practices\manufactured_treatment.matrix.json: At a minimum, the system must be designed to treat the first 1/2 inch of runoff, except as noted in the SWQGM or the MDC.
- `portland-or` in practices\manufactured_treatment.matrix.json: 70% removal of total suspended solids (TSS) is required from the runoff from 90% of the average annual rainfall (1.61 inches over 24 hours
- `dallas-tx` in practices\manufactured_treatment.matrix.json: The Water Quality Protection Volume (WQv) is the runoff from the first 1.5 inches of rainfall.
- `ia-state-ch1` in practices\manufactured_treatment.matrix.json: The design rainfall event that is recommended for computing the WQv is 1.25 inches and is equal to the 90% cumulative frequency rainfall depth for the area.
- `ohio-rainwater` in practices\manufactured_treatment.matrix.json: P = 0.75 inch precipitation depth
- `albuquerque-nm-gsi` in practices\manufactured_treatment.matrix.json: Requires permeable soils for infiltration in under 96 hours.
- `los-angeles-ca` in practices\manufactured_treatment.matrix.json: Bioretention areas must completely drain within 96 hours.
- `billings-mt` in practices\manufactured_treatment.matrix.json: The recommended maximum drawdown time for the design volume is 72 hours.
- `vt-state` in practices\manufactured_treatment.matrix.json: Maximum dewatering time for Tv of 48 hours
- `albuquerque-nm-gsi` in practices\manufactured_treatment.matrix.json: Bottom of trench should be at least 3' above seasonal high water table
- `portland-or` in practices\manufactured_treatment.matrix.json: minimum separation distance of 5 ft between the bottom of the facility and the seasonal high groundwater level
- `billings-mt` in practices\manufactured_treatment.matrix.json: A minimum vertical distance of 3 feet is recommended between the bottom of the infiltration basin and the seasonal high water table or bedrock layer
- `ohio-rainwater` in practices\manufactured_treatment.matrix.json: shallow enough to leave at least 3 feet between the seasonal high-water table or bedrock and the trench bottom
- `vt-state` in practices\manufactured_treatment.matrix.json: Vertical separation by at least three feet from the seasonally high groundwater table (SHGWT)
- `boston-ma` in practices\permeable_pavement.matrix.json: A volume of runoff equal to one inch of rainfall multiplied by the total impervious area on site must be infiltrated prior to discharge
- `houston-tx` in practices\permeable_pavement.matrix.json: At a minimum, the system must be designed to treat the first 1/2 inch of runoff, except as noted in the SWQGM or the MDC.
- `portland-or` in practices\permeable_pavement.matrix.json: 70% removal of total suspended solids (TSS) is required from the runoff from 90% of the average annual rainfall (1.61 inches over 24 hours
- `dallas-tx` in practices\permeable_pavement.matrix.json: The Water Quality Protection Volume (WQv) is the runoff from the first 1.5 inches of rainfall.
- `ia-state-ch1` in practices\permeable_pavement.matrix.json: The design rainfall event that is recommended for computing the WQv is 1.25 inches and is equal to the 90% cumulative frequency rainfall depth for the area.
- `ohio-rainwater` in practices\permeable_pavement.matrix.json: P = 0.75 inch precipitation depth
- `albuquerque-nm-gsi` in practices\permeable_pavement.matrix.json: Requires permeable soils for infiltration in under 96 hours.
- `los-angeles-ca` in practices\permeable_pavement.matrix.json: Bioretention areas must completely drain within 96 hours.
- `billings-mt` in practices\permeable_pavement.matrix.json: The recommended maximum drawdown time for the design volume is 72 hours.
- `vt-state` in practices\permeable_pavement.matrix.json: Maximum dewatering time for Tv of 48 hours
- `albuquerque-nm-gsi` in practices\permeable_pavement.matrix.json: Bottom of trench should be at least 3' above seasonal high water table
- `portland-or` in practices\permeable_pavement.matrix.json: minimum separation distance of 5 ft between the bottom of the facility and the seasonal high groundwater level
- `billings-mt` in practices\permeable_pavement.matrix.json: A minimum vertical distance of 3 feet is recommended between the bottom of the infiltration basin and the seasonal high water table or bedrock layer
- `ohio-rainwater` in practices\permeable_pavement.matrix.json: shallow enough to leave at least 3 feet between the seasonal high-water table or bedrock and the trench bottom
- `vt-state` in practices\permeable_pavement.matrix.json: Vertical separation by at least three feet from the seasonally high groundwater table (SHGWT)
- `billings-mt` in practices\permeable_pavement.matrix.json: A minimum depth of 6 inches is recommended; however, the depth of this layer will vary depending on the expected traffic loading
- `albuquerque-nm-gsi` in practices\permeable_pavement.matrix.json: If native soils have a minimum infiltration rate of < 0.1 inches per hour, supplemental drainage systems may be required.
- `portland-or` in practices\permeable_pavement.matrix.json: BES requires a minimum design infiltration rate of 2 in/hr unless otherwise approved
- `dallas-tx` in practices\permeable_pavement.matrix.json: Infiltration Trenches Infiltration rate > 0.5 inch/hr
- `ne-ndot-stf` in practices\permeable_pavement.matrix.json: Recommended in soils with a minimum infiltration rate of 0.5 in/h
- `vt-state` in practices\permeable_pavement.matrix.json: Infiltration rate of 0.2 in/hr or greater if exfiltrating
- `va-state` in practices\permeable_pavement.matrix.json: Infiltration practices are suitable for use in residential and other urban areas where measured soil permeability rates exceed 0.5 inch per hour.
- `boston-ma` in practices\sand_filter.matrix.json: A volume of runoff equal to one inch of rainfall multiplied by the total impervious area on site must be infiltrated prior to discharge
- `houston-tx` in practices\sand_filter.matrix.json: At a minimum, the system must be designed to treat the first 1/2 inch of runoff, except as noted in the SWQGM or the MDC.
- `portland-or` in practices\sand_filter.matrix.json: 70% removal of total suspended solids (TSS) is required from the runoff from 90% of the average annual rainfall (1.61 inches over 24 hours
- `dallas-tx` in practices\sand_filter.matrix.json: The Water Quality Protection Volume (WQv) is the runoff from the first 1.5 inches of rainfall.
- `ia-state-ch1` in practices\sand_filter.matrix.json: The design rainfall event that is recommended for computing the WQv is 1.25 inches and is equal to the 90% cumulative frequency rainfall depth for the area.
- `ohio-rainwater` in practices\sand_filter.matrix.json: P = 0.75 inch precipitation depth
- `albuquerque-nm-gsi` in practices\sand_filter.matrix.json: Requires permeable soils for infiltration in under 96 hours.
- `los-angeles-ca` in practices\sand_filter.matrix.json: Bioretention areas must completely drain within 96 hours.
- `billings-mt` in practices\sand_filter.matrix.json: The recommended maximum drawdown time for the design volume is 72 hours.
- `vt-state` in practices\sand_filter.matrix.json: Maximum dewatering time for Tv of 48 hours
- `albuquerque-nm-gsi` in practices\sand_filter.matrix.json: Bottom of trench should be at least 3' above seasonal high water table
- `portland-or` in practices\sand_filter.matrix.json: minimum separation distance of 5 ft between the bottom of the facility and the seasonal high groundwater level
- `billings-mt` in practices\sand_filter.matrix.json: A minimum vertical distance of 3 feet is recommended between the bottom of the infiltration basin and the seasonal high water table or bedrock layer
- `ohio-rainwater` in practices\sand_filter.matrix.json: shallow enough to leave at least 3 feet between the seasonal high-water table or bedrock and the trench bottom
- `vt-state` in practices\sand_filter.matrix.json: Vertical separation by at least three feet from the seasonally high groundwater table (SHGWT)
- `boston-ma` in practices\swale.matrix.json: A volume of runoff equal to one inch of rainfall multiplied by the total impervious area on site must be infiltrated prior to discharge
- `houston-tx` in practices\swale.matrix.json: At a minimum, the system must be designed to treat the first 1/2 inch of runoff, except as noted in the SWQGM or the MDC.
- `portland-or` in practices\swale.matrix.json: 70% removal of total suspended solids (TSS) is required from the runoff from 90% of the average annual rainfall (1.61 inches over 24 hours
- `dallas-tx` in practices\swale.matrix.json: The Water Quality Protection Volume (WQv) is the runoff from the first 1.5 inches of rainfall.
- `ia-state-ch1` in practices\swale.matrix.json: The design rainfall event that is recommended for computing the WQv is 1.25 inches and is equal to the 90% cumulative frequency rainfall depth for the area.
- `ohio-rainwater` in practices\swale.matrix.json: P = 0.75 inch precipitation depth
- `albuquerque-nm-gsi` in practices\swale.matrix.json: Requires permeable soils for infiltration in under 96 hours.
- `los-angeles-ca` in practices\swale.matrix.json: Bioretention areas must completely drain within 96 hours.
- `billings-mt` in practices\swale.matrix.json: The recommended maximum drawdown time for the design volume is 72 hours.
- `vt-state` in practices\swale.matrix.json: Maximum dewatering time for Tv of 48 hours
- `albuquerque-nm-gsi` in practices\swale.matrix.json: Bottom of trench should be at least 3' above seasonal high water table
- `portland-or` in practices\swale.matrix.json: minimum separation distance of 5 ft between the bottom of the facility and the seasonal high groundwater level
- `billings-mt` in practices\swale.matrix.json: A minimum vertical distance of 3 feet is recommended between the bottom of the infiltration basin and the seasonal high water table or bedrock layer
- `ohio-rainwater` in practices\swale.matrix.json: shallow enough to leave at least 3 feet between the seasonal high-water table or bedrock and the trench bottom
- `vt-state` in practices\swale.matrix.json: Vertical separation by at least three feet from the seasonally high groundwater table (SHGWT)
- `los-angeles-ca` in practices\swale.matrix.json: The minimum width of the vegetated swale bottom is two feet to allow for ease of mowing.
- `vt-state` in practices\swale.matrix.json: Swales shall have a bottom width between two and eight feet
- `vt-state` in practices\swale.matrix.json: Open channels constructed without check dams shall have a maximum longitudinal slope of 2%
- `boston-ma` in practices\wet_pond.matrix.json: A volume of runoff equal to one inch of rainfall multiplied by the total impervious area on site must be infiltrated prior to discharge
- `houston-tx` in practices\wet_pond.matrix.json: At a minimum, the system must be designed to treat the first 1/2 inch of runoff, except as noted in the SWQGM or the MDC.
- `portland-or` in practices\wet_pond.matrix.json: 70% removal of total suspended solids (TSS) is required from the runoff from 90% of the average annual rainfall (1.61 inches over 24 hours
- `dallas-tx` in practices\wet_pond.matrix.json: The Water Quality Protection Volume (WQv) is the runoff from the first 1.5 inches of rainfall.
- `ia-state-ch1` in practices\wet_pond.matrix.json: The design rainfall event that is recommended for computing the WQv is 1.25 inches and is equal to the 90% cumulative frequency rainfall depth for the area.
- `ohio-rainwater` in practices\wet_pond.matrix.json: P = 0.75 inch precipitation depth
- `albuquerque-nm-gsi` in practices\wet_pond.matrix.json: Requires permeable soils for infiltration in under 96 hours.
- `los-angeles-ca` in practices\wet_pond.matrix.json: Bioretention areas must completely drain within 96 hours.
- `billings-mt` in practices\wet_pond.matrix.json: The recommended maximum drawdown time for the design volume is 72 hours.
- `vt-state` in practices\wet_pond.matrix.json: Maximum dewatering time for Tv of 48 hours
- `albuquerque-nm-gsi` in practices\wet_pond.matrix.json: Bottom of trench should be at least 3' above seasonal high water table
- `portland-or` in practices\wet_pond.matrix.json: minimum separation distance of 5 ft between the bottom of the facility and the seasonal high groundwater level
- `billings-mt` in practices\wet_pond.matrix.json: A minimum vertical distance of 3 feet is recommended between the bottom of the infiltration basin and the seasonal high water table or bedrock layer
- `ohio-rainwater` in practices\wet_pond.matrix.json: shallow enough to leave at least 3 feet between the seasonal high-water table or bedrock and the trench bottom
- `vt-state` in practices\wet_pond.matrix.json: Vertical separation by at least three feet from the seasonally high groundwater table (SHGWT)
- `dallas-tx` in practices\wet_pond.matrix.json: Wet Pond Limit maximum normal pool depth to about 4 ft (dugout)
- `va-state` in practices\wet_pond.matrix.json: max. normal pool depth of 4 feet
- `billings-mt` in practices\wet_pond.matrix.json: An EDB has a minimum 48-hour drain time for the RTV, facilitating the removal of TSS
- `va-state` in practices\wet_pond.matrix.json: Provide long ED (> 48 hrs) for max. bacteria die-off
- `los-angeles-ca` in practices\wet_pond.matrix.json: The sediment forebay must be designed with a minimum length-to-width ratio of 2:1
- `ohio-rainwater` in practices\wet_pond.matrix.json: minimum recommended width of the landscaped ponded area shall be 10 feet, with the length generally exceeding 2:1 (length:width)
- `vt-state` in practices\wet_pond.matrix.json: Geometry (length to width ratio) 3:1 or more

## Records needing attention (worst first, top 60)

| Record | Not found | Warnings | Fields |
|--------|----------:|---------:|--------|
| `akron-oh` | 0 | 6 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories, design_parameters.shwt_separation_inches |
| `cleveland-oh` | 0 | 5 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories, design_parameters.max_drawdown_hours |
| `youngstown-oh` | 0 | 5 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories, design_parameters.shwt_separation_inches |
| `gulfport-ms` | 0 | 4 | design_criteria.water_quality_volume_method, design_criteria.approved_bmp_categories, design_parameters.max_drawdown_hours, design_parameters.design_infiltration_rate_in_per_hr |
| `allentown-pa` | 0 | 3 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories |
| `erie-pa` | 0 | 3 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories |
| `independence-mo` | 0 | 3 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method, design_criteria.design_storm_return_periods_years |
| `reading-pa` | 0 | 3 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories |
| `toledo-oh` | 0 | 3 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories |
| `wilmington-de` | 0 | 3 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories |
| `bellingham-wa` | 0 | 2 | design_criteria.water_quality_volume_method, design_parameters.max_drawdown_hours |
| `berkeley-ca` | 0 | 2 | design_parameters.max_drawdown_hours, design_parameters.shwt_separation_inches |
| `cedar-rapids-ia` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.approved_bmp_categories |
| `concord-nc` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method |
| `duluth-mn` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.approved_bmp_categories |
| `elizabeth-nj` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method |
| `everett-wa` | 0 | 2 | design_criteria.water_quality_volume_method, design_parameters.max_drawdown_hours |
| `flint-mi` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.approved_bmp_categories |
| `fremont-ca` | 0 | 2 | design_parameters.max_drawdown_hours, design_parameters.shwt_separation_inches |
| `gastonia-nc` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method |
| `hayward-ca` | 0 | 2 | design_parameters.max_drawdown_hours, design_parameters.shwt_separation_inches |
| `ms-state-vol2` | 0 | 2 | design_parameters.max_drawdown_hours, design_parameters.design_infiltration_rate_in_per_hr |
| `newark-nj` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method |
| `oregon-manual` | 0 | 2 | design_parameters.bioretention_media_depth_min_inches, design_parameters.green_roof_slope_percent |
| `paterson-nj` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.peak_flow_calculation_method |
| `santa-fe-nm` | 0 | 2 | design_criteria.water_quality_volume_method, design_criteria.approved_bmp_categories |
| `springfield-il` | 0 | 2 | design_criteria.peak_flow_calculation_method, design_criteria.approved_bmp_categories |
| `tacoma-wa` | 0 | 2 | design_criteria.design_storm_return_periods_years, design_parameters.shwt_separation_inches |
| `wa-state-western` | 0 | 2 | design_criteria.design_storm_return_periods_years, design_parameters.max_drawdown_hours |
| `albany-ny` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `anaheim-ca` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `boca-raton-fl` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `boulder-co` | 0 | 1 | design_criteria.water_quality_volume_method |
| `ca-caltrans-construction` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `ca-caltrans-project-planning` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `cheyenne-wy` | 0 | 1 | design_criteria.approved_bmp_categories |
| `chicago-il` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `clarksville-tn` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `corpus-christi-tx` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `ct-ctdot-drainage` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `daytona-beach-fl` | 0 | 1 | design_criteria.approved_bmp_categories |
| `deltona-fl` | 0 | 1 | design_criteria.approved_bmp_categories |
| `des-moines-ia` | 0 | 1 | design_criteria.approved_bmp_categories |
| `dover-de` | 0 | 1 | design_criteria.approved_bmp_categories |
| `eugene-or` | 0 | 1 | design_criteria.approved_bmp_categories |
| `fairfax-county-va` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `fhwa-hec-22` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `fl-sfwmd-erp-ah2` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `flagstaff-az` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `fort-lauderdale-fl` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `fort-wayne-in` | 0 | 1 | design_parameters.bioretention_media_depth_min_inches |
| `gainesville-fl` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `gilbert-az` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `gwinnett-county-ga` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `harrisburg-pa` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `hialeah-fl` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `hollywood-fl` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `ia-dot-drainage` | 0 | 1 | design_criteria.approved_bmp_categories |
| `id-itd-drainage` | 0 | 1 | design_criteria.design_storm_return_periods_years |
| `idaho-bmp-catalog` | 0 | 1 | design_criteria.design_storm_return_periods_years |
