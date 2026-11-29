# Design Rationale

## Problem and primary task

Small GitHub-based student teams often keep implementation history in PRs and the reasons for important choices in `DECISIONS.md`. A teammate must switch between sources to reconstruct what changed, why it changed and whether a PR actually implements a decision.

Project Trace combines decisions and PRs on one timeline. Its primary collaboration task is to create a visible, reviewable relationship between a decision and a PR, then let another team member confirm or dispute that relationship.

## Key interaction decisions

### One chronological browsing surface

The timeline and content panel keep ordering and source context visible without requiring multiple GitHub/file tabs. Search, type filters and stable `pr:<number>` identifiers preserve the selected item during five-second polling.

Alternative rejected: separate decision and PR pages. That recreates the navigation problem the project is intended to reduce.

### Confirm before creating a link

Dragging a decision onto a PR opens a composer showing both records and an optional comment. The persistent action happens only after the user confirms.

Alternative rejected: create immediately on drop with an undo toast. A mistaken drop would create an event and require a creator-only withdrawal, adding noise to the audit history.

Evidence: `DECISIONS.md` entry “Dropping a decision opens a confirm step” and PR #18.

### Explicit state and history area

`LinkStatus` is separate from the general content panel. It shows status as text, event history, actor/comment information and only the actions available for the current state and actor.

Alternative rejected: extend the old “Related pull requests” list. That list appeared only for decisions, exposed raw status without history and could not show which decisions point to a selected PR.

Evidence: `DECISIONS.md` entry “Link status gets its own area under the content panel” and PR #19.

### Lightweight actor identity

The actor is a name stored in browser localStorage and sent with every write. This supports the prototype's creator/non-creator rules without introducing account management.

Known limitation: names are unverified and compared exactly. Authentication is outside the CP2 scope.

### SQLite and FastAPI

SQLite stores only link and link-event records; decisions and PRs remain source records. SQL migrations, a partial unique index and event-history constraints make the small audit trail easy to run locally. FastAPI was chosen for request validation and an inspectable API contract.

Alternative rejected: PostgreSQL, which adds an external service without a CP2-scale data benefit; Flask, which would require additional validation and API-documentation work.

## Inputs that shaped the design

The team first agreed on the Python/JavaScript split, SQLite persistence, timeline endpoint and decision-to-PR link workflow, then divided ownership across backend, database and two frontend contributors. The implemented decisions were refined through product-spec review, internal dogfooding and PR review discussion. Examples include stable PR identifiers, preserving comment drafts across polling, separating link status from content and making destructive withdrawal consequences explicit.

AI tools helped turn these agreed directions into code, tests and document drafts. They did not replace the team's ownership of the problem, role split or acceptance decisions; assistance is itemized under `docs/ai/` and in PR descriptions.

## External-user testing status

u7chi reports that two people outside Group 13 tried the prototype. The team did not retain separate task notes, quotations, timings or specific observations from those sessions, so this document does not invent findings after the fact.

The follow-up process change is to use a short session sheet for future tests. For each participant, it will record the assigned task, completion, errors, navigation/context switches, missing information and one design change or explicit decision to keep the current behavior. This makes later findings traceable instead of relying on memory.
