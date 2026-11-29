# Decisions Log

## 2026-09-21 — Initial code steward
**What:** 林品安 (HaKkaz) is the code steward for the first rotation and reviews and approves every pull request into `main` during that period.
**Why:** 林品安 created the repository and configured branch protection and the PR template, so they had the most context on how the repository is set up.
**Led by:** 林品安 (HaKkaz)

## 2026-11-29 — Backend uses FastAPI
**What:** The backend API is implemented in Python with FastAPI.
**Why:** FastAPI validates requests and generates an OpenAPI reference at `/docs` directly from our Pydantic models, which gives the team one up-to-date contract for every endpoint.
**Alternative rejected:** Flask, which has no built-in request validation or generated API documentation.
**Led by:** 林品安 (HaKkaz)
**Code steward:** 林品安 (HaKkaz)

## 2026-11-29 — Database uses SQLite
**What:** Decision–PR links and their event history are persisted in SQLite; data fetched from GitHub is not stored.
**Why:** The persisted data is limited to a few hundred rows per repository, and SQLite runs in-process from a single file, so development machines and demo machines need no separate database server.
**Alternative rejected:** PostgreSQL, which adds a service to install and operate with no benefit at this data volume.
**Led by:** 林品安 (HaKkaz)
**Code steward:** 林品安 (HaKkaz)

## 2026-11-29 — Version the SQLite schema in SQL
**What:** Keep the table definitions in numbered SQL migrations under `backend/migrations/`. Use Python's standard-library `sqlite3` for database connections and SQLite's `user_version` for the applied version.
**Why:** The migration service and FastAPI can open the same database using one connection helper. Reviewers can see every schema change in its migration, and a failed migration leaves the prior version available for retry.

## 2026-11-29 — Refuse a disallowed link action before checking its comment
**What:** When a link action is not allowed for the link's status or for the actor, the API answers `409` with the reason, even if the action's required comment is also missing. `422` for a missing comment is returned only when the action would otherwise be allowed.
**Why:** Adding a comment would not make a disallowed request succeed, so the 409 reason tells the user the real blocker on the first attempt.
**Alternative rejected:** Checking the comment first, which makes the user write a comment only to be refused again.
**Led by:** 林品安 (HaKkaz)

## 2026-11-29 — Code stewards for the frontend PRs
**What:** 鄭武謙 (milktea7654) is code steward for u7chi's frontend PRs (#12 timeline data foundation, #13 timeline browsing interface). u7chi is code steward for 鄭武謙's two link PRs (drag-to-link, link status actions).
**Why:** The timeline and the link features share `App.jsx` and `timelineApi.js`, so each author reviews the other side and catches integration problems before they reach `main`.
**Led by:** 鄭武謙 (milktea7654), agreed with u7chi
**Code steward:** 鄭武謙 (milktea7654) for #12 and #13; u7chi for the link PRs #18 and #19

## 2026-11-29 — Dropping a decision opens a confirm step
**What:** Dropping a decision on a PR opens a small composer that shows the pair and accepts an optional comment. The link is created only after the user presses 建立關聯. If the pair already has an active link, the composer says so and does not submit.
**Why:** Only the creator can withdraw a link (spec §7), so a mis-drop would leave a pending link and an extra event in its history for the reviewer to deal with (P2). The composer is also where the optional `create` comment is entered.
**Alternative rejected:** Creating the link as soon as the decision is dropped, with an undo toast. Undo would still need a `withdraw` event for every mis-drop.
**Led by:** 鄭武謙 (milktea7654)
**PR:** #18
**Code steward:** u7chi

## 2026-11-29 — Frontend mock follows the §10 timeline contract
**What:** `frontend/src/timeline/timelineMock.js` uses the `decisions` / `pull_requests` / `links` shape from spec §10, and `frontend/src/api/linksMock.js` applies the F4 rules (404, 409) to that data when `VITE_USE_MOCK_API=true`. Pull request nodes use `pr:<number>` as their id.
**Why:** At the time of PR #18 the link routes were not merged, so the frontend needed a stand-in that matched the agreed contract. The earlier index-based PR ids changed whenever a new PR appeared, which would reset the selection and cancel a drag during the 5-second poll (F10). The mock remains useful for isolated frontend tests after the real routes were added.
**Alternative rejected:** Keeping the earlier `items` mock, which has no `created_by` or `events`, both needed for F5–F9.
**Led by:** 鄭武謙 (milktea7654)
**PR:** #18
**Code steward:** u7chi

## 2026-11-29 — Link status gets its own area under the content panel
**What:** `LinkStatus` sits under `ContentPanel` in the right column and lists every link of the selected decision or PR, with a text status label, the full event history, and only the actions the current name is allowed to take. The "Related pull requests" list in `ContentPanel` is removed because `LinkStatus` replaces it.
**Why:** Spec §11 asks for three areas: timeline, content and link status. The old list only appeared on decisions, showed the raw English status, and had no history, so a PR could not show which decisions point at it (F3).
**Alternative rejected:** Adding buttons and history to the existing `ContentPanel` list. That would put link logic in u7chi's component and make both PRs edit the same JSX.
**Led by:** 鄭武謙 (milktea7654)
**PR:** #19
**Code steward:** u7chi

## 2026-11-29 — Merge the stacked frontend PRs from foundation to link status
**What:** Merge #12, #13, #18 and #19 into `main` in dependency order, retaining a distinct reviewed PR for the timeline data layer, timeline UI, drag-to-link composer and link-status actions.
**Why:** Each layer imports behavior from the previous layer. Updating each base to `main` after its dependency lands keeps the final diff and code-steward evidence attributable to the intended PR.
**Alternative rejected:** Merging the top of the stack first, which would fold later features into an earlier PR and make the earlier approval stale.
**Led by:** 鄭武謙 (milktea7654) for #12/#13 and u7chi for #18/#19
**Evidence:** #12 and #13 were merged by milktea7654; #18 and #19 were merged by u7chi on 2026-11-29.

## 2026-11-29 — Complete CP2 with a checked-in timeline snapshot
**What:** Add the three product routes and combine a small checked-in decision/PR snapshot with SQLite-backed links. Live GitHub and `DECISIONS.md` synchronization remains a later feature.
**Why:** The core CP2 collaboration task is creating and reviewing a shared decision–PR link. A deterministic snapshot lets two people exercise that complete flow now without making the demo depend on a GitHub token or network access.
**Alternative rejected:** Continue using the browser-local mock as the submitted prototype. It cannot share a link between two browser sessions and does not demonstrate persistence through the backend.
**Led by:** u7chi, implementing the integration agreed after the frontend, database and backend slices were merged
**Evidence:** CP2 integration PR #23, `backend/app/api.py`, and `backend/tests/test_api.py`.

## 2026-11-29 — Iris stewards the link-store PR
**What:** iris2617 is the code steward for PR #22, the transactional link creation/read store.
**Why:** As database owner, Iris was responsible for checking that the store matched the migrated schema and wrote the link and initial history event in one transaction.
**Led by:** HaKkaz and iris2617
**Evidence:** GitHub records iris2617 approving #22 with the brief comment “太強了兄弟.” This log records the steward activity and leaves evaluation of the comment's sufficiency to the course staff.
**Code steward:** iris2617 for #22

## 2026-11-29 — Milktea stewards the CP2 integration PR
**What:** milktea7654 is the designated code steward for PR #23, which connects the frontend contract to the SQLite store and updates the CP2 evidence package.
**Why:** The integration must preserve the frontend payload contract and polling behavior while introducing the real shared backend, so a frontend link-flow owner is well placed to review the boundary.
**Alternative rejected:** Merging the integration without a named steward after its automated tests pass. Passing tests do not replace review of the cross-layer contract.
**Led by:** u7chi; review and merge evidence remains pending until milktea7654 personally completes it on GitHub
**Code steward:** milktea7654 for #23
