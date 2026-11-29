# Walking-Skeleton Coordination Record

Date: 2026-11-29
Artifact: integration PR #23

## Session goal

The team agreed that the thinnest useful end-to-end version should let one person connect a decision to a pull request and let another person review that connection. Live GitHub synchronization was separated from this first executable path so the collaboration workflow could be integrated and tested first.

## Agreed end-to-end slice

The walking skeleton follows one complete path:

1. FastAPI serves a small decision/PR timeline through `GET /api/timeline`.
2. React renders those records and polls the same endpoint.
3. The first user enters a name, drags a decision onto a PR and confirms the pair.
4. `POST /api/links` stores the pending relationship and its creation event in SQLite.
5. A second user confirms or disputes it through `PATCH /api/links/{id}`.
6. The next timeline poll returns the shared status and event history to both users.

The group kept the API contract from `docs/PRODUCT_SPEC.md`: decisions and PRs are source records, while links and link events are the shared persistent data.

## Division of work discussed

| Member | Main responsibility | Walking-skeleton contribution |
|---|---|---|
| HaKkaz | Python backend | backend integration, link transition rules and link store (#17, #21, #22) |
| iris2617 | SQLite/database | versioned schema, migration runner and history constraints (#15, #16); steward for #22 |
| u7chi | React timeline frontend | timeline data layer and browsing interface (#12, #13); CP2 integration PR #23 |
| milktea7654 | React link workflow | drag-to-link and link-state interface (#18, #19); steward for #23 |

The frontend was divided between timeline browsing and link collaboration so both contributors could work against one agreed API shape without combining all UI behavior into one component.

## Implementation assembled

The reviewed slices provide the parts of the path:

- #12/#13: timeline response normalization, polling and browsing UI;
- #18/#19: actor identity, drag-to-link confirmation, status actions and event history;
- #15/#16/#17: SQLite migrations, schema checks and startup integration;
- #21: actor-aware link state machine;
- #22: transactional link creation and history reads; and
- #23: timeline/link HTTP routes, atomic link updates and the two-actor integration test.

For the CP2 prototype, `backend/app/timeline_data.py` provides a deterministic repository snapshot. This keeps the session focused on the decision-to-PR collaboration path while preserving the same response contract planned for live ingestion.

## Checks recorded

- frontend: 9 test files, 54 tests passed;
- frontend production build: passed;
- backend: 40 tests and 107 parameterized subtests passed; and
- Vite-to-FastAPI smoke check: Alice created a pending link, Bob confirmed it, and a later timeline request returned both events with status `confirmed`.

## Review and merge plan

milktea7654 is the code steward for #23 and reviews the frontend/API boundary, polling response and two-actor test before merging. After that approval, #23 is merged into `main` as the walking-skeleton artifact and the repository URL points to the same implementation included in the submission package.
