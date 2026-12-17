# Repository import and link removal

## Request and scope

On 2026-12-17 the task was to replace the fixed timeline with decisions and PRs from a team's own GitHub repository and check whether a link could be removed. The existing implementation supported withdrawal via PATCH. Section 7 of the product specification requires preserving history.

## Assistance

OpenAI Codex (GPT-6) inspected the repository and generated the importer, Markdown parser, cache, API and migration changes, frontend changes, tests and draft documentation. The proposed implementation keeps one configured public repo per server, leaves the CP2 data accessible through an explicit offline setting and routes DELETE through the existing withdrawal rules. It uses no AI at runtime.

## Checks and review

Codex ran the backend and frontend suites and a production frontend build. An automated Chromium check used two isolated browser sessions against a temporary SQLite file and the public group repository. One session linked PR #24 to a decision, the other disputed it, and the creator removed it. Both sessions saw the line disappear and the response included all three events. This checks synchronization and does not constitute a user study.

The human author's review of the generated changes is pending. The author should record what was retained, corrected or rejected and any independent checks before merge. No human approval, steward rotation or evaluation result is asserted here.
