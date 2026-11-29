# Link state machine work log

## PR 1 · State machine and permission checks

- Tool and model: Claude Code, Claude Fable 5.2.
- Request: Implement the §7 link state machine as the first of several small API PRs, following the agreed directory layout. Prefer correctness, maintainability and stability over line count, and treat the SQL migrations as the source of truth for the schema.
- Produced: `backend/app/links/transitions.py` with one rule per row of the §7 table and a pure `next_status()` function, and `backend/tests/test_transitions.py`.
- Scope: `create` is left to the store PR, because creating a link is an insert that starts at the schema's default status. No database access, HTTP route or Pydantic model is included.
- Interpretation to confirm in review: §7 does not say which error wins when a request is both outside the table and missing a required comment. The implementation checks permission first and returns the 409 reason.
- Checks: the tests enumerate every combination of status, action and actor against a copy of the §7 table written in the test file, and insert each rule's status and action into a database built from the migrations. Seven deliberately broken variants of the rules each failed the tests.
- Collaboration: Claude Code wrote the code and tests and ran the checks. AI usage guidelines §1 require a human to fully verify authorization logic, so a team member must compare `RULES` with §7 row by row before merge. Human review is pending.
