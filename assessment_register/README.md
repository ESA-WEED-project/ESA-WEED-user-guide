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
