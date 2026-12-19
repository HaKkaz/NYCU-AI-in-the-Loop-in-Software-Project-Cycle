# Searchable link creation

## Request and scope

On 2026-12-19 the user asked Codex to implement an important product improvement without duplicating current PRs. Codex fetched the remote and checked the PR list. PR #25 already covered public repository import, PR-number search, decision rationale and withdrawal. The new work addresses creating a link when a board search or type filter hides its opposite endpoint and supports keyboard-based target selection.

## Assistance

OpenAI Codex (GPT-6) proposed and implemented the detail-panel picker, reused the current link composer and API, added frontend regression tests, and drafted the F4 documentation and corresponding decision entry. The interaction keeps the source selected and uses a separate search for the target. The existing creator, duplicate and review rules continue to apply through the same server API.

## Checks and review

- Frontend `npm test`: 69 tests passed across 9 files. The new checks cover filtered-board creation, exact PR-number matching, keyboard selection, active-pair exclusion, preserving a comment while another user links the pair, missing actor identity and switching between the line composer and picker.
- Frontend `npm run build`: passed.
- Backend `python -m pytest -q`: 71 tests and 107 subtests passed.
- Codex used Edge with the running FastAPI server and a temporary SQLite database against the group's public GitHub repository. The first test tab selected the SQLite decision while showing only decisions, found PR #15 in the picker, and created a pending link. A second tab used a different test identity, confirmed the link, and the first tab showed the confirmed status after polling. These were automated browser actions, with no independent human participant or measured usability outcome.

The human author's review of the generated changes is pending. The author should record any independent checks and what they retained, corrected or rejected before merge. No approval or code-steward assignment is claimed.

## Revision after code review (2026-12-19)

HaKkaz requested changes on PR #26 after identifying a race: when a pending link creation completes after cancellation and a new target has been selected, the old completion can close the new composer and discard its draft comment.

Codex reproduced the failure in regression tests for the searchable picker and line composer. Both paths failed on the reviewed commit. The revision associates completion with the submitted composer session. A successful write always refreshes the shared timeline, and form dismissal or error feedback applies only to the session that submitted the request. The picker also covers reopening the same pair while its first request is pending. The same shared composer now handles both paths.

After the fix, all 72 frontend tests (including three delayed-response regression cases), 71 backend tests and 107 subtests passed, and the production build passed. The revised code is ready for human re-review.
