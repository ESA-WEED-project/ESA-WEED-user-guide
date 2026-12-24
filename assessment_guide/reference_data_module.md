# Reference Data Module: quantitative validation and reference data review

**Guide navigation:** [Overview](README.md) · [WEED application](weed_application.md) · [Data Viewer](data_viewer.md) · [RDM](reference_data_module.md) · [Assessment Register](assessment_register.md)

## Contents

1. [Open RDM](#open-rdm)
2. [Configure the validation](#configure-the-validation)
3. [Generate and download the result](#generate-and-download-the-result)
4. [Understand the Excel workbook](#understand-the-excel-workbook)
   1. [How to read a confusion matrix](#how-to-read-a-confusion-matrix)
   2. [Understand the accuracy indicators](#understand-the-accuracy-indicators)
   3. [Worked example for Level 3](#worked-example-for-level-3)
   4. [Compare accuracy across hierarchical levels](#compare-accuracy-across-hierarchical-levels)
   5. [Consider the limitations of the quantitative results](#consider-the-limitations-of-the-quantitative-results)
5. [Identify individual disagreements and assess reference data quality](#identify-individual-disagreements-and-assess-reference-data-quality)
6. [Review reference data](#review-reference-data)

The RDM is designed to upload, store and visualize reference data for global ecosystem map training and validation. If maps are available for a given area, you may conduct a pixel-based quality assessment. Furthermore, you can produce a useful visual assessment even if a quantitative check is impractical. Document any limitations in the register.

## Open RDM

Open the Reference Data Module and follow the current sign-in process. Open **Validation**. [Open the Reference Data Module](https://weed-rdm.iiasa.ac.at/).

![Reference Data Module home page with the sign-in control and Get Started link](../images/map_assessment/rdm/rdm_home.png)

*Open the RDM and sign in using the current access process.*

![RDM navigation with the Validation tab highlighted](../images/map_assessment/rdm/rdm_validation_tab.png)

*Open **Validation** from the top navigation.*

## Configure the validation

1. Use **Draw Polygon** or **Upload GeoJSON** to define the validation area, or select individual tiles. Use an area consistent with the WEED assessment and keep a copy or description of the boundary used.
2. Match **Ecosystem Model** and **Typology** to the assessment product. The example shows **RuleBased** with **GET** (IUCN Global Ecosystem Typology). The product may instead use **Machine Learning** with **GET** or **EUNIS**.
3. Choose the **Validation Method** agreed for your assessment and record the selected option, **Onsite** or **Offsite**. Check with the WEED technical team if you are unsure which to use. Onsite is the default, if there are no or few overlapping points, please select offsite.
4. Check the selected TIF footprints and file count. Verify the map year and version against the WEED product using the available map metadata and file names. Keep the validation boundary, selected footprints and the scope documented in the run with your evidence. Ask the team to confirm the scope or product if either is unclear.

![RDM validation configuration showing ecosystem model, typology, validation method, map tiles and the selected area](../images/map_assessment/rdm/rdm_validation_settings.png)

*Check the model, typology, method and selected map footprints before generating the confusion matrix.*

## Generate and download the result

1. Select **Generate Confusion Matrix**.
2. Open **Results** and wait for your run to complete.
3. Open your completed run and check the area, map files and available reference points. Select **Excel** in the completed run to download the original workbook. Keep the file and its original filename for submission. Use a separate working copy for calculations or filters.

![RDM validation page with Generate Confusion Matrix highlighted](../images/map_assessment/rdm/rdm_generate_matrix.png)

*Start the validation run after confirming its configuration.*

![RDM validation page showing a confusion matrix job in progress](../images/map_assessment/rdm/rdm_processing.png)

*A processing message appears while the RDM creates the confusion matrix. Wait for the run to complete before downloading its workbook.*

![RDM Results page showing a completed validation run and its map area](../images/map_assessment/rdm/rdm_results.png)

*Open the completed run to inspect its area, map layers and validation points.*

![Excel download button in a completed RDM result](../images/map_assessment/rdm/rdm_download_excel.png)

*Select **Excel** to download the original result workbook.*


## Understand the Excel workbook

The example Excel export contains five worksheets:

![Example RDM confusion matrix workbook open on the Level3Results worksheet](../images/map_assessment/rdm/rdm_excel_example.png)

*The workbook contains confusion matrices and accuracy summaries for multiple hierarchical levels, plus an InputData worksheet.*

| Worksheet | Contents |
| --- | --- |
| `OverallResults` | Overall confusion matrix and accuracy results . |
| `Level1Results` | Confusion matrix and accuracy results at the broadest classification level. |
| `Level2Results` | Results at the second classification level. |
| `Level3Results` | Results at the more detailed third classification level. |
| `InputData` | Individual records used in the assessment, including point identifiers, coordinates, reference timestamps, mapped ecosystem labels and reference labels. |

The results worksheets also contain an **Overview** of accuracy and sample count and an **Inputs** section listing the map files, geographic area (GeoJSON), reference dataset and typology mappings used for that result. Check these before interpreting the accuracy figures.

### How to read a confusion matrix

A confusion matrix compares the ecosystem type assigned by the map with the ecosystem type recorded in the reference data at sampled locations.

The RDM example workbook uses the following layout.

- **Rows (Map)** list ecosystem types predicted by the map.
- **Columns (Reference)** list ecosystem types recorded in the reference data.
- **Diagonal cells** count samples where map and reference agree.
- **Off-diagonal cells** count samples where map and reference disagree.
- **Row totals** count samples mapped as each class.
- **Column totals** count reference samples for each class.

Read an off-diagonal cell by combining its row and column labels. For example, a value of 1 in the `T7.3 Plantations` row and the `MFT1.2 Intertidal forests and shrublands` column means that one reference sample labelled MFT1.2 was mapped as T7.3. Use independent evidence to assess which label best represents the site.

### Understand the accuracy indicators

| Indicator | Calculation for the count-based example | Interpretation |
| --- | --- | --- |
| **Overall Accuracy (OA)** | All matching samples / all assessed samples | How often the mapped and reference labels agree across the assessed samples. |
| **User Accuracy (UA)**, also called user's accuracy | Matching samples of a class / row total for that class | Of the samples mapped as this class, how many have the same reference label? Lower UA indicates more commission disagreement. |
| **Producer Accuracy (PA)**, also called producer's accuracy | Matching samples of a class / column total for that class | Of the reference samples of this class, how many are mapped as the same class? Lower PA indicates more omission disagreement. |
| **Overall Accuracy (CI) ±** | Check the method and confidence level in the documentation for your RDM run. | Reports uncertainty associated with the overall accuracy estimate. |

In conventional accuracy terminology, commission error is 100% minus UA, and omission error is 100% minus PA, when the corresponding denominator is non-zero and the reference labels are treated as correct.

If a class has **no reference samples**, PA cannot be estimated for that class. If a class has **no mapped samples**, UA cannot be estimated for that class. Check the totals first. The example workbook displays some undefined values as 0%.

### Worked example for Level 3

This worked example uses a historical RDM workbook, on the `Level3Results` worksheet. The map files indicate the RuleBased GET product for 2024.

| Map / Reference | MFT1.1 | MFT1.2 | MFT1.3 | MT2.1 | T7.3 | Total | UA (%) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| MFT1.1 | 0 | 1 | 0 | 0 | 0 | 1 | 0 |
| MFT1.2 | 0 | **22** | 0 | 0 | 0 | 22 | 100 |
| MFT1.3 | 0 | 1 | 0 | 0 | 0 | 1 | 0 |
| MT2.1 | 0 | 1 | 0 | 0 | 0 | 1 | 0 |
| T7.3 | 0 | 1 | 0 | 0 | **2** | 3 | 67 |
| **Total** | 0 | 26 | 0 | 0 | 2 | **28** |  |
| **PA (%)** | N/A | 85 | N/A | N/A | 100 |  |  |

*Table 1. Confusion matrix for Level 3 of the IUCN Global Ecosystem Typology (GET), based on 28 assessed samples from the 2024 RuleBased map. Source: historical RDM example workbook, `Level3Results`.*

The bold diagonal cells contain the 24 agreements. Each non-zero off-diagonal cell contains one disagreement.

N/A denotes an undefined ratio, displayed as 0 in the example export.

**Overall accuracy** is approximately 86%, with agreement at 24 of 28 samples.

For **MFT1.2 Intertidal forests and shrublands**, UA is 100% (22/22) because all 22 mapped samples have the same reference label. PA is 85% (22/26, rounded) because four reference samples were mapped as other ecosystem types. Investigate these potential omissions.

For **T7.3 Plantations**, UA is 67% (2/3, rounded) and PA is 100% (2/2). One sample mapped as a plantation has a reference label of MFT1.2. The PA is based on two reference samples.

**MFT1.1 Coastal river deltas**, **MFT1.3 Coastal saltmarshes and reedbeds** and **MT2.1 Coastal shrublands and grasslands** each have one mapped sample and zero reference samples. Their UA is 0% for the assessed samples. Their PA is undefined.

### Compare accuracy across hierarchical levels

| Worksheet | Matching samples | Total samples | Reported overall accuracy |
| --- | ---: | ---: | ---: |
| `Level1Results` | 26 | 28 | 93% |
| `Level2Results` | 26 | 28 | 93% |
| `Level3Results` | 24 | 28 | 86% |

Two of the four Level 3 disagreements occur between ecosystem types within the same Level 2 class, MFT1 Brackish tidal. They therefore count as agreements at Level 2 and Level 1. Report the hierarchical level with every accuracy value and compare results at the same level.

### Consider the limitations of the quantitative results

Before drawing conclusions about an entire map or comparing products, examine the sample coverage and the assumptions behind the accuracy estimate.

- **Sample size** affects how strongly each record influences the result. A single disagreement changes the Level 3 agreement rate by about four percentage points.
- **Class representation** is uneven. Of the 28 reference samples, 26 are MFT1.2 and two are T7.3, so OA largely reflects agreement for MFT1.2.
- **Spatial representation** depends on where samples are located. Check for concentrations of points and gaps in coverage.
- **Temporal consistency** matters when comparing reference labels with the map. In this example, 25 records are timestamped 1999 and three are timestamped 2024. The map filenames indicate 2024. Check what the timestamps represent and whether the reference labels remain applicable to the map year.
- **Reference quality and independence** affect how confidently the results can be interpreted. Check the provenance and suitability of the validation data.
- **Sampling and uncertainty** affect what can be inferred for the whole area. The count-based OA describes agreement among the assessed samples. An area-wide accuracy estimate requires a suitable sampling design and estimation procedure. The workbook reports an OA CI of ±7 at each level. Confirm the method and confidence level before interpreting that value.

## Identify individual disagreements and assess reference data quality

Use the `InputData` worksheet to investigate the locations contributing to off-diagonal cells in the confusion matrix.

1. Open `InputData` in Excel.
2. Find the mapped and reference columns for the level you are assessing. Use `tif_level1` and `ref_eo_level1` for Level 1, `tif_level2` and `ref_eo_level2` for Level 2, or `tif_level3` and `ref_eo_level3` for Level 3.
3. Compare records that have both labels. To use a formula, make a separate working copy of the workbook. The example uses columns P and T for Level 3. Enter `=IF(OR(P2="",T2=""),"Missing label",IF(P2=T2,"Agreement","Disagreement"))` in a new column and copy it down. Filter for `Disagreement`. Adjust the column letters if your export has a different layout.
4. Use `Id`, `lat`, `lng`, `timestamp`, `collectionId` and `tif_filename` to identify the record, locate it on a map and document the relevant input data. Preserve the original workbook and IDs so the issue can be traced.
5. Compare the location with reliable evidence, such as field observations, appropriate-date imagery, authoritative local ecosystem datasets or expert knowledge.

In the worked example, all four Level 3 disagreements have the reference label MFT1.2. The map assigns one disagreement to each of MFT1.1, MFT1.3, MT2.1 and T7.3. Use the workbook for the locations and record IDs when investigating an assessment.

For each disagreement, consider whether it is likely to be a map classification issue, an incorrect reference label, a temporal mismatch, a location or spatial-representation issue, a difference in typology interpretation, or an unresolved case. Record the evidence and the proposed action. Support any proposed reference label change with independent evidence.

## Review reference data

Use independent evidence to assess a suspect point. Check its location, ecosystem label, date and surroundings. A point near a boundary, a mixed pixel or a site that has changed over time may need further review. Keep the original label and point details with your evidence. If the evidence supports a change, record a proposed label and reason in [Propose a reference data review](assessment_register.md#propose-a-reference-data-review).

The WEED technical team can advise on RDM permissions and coordinate corrections or contributions. If you have data to contribute, describe its source, dates, typology, coverage and suitability for validation. A proposal entered in the register records a review request. Applying a change in RDM and incorporating it into a validation dataset are separate steps coordinated by the team.

![RDM Data page showing User Collections and the Upload New control](../images/map_assessment/rdm/rdm_upload_dataset.png)

*The **Data** page shows user collections and the **Upload New** control. Coordinate a proposed contribution with the WEED technical team before uploading data for validation.*

<!-- Screenshot pending: ../images/map_assessment/rdm/rdm_reference_point.png. A screenshot showing an individual reference point being inspected is still needed. -->

