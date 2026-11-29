# Merge-Day Record

Date: 2026-11-29

## Merge plan and observed result

The frontend was a stacked sequence and was merged from dependency to dependent feature:

1. #12 timeline data foundation → `main`, merged by milktea7654
2. #13 timeline browsing UI → `main`, merged by milktea7654
3. #18 drag/link composer → `main`, merged by u7chi
4. #19 link status/actions → `main`, merged by u7chi

The #18 branch merged current `main` and retained both the existing backend/database decisions and frontend decisions when resolving `DECISIONS.md`. #19 was then based on and merged into `main`. The final merge commits were visible in `main` as `525831e`, `95a2f3e`, `b230132` and `a8d7049`.

## Verification after the merge

- frontend `npm test`: 54 tests passed
- frontend `npm run build`: passed
- backend `python -m pytest` on the integration branch: 40 tests and 107 subtests passed
- Vite-proxy smoke check: Alice created a pending link, Bob confirmed it, and a later timeline request returned both history events
- repository inspection: the link composer, link status area, frontend API clients, migrations and transition module are all present on `main`

## Integration follow-up

The original merge day produced a stable repository containing both major layers but not the product routes between them. PR #23 now supplies those routes, the link-update transaction and the automated two-actor path. The following process/evaluation work remains:

- receive milktea7654's steward review and merge #23;
- verify the shared flow manually in two browser sessions from a fresh clone; and
- retain task-level notes when outside-team testing is repeated. Two sessions were reported completed, but their individual observations were not recorded.

## Participation evidence boundary

GitHub records milktea7654 and u7chi performing the four frontend merges and records the database/backend contributions from iris2617 and HaKkaz in their PRs. This file does not claim that all four attended a synchronous merge-day session because no attendance artifact was available when it was prepared.
