# Link state machine work log

## PR 1 · State machine and permission checks

- Tool and model: Claude Code, Claude Fable 5.2.
- Request: Implement the link state machine as the first of several small API PRs, following the agreed directory layout. Prefer correctness, maintainability and stability over line count, and treat the SQL migrations as the source of truth for the schema.
- Produced: `backend/app/links/transitions.py` with one rule per allowed transition and a pure `next_status()` function, and `backend/tests/test_transitions.py`.
- Scope: `create` is left to the store PR, because creating a link is an insert that starts at the schema's default status. No database access, HTTP route or Pydantic model is included.
- Decision: when a request is both a disallowed transition and missing a required comment, permission is checked first and the 409 reason is returned. Recorded in `DECISIONS.md`, “Refuse a disallowed link action before checking its comment”, and in the state machine rules of `docs/PRODUCT_SPEC.md`.
- Open question: names are compared exactly. Whether to trim or ignore case is listed under the pending items of `docs/PRODUCT_SPEC.md` and is left to the API PR.
- Checks: the tests enumerate every combination of status, action and actor against a copy of the transition table written in the test file, and insert each rule's status and action into a database built from the migrations. Seven deliberately broken variants of the rules each failed the tests.
- Collaboration: Claude Code wrote the code and tests and ran the checks. Section 1 of `AI_USAGE_GUIDELINES.md` requires a human to fully verify authorization logic, so a team member must compare `RULES` with the state machine table in `docs/PRODUCT_SPEC.md` row by row before merge. Human review is pending.
