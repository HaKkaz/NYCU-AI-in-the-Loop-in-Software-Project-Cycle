# Decisions Log

## 2026-09-21 — Initial code steward
**What:** [Name] is the initial code steward for the team.
**Why:** [one sentence — e.g. "volunteered," "has the most git experience so far," "assigned by team agreement"]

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
**Why:** The link routes are not merged yet, so the frontend needs a stand-in that matches the real contract. The earlier index-based PR ids changed whenever a new PR appeared, which would reset the selection and cancel a drag during the 5-second poll (F10).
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
