# Project Trace

Group 13 final project for CSIC30216, Fall 2026.

Project Trace puts decisions recorded in `DECISIONS.md` and GitHub pull requests on one timeline. A team member can inspect the context behind a change and associate a decision with the PR that implements it.

## Use your repository

The backend reads one public GitHub repository per deployment. By default it loads this team's live decisions and PRs. To use another repository, set `GITHUB_REPO` to `owner/name` **in the API terminal** before starting the server. For example, use `$env:GITHUB_REPO = "owner/name"` in PowerShell or `export GITHUB_REPO=owner/name` in Bash. Restart the API and reload the page after changing it.

Add a UTF-8 file named `DECISIONS.md` at the root of the default branch in the target repository. Use one section per decision, for example

```markdown
## 2026-12-17 — Store links in SQLite
**What:** Keep a decision’s PR references and their history in one file.
**Why:** Both collaborators need to see the same review state after a restart.
**Led by:** Alex
```

Open and merged PRs appear automatically. A missing file leaves the PRs visible with a warning. If a heading's date or title changes, the old link can lose its match. The API reports this in `warnings`. Keep headings stable.

- **Refresh** — the page polls SQLite every five seconds. GitHub results are cached for ten minutes per API process. Select **重新載入** to fetch GitHub immediately. After an upstream error, normal polls wait 30 seconds before retrying GitHub. Each fetch reads up to five pages of PRs and returns at most 200 eligible ones.
- **Credentials** — public access works without a token. For a higher rate limit, optionally set `GITHUB_TOKEN` in the backend environment. Use read-only access. Never put it in a `VITE_` variable or a tracked file. The tool only reads GitHub. Private repositories are unsupported.
- **Offline demo** — set `TIMELINE_SOURCE=snapshot` on the backend and restart to use the CP2 data. Set it back to `github` for live data. Version 3 of the schema preserves pre-upgrade links and events in the snapshot. Live links are separate for each repository, even when PR numbers and decision IDs match.
- **Remove a link** — its creator opens the decision or PR, chooses **撤回**, then **確定撤回**. A confirmed link requires **提出疑問** with a reason first. The active line disappears for both people. Its event history stays in SQLite and the pair can be linked again. Names are self-reported, so use this prototype with trusted teammates.

## Run the shared prototype

Use Python 3.11+ and Node.js 20.19+ or 22.12+. Run the migration again when upgrading from CP2.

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

   You can also select a decision or PR, choose **搜尋並連結PR** or **搜尋並連結決策** in its details, and search the opposite kind of record independently of the board filter. Enter `#15`, for example, to find PR 15 by its exact number. Select the target and confirm the pair in the same composer. The picker supports Tab and Enter, excludes already linked pairs, and Esc returns to the previous step.

For isolated UI work without a server, `VITE_USE_MOCK_API=true` uses a tab-local mock. Keep that flag off to share links, including in the offline demo.

## Run backend migrations and tests

Requirements: Python 3.11 or later.

```sh
cd backend
python -m pip install -e ".[test]"
python -m app.links.migrate
python -m app.links.migrate --check
python -m pytest
```

To run the API in Docker, set the same variables in the shell or an untracked root `.env` file. Compose passes the optional token only to the API. Start the frontend separately as above.

```sh
docker compose run --build --rm migrate
docker compose up --build api
```

FastAPI exposes its generated API reference at <http://localhost:8000/docs>.

Set `DATABASE_URL` to choose another SQLite file. The default is `backend/data/app.db`.

## Check the current version

From `frontend/`, run `npm test` and `npm run build`. The backend test suite above uses mock GitHub responses and temporary SQLite files. To verify live access, open <http://localhost:8000/api/timeline> and check `repo`, `decisions`, `pull_requests` and `warnings` against the selected repository. Confirm a new link appears in another browser session and check that only its creator can withdraw it.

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
