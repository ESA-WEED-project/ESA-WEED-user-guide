# Data Viewer: inspect country-wide model data at original resolution

**Guide navigation:** [Overview](README.md) · [WEED application](weed_application.md) · [Data Viewer](data_viewer.md) · [RDM](reference_data_module.md) · [Assessment Register](assessment_register.md)

## What the Data Viewer is for

The Data Viewer is a QGIS project that you can download from the WEED application for a country and model. It displays the model data for the whole country at its original resolution, so you can zoom in and inspect the underlying spatial detail.

Use it as a detailed view alongside the WEED application. It does not run a model computation or replace qualitative assessment in WEED, quantitative validation in the Reference Data Module (RDM), or recording findings in the Assessment Register.

## Open the downloaded project

1. In WEED, download the Data Viewer package for the country and model you want to inspect ![Download data from the WEED app](../images/aries_app_use/country_overview/6.%20data_viewer_download.png)
*Select the model*
![Download data from the WEED app 2](../images/aries_app_use/country_overview/7.%20data_viewer_download_2.png)
*The compressed folder appear in your local _Downloads_ folder*

   [Download the data viewer from the WEED app](https://github.com/ESA-WEED-project/ESA-WEED-user-guide/blob/docs/champion-guide-restructure/assessment_guide/weed_application.md#compare-maps-in-a-gis-optional).


2. Extract the compressed package. Keep the QGIS project and its companion files together in the extracted folder.
3. Open the QGIS project in QGIS. The package includes the project, layer style files and a project macro script.

The screenshot below shows an example of the extracted package contents.

![Extracted Data Viewer package containing a QGIS project, two layer style files and a project macro script](../images/map_assessment/data_viewer/data_viewer_opne_qgis_project.png)

*Example contents of an extracted Data Viewer package. Keep these files together when opening the project.*

![QGIS Data Viewer showing Cameroon at country extent with model result data overlaid](../images/map_assessment/data_viewer/data_viewer.png)

*Example country-wide QGIS view for Cameroon. Zoom in to inspect the model data at its original resolution.*

#### Troubleshooting: missing `pystac-client`

If the QGIS error explicitly says that the Python module `pystac_client` is missing, install the package in the OSGeo4W Shell associated with your QGIS installation:

1. Open **OSGeo4W Shell**.
2. Run:

   ```text
   pip install pystac-client
   ```

3. Wait for the shell to report that `pystac-client` was successfully installed.
4. Close and reopen QGIS, then open the project again.

The screenshots show the installation command and a successful package installation. They document the installation step; they do not confirm that every project-opening error is resolved by it.

![OSGeo4W Shell displaying a QGIS project error traceback with an ItemSearch items AttributeError](../images/map_assessment/data_viewer/data_viewer_opne_qgis_project_troubleshooting_error.png)

*The supplied error screenshot shows `AttributeError: 'ItemSearch' object has no attribute 'items'`, which is caused by the lack of the missing `pystac_client` module. If this or any other error remains after the installation and restart steps, share the full traceback with the WEED technical team.*

![OSGeo4W Shell running pip install pystac-client](../images/map_assessment/data_viewer/data_viewer_opne_qgis_project_troubleshooting_pystac.png)

*Run `pip install pystac-client` in the OSGeo4W Shell when the error explicitly identifies the module as missing.*

![OSGeo4W Shell reporting successful installation of pystac-client and dependencies](../images/map_assessment/data_viewer/data_viewer_opne_qgis_project_troubleshooting_pystac_installed.png)

*Example successful installation output. Reopen QGIS and the project to check whether the missing-module error is resolved.*
