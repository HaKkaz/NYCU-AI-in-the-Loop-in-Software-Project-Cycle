# Decisions Log

## 2026-09-21 — Initial code steward
**What:** 林品安 (HaKkaz) is the code steward for the first rotation and reviews and approves every pull request into `main` during that period.
**Why:** 林品安 created the repository and configured branch protection and the PR template, so they had the most context on how the repository is set up.
**Led by:** 林品安 (HaKkaz)

## 2026-11-29 — Backend uses FastAPI
**What:** The backend API is implemented in Python with FastAPI.
**Why:** FastAPI validates requests and generates an OpenAPI reference at `/docs` directly from our Pydantic models, which gives the team one up-to-date contract for every endpoint.
**Alternative rejected:** Flask, which has no built-in request validation or generated API documentation.
**Led by:** 林品安 (HaKkaz)
**Code steward:** 林品安 (HaKkaz)

## 2026-11-29 — Database uses SQLite
**What:** Decision–PR links and their event history are persisted in SQLite; data fetched from GitHub is not stored.
**Why:** The persisted data is limited to a few hundred rows per repository, and SQLite runs in-process from a single file, so development machines and demo machines need no separate database server.
**Alternative rejected:** PostgreSQL, which adds a service to install and operate with no benefit at this data volume.
**Led by:** 林品安 (HaKkaz)
**Code steward:** 林品安 (HaKkaz)

## 2026-11-29 — Version the SQLite schema in SQL
**What:** Keep the table definitions in numbered SQL migrations under `backend/migrations/`. Use Python's standard-library `sqlite3` for database connections and SQLite's `user_version` for the applied version.
**Why:** The migration service and FastAPI can open the same database using one connection helper. Reviewers can see every schema change in its migration, and a failed migration leaves the prior version available for retry.

## 2026-11-29 — Refuse a disallowed link action before checking its comment
**What:** When a link action is not allowed for the link's status or for the actor, the API answers `409` with the reason, even if the action's required comment is also missing. `422` for a missing comment is returned only when the action would otherwise be allowed.
**Why:** Adding a comment would not make a disallowed request succeed, so the 409 reason tells the user the real blocker on the first attempt.
**Alternative rejected:** Checking the comment first, which makes the user write a comment only to be refused again.
**Led by:** 林品安 (HaKkaz)
