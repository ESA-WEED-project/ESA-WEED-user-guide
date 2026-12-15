# WEED Champion User Assessment Register tooling

The register tooling validates original Reference Data Module (RDM) Excel exports,
associates approved runs with an existing Assessment ID, and imports quantitative
results, findings and reference reviews through the guarded Apps Script workflow.
The run ID, source hash, approval and evidence remain linked to the existing
assessment. The importer can fill approved blank map metadata fields and leaves
assessment creation and context reconciliation to the coordinator.

## Production upload instructions

1. In RDM, open **Results**, select your completed run and choose **Excel**. The download is typically named `confusion_matrix_<run ID>.xlsx`.
2. Upload one file per run to the production folder provided by the WEED technical team. Upload only the original XLSX downloaded from **Results**, with its filename and contents unchanged. Use the Results download when RDM also saves a copy during validation. Keep any analysis or Google Sheets conversion in a separate working copy.

The WEED technical team confirms which assessment the submission belongs to before import.

## Local setup and tests

From this directory, install the locked environment and Node dependencies.

```powershell
pixi install --locked
pixi run --locked npm ci --ignore-scripts
pixi run --locked test
```

The default tests use mock services and require neither Google credentials nor
RDM exports. The Apps Script fixture suites under `tests/` use private original
exports and approval artifacts. Use `tests/extract_fixtures.py` to extract
worksheets into an ignored JSON file, and consult the argument list at the top
of each fixture suite. Put fixtures, register exports and reports under
`_output/` or outside the checkout.

## Exchange context and approval files

In `klab.data/project_specific/weed/weed_context_sync`, run `align_contexts.py`
against the current deployed k.LAB project and then run
`export_register_contexts.py --alignment <alignment.json> --output <context-export.json>`.
Keep the source parsers, geometry extraction, spatial assessment association and
manual register discrepancy review in that repository. Use the same alignment
JSON when generating a new approval with `prepare_rdm_approval.py`.

From this directory, check the exported context contract and the reviewed
approval.

```powershell
pixi run --locked node verify_context_export.cjs "_output/register_contexts.v1.json"
pixi run --locked node verify_context_export.cjs "_output/register_contexts.v1.json" "_output/approval.json"
```

The second command verifies that the approval uses the same alignment checksum
and that each approved rule agrees with the exact current context key, URN,
product, inventory metadata and Assessment ID. It prints the approval checksum
for comparison with the deployed approval preview. A mismatch calls for a fresh
review. Retain historical approvals and imported evidence with their original
URNs and identifiers. The export validates alignment and identity. Spatial
eligibility and the live register checks still apply.

## Coordinator configuration

For authenticated commands, keep the existing named OAuth profiles and private
mode configurations outside the repository. Set `WEED_REGISTER_CONFIG_DIR` to
the directory containing `.clasprc.json` and the existing
`weed-rdm-test_secret.json` or `weed-rdm-prod_secret.json`. Use the intended
profile and the approved register, Script project, executable deployment and
source folder. The CLI cross-checks the mode, register and Script project
against independent local pins.

Use `targets.example.json` as a template for ignored `targets.local.json` in
this directory. Use distinct TEST and PRODUCTION register and Script project
IDs and the known TEST upload folder ID. With those reviewed values,
`pixi run --locked node materialize_guard.cjs` generates the ignored
`apps_script/rdm_guarded_import.gs` from the tracked template. It preserves any
existing generated file. Use the materialized guard when comparing release
source hashes.

## Distinguish manual entry from imported evidence

Use these column ranges on data rows starting at row 5. Existing assessment and action rows must have an ID. Manual Findings and Reference review rows have a blank ID while in draft or an assigned `MANUAL-…` ID. Treat other evidence rows as imported.

| Tab | Row type | Editable ranges |
| --- | --- | --- |
| Assessment register | Existing assessment | H:K, N:P, R:T |
| Findings | Manual or blank-ID draft | B, F:S |
| Findings | Imported | O:S |
| Reference review | Manual or blank-ID draft | B, E:K, N |
| Reference review | Imported | H, K |
| Actions | Existing action | J, N:O |

Instructions, Dashboard, Context inventory, Quantitative results, RDM imports and Inventory sync log have no Champion User entry ranges.

Prepare a read-only preview from this directory.

```powershell
pixi run --locked node register_protection.cjs format-preview --mode TEST
```

Use `--mode PRODUCTION` for a separate, read-only production preview. The command checks the current row IDs and headers against the managed protections on tabs with user entry fields. It stops if the protections differ from the policy or another hard protection overlaps an editable range. The private `02-editable-highlight-preview.json` journal contains the exact ranges and proposed Google Sheets requests for the pale-blue background (`#E0F3FF`). The same preview uses light grey (`#D9D9D9`), matching production, for protected data columns on populated imported rows in Findings, Reference review and Quantitative results. Editable fields on imported rows stay pale blue. Manual rows, headers and empty rows receive no imported-evidence fill. Existing conditional rules keep their priority, so a warning colour can still take precedence.

Before any approved formatting write, verify a separate backup and regenerate the preview against the intended register. Compare the snapshot checksum and requests with the reviewed plan. Apply only the reviewed conditional-format requests with explicit approval. Afterwards, regenerate the preview, expect zero requests, check both colours with an ordinary-editor view, and compare the values, formulas and protections with the pre-write snapshot. Refresh protections and rerun the formatting preview when imports or new rows change which cells users can edit.

The Assessment register displays **Model**. The local readers also accept the legacy **Product** header at that position and retain the existing approval field names. Other sheet headers keep their existing terminology.

## Guarded operation

`pixi run --locked node rdm_cli.cjs --help` shows the CLI entry points. Use
`audit-deployment` to compare local release sources with the executable
version. For a new quantitative import, compare the remote approval checksum
with the offline context and approval check above, then review the import and
guarded previews for the intended source, assessment, values and counts.
An RDM folder preview can create and trash temporary XLSX conversions in Drive.

Before any approved write, verify a separate backup and re-read the live
register and protections. Run the guarded import only with the approved plan
and explicit confirmation. Verify the readback and repeat preview and apply
the approved protection policy for the new rows during the maintenance window.
If the write outcome is unknown, inspect the saved journal and live state
before considering another run.

One-time rollout and inventory migration tools remain in `weed_context_sync`
with their historical checks. Use the offline discrepancy review for current
context renames and reactivations. The versioned export has no write operation.

### Preview country-specific Findings ranking

`node plan_findings_ranking.cjs <local-register-snapshot.json>` produces a
local JSON plan and makes no network calls. Use a fresh private snapshot with
`meta.sheets` (including protected ranges and filter views) and
`formulas.Findings` containing the displayed literals and original formulas.
Review this plan before any register update.

The plan sets up protected columns **Affected count**, **Count metric** and
**RDM run ID** in U:W. It keeps existing country filter-view IDs, selects the
exact country in each view, groups by metric, run and classification level,
and puts higher counts first within each group. The existing all-Findings
review-priority view still works. No source rows are moved.

New imports populate the count columns once the headers are installed.
Existing evidence and manual findings keep their current values. Counts for
historic evidence require a separate backfill from verified sources. The
importer continues to support registers where these columns are absent.

### Plan Context inventory country views

`node plan_context_inventory_views.cjs <local-register-snapshot.json> [additional country ...]`
creates a local-only plan for country-specific **Context inventory** filter views.
The snapshot must contain `spreadsheetId`, `sheets` metadata (including the
Context inventory sheet's `filterViews`), and `values['Context inventory']`
covering the header and data rows. The planner discovers country names from
column A and adds an exact `TEXT_EQ` filter for each country without a matching
`WEED | Context inventory | <country>` view. Optional country arguments support
planned countries that do not yet have inventory rows. The JSON includes
`addFilterView` requests and links for views that already exist; the Sheets API
assigns IDs to newly added views, so retrieve the updated metadata to produce
their `fvid` links. Review requests and target IDs before any separately
approved production write. The script only prints a plan and never applies it.
