# WEED RDM folder importer — v2 pilot

This standalone Google Apps Script reads original RDM Excel exports from a Drive folder, validates all three matrices, appends quantitative results and automatic diagnostics to the assessment register, and writes an import log. It is an extension of the previously tested v0.1 parser/planner, not a replacement for the existing workbook setup script.

## Status and scope

- Offline regression tests passed on runs 1038, 1048, 1049, 1050, 1051 and 1052 (all six model/method combinations; 18 matrices verified cell by cell).
- A simulated register and simulated folder transport test the planning and queue logic. Google Drive conversion, Sheets batch writes, protected log creation and scheduled execution of v2 still require a real test by the coordinator.
- The pilot uses approved **exact area matches** (polygon coordinates as exported, or complete sorted tile ID sets), with product/year/version, or a coordinator-approved run-specific association. It does NOT calculate general spatial overlap, marine jurisdiction or partial containment. Unmatched/ambiguous runs are logged, not attached to an arbitrary assessment. The full context geometries and tile footprints are still required for geographic matching without pre-approved associations.
- Method inference is provisional: known global validation filenames plus Onsite identifiers; `_offsite.parquet` plus the Offsite schema. Explicit conflicting metadata stops the import. Empty BBox GeoJSON means selected tiles, per RDM workflow clarification.
- A run's numerical results are verified separately for each level. Missing labels are excluded exactly as in the six exports. Reference rows and unique points are distinct. Onsite disagreements are grouped by collection and point ID; Offsite individual point corrections are not generated. The 100-point pilot cap remains; larger sets stay in the source export.
- Existing rows and expert contributions are never overwritten. The importer adds no Actions and does not mark expert assessment status Complete. Existing preformatted row capacity is enforced; the technical team must extend tables when full. Existing rows with conflicting metrics stop the import for review. Existing formulas are not repaired by this script.
- Imported numerical results are stored at the export's reported precision. Reported confidence intervals are retained in notes; their estimation method is not assumed. No pass/fail thresholds are imposed.

## Files

- `apps_script/rdm_import.gs`: parser, diagnostics and register write planner.
- `apps_script/rdm_config.gs`: filename patterns and private deployment settings.
- `apps_script/rdm_spatial.gs`: approved exact matching and ambiguity handling.
- `apps_script/rdm_folder_monitor.gs`: folder scan, import ledger, atomic append, trigger management.
- `apps_script/setup_google_sheets.gs`: unchanged legacy workbook setup, for reference only. Do not copy into the standalone importer project.
- `apps_script/appsscript.json`: example manifest for the standalone project (preserve other relevant settings).
- `association.example.json`: illustrative private association configuration; adapt outside Git.
- `tests/`: offline fixture extraction and regression runner; raw reference datasets are deliberately excluded.
- `guide_step4_draft.md`: replacement section for the Champion User guide; publish after deployment acceptance.

## Pilot installation (do not deploy to the live register yet)

1. In Drive, make a **copy** of the native assessment register and name it `WEED Assessment Register TEST`. Keep the assessment ID `ExampleID` with product `GET RB`, year 2024, version V502, country Philippines. For a clean import test, use a test copy with empty output data rows, preserving lookup formulas, validation, formatting, headers and the assessment row. Alternatively use the copy of the populated register to test migration/idempotency first. Do not clear the live workbook.
2. Create a separate `WEED RDM TEST` Drive folder and upload the original 1038 export. Alternatively scan the provided shared upload folder in TEST mode (read-only source; no originals are moved or renamed). The dedicated test folder makes duplicate/invalid-file tests easier.
3. Copy `association.example.json` to a private file and adapt the approved mapping. For the first test, the mapping of run 1038 to ExampleID is the association previously used by the coordinator. Upload the JSON to a private Drive location that is NOT editable by Champion Users. Keep the file ID; do not put deployment IDs or private geometry in Git.
4. Open https://script.google.com/ and create a **new standalone project**. It must not be attached to a shared CU-editable spreadsheet. Copy the four `rdm_*.gs` files into it. Add advanced services **Drive API v3** (`Drive`) and **Google Sheets API v4** (`Sheets`). The manifest can be used if the services are not listed. Review authorization scopes before granting access.
5. Project settings > Script properties: add the following:

| Property | Value |
|---|---|
| `REGISTER_ID` | ID of the TEST spreadsheet (from its URL) |
| `UPLOAD_FOLDER_ID` | ID of the test or existing upload folder |
| `ASSOCIATION_FILE_ID` | ID of your private JSON association file |
| `DEPLOYMENT_MODE` | `TEST` |
| `CONFIG_REVISION` | `1` |

TEST mode refuses destinations without the word TEST in the spreadsheet name. This is a supplementary check, not a substitute for verifying the actual file ID. Do not share the standalone project or the association file with CUs. Only trusted technical coordinators should edit them.

6. Run `previewRDMFolder` and review the execution log. Preview does not create log or write register rows; temporary XLSX conversions are created and trashed as in the original importer. If the test register is empty, the expected 1038 output is 14 quantitative, 7 findings and 4 reference review rows. If the register already contains all prior 1038 pilot records, expect zero new rows. Unmapped runs should report `Requires review`.
7. Run `processRDMFolder` manually. This creates a protected `RDM imports` log and uses a single Sheets batchUpdate for each run's new rows plus log entry. Confirm that the expected rows appear and all country/product/context formulas resolve. Re-run; unchanged processed files should be skipped. Upload the exact same bytes as another copy named `confusion_matrix_1038 (1).xlsx` to verify `Already imported`. A modified export with the same run ID must be held for review. An unmapped run must not write assessment results.
8. For the other five exports, add approved run-specific mappings or approved area rules to the JSON. Create or select correct assessment rows in the test register with product, map year and version filled. Do not associate Norway's selected tiles to a predefined context without confirming that association. Increment `CONFIG_REVISION` after editing configuration so previously unresolved files can be reconsidered. Imported runs are not re-associated automatically.
9. Confirm `RDM imports` is read-only for a CU account, and test that account's upload permission in the folder. Check numerical accuracy, date/percent formatting, and dashboard. Confirm existing editor protections and correct the pre-existing row-5 lookup issue if needed. The v0.1 importer and v2 monitor must not write concurrently.

## Approval and production activation

After real integration and CU testing, review access, source retention, range protections, table capacity and association data. Choose a trusted owner/technical account with read access to uploads and edit access to the register. Use a separate production deployment configuration and make a backup before enabling it. Set `DEPLOYMENT_MODE=PRODUCTION`, verify the register and folder IDs, run `previewRDMFolder` and one manual `processRDMFolder`. Only then run `installRDMFolderTrigger` once. It checks every five minutes (approximate schedule, subject to Apps Script quotas), processes at most five eligible files per execution, and uses a script lock. `removeRDMFolderTrigger` stops the trigger. Keep just one scheduled importer for the target register. Apps Script limits, concurrent manual edits and transient failures still need live testing. The importer does not automatically retry a logged unresolved file unless its modified time or configuration revision changes. A failure before the atomic batch commits can be retried on the next scan.

The `RDM imports` sheet is an append-only event log, not a manual submission form. Latest entry per Drive file identifies the current processing state. `Imported` or `Already imported` means numerical data registered, not expert validation complete. `Requires review` covers missing metadata, unknown association, unsupported schema, changed run content or inconsistent existing records. Ask the coordinator to review the reason and increment the configuration revision if retry is appropriate. Original exports remain in Drive. Native Google Sheets and non-XLSX files are ignored by this pilot; CUs must upload the original Excel export. The suffix `(1)` from local downloads is accepted. Run ID uniqueness across RDM runs is assumed pending IIASA confirmation.

## Association configuration

`runs` is an explicit coordinator-approved override for one run. `areas` matches exact exported geometry or sorted complete selected tile set, plus product/year/version. Use GeoJSON in EPSG:4326 longitude/latitude order. The current polygon equality is deliberately strict (same type and coordinate sequence); equivalent polygons with different vertex order or rounding, partial overlaps and custom areas require review. Tile sets must be reviewed as representing the intended assessment; they are not inferred from the points alone. If several rules match, the importer holds the run. `country` must agree with the selected register row; `Validation ID` is automatically generated as `Country_RunID` after association. Do not reuse the run ID for a different assessment. The original source file name remains unchanged.

The next geographic milestone is a verified context geometry catalogue, authoritative country boundaries (including coastal handling where appropriate), and WEED tile geometries. With these, we can implement conservative polygon overlap/containment, tile union and country candidate reporting. Avoid guessing a context based on a centroid or on the reference distribution. The supplied `contexts.kim` includes inline geometries for some contexts, but most are resource URNs and must be resolved from the actual spatial resources.

## Offline regression tests

Install Python 3, openpyxl and Node.js (no npm dependencies). Put the six original exports in a private local folder, then from `assessment_register` run:

```bash
python -m pip install openpyxl
python tests/extract_fixtures.py /path/to/private/exports /path/to/private/fixtures.json
node tests/test_rdm_import.js /path/to/private/fixtures.json
```

Do not commit the exports, generated fixtures, actual association file or credentials to a public repository. `tests/test_results.txt` contains only aggregate results and simulated queue messages.
