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
Result: 38 tests passed.

The tests cover migration application and rollback behavior, schema/history constraints, startup schema checking, transactional link creation/read behavior and every specified state-transition/actor combination.

### Repository collaboration evidence

Frontend PRs #12, #13, #18 and #19 were reviewed and merged into `main`. Database/backend-domain PRs #15, #16, #17, #21 and #22 were also merged. `COLLABORATION_EVIDENCE.md` identifies the authors, reviews and remaining per-member process gap.

## What the evidence does not establish

- FastAPI currently exposes no product endpoints on `main`.
- The frontend's successful interaction flow uses a browser-local mock.
- Two separate browsers have not shared one SQLite-backed link.
- A fresh-clone end-to-end run has not been completed.
- No outside-team participant has used the product.
- No baseline-versus-dashboard time, accuracy or navigation comparison has been run.

Therefore the evidence supports the correctness of individual layers and interaction rules, but it does not yet support the claim that the CP2 two-person working prototype is complete or that the product improves collaboration.

## Known risks

- A real mouse drag still needs cross-browser verification; synthetic drag events do not establish Firefox/Safari behavior.
- Names are unverified and exact-match, so casing or whitespace may represent the same person differently.
- The UI contains some English labels alongside Traditional Chinese link controls.
- Timeline decisions/PRs are currently supplied by the frontend mock rather than a live backend source.

## Next evaluation

After the three product routes are integrated:

1. Run the create/confirm/dispute flow in two browsers against one database.
2. Re-run frontend and backend suites and add an API integration test.
3. Perform two outside-team usability sessions and record observed findings in `DESIGN_RATIONALE.md`.
4. Conduct the planned baseline-versus-dashboard comparison without claiming the provisional thresholds in `EVALUATION_PLAN.md` until data exists.
