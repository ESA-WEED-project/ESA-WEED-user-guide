# WEED application: product exploration and qualitative assessment

**Guide navigation:** [Overview](README.md) · [WEED application](weed_application.md) · [Data Viewer](data_viewer.md) · [RDM](reference_data_module.md) · [Assessment Register](assessment_register.md)

## Contents

1. [Open WEED and choose a country](#open-weed-and-choose-a-country)
2. [Check computation coverage in the country overview](#check-computation-coverage-in-the-country-overview-optional)
3. [Select the local area and request a product](#select-the-local-area-and-request-a-product)
4. [Explore the result in Data, Documentation and Dataflow](#explore-the-result-in-data-documentation-and-dataflow)
   1. [View data](#view-data)
   2. [View documentation](#view-documentation)
   3. [View data flow](#view-data-flow)
5. [Perform a visual assessment](#perform-a-visual-assessment)
6. [Compare maps in a GIS](#compare-maps-in-a-gis-optional)

## Open WEED and choose a country

Open WEED using your k.HUB credentials. See the [k.HUB registration instructions](../access_to_rocket_chat.md#1-register-in-the-khub) if you need an account. [Open the WEED application](https://weed.integratedmodelling.org/modeler/#/login?app=esa.aries.en).

In the left panel, expand your country. From there you can open the country overview to check computation coverage or choose a local area to inspect an ecosystem result.

![WEED start screen with the country list to the left of the map](../images/aries_app_use/app_startup.png)

*Choose your country from the list on the WEED start screen.*

![Cameroon highlighted in the country list in the left panel](../images/aries_app_use/country_selection.png)

*Cameroon selected as the country in this example.*

## Check computation coverage in the country overview (optional)

In the expanded country menu, select its overview under **Context at national scale to check computed tiles**. Choose the model you want to check. The overview shows which priority areas are computed, which are still to be computed and where computations cover other areas. To review ecosystem classes, return to the country menu and open a local area.

<details>
<summary>Country overview example for Cameroon</summary>

![Cameroon overview option highlighted above the list of local contexts](../images/aries_app_use/country_overview/0.%20country_overview.png)

*Open the Cameroon overview from the country menu.*

![Rule-Based and Machine Learning model choices in the Cameroon overview](../images/aries_app_use/country_overview/1.%20model_selection.png)

*Choose a model to check its computation coverage.*

![Annotated Cameroon overview with a red uncomputed priority area and two shades of green for computed areas](../images/aries_app_use/country_overview/5.%20priority_areas_computed_overview_legend.png)

*Read the coverage legend for the selected model. Red shows a priority area whose result has not yet been computed; the green shades show computed coverage.*

The tile colours indicate both computation status and whether an area is a priority context:

- **Red tiles** are already selectable Areas of Interest (AOIs), but results for the selected model are not computed yet. Selecting the model result for one of these areas starts a background computation called a **Slow Request**. The result becomes available in the application after the computation finishes.
- **Dark green tiles** have computed results and are available as observable AOIs in the application.
- **Light green tiles** have computed results but are not designated as priority areas, so they are not available as selectable observable contexts in the application.

![Philippines 2024 Machine Learning country overview showing red uncomputed priority AOIs and green computed coverage](../images/aries_app_use/country_overview/8.%20areas_computed_overview.png)

*In this Philippines example, red tiles are selectable but still need computation, dark green tiles are computed and observable, and light green tiles have results but are not selectable priority contexts.*

</details>

## Select the local area and request a product

1. Look under **New contexts** for priority areas added after Living Lab 2, or under **Contexts used in the LL2** where that group is available. Select the local area that matches the **Application label** and **Context key** from your assessment row. Check the context name displayed above the layers on the map. If the area name differs from the register and the match is unclear, ask the technical team to confirm it.
2. Under **Query Ecosystem Types according to**, select the **results** checkbox for the product in your assessment row. For example, choose **Machine Learning (EUNIS classification) results** for EUNIS ML or **Rule-based (IUCN GET) results** for GET RB. GET ML is the corresponding IUCN GET machine-learning product. The available choices depend on the selected area.
3. If you want to check whether the tile has already been computed or is still processing, use the product links below the context name. The Norway example provides **EUNIS (Machine Learning)**. The Cameroon example provides **IUCN GET (Machine Learning)** and **IUCN GET (Rule-Based)**. The status viewer shows categories such as finished, queued and running.
4. Selecting the results checkbox requests the map. If WEED shows an on-demand computation notice, acknowledge it and allow the job to run in the background. Return to the selected context to view the result once the ecosystem layer is available. An empty basemap may be visible before the layer is ready or when the layer is turned off.

<details>
<summary>Where to find new and Living Lab 2 priority areas</summary>

![Norway country menu with the New contexts group outlined in yellow](../images/aries_app_use/priority_areas/new_priority_areas_section.png)

*New contexts lists priority areas added after Living Lab 2.*

![Norway country menu with the Contexts used in the LL2 group outlined in yellow](../images/aries_app_use/priority_areas/LL2_priority_areas_section.png)

*Earlier Living Lab 2 areas appear in their own group.*

</details>

<details>
<summary>EUNIS machine-learning example for Norway</summary>

![Vads in Finnmark highlighted in the Norway Living Lab 2 area list](../images/aries_app_use/observation_selection/0.%20context%20and%20model%20selection/EU%20CUs/0.1.%20priority_area_selection.png)

*Select the local area in the Norway menu.*

![Selected Norway area shown above the layer list, with its boundary highlighted on the map](../images/aries_app_use/observation_selection/0.%20context%20and%20model%20selection/EU%20CUs/0.2.%20priority_area_selection.png)

*Check that the map is focused on the intended context.*

![Norway product panel with Machine Learning EUNIS classification results and an EUNIS processing-status link](../images/aries_app_use/observation_selection/0.%20context%20and%20model%20selection/EU%20CUs/0.3%20model_selection.png)

*Select the EUNIS results checkbox. The link below the context name opens the processing status viewer.*

![EUNIS processing status viewer with a colour-coded tile map, status filters and a status legend](../images/aries_app_use/observation_selection/eunis_process_status.png)

*The EUNIS status viewer shows which tiles are finished, not started, queued or running.*

</details>

<details>
<summary>IUCN GET example for Cameroon</summary>

![Lagdo Lake highlighted in the list of new Cameroon contexts](../images/aries_app_use/observation_selection/0.%20context%20and%20model%20selection/non-EU%20CUs/0.1.%20priority_area_selection.png)

*Select the local area from the Cameroon menu.*

![Selected Lagdo Lake context shown above the map layers and centred on the local area](../images/aries_app_use/observation_selection/0.%20context%20and%20model%20selection/non-EU%20CUs/0.2.%20priority_area_selection.png)

*Check the context shown in the map panel.*

![Cameroon product panel showing machine-learning and rule-based IUCN GET result options](../images/aries_app_use/observation_selection/0.%20context%20and%20model%20selection/non-EU%20CUs/0.3%20model_selection.png)

*Select the IUCN GET results that match your assessment. Cameroon has separate status links for the two models.*

</details>

## Explore the result in Data, Documentation and Dataflow

The three icons at the upper right switch between **View data**, **View documentation** and **View data flow**.

### View data

1. Open **View data** and enable the ecosystem layer in the map panel if necessary. Click a map location to read its mapped class. Use the layer information and colour key to interpret the display, and check the dates shown on the time bar.
2. Record the product, typology, hierarchy and date with your evidence. Use the product metadata to record the version or filename when available. Ask the technical team to update protected metadata in the register if needed.
3. To inspect reference data, select **Reference data points from Global Validation dataset** for the relevant typology in the left panel. Use the map's layer controls to show the returned reference layers. Compare the mapped class and reference label at the same location and consider the reference date and supporting evidence. See [Review reference data](reference_data_module.md#review-reference-data) for how to investigate a disagreement.

<details>
<summary>Map, legend, time and reference layer in the Cameroon example</summary>

![Cameroon Rule-Based IUCN GET results requested, with the ecosystem layer listed above the basemap](../images/aries_app_use/observation_selection/1.%20data/non-EU%20CUs/1.%20non-european_champion_users_rb_iucn_get_view_data_map_2.png)

*Turn on the ecosystem layer in the map panel when it is available.*

![IUCN GET ecosystem map with a selected class and the layer information and colour key visible](../images/aries_app_use/observation_selection/1.%20data/non-EU%20CUs/2.2%20non_european_champion_users_rb_iucn_get_view_data_map_legend.png)

*Use the selected map class and layer information to interpret the result.*

![Cameroon ecosystem classification map with the time bar highlighted below the layers](../images/aries_app_use/observation_selection/1.%20data/non-EU%20CUs/2.3%20non_european_champion_users_rb_iucn_get_view_data_map_time.png)

*Check the observation dates on the time bar.*

![Cameroon result with the IUCN GET Global Validation dataset option selected in the left panel](../images/aries_app_use/observation_selection/1.%20data/non-EU%20CUs/3.%20non-european_champion_users_rb_iunc_get_view_data_reference_data_1.png)

*Request the reference data from the same observation panel.*

</details>

<details>
<summary>Map, time bar and reference layers in the Norway example</summary>

![Finnmark EUNIS Level 2 classification map with the selected layer and a date shown under the time bar](../images/aries_app_use/observation_selection/1.%20data/EU%20CUs/9.%20european_champion_users_ml_eunis_view_data_time_start.png)

*The active EUNIS layer shows the mapped classes. Check the displayed date on the time bar.*

![Norway EUNIS map with the Sites group expanded and Global validation points listed in the layer panel](../images/aries_app_use/observation_selection/1.%20data/EU%20CUs/6.%20european_champion_users_ml_eunis_view_data_reference_data_2.png)

*Expand Sites to see the available reference points. Here the point details are closed.*

</details>

### View documentation

Open **View documentation** to read the narrative report. Use the contents panel to locate the methods and results. The report can contain a map figure with its legend. Use the figures view to inspect that map separately if it is available. Check that the report describes the product you selected before relying on its methods or labels.

<details>
<summary>Narrative report and map figures in the Cameroon example</summary>

![Rule-based documentation view with a report contents panel and narrative methods](../images/aries_app_use/observation_selection/2.%20documentation/non-EU%20%20CUs/1.%20non_european_champion_users_rb_iucn_get_view_documentation_report.png)

*Use the report contents to navigate the methods and results.*

![Rule-based documentation report scrolled to its ecosystem map figure and class legend](../images/aries_app_use/observation_selection/2.%20documentation/non-EU%20%20CUs/2.%20non_european_champion_users_rb_iucn_get_view_documentation_report.png)

*Open Results in the report to see the map alongside its explanation.*

![Separate figures view showing the rule-based ecosystem map and its class legend](../images/aries_app_use/observation_selection/2.%20documentation/non-EU%20%20CUs/3.%20non_european_champion_users_rb_iucn_get_view_documentation_map.png)

*Use the figures view to inspect the map and legend.*

</details>

<details>
<summary>EUNIS map figure in the Norway example</summary>

![Norway documentation figures view showing the EUNIS Level 2 classification map and its colour legend](../images/aries_app_use/observation_selection/2.%20documentation/EU%20%20CUs/3.%20european_champion_users_ml_eunis_view_documentation_map.png)

*In View documentation, open the figures view to read the Norway EUNIS map and legend together.*

</details>

### View data flow

Open **View data flow** to see how the selected observation is constructed. Follow the arrows from resources to processing steps and outputs. The diagram can help identify which resource or processing step to ask the technical team about when investigating a result.

![Cameroon dataflow showing the IUCN GET classification, change and global validation branches](../images/aries_app_use/observation_selection/3.%20dataflow/non-EU%20%20CUs/non_european_champion_users_rb_iucn_get_view_documentation_dataflow_tab.png)

*Example dataflow for the Cameroon rule-based result and reference layers.*

<details>
<summary>EUNIS dataflow in the Norway example</summary>

![Norway dataflow diagram with STAC resources feeding classification steps for EUNIS Level 2 and ecosystem type change](../images/aries_app_use/observation_selection/3.%20dataflow/EU%20%20CUs/european_champion_users_ml_eunis_view_dataflow_tab.png)

*Follow the arrows from each STAC resource through the Classify step to its output.*

</details>

## Perform a visual assessment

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

When you identify a potential issue, record the location, mapped class, expected class (if known), the reason for your concern and a screenshot or other supporting evidence. See [Document a finding](assessment_register.md#document-a-finding).

## Compare maps in a GIS (optional)

From a country overview, download the national Data Viewer package for the model you want to inspect. Select **Download Rule-Based** or **Download Machine Learning**, as appropriate. The package is a QGIS project for the whole country and shows the selected model's data at its original resolution.

![Cameroon country overview with the Download Rule-Based and Download Machine Learning buttons](../images/aries_app_use/country_overview/6.%20data_viewer_download.png)

*Choose the download button for the model you want to inspect in QGIS.*

![WEED confirmation that the Rule-Based Data Viewer ZIP package has downloaded](../images/aries_app_use/country_overview/7.%20data_viewer_download_2.png)

*WEED confirms that the Data Viewer package was downloaded to the local download folder.*

Open the ZIP package in QGIS and compare the national model data with your own spatial information. Check the coordinate reference system, year, spatial resolution, extent and typology. Use the legend for the product and level you are assessing when interpreting class codes. See the [Data Viewer guide](data_viewer.md) for extraction, project opening and troubleshooting instructions.

