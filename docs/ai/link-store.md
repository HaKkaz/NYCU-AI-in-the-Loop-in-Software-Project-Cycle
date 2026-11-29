# Link store work log

## PR 2 · Create and read links

- Tool and model: Claude Code, Claude Fable 5.2.
- Prompt: 「接續開發下一個 PR。」 It followed the plan agreed earlier in the same session: after the state machine, add a store that creates a link and reads it back, and leave applying transitions and the HTTP routes to later PRs.
- Produced: `backend/app/links/store.py` with `create_link()` and `get_link()`, and `backend/tests/test_link_store.py`.
- How it works: `create_link()` inserts the link and its `create` event in one transaction, and the event copies the creator and time from the link. A duplicate pair is detected from the unique index, so two simultaneous requests cannot both succeed. `get_link()` returns a link in any status with its events ordered by time and then insertion.
- Scope: the store returns plain dictionaries. Pydantic models, checking that the decision and pull request exist, trimming names and the HTTP status codes belong to the API PRs.
- Checks: 10 new tests, including four simultaneous creates of the same pair and a creation event that is refused by the database. Six deliberately broken variants of the store each failed the tests.
- Collaboration: Claude Code wrote the code and tests and ran the checks. Human review is pending.
