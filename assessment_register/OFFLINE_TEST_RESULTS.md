# WEED offline test results

Verified on 5 December 2026 using the existing source Pixi environment and the
destination's locked standalone Pixi environment.

## Revisions tested

- `klab.data` alignment export at `11f3184`
- `ESA-WEED-user-guide` register migration at `3738cfa`

The source run used the local alignment workspace, which also contained
uncommitted parser and context-review work. A separate export from the staged
alignment commit reproduced the same 242-context artifact byte for byte.

## Results

| Suite | Outcome |
| --- | --- |
| Source Python unit tests | 155 passed |
| Source Node tests, including the mocked historical rollout | 77 passed |
| Destination Node tests | 45 passed |
| RDM parser and importer regression | 8 original Excel exports, 24 confusion matrices reconstructed |
| Association approval with mocked services | 23 passed |
| Guarded import with mocked services | 12 passed |
| Timestamped approval with mocked services | 12 passed |
| Inventory sync with mocked services | 20 passed |

The original legacy rules matched the SHA-256 recorded by the saved approvals.
Both timestamped exports matched their approved source hashes. The migrated
Apps Script sources matched the normalized hashes of the original ten-file
release.

The run used offline mocks for Drive, Sheets and Apps Script operations.
Original fixtures, private approval bundles, target identifiers and raw logs
are stored outside Git.
