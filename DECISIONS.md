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
**Evidence:** `backend/app/api.py` and `backend/tests/test_api.py`.

## 2026-11-29 — Iris stewards the link-store PR
**What:** iris2617 is the code steward for PR #22, the transactional link creation/read store.
**Why:** As database owner, Iris was responsible for checking that the store matched the migrated schema and wrote the link and initial history event in one transaction.
**Led by:** HaKkaz and iris2617
**Evidence:** GitHub records iris2617's approval on #22.
**Code steward:** iris2617 for #22

## 2026-11-29 — Milktea stewards the CP2 integration
**What:** milktea7654 is the designated code steward for the work connecting the frontend contract to the SQLite store.
**Why:** The integration must preserve the frontend payload contract and polling behavior while introducing the real shared backend, so a frontend link-flow owner is well placed to review the boundary.
**Alternative rejected:** Merging the integration without a named steward after its automated tests pass. Passing tests do not replace review of the cross-layer contract.
**Led by:** u7chi and milktea7654
**Code steward:** milktea7654 for the CP2 integration

## 2026-12-15 — Link decisions and PRs by drawing a line between two columns
**What:** The project activity area shows pull requests in a left column and decisions in a right column. Each column is in time order on its own, so the two kinds are no longer mixed in one list. Every card has a dot on the side facing the other column. Pulling a line from a dot to a card in the other column starts a link, in either direction. Existing links are drawn as lines between their two cards, with a different line style for 已確認, 待確認 and 有疑問 and a legend that names each style. This replaces dragging a decision card onto a PR card (#18). The API is unchanged.
**Why:** 林品安 used the CP2 prototype and could not find how to link a decision to a PR. The only cues were one line of text above the list and a grab cursor when the pointer was over a card. With the two kinds side by side, the dot shows where a link starts, and the lines show which decisions and PRs are already linked without opening each card.
**Alternative rejected:** A 「連到這個決策」 button on each card, which the first prototype had. Pulling a line between two dots was kept as the only way to create a link, so the gesture matches the lines the board draws.
**Led by:** 林品安 (HaKkaz)

## 2026-12-15 — The confirm step opens where the line is dropped
**What:** The confirm step from "Dropping a decision opens a confirm step" (2026-11-29) stays, but the composer now opens as a popover beside the dot the line was dropped on, with the comment field focused. Enter creates the link, Shift+Enter starts a new line and Esc cancels. An Enter that picks a word in an input method such as Zhuyin does not create the link.
**Why:** In the second prototype the form appeared in the right-hand panel, away from where the line had just been dropped, and nothing showed that the link still had to be confirmed there. Opening the composer at the drop point puts the next step where the user is already looking, and Enter finishes the link without moving the pointer.
**Alternative rejected:** Showing the form in the right-hand panel, as in the second prototype, or keeping the composer fixed to the bottom-right corner of the window, as in #18.
**Led by:** 林品安 (HaKkaz)

## 2026-12-17 — Scope links to the configured public repository
**What:** Read the repository selected by `GITHUB_REPO` on the backend. Cache its decisions and open or merged PRs for ten minutes. Read links from SQLite on every poll and scope them to that repository. Keep the CP2 records accessible in explicit snapshot mode.
**Why:** PR numbers and decision headings can overlap between projects. Switching the server's configuration must not expose another team's links or let a client update them by id. Reusing a cached GitHub response keeps five-second polls affordable.
**Alternative rejected:** Reusing the same set of links for every project or requiring users to discard the old database when switching projects.
**Led by:** Proposed for review in iris2617's implementation draft.

## 2026-12-17 — Remove a link through the existing withdrawal rules
**What:** Route DELETE through the same transition and write transaction as PATCH with action `withdraw`. Keep the original history and release the pair for linking again.
**Why:** A mistaken line should disappear from both screens while preserving who created it and why it was removed. Both endpoints must enforce the same creator and status checks.
**Alternative rejected:** Deleting the row and its events would discard the review history required by F9.
**Led by:** Proposed for review in iris2617's implementation draft.

## 2026-12-19 — Search for link targets from the selected record
**What:** Keep the two-column board and its line gesture. Add a searchable target picker to the selected decision or PR's details. Its search runs across the opposite kind of record independently of the board filters, excludes active pairs and opens the existing confirmation composer. This supports keyboard creation and exact `#number` PR searches.
**Why:** A user searching for one decision can hide its target PR and be forced to clear the search before linking. A pointer gesture alone also makes linking across distant cards difficult. The picker keeps the selected record and its context in view, with the same pending status, comment and review process.
**Alternative rejected:** Requiring both endpoints to remain visible in the board or adding a separate link API.
**Led by:** Proposed for review in u7chi's implementation draft.

## 2026-12-20 — The detail panel opens only when a card is selected
**What:** The content area and the link status (the detail panel) are shown only while a card is selected. Nothing is selected on load, so the board has the full width. A click on a card opens the panel on the right and the board narrows to make room. The × button or Esc closes it and clears the selection. Pulling a line does not open it.
**Why:** 林品安 found the screen too crowded. The panel took about a third of the workspace even when nobody was reading it, so the two columns were narrow and the card text wrapped early.
**Alternative rejected:** A panel or pop-up that covers the board. It would hide the column that holds the cards linked to the selected one.
**Led by:** 林品安 (HaKkaz)

## 2026-12-21 — Hovering a card previews its links
**What:** Pointing at a card, or reaching it with Tab, highlights its lines and the cards they lead to, shows the status of each link and fades the rest of the board. When a linked card is scrolled out of sight, its column names that card and its status at the top or bottom edge. Nothing opens and the selection does not change.
**Why:** 林品安 wanted to see at a glance what a PR or a decision is linked to. Lines stood out only for the selected card, so each check took a click and opened the detail panel. The board also scrolls inside a fixed-height pane, so a linked card was often out of sight, with only its line running off the edge.
**Alternative rejected:** A list that pops up beside the hovered card. It covers the cards below it and repeats the detail panel's link list. Highlighting without the edge hints was also rejected: links to cards out of sight would show only as lines leaving the screen.
**Led by:** 林品安 (HaKkaz)
