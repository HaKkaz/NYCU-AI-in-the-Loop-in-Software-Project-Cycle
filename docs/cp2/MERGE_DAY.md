# Merge-Day Coordination Record

Date: 2026-11-29

## Meeting objective

The group reviewed the separately developed frontend, backend and database slices, agreed on their dependency order and assigned the remaining integration and review work. The shared goal was to preserve the individual PR history while producing one runnable decision-to-PR collaboration flow.

## Status shared by each area

| Area and owner | Work brought into the integration | Coordination point |
|---|---|---|
| Timeline frontend — u7chi | #12 data foundation and #13 browsing UI | keep stable `pr:<number>` identifiers across five-second polling |
| Link frontend — milktea7654 | #18 drag/confirm composer and #19 status/history actions | use the agreed POST/PATCH payloads and show backend error details |
| Database — iris2617 | #15/#16 schema, migrations and history constraints | persist only links/events and keep schema changes in numbered SQL files |
| Backend — HaKkaz | #17 startup integration, #21 state machine and #22 link store | keep authorization checks and database writes inside one tested backend path |

## Decisions made during integration

1. **Keep the frontend PRs separate.** Timeline browsing and link interaction remain distinct reviewed contributions instead of being squashed into one large frontend change.
2. **Merge the frontend stack in dependency order.** #12 is the data foundation, #13 consumes it, #18 adds link creation and #19 adds link-state actions.
3. **Use one API contract.** The frontend and backend use `GET /api/timeline`, `POST /api/links` and `PATCH /api/links/{id}` with the field names in `docs/PRODUCT_SPEC.md`.
4. **Persist collaboration state in SQLite.** Decisions and PRs are source records; only links and event history are written to the database.
5. **Use a checked-in timeline snapshot for the minimum integration.** This removes the GitHub-token dependency from the prototype while keeping the planned response format.
6. **Assign an integration steward.** milktea7654 reviews #23 because it joins the React link workflow to the real backend contract.

These decisions are also summarized in `DECISIONS.md` so later contributors can trace the rationale without reconstructing it from chat messages.

## Merge sequence and result

The frontend was merged from foundation to dependent feature:

1. #12 timeline data foundation → `main`, merged by milktea7654
2. #13 timeline browsing UI → `main`, merged by milktea7654
3. #18 drag/link composer → `main`, merged by u7chi
4. #19 link status/actions → `main`, merged by u7chi

The #18 branch incorporated the current `main` decisions before it was merged, and #19 then followed it. The corresponding merge commits were `525831e`, `95a2f3e`, `b230132` and `a8d7049`.

The database/backend slices #15, #16, #17, #21 and #22 were already present as the foundation for the final HTTP integration. PR #23 connects those layers to the merged frontend.

## Verification performed

- frontend `npm test`: 9 files, 54 tests passed;
- frontend `npm run build`: passed;
- backend `python -m pytest`: 40 tests and 107 subtests passed;
- real Vite proxy smoke check: Alice created a pending link, Bob confirmed it, and `GET /api/timeline` returned the confirmed state and both events; and
- repository inspection confirmed the link composer, status/history UI, API clients, migrations, state machine, store and FastAPI routes use the same contract.

## Assigned follow-up

| Action | Owner | Completion evidence |
|---|---|---|
| Review the frontend/API boundary and two-actor evidence in #23 | milktea7654 | GitHub approval on #23 |
| Merge #23 into `main` after approval | milktea7654 | merged PR and commit on `main` |
| Keep the CP2 evidence index and submission archive aligned with the integration | u7chi | `docs/cp2/` and `Group13_CP2.zip` |

The final merge gives `main` the same end-to-end implementation exercised by the automated integration test and local smoke check.
