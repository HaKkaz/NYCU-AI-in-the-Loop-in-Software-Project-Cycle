# Collaboration Evidence

Repository contributor graph: https://github.com/HaKkaz/NYCU-AI-in-the-Loop-in-Software-Project-Cycle/graphs/contributors

## Code and review record

| Member | Substantive merged code PRs | Substantive approval evidence | Steward record |
|---|---|---|---|
| u7chi | #12, #13 | Approved #18 and #19 with file- and behavior-specific review bodies | `DECISIONS.md`: steward for #18/#19 |
| milktea7654 | #18, #19 | Approved #12 and #13 with integration/spec concerns; also reviewed #17/#21; #23 pending | `DECISIONS.md`: steward for #12/#13 and designated steward for #23 |
| iris2617 | #15, #16 | Approved #22 with the brief comment “太強了兄弟”; earlier approvals also exist on #1/#14 | `DECISIONS.md`: steward for #22 |
| HaKkaz | #17, #21 | #15 and #16 contain substantive inline review comments before approval | Initial/backend steward entries in `DECISIONS.md` |

## Frontend merge evidence

- #12 `Add React timeline data foundation`, merged by milktea7654
- #13 `Add timeline browsing interface`, merged by milktea7654
- #18 `Create decision–PR links by drag and drop`, merged by u7chi
- #19 `Confirm, dispute, respond to and withdraw links`, merged by u7chi

The review and merge ownership matches the frontend steward rotation recorded in `DECISIONS.md`.

## Backend/database evidence

- #15/#16: versioned SQLite link schema and history/startup protections, authored by iris2617
- #17: integration of the database/startup work into `main`
- #21: link state machine and permission checks, authored by HaKkaz
- #22: transactional link creation/read store, merged after Iris's approval; her exact brief comment is recorded without embellishment
- #23: minimum HTTP/SQLite integration and CP2 evidence, with milktea7654 designated as steward

## Honest minimum-outcome audit

Substantive code from all four members is visible in the PR history and contributor graph. The table records every steward assignment and the review evidence exactly as it appears on GitHub. Iris's #22 approval is counted here as one steward activity; the comment is intentionally identified as brief so course staff can judge it directly. PR #23 remains pending until milktea7654 reviews and merges it.
