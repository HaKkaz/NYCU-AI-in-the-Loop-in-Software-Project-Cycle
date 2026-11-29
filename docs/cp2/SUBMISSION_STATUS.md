# CP2 Submission Status

Date: 2026-11-29  
Team: Group 13  
Repository: https://github.com/HaKkaz/NYCU-AI-in-the-Loop-in-Software-Project-Cycle

## Summary

Group 13 has merged substantive frontend, database and backend-domain work from all four members. The frontend can demonstrate the intended interaction against a browser-local mock, and its request/response shapes match the documented API contract. The database schema, migrations and state-transition rules are implemented and tested.

The submission does **not** claim a complete shared prototype. As of this status record, FastAPI has startup/schema validation and the transactional link store from merged PR #22, but no product routes for `GET /api/timeline`, `POST /api/links` or `PATCH /api/links/{id}`. A browser using the mock cannot share state with a second browser.

## Completed and verified

- React timeline data normalization and five-second polling (#12)
- timeline browsing interface (#13)
- drag-to-link composer and actor identity (#18)
- link status, history and state-specific controls (#19)
- versioned SQLite migrations and link/event schema (#15, #16, #17)
- pure link state machine and permission rules (#21)
- transactional link creation/read store (#22)
- frontend automated tests: 54 passed
- frontend production build: passed
- backend automated tests on `main`: 38 passed

## Not completed by the cutoff

- real product HTTP routes
- frontend-to-SQLite end-to-end integration
- shared two-browser/two-person interaction
- a merged walking-skeleton PR that establishes the full path
- two external user-testing sessions
- the baseline-versus-dashboard comparison in `EVALUATION_PLAN.md`

## AI applicability

Project Trace has no runtime AI component. AI assisted development and documentation, as disclosed in PR descriptions and `docs/ai/`. The CP2 runtime system-prompt and prompt-test-suite requirements are therefore not applicable; the development-use guidelines remain applicable and are included.

## Next milestone

The next build step is to expose the merged store and state machine through the three product routes, then run the create/confirm flow from two browsers against one SQLite database. External user sessions should follow only after that flow works from a fresh clone.
