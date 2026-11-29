# Interim Evaluation Report

Date: 2026-11-29

## Question

Can Project Trace help a student team inspect project history and review explicit decision-to-PR relationships with less source switching than normal repository navigation?

## Evidence collected

### Automated frontend checks

Command: `npm test` from `frontend/`  
Result: 9 test files, 54 tests passed.

The tests cover response normalization, polling-related stable identifiers, identity storage, link creation requests and errors, the state-specific action matrix, required comments, history rendering and retention of an in-progress comment across a re-render.

Command: `npm run build`  
Result: Vite production build passed (46 modules transformed).

### Automated backend checks

Command: `python -m pytest` from `backend/` after `python -m pip install -e ".[test]"`  
Result: 40 tests and 107 parameterized subtests passed.

The tests cover migration application and rollback behavior, schema/history constraints, startup schema checking, transactional create/read/update behavior and every specified state-transition/actor combination. The API integration test uses two actor names: Alice creates a pending link, Bob confirms it, and a later timeline request observes the confirmed status and both history events.

### Local frontend-to-backend smoke check

The FastAPI server and Vite development server were started with the real API enabled. Requests sent through Vite's `/api` proxy loaded three decisions and four PRs, created a pending link as Alice, confirmed it as Bob and then read the confirmed link with `create` and `confirm` events from the timeline endpoint. The temporary smoke-test database was removed afterward.

### Repository collaboration evidence

Frontend PRs #12, #13, #18 and #19 were reviewed and merged into `main`. Database/backend-domain PRs #15, #16, #17, #21 and #22 were also merged. `COLLABORATION_EVIDENCE.md` identifies the authors, reviews and remaining per-member process gap.

### Outside-team sessions

u7chi reports that two people outside Group 13 tried the prototype. No separate task notes, quotations, timings or observation records were retained. The sessions are recorded as completed, but this report cannot responsibly infer specific usability findings from them.

## What the evidence establishes

- The frontend and backend agree on the timeline and link payload shapes.
- The real HTTP adapter persists a link and a second actor's review through SQLite.
- Vite's development proxy reaches the real API rather than the browser-local mock.
- The state machine and database transaction preserve the link/event audit history.
- The frontend continues to pass its full component/API suite and production build.

## What the evidence does not establish

- Integration PR #23 is not yet merged into `main`.
- Two separate human-operated browsers have not yet completed the flow from a fresh clone.
- A fresh-clone end-to-end run has not been completed.
- The two reported outside-team sessions have no retained observation records, so their outcomes are not reproducible.
- No baseline-versus-dashboard time, accuracy or navigation comparison has been run.

Therefore the evidence supports a minimum shared prototype at the HTTP/database level and records that two outside-team sessions occurred. It does not yet support claims about usability or improved collaboration because their findings were not retained.

## Known risks

- A real mouse drag still needs cross-browser verification; synthetic drag events do not establish Firefox/Safari behavior.
- Names are unverified and exact-match, so casing or whitespace may represent the same person differently.
- The UI contains some English labels alongside Traditional Chinese link controls.
- Timeline decisions/PRs are supplied by a checked-in backend snapshot rather than live GitHub/Markdown ingestion.

## Next evaluation

1. Have milktea7654 review and merge PR #23 as its designated code steward.
2. Run the create/confirm/dispute flow in two browsers against one database from a fresh clone.
3. Repeat or extend outside-team usability testing with a session sheet and record observed findings in `DESIGN_RATIONALE.md`.
4. Conduct the planned baseline-versus-dashboard comparison without claiming the provisional thresholds in `EVALUATION_PLAN.md` until data exists.
