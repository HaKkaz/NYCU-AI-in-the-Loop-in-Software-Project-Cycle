# CP2 Submission Status

Date: 2026-11-29  
Team: Group 13  
Repository: https://github.com/HaKkaz/NYCU-AI-in-the-Loop-in-Software-Project-Cycle

## Summary

Group 13 has merged substantive frontend, database and backend-domain work from all four members. The CP2 integration branch now connects the React client to FastAPI and SQLite through the documented API contract. The database schema, migrations, state-transition rules and two-actor API flow are implemented and tested.

The minimum shared prototype exposes `GET /api/timeline`, `POST /api/links` and `PATCH /api/links/{id}`. Two sessions can create and review the same persisted link. Decision and PR records are a checked-in CP2 snapshot, so this is not yet live GitHub synchronization.

## Completed and verified

- React timeline data normalization and five-second polling (#12)
- timeline browsing interface (#13)
- drag-to-link composer and actor identity (#18)
- link status, history and state-specific controls (#19)
- versioned SQLite migrations and link/event schema (#15, #16, #17)
- pure link state machine and permission rules (#21)
- transactional link creation/read store (#22)
- link listing, atomic state updates and the three FastAPI product routes (integration PR #23)
- frontend automated tests: 54 passed
- frontend production build: passed
- backend automated tests on the integration branch: 40 tests and 107 subtests passed

## Remaining limitations

- live GitHub and `DECISIONS.md` ingestion instead of the checked-in snapshot
- a fresh manual two-human browser session (the automated two-actor HTTP flow is complete)
- merge of integration PR #23 into `main`
- retained findings/notes from the two completed outside-team testing sessions
- the baseline-versus-dashboard comparison in `EVALUATION_PLAN.md`

## AI applicability

Project Trace has no runtime AI component. Team discussion established the product scope, responsibilities and recorded design choices; AI assisted implementation, testing and document drafting, as disclosed in PR descriptions and `docs/ai/`. The CP2 runtime system-prompt and prompt-test-suite requirements are therefore not applicable; the development-use guidelines remain applicable and are included.

## Next milestone

The next process step is for milktea7654 to review PR #23 and merge it, followed by a fresh manual two-browser run. Two outside-team participants have already tried the prototype according to u7chi, but the team must retain per-session observations in future testing instead of reconstructing them afterward.
