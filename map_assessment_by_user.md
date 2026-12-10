# WEED Champion User Guide: Assessing ecosystem map quality

This guide explains how to assess ecosystem maps produced by WEED (World Ecosystem Extent Dynamics) and help improve the maps and the reference data used to evaluate them. Start with your knowledge of the area and use the maps, input data and validation results available for the product.

## 1. Plan your assessment in the register

| Tool | What you do as a Champion User |
| --- | --- |
| **WEED application** | Open a local area, obtain the ecosystem map and assess it visually. |
| **Reference Data Module (RDM)** | Where suitable maps and reference data are available, calculate agreement statistics and investigate disagreements at sampled locations. |
| **Champion User Assessment Register** | Select areas and models to assess, record findings and progress, and link supporting evidence. |

The WEED application handles map computation and the RDM calculates validation results. After the WEED technical team confirms which assessment an RDM workbook belongs to, the register import process records the approved results and their source. The technical team reviews findings, coordinates reference data proposals and assigns follow-up actions.

1. Open the **Champion User Assessment Register** using the link shared by the WEED technical team. Check **Context inventory** for the area and its available products.
2. In **Assessment register**, find the existing row for your country, **Context key** and **Product**. Use **Application label** to locate the area in WEED. Keep the **Assessment ID** with your notes and evidence so the team can find the same assessment even if the area label changes.
3. Choose the areas and products most relevant to your national priorities, local knowledge and available evidence. Update **Selected?**, **Priority**, **Assessor** and **Assessment date** as appropriate. Where both GET ML and GET RB are available for an area, use the separate assessment row for each product you review.
4. If the area or product is missing or ambiguous, contact the WEED technical team before attaching evidence. For a new area, follow the [guide to preparing and sharing an area boundary](define_area_of_interest.md) so the team can review the boundary and identify the correct assessment.

Light-blue coloured cells show where Champion Users provide input. Follow the field-specific guidance in this guide to record findings and progress on the assessments of the quality maps.

![assessment_register](images\map_assessment\register\assessment_register_example_1.png)


## 2. Assess the map visually in the WEED application

### 2.1 Open WEED and choose a country

Open WEED using your k.HUB credentials. See the [k.HUB registration instructions](access_to_rocket_chat.md#1-register-in-the-khub) if you need an account. [Open the WEED application](https://weed.integratedmodelling.org/modeler/#/login?app=esa.aries.en).

In the left panel, expand your country. From there you can open the country overview to check computation coverage or choose a local area to inspect an ecosystem result.

![WEED start screen with the country list to the left of the map](images/aries_app_use/app_startup.png)

*Choose your country from the list on the WEED start screen.*

![Cameroon highlighted in the country list in the left panel](images/country_overview/country_selection.png)

*Cameroon selected as the country in this example.*

### 2.2 Check computation coverage in the country overview (optional)

In the expanded country menu, select its overview under **Context at national scale to check computed tiles**. Choose the model you want to check. The overview shows which priority areas are computed, which are still to be computed and where computations cover other areas. To review ecosystem classes, return to the country menu and open a local area.

<details>
<summary>Country overview example for Cameroon</summary>

![Cameroon overview option highlighted above the list of local contexts](images/aries_app_use/country_overview/0.%20country_overview.png)

*Open the Cameroon overview from the country menu.*

![Rule-Based and Machine Learning model choices in the Cameroon overview](images/aries_app_use/country_overview/1.%20model_selection.png)

*Choose a model to check its computation coverage.*

![Annotated Cameroon overview with a red uncomputed priority area and two shades of green for computed areas](images/aries_app_use/country_overview/5.%20priority_areas_computed_overview_legend.png)

*Read the coverage legend for the model. In this example, red shows a priority area still to be computed.*

</details>

### 2.3 Select the local area and request a product

1. Look under **New contexts** for priority areas added after Living Lab 2, or under **Contexts used in the LL2** where that group is available. Select the local area that matches the **Application label** and **Context key** from your assessment row. Check the context name displayed above the layers on the map. If the area name differs from the register and the match is unclear, ask the technical team to confirm it.
2. Under **Query Ecosystem Types according to**, select the **results** checkbox for the product in your assessment row. For example, choose **Machine Learning (EUNIS classification) results** for EUNIS ML or **Rule-based (IUCN GET) results** for GET RB. GET ML is the corresponding IUCN GET machine-learning product. The available choices depend on the selected area.
3. If you want to check whether the tile has already been computed or is still processing, use the product links below the context name. The Norway example provides **EUNIS (Machine Learning)**. The Cameroon example provides **IUCN GET (Machine Learning)** and **IUCN GET (Rule-Based)**. The status viewer shows categories such as finished, queued and running.
4. Selecting the results checkbox requests the map. If WEED shows an on-demand computation notice, acknowledge it and allow the job to run in the background. Return to the selected context to view the result once the ecosystem layer is available. An empty basemap may be visible before the layer is ready or when the layer is turned off.

<details>
<summary>Where to find new and Living Lab 2 priority areas</summary>

![Norway country menu with the New contexts group outlined in yellow](images/aries_app_use/priority_areas/new_priority_areas_section.png)

*New contexts lists priority areas added after Living Lab 2.*

![Norway country menu with the Contexts used in the LL2 group outlined in yellow](images/aries_app_use/priority_areas/LL2_priority_areas_section.png)

*Earlier Living Lab 2 areas appear in their own group.*

</details>

<details>
<summary>EUNIS machine-learning example for Norway</summary>

![Vads in Finnmark highlighted in the Norway Living Lab 2 area list](images/aries_app_use/observation_selection/0.%20context%20and%20model%20selection/EU%20CUs/0.1.%20priority_area_selection.png)

*Select the local area in the Norway menu.*

![Selected Norway area shown above the layer list, with its boundary highlighted on the map](images/aries_app_use/observation_selection/0.%20context%20and%20model%20selection/EU%20CUs/0.2.%20priority_area_selection.png)

*Check that the map is focused on the intended context.*

![Norway product panel with Machine Learning EUNIS classification results and an EUNIS processing-status link](images/aries_app_use/observation_selection/0.%20context%20and%20model%20selection/EU%20CUs/0.3%20model_selection.png)

*Select the EUNIS results checkbox. The link below the context name opens the processing status viewer.*

![EUNIS processing status viewer with a colour-coded tile map, status filters and a status legend](images/aries_app_use/observation_selection/eunis_process_status.png)

*The EUNIS status viewer shows which tiles are finished, not started, queued or running.*

</details>

<details>
<summary>IUCN GET example for Cameroon</summary>

![Lagdo Lake highlighted in the list of new Cameroon contexts](images/aries_app_use/observation_selection/0.%20context%20and%20model%20selection/non-EU%20CUs/0.1.%20priority_area_selection.png)

*Select the local area from the Cameroon menu.*

![Selected Lagdo Lake context shown above the map layers and centred on the local area](images/aries_app_use/observation_selection/0.%20context%20and%20model%20selection/non-EU%20CUs/0.2.%20priority_area_selection.png)

*Check the context shown in the map panel.*

![Cameroon product panel showing machine-learning and rule-based IUCN GET result options](images/aries_app_use/observation_selection/0.%20context%20and%20model%20selection/non-EU%20CUs/0.3%20model_selection.png)

*Select the IUCN GET results that match your assessment. Cameroon has separate status links for the two models.*

</details>

### 2.4 Explore the result in Data, Documentation and Dataflow

The three icons at the upper right switch between **View data**, **View documentation** and **View data flow**.

#### View data

1. Open **View data** and enable the ecosystem layer in the map panel if necessary. Click a map location to read its mapped class. Use the layer information and colour key to interpret the display, and check the dates shown on the time bar.
2. Record the product, typology, hierarchy and date with your evidence. Use the product metadata to record the version or filename when available. Ask the technical team to update protected metadata in the register if needed.
3. To inspect reference data, select **Reference data points from Global Validation dataset** for the relevant typology in the left panel. Use the map's layer controls to show the returned reference layers. Compare the mapped class and reference label at the same location and consider the reference date and supporting evidence. See [Review reference data](#36-review-reference-data) for how to investigate a disagreement.

<details>
<summary>Map, legend, time and reference layer in the Cameroon example</summary>

![Cameroon Rule-Based IUCN GET results requested, with the ecosystem layer listed above the basemap](images/aries_app_use/observation_selection/1.%20data/non-EU%20CUs/1.%20non-european_champion_users_rb_iucn_get_view_data_map_2.png)

*Turn on the ecosystem layer in the map panel when it is available.*

![IUCN GET ecosystem map with a selected class and the layer information and colour key visible](images/aries_app_use/observation_selection/1.%20data/non-EU%20CUs/2.2%20non_european_champion_users_rb_iucn_get_view_data_map_legend.png)

*Use the selected map class and layer information to interpret the result.*

![Cameroon ecosystem classification map with the time bar highlighted below the layers](images/aries_app_use/observation_selection/1.%20data/non-EU%20CUs/2.3%20non_european_champion_users_rb_iucn_get_view_data_map_time.png)

*Check the observation dates on the time bar.*

![Cameroon result with the IUCN GET Global Validation dataset option selected in the left panel](images/aries_app_use/observation_selection/1.%20data/non-EU%20CUs/3.%20non-european_champion_users_rb_iunc_get_view_data_reference_data_1.png)

*Request the reference data from the same observation panel.*

</details>

<details>
<summary>Map, time bar and reference layers in the Norway example</summary>

![Finnmark EUNIS Level 2 classification map with the selected layer and a date shown under the time bar](images/aries_app_use/observation_selection/1.%20data/EU%20CUs/9.%20european_champion_users_ml_eunis_view_data_time_start.png)

*The active EUNIS layer shows the mapped classes. Check the displayed date on the time bar.*

![Norway EUNIS map with the Sites group expanded and Global validation points listed in the layer panel](images/aries_app_use/observation_selection/1.%20data/EU%20CUs/6.%20european_champion_users_ml_eunis_view_data_reference_data_2.png)

*Expand Sites to see the available reference points. Here the point details are closed.*

</details>

#### View documentation

Open **View documentation** to read the narrative report. Use the contents panel to locate the methods and results. The report can contain a map figure with its legend. Use the figures view to inspect that map separately if it is available. Check that the report describes the product you selected before relying on its methods or labels.

<details>
<summary>Narrative report and map figures in the Cameroon example</summary>

![Rule-based documentation view with a report contents panel and narrative methods](images/aries_app_use/observation_selection/2.%20documentation/non-EU%20%20CUs/1.%20non_european_champion_users_rb_iucn_get_view_documentation_report.png)

*Use the report contents to navigate the methods and results.*

![Rule-based documentation report scrolled to its ecosystem map figure and class legend](images/aries_app_use/observation_selection/2.%20documentation/non-EU%20%20CUs/2.%20non_european_champion_users_rb_iucn_get_view_documentation_report.png)

*Open Results in the report to see the map alongside its explanation.*

![Separate figures view showing the rule-based ecosystem map and its class legend](images/aries_app_use/observation_selection/2.%20documentation/non-EU%20%20CUs/3.%20non_european_champion_users_rb_iucn_get_view_documentation_map.png)

*Use the figures view to inspect the map and legend.*

</details>

<details>
<summary>EUNIS map figure in the Norway example</summary>

![Norway documentation figures view showing the EUNIS Level 2 classification map and its colour legend](images/aries_app_use/observation_selection/2.%20documentation/EU%20%20CUs/3.%20european_champion_users_ml_eunis_view_documentation_map.png)

*In View documentation, open the figures view to read the Norway EUNIS map and legend together.*

</details>

#### View data flow

Open **View data flow** to see how the selected observation is constructed. Follow the arrows from resources to processing steps and outputs. The diagram can help identify which resource or processing step to ask the technical team about when investigating a result.

![Cameroon dataflow showing the IUCN GET classification, change and global validation branches](images/aries_app_use/observation_selection/3.%20dataflow/non-EU%20%20CUs/non_european_champion_users_rb_iucn_get_view_documentation_dataflow_tab.png)

*Example dataflow for the Cameroon rule-based result and reference layers.*

<details>
<summary>EUNIS dataflow in the Norway example</summary>

![Norway dataflow diagram with STAC resources feeding classification steps for EUNIS Level 2 and ecosystem type change](images/aries_app_use/observation_selection/3.%20dataflow/EU%20%20CUs/european_champion_users_ml_eunis_view_dataflow_tab.png)

*Follow the arrows from each STAC resource through the Classify step to its output.*

</details>

### 2.5 Perform a visual assessment

Use your knowledge of the area to identify locations where the mapped ecosystem types or their spatial distribution appear inconsistent with local conditions. Review both the overall pattern and individual locations.

The following questions can help guide your assessment:

| Aspect | Questions to consider |
| --- | --- |
| Ecosystem identification | Do mapped ecosystem types correspond to the ecosystems known to occur in the area? Are any expected ecosystem types missing? |
| Spatial distribution | Are ecosystem types mapped in plausible locations and spatial patterns? Are important patches or transitions missing? |
| Delineation | Do boundaries appear consistent with known ecosystem boundaries? Are there unexpected blocky, rectangular or fragmented patterns? |
| Ecological consistency | Are mapped classes consistent with the known environmental conditions, such as topography, climate, hydrology or vegetation? |
| Human-modified ecosystems | Where relevant, are natural and human-modified ecosystems distinguished in a plausible way? |
| Local detail | Are important small or narrow ecosystems represented? Consider the map's spatial resolution before interpreting an apparent omission. |

Use these questions to guide your investigation. Sharp or blocky ecological boundaries can be real. Coarse-resolution input data can also introduce artificial patterns into higher-resolution outputs. Check the evidence before attributing an error to an input or model.

When you identify a potential issue, record the location, mapped class, expected class (if known), the reason for your concern and a screenshot or other supporting evidence. See [Document a finding](#42-document-a-finding).

### 2.6 Compare maps in a GIS (optional)

If an original-resolution map is available to download, you can inspect it in a GIS such as QGIS and compare it with your own spatial data. Check the coordinate reference system, year, spatial resolution, extent and typology. Use the legend for the product and level you are assessing when interpreting class codes.

## 3. Validate with the Reference Data Module (optional)

Use RDM when suitable maps and reference samples are available. You can produce a useful visual assessment even if a quantitative check is impractical. Document any limitations in the register.

### 3.1 Open RDM

Open the Reference Data Module, choose **Sign in**, and authenticate with your Copernicus Data Space Ecosystem (CDSE) credentials. Open **Validation**. [Open the Reference Data Module](https://weed-rdm.iiasa.ac.at/).

![RDM home page with Sign in in the top navigation](images/map_assessment/rdm_home.png)

*RDM home page before sign-in.*

![Validation tab in the signed-in RDM navigation](images/map_assessment/rdm_validation_tab.png)

*Validation tab in RDM.*

### 3.2 Configure the validation

1. Use **Draw Polygon** or **Upload GeoJSON** to define the validation area. Use an area consistent with the WEED assessment and keep a copy or description of the boundary used.
2. Match **Ecosystem Model** and **Typology** to the assessment product. The example shows **RuleBased** with **GET** (IUCN Global Ecosystem Typology). The product may instead use **Machine Learning** with **GET** or **EUNIS**.
3. Choose the **Validation Method** agreed for your assessment and record the selected option, **Onsite** or **Offsite**. Check with the WEED technical team if you are unsure which to use.
4. Check the selected TIF footprints and file count. Verify the map year and version against the WEED product using the available map metadata and file names. Keep the validation boundary, selected footprints and the scope documented in the run with your evidence. Ask the team to confirm the scope or product if either is unclear.

![RDM Validation page showing the area, model, typology, method and selected map footprints](images/map_assessment/rdm_validation_settings.png)

*Example validation settings and selected tile footprints.*

<!-- Screenshot pending: images/map_assessment/rdm_assessment_validation.png -->

### 3.3 Generate and download the result

1. Select **Generate Confusion Matrix**.

   ![Generate Confusion Matrix control on the Validation page](images/map_assessment/rdm_generate_matrix.png)

   *Start the accuracy calculation from Validation.*

2. Open **Results** and wait for your run to complete.

   ![An RDM calculation in progress and the Results tab in the navigation](images/map_assessment/rdm_processing.png)

   *Open Results to find the running validation.*

3. Open your completed run and check the area, map files and available reference points. Select **Excel** in the completed run to download the original workbook. Keep the file and its original filename for submission. Use a separate working copy for calculations or filters.

<!-- Screenshot pending: images/map_assessment/rdm_assessment_result.png -->

### 3.4 Understand the Excel workbook

The example Excel export contains four worksheets:

| Worksheet | Contents |
| --- | --- |
| `Level1Results` | Confusion matrix and accuracy results at the broadest classification level. |
| `Level2Results` | Results at the second classification level. |
| `Level3Results` | Results at the more detailed third classification level. |
| `InputData` | Individual records used in the assessment, including point identifiers, coordinates, reference timestamps, mapped ecosystem labels and reference labels. |

The results worksheets also contain an **Overview** of accuracy and sample count and an **Inputs** section listing the map files, geographic area (GeoJSON), reference dataset and typology mappings used for that result. Check these before interpreting the accuracy figures.

#### How to read a confusion matrix

A confusion matrix compares the ecosystem type assigned by the map with the ecosystem type recorded in the reference data at sampled locations.

The RDM example workbook uses the following layout.

- **Rows (Map)** list ecosystem types predicted by the map.
- **Columns (Reference)** list ecosystem types recorded in the reference data.
- **Diagonal cells** count samples where map and reference agree.
- **Off-diagonal cells** count samples where map and reference disagree.
- **Row totals** count samples mapped as each class.
- **Column totals** count reference samples for each class.

Read an off-diagonal cell by combining its row and column labels. For example, a value of 1 in the `T7.3 Plantations` row and the `MFT1.2 Intertidal forests and shrublands` column means that one reference sample labelled MFT1.2 was mapped as T7.3. Use independent evidence to assess which label best represents the site.

#### Understand the accuracy indicators

| Indicator | Calculation for the count-based example | Interpretation |
| --- | --- | --- |
| **Overall Accuracy (OA)** | All matching samples / all assessed samples | How often the mapped and reference labels agree across the assessed samples. |
| **User Accuracy (UA)**, also called user's accuracy | Matching samples of a class / row total for that class | Of the samples mapped as this class, how many have the same reference label? Lower UA indicates more commission disagreement. |
| **Producer Accuracy (PA)**, also called producer's accuracy | Matching samples of a class / column total for that class | Of the reference samples of this class, how many are mapped as the same class? Lower PA indicates more omission disagreement. |
| **Overall Accuracy (CI) ±** | Check the method and confidence level in the documentation for your RDM run. | Reports uncertainty associated with the overall accuracy estimate. |

Multiply the first three ratios by 100 to express them as percentages. In conventional accuracy terminology, commission error is 100% minus UA, and omission error is 100% minus PA, when the corresponding denominator is non-zero and the reference labels are treated as correct.

If a class has **no reference samples**, PA cannot be estimated for that class. If a class has **no mapped samples**, UA cannot be estimated for that class. Check the totals first. The example workbook displays some undefined values as 0%.

#### Worked example for Level 3

This legacy example uses `confusion_matrix_1038.xlsx`, worksheet `Level3Results`. The map files indicate the RuleBased GET product for 2024.

| Map / Reference | MFT1.1 | MFT1.2 | MFT1.3 | MT2.1 | T7.3 | Total | UA (%) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| MFT1.1 | 0 | 1 | 0 | 0 | 0 | 1 | 0 |
| MFT1.2 | 0 | **22** | 0 | 0 | 0 | 22 | 100 |
| MFT1.3 | 0 | 1 | 0 | 0 | 0 | 1 | 0 |
| MT2.1 | 0 | 1 | 0 | 0 | 0 | 1 | 0 |
| T7.3 | 0 | 1 | 0 | 0 | **2** | 3 | 67 |
| **Total** | 0 | 26 | 0 | 0 | 2 | **28** |  |
| **PA (%)** | N/A | 85 | N/A | N/A | 100 |  |  |

*Table 1. Confusion matrix for Level 3 of the IUCN Global Ecosystem Typology (GET), based on 28 assessed samples from the 2024 RuleBased map. Source: `confusion_matrix_1038.xlsx`, `Level3Results`.*

The bold diagonal cells contain the 24 agreements. Each non-zero off-diagonal cell contains one disagreement.

N/A denotes an undefined ratio, displayed as 0 in the example export.

**Overall accuracy** is approximately 86%, with agreement at 24 of 28 samples.

For **MFT1.2 Intertidal forests and shrublands**, UA is 100% (22/22) because all 22 mapped samples have the same reference label. PA is 85% (22/26, rounded) because four reference samples were mapped as other ecosystem types. Investigate these potential omissions.

For **T7.3 Plantations**, UA is 67% (2/3, rounded) and PA is 100% (2/2). One sample mapped as a plantation has a reference label of MFT1.2. The PA is based on two reference samples.

**MFT1.1 Coastal river deltas**, **MFT1.3 Coastal saltmarshes and reedbeds** and **MT2.1 Coastal shrublands and grasslands** each have one mapped sample and zero reference samples. Their UA is 0% for the assessed samples. Their PA is undefined.

#### Compare accuracy across hierarchical levels

| Worksheet | Matching samples | Total samples | Reported overall accuracy |
| --- | ---: | ---: | ---: |
| `Level1Results` | 26 | 28 | 93% |
| `Level2Results` | 26 | 28 | 93% |
| `Level3Results` | 24 | 28 | 86% |

Two of the four Level 3 disagreements occur between ecosystem types within the same Level 2 class, MFT1 Brackish tidal. They therefore count as agreements at Level 2 and Level 1. Report the hierarchical level with every accuracy value and compare results at the same level.

#### Consider the limitations of the quantitative results

Before drawing conclusions about an entire map or comparing products, examine the sample coverage and the assumptions behind the accuracy estimate.

- **Sample size** affects how strongly each record influences the result. A single disagreement changes the Level 3 agreement rate by about four percentage points.
- **Class representation** is uneven. Of the 28 reference samples, 26 are MFT1.2 and two are T7.3, so OA largely reflects agreement for MFT1.2.
- **Spatial representation** depends on where samples are located. Check for concentrations of points and gaps in coverage.
- **Temporal consistency** matters when comparing reference labels with the map. In this example, 25 records are timestamped 1999 and three are timestamped 2024. The map filenames indicate 2024. Check what the timestamps represent and whether the reference labels remain applicable to the map year.
- **Reference quality and independence** affect how confidently the results can be interpreted. Check the provenance and suitability of the validation data.
- **Sampling and uncertainty** affect what can be inferred for the whole area. The count-based OA describes agreement among the assessed samples. An area-wide accuracy estimate requires a suitable sampling design and estimation procedure. The workbook reports an OA CI of ±7 at each level. Confirm the method and confidence level before interpreting that value.

### 3.5 Identify individual disagreements and assess reference data quality

Use the `InputData` worksheet to investigate the locations contributing to off-diagonal cells in the confusion matrix.

1. Open `InputData` in Excel.
2. Find the mapped and reference columns for the level you are assessing. Use `tif_level1` and `ref_eo_level1` for Level 1, `tif_level2` and `ref_eo_level2` for Level 2, or `tif_level3` and `ref_eo_level3` for Level 3.
3. Compare records that have both labels. To use a formula, make a separate working copy of the workbook. The example uses columns P and T for Level 3. Enter `=IF(OR(P2="",T2=""),"Missing label",IF(P2=T2,"Agreement","Disagreement"))` in a new column and copy it down. Filter for `Disagreement`. Adjust the column letters if your export has a different layout.
4. Use `Id`, `lat`, `lng`, `timestamp`, `collectionId` and `tif_filename` to identify the record, locate it on a map and document the relevant input data. Preserve the original workbook and IDs so the issue can be traced.
5. Compare the location with reliable evidence, such as field observations, appropriate-date imagery, authoritative local ecosystem datasets or expert knowledge.

In the worked example, all four Level 3 disagreements have the reference label MFT1.2. The map assigns one disagreement to each of MFT1.1, MFT1.3, MT2.1 and T7.3. Use the workbook for the locations and record IDs when investigating an assessment.

For each disagreement, consider whether it is likely to be a map classification issue, an incorrect reference label, a temporal mismatch, a location or spatial-representation issue, a difference in typology interpretation, or an unresolved case. Record the evidence and the proposed action. Support any proposed reference label change with independent evidence.

### 3.6 Review reference data

Use independent evidence to assess a suspect point. Check its location, ecosystem label, date and surroundings. A point near a boundary, a mixed pixel or a site that has changed over time may need further review. Keep the original label and point details with your evidence. If the evidence supports a change, record a proposed label and reason in [Propose a reference data review](#44-propose-a-reference-data-review).

The WEED technical team can advise on RDM permissions and coordinate corrections or contributions. If you have data to contribute, describe its source, dates, typology, coverage and suitability for validation. A proposal entered in the register records a review request. Applying a change in RDM and incorporating it into a validation dataset are separate steps coordinated by the team.

<!-- Screenshot pending: images/map_assessment/rdm_reference_point.png -->

## 4. Document evidence and follow up in the register

### Register colour legend

Users are expected to fill-in only light blue  background-colored cells, but every color helps to inteprepet the role of a cell, or hihghlihgt a potential issue (e.g. a duplicated ID that should be unique)

| Background colour | Use in the register |
| --- | --- |
| Light blue `#E0F3FF` #E0F3FF	| Champion User entry cells. Use these for manual findings and other fields identified in this guide. On imported findings, the editable **Confidence**, **Severity**, **Action required?**, **Suggested action** and **Date** fields use the same fill. |
| Light grey `#D9D9D9` #D9D9D9	| Register-(automatically-)populated fields, including imported evidence fields (e.g. etxarcted from dropped confusion matrix i nthe folder), imported findings and quantitative results. These cells are protected. |
| Darker grey `#B7B7B7` #B7B7B7	| Coordinator-managed fields, including Map year (``TODO:Map year to be automated when available in the RDM``) and reference review Status|
| Pale mint `#F2F6F3` | Context and lookup information, such as fields in **Context inventory** and assessment identity fields. |
| Pale red `#FCE1DC` | Automatic warning for a duplicate ID. |
| Pale amber `#FBE6C8` | Automatic warning when a context annotation is not found. |
| Dark teal `#173C42` and dark slate `#24445C` | Table headers. The dark-slate shade appears on **RDM imports**. |
| White `#FFFFFF` | Blank sheet background and unused cells. |

### Register overview

The register is composed by several _Sheets_ and **Column Headers**, the following tables summarise its content:


| __Sheet__ | Content | What the user does/ fills in 
|---|---|---|
| _Context inventory_ | Lists the geographic contexts available for assessment in WEED, with their app labels, boundary information, grid, temporal context. | Use it to find the right context. Ask the WEED techncial team to remove/add a context, change an app button label or the geometry of a context. The team reviews the request and synchronises the approved changes with the register, so that those changes are also reflected in the WEED application, and are always alligned|
| _Assessment register_ | Lists the assessments available: each combination of context (from the _Context inventory_) and models (ML EUNIS, ML IUNC GET and RB IUCN GET). Each **Assessment ID** identifies uniquely a possible combination, and it is used to link its findings, results and follow-up. **Round** distinguishes reassessments. | Select the assessment you’ll work on and update its priority, assessor, date, progress, qualitative evaluation and evidence. The WEED techncial team manages the ID and map metadata|
| _Findings_ | Records specific observations tied to an **Assessment ID**, including where the map agrees with the evidence and where it appears to disagree. An import from a confusion matrix saved in the production folder can also add potential findings for review. | Use a manual-entry row to record a specific observation and link its evidence. Put an overall judgement about map quality in **Qualitative evaluation**. On imported findings, add judgement in **Confidence**, **Severity**, **Action required?**, **Suggested action** and **Date**. The WEED technical team assigns IDs to manual findings. |
|||||
| _Quantitative results_ | Shows the sample counts and accuracy metrics for an RDM run, by classification level and, where applicable, by ecosystem class. Each result links to the original XLSX. | ___The user cannot modify this sheet___, the content here is automatically populated from the confusion matrix. Users should nevertheless check the run, method, level and source link. They cna record their interpretation and signals limitations on the _Assessment register_ (Column S: **Summary / limitations**). | The importer adds the results after the WEED team approves and runs the import. |
| _Reference review_ | Records individual reference observations that need checking and the evidence for a proposed correction. | On a **manual row**, enter the **Assessment ID**, point and collection IDs, current and proposed labels, reason, evidence link and proposed action as available. Add **Comments** if useful. On an **imported row**, edit **Proposed label** and **Proposed action**. | Eligible Onsite imports can create draft reviews with the point details, original label and observed disagreement. The team records the final review status and any update date. Changing a proposed label in the register does not automtically edits the point in RDM. |
| _Actions_ | Tracks what the team has agreed to investigate, fix or reassess, and links that work back to the findings. | On an **existing action**, update **Status**, **Follow-up assessment ID / evidence** and **Outcome / notes** when you’re responsible for the follow-up. | The WEED team creates and assigns actions after reviewing the evidence. RDM imports do not create them. |

| Sheet | What the approved import fills | What the user fills |
|---|---|---|
| **Findings** | `A:B` for IDs, `C:E` for context lookups, and `F:N` for the diagnostic finding and evidence links. It can also prefill `Q:R` with an investigation flag and suggested action. | On imported rows, review or edit **Confidence**, **Severity**, **Action required?**, **Suggested action**, and **Date** (`O:S`). Use a manual row for a separate observation. |
| **Quantitative results** | `A:T`, as applicable. This includes run and assessment IDs, metadata, sample counts, overall accuracy by level, class-level accuracy, and the original XLSX link. | No direct entry. Record your interpretation in **Summary / limitations** on the assessment. |
| **Reference review** | On eligible **Onsite** runs, `A:B` for IDs, `C:D` for lookups, `E:G` for point details and the current label, `I:L` for the reason, evidence link and initial action/status, and `N` for provenance. Offsite runs do not create individual point-review rows. | On imported rows, edit **Proposed label** (`H`) and **Proposed action** (`K`). The team manages status and any RDM update date. |


### 4.1 Update assessment progress

The register is shared. Use search or an available filter view to locate your work. If you accidentally change someone else's data and can undo the edit immediately, use **Undo**. Contact the technical team to review any edits you discover later.

To add a new assessment follow the instructions below.
In _Assessment regisrty_ you'll find two examples, whose **Assessment ID** are ``Example_Assessmetn_ID_1`` and ``Example_Assessmetn_ID_2``.

In the _Assessment register_ the light-blue cells are those to be filled in by the user (**Selected?**, **Priority**, **Assessor**, **Assessment Date**)
![](images\map_assessment\register\assessment_register_sheet_overview_1.png)

Use the light-blue cells to select an existing Assessment ID (remember: that's a combination of a context and a model, all the Assessment IDs you need should already be in this list, if any is missing contact the techncial team). Add new finding and its supporting details

Update **Visual status**, **Quantitative status** and **Reference review status**. Use **Qualitative evaluation** to record your judgement, **Summary / limitations** for the main observations or limitations encountered (_Qualitative results_ contains the detail of each **Assessment ID**).Use **Evidence folder** to add link to the evidence to support your revision.
![](images/map_assessment/register/assessment_register_sheet_overview_2.png)
(``TODO: Clarify if Evidence link is detected automatically or is an input by the user, I'd expect to be automatically filled whne the confusion matrix is imported: confirm if this is still needed, or if it can be automated``).

The **Round**, **Map year**, **Map version / filename** and **Overall status** are managed fields, so you don't need to fill them manually.

When a drop down menu is available, fill in the cell using one of those (try to limit yourt choice to the available options)
![](images\map_assessment\register\assessment_register_sheet_overview_3_dropdown_menu.png)

The register is shared. Use search or an available filter view to locate your work. If you accidentally change someone else's data and can undo the edit immediately, use **Undo**. Contact the technical team to review any edits you discover later.

### 4.2 Document a finding

In _Findings_, the register automatically fills in the context details (**Country**, **Model**, **Context Key**), along with the rest of the information that can be inferred from the imported confusion matrix. 
User shall assess: **Confidence**, **Severity**, **Action required?**, and **Date**. When possible, **Suggested action** should aslo be filled in. 
![findings](images\map_assessment\register\findings_sheet_overview.png)
*Refer to the imported record when following up on the same issue.*
Light-blue manual-entry Findings cells for Description / expected result, Method and Evidence link![](images\map_assessment\register\findings\finding_register_example_3.png)
*Describe the finding and link the evidence that supports it.*

### 4.3 Submit and check quantitative evidence 

To import a confusion matrix in the register, upload the original confusion matrix (.XLSX file) to the [folder provided by the WEED technical team](https://drive.google.com/drive/folders/1kUy358NXlbysB-UqJIrwNP1NIL7ws40F). Upload only the original file downloaded from **RDM Results**, typically named `confusion_matrix_<run ID>.xlsx` or ask the technicla team to generation confusion matrix for your areas of interest. Keep the filename and file contents as downloaded. If RDM saved an automatic copy when you ran the validation, use the download from **Results** for submission. Use Excel or Google Sheets on a separate working copy if needed.

Once you upload the confusion matrix, notify the WEED technical team in the [Champion Users-dedicated Rocket chat channel](https://chat.integratedmodelling.org/group/dPGBCCXJu8rZ9AFE5). The technical team confirms the association and approves the import. The import process records the approved metrics and source link in **Quantitative results** 
![quantitative_results](images\map_assessment\register\quantitative_results_sheet_overview.png)

WHne possible, the registry add related records to **Findings** and/or **Reference review**. It also records the run outcome in **RDM imports**.

Once the team has confirmed the import, check **Quantitative results** using the Assessment ID and RDM run ID. Verify the method, level, scope and **Excel export link**. Share any discrepancies with the team. Record your interpretation and limitations in the editable in _Assessment registry_, in the columns **Qualitative evaluation** (Column R) to record your judgement, and **Summary / limitations**(Column S) to report any observation or limitations related to that assessment.

### 4.4 Check the reference data review

In **Reference review**, use the editable **Proposed label** and **Proposed action** columns to request and/or suggest changes in the refernce data to the technical team.

![reference_review](images\map_assessment\register\reference_review_sheet_overview.png)

