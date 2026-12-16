# Project Trace

Group 13 final project for CSIC30216, Fall 2026.

Project Trace puts decisions recorded in `DECISIONS.md` and GitHub pull requests on one timeline. A team member can inspect the context behind a change and associate a decision with the PR that implements it.

## CP2 status

The repository currently contains:

- a React board with pull requests and decisions in two columns, a content panel, identity input, a link composer that opens when a line is drawn between a decision and a pull request, a link status area and five-second polling;
- FastAPI routes for the timeline and create/update link operations;
- versioned SQLite migrations and link-event history constraints;
- a tested Python link state machine and transactional link store;
- a checked-in repository snapshot for the minimum CP2 demo; and
- automated frontend and backend tests.

The CP2 integration branch exposes `GET /api/timeline`, `POST /api/links` and `PATCH /api/links/{id}`. Two browser sessions can therefore create and review the same SQLite-backed link. The timeline records are a checked-in snapshot rather than a live GitHub import; this deliberate minimum-prototype boundary is recorded in [`docs/cp2/SUBMISSION_STATUS.md`](docs/cp2/SUBMISSION_STATUS.md) and [`docs/cp2/EVALUATION_REPORT.md`](docs/cp2/EVALUATION_REPORT.md).

## Run the minimum shared prototype

Requirements: Python 3.11 or later and Node.js 20.19 or later.

1. Start the API from one terminal:

   ```sh
   cd backend
   python -m pip install -e ".[test]"
   python -m app.links.migrate
   python -m uvicorn app.main:app --reload
   ```

2. Start the frontend from another terminal. The real API is the default; remove an old `.env.local` that sets `VITE_USE_MOCK_API=true` or change it to `false`.

   ```sh
   cd frontend
   npm ci
   npm run dev
   ```

3. Open <http://localhost:5173> in a regular and a private browser window. In the first window enter one name, pull a line from the dot on a decision card to a PR card, and press Enter in the box that opens. In the second enter another name, select the same record and confirm or dispute the pending link. Both sessions read and write the same SQLite file.

The optional browser-local mock remains available for isolated frontend work by setting `VITE_USE_MOCK_API=true`, but it is not the CP2 shared prototype.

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

FastAPI exposes its generated API reference at <http://localhost:8000/docs>.

Set `DATABASE_URL` to choose another SQLite file. The default is `backend/data/app.db`.

## Verification recorded for CP2

On Windows with Node 25 and Python 3.11 on 2026-11-29:

- `npm test`: 9 files, 54 tests passed;
- `npm run build`: production build passed; and
- `python -m pytest`: 40 tests and 107 parameterized subtests passed, including a two-actor HTTP integration flow.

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

The product itself has no runtime AI feature. The product direction, role split and recorded design choices came from team discussion; AI tools assisted with implementation, tests and documentation. That assistance is disclosed in PR descriptions and `docs/ai/`, and the named human authors and code stewards remain responsible for understanding, testing and accepting the work.

## Team

- HaKkaz
- iris2617
- u7chi
- milktea7654
