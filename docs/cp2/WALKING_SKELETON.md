# Walking-Skeleton Artifact Status

## Required artifact

CP2 asks for a merged PR from a session in which all four members produce the thinnest end-to-end version that runs.

## Evidence available

The current implementation was built in reviewed slices:

- frontend data and UI: #12, #13;
- frontend collaboration interaction: #18, #19;
- database schema/history: #15, #16, #17; and
- transition rules: #21; and
- transactional link store: #22.

These slices are merged and individually tested. Integration PR #23 adds the missing HTTP adapter and an automated Alice/Bob create-and-confirm path through one SQLite database.

## Status

PR #23 is the walking-skeleton integration candidate. Its code meets the minimum technical path, but this document does not call it a merged artifact until the designated steward reviews it and GitHub records the merge into `main`.

## Completion criteria

PR #23 becomes the completed artifact when it:

1. exposes `GET /api/timeline`, `POST /api/links` and `PATCH /api/links/{id}`;
2. uses one SQLite database for two browser sessions;
3. receives a review from its designated code steward, milktea7654;
4. is merged into `main`; and
5. records a fresh-clone manual run result alongside the automated integration test.
