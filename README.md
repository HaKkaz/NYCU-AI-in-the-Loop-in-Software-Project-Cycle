# Project Trace

Group 13 final project for CSIC30216, Fall 2026.

Project Trace puts decisions recorded in `DECISIONS.md` and GitHub pull requests on one timeline. A team member can inspect the context behind a change and associate a decision with the PR that implements it.

## CP2 status

The repository currently contains:

- a React timeline, content panel, identity input, drag-to-link composer, link status area and five-second polling;
- a browser-only mock that supports the complete create/confirm/dispute/respond/withdraw interaction;
- versioned SQLite migrations and link-event history constraints;
- a tested Python link state machine and transactional link store; and
- automated frontend and backend tests.

The real FastAPI product routes are **not on `main` as of 2026-11-29**. `GET /api/timeline`, `POST /api/links` and `PATCH /api/links/{id}` still need to expose the backend through HTTP. Consequently, the current demonstrable UI uses an in-browser mock and does not yet support two browsers sharing the same link state. This limitation is recorded in [`docs/cp2/SUBMISSION_STATUS.md`](docs/cp2/SUBMISSION_STATUS.md) and [`docs/cp2/EVALUATION_REPORT.md`](docs/cp2/EVALUATION_REPORT.md).

## Run the demonstrable frontend

Requirements: Node.js 20.19 or later.

1. Create `frontend/.env.local` containing:

   ```text
   VITE_USE_MOCK_API=true
   ```

2. Run:

   ```sh
   cd frontend
   npm ci
   npm run dev
   ```

3. Open <http://localhost:5173>. Enter a name, drag a decision onto a PR, confirm the pair, then use **更換** to try the second actor's actions.

The mock is scoped to one browser tab. This is a UI/domain demonstration, not evidence of the required two-person networked flow.

## Run backend migrations and tests

Requirements: Python 3.11 or later.

```sh
cd backend
python -m pip install -e ".[test]"
python -m app.links.migrate
python -m app.links.migrate --check
python -m pytest
```

From the repository root, the migration/startup containers can also be checked with:

```sh
docker compose run --build --rm migrate
docker compose up --build api
```

FastAPI then exposes its generated documentation at <http://localhost:8000/docs>. Until the product routers are added, that documentation does not contain the three product endpoints listed above.

Set `DATABASE_URL` to choose another SQLite file. The default is `backend/data/app.db`.

## Verification recorded for CP2

On Windows with Node 25 and Python 3.11 on 2026-11-29:

- `npm test`: 9 files, 54 tests passed;
- `npm run build`: production build passed; and
- `python -m pytest`: 38 tests passed.

See [`docs/cp2/EVALUATION_REPORT.md`](docs/cp2/EVALUATION_REPORT.md) for what these checks do and do not establish.

## CP2 evidence

- [Submission status](docs/cp2/SUBMISSION_STATUS.md)
- [Design rationale](docs/cp2/DESIGN_RATIONALE.md)
- [Interim evaluation report](docs/cp2/EVALUATION_REPORT.md)
- [Collaboration evidence](docs/cp2/COLLABORATION_EVIDENCE.md)
- [Walking-skeleton status](docs/cp2/WALKING_SKELETON.md)
- [Merge-day record](docs/cp2/MERGE_DAY.md)
- [Decision log](DECISIONS.md)
- [AI usage guidelines](AI_USAGE_GUIDELINES.md)
- [Product specification](docs/PRODUCT_SPEC.md)

## AI boundary

The product itself has no runtime AI feature. AI tools assisted development and documentation; those interactions are disclosed in PR descriptions and `docs/ai/`. The team remains responsible for understanding, testing and accepting repository content.

## Team

- HaKkaz
- iris2617
- u7chi
- milktea7654
