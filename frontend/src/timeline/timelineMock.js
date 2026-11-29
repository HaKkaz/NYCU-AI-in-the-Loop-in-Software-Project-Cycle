// Mock response in the GET /api/timeline shape from docs/PRODUCT_SPEC.md §10,
// so the frontend is exercised against the same contract as the real backend.
// Content is taken from this repository's own DECISIONS.md and PRs (spec §9).
// The link endpoints mock (src/api/linksMock.js) writes into `links`.
const REPO = 'HaKkaz/NYCU-AI-in-the-Loop-in-Software-Project-Cycle'
const REPO_URL = `https://github.com/${REPO}`

export const mockTimelineResponse = {
  repo: REPO,
  generated_at: '2026-11-29T10:00:00Z',
  decisions: [
    {
      id: '2026-09-21-initial-code-steward',
      date: '2026-09-21',
      title: 'Initial code steward',
      what: '林品安 (HaKkaz) is the code steward for the first rotation and reviews and approves every pull request into `main` during that period.',
      why: '林品安 created the repository and configured branch protection and the PR template, so they had the most context on how the repository is set up.',
      led_by: '林品安 (HaKkaz)',
      raw: '## 2026-09-21 — Initial code steward\n**What:** 林品安 (HaKkaz) is the code steward for the first rotation and reviews and approves every pull request into `main` during that period.\n**Why:** 林品安 created the repository and configured branch protection and the PR template, so they had the most context on how the repository is set up.\n**Led by:** 林品安 (HaKkaz)',
    },
    {
      id: '2026-11-29-backend-uses-fastapi',
      date: '2026-11-29',
      title: 'Backend uses FastAPI',
      what: 'The backend API is implemented in Python with FastAPI.',
      why: 'FastAPI validates requests and generates an OpenAPI reference at `/docs` directly from our Pydantic models.',
      led_by: '林品安 (HaKkaz)',
      raw: '## 2026-11-29 — Backend uses FastAPI\n**What:** The backend API is implemented in Python with FastAPI.\n**Why:** FastAPI validates requests and generates an OpenAPI reference at `/docs` directly from our Pydantic models.\n**Alternative rejected:** Flask, which has no built-in request validation or generated API documentation.\n**Led by:** 林品安 (HaKkaz)',
    },
    {
      id: '2026-11-29-database-uses-sqlite',
      date: '2026-11-29',
      title: 'Database uses SQLite',
      what: 'Decision–PR links and their event history are persisted in SQLite; data fetched from GitHub is not stored.',
      why: 'The persisted data is limited to a few hundred rows per repository, and SQLite runs in-process from a single file.',
      led_by: '林品安 (HaKkaz)',
      raw: '## 2026-11-29 — Database uses SQLite\n**What:** Decision–PR links and their event history are persisted in SQLite; data fetched from GitHub is not stored.\n**Why:** The persisted data is limited to a few hundred rows per repository, and SQLite runs in-process from a single file.\n**Alternative rejected:** PostgreSQL.\n**Led by:** 林品安 (HaKkaz)',
    },
  ],
  pull_requests: [
    {
      number: 6,
      title: 'update part3 of Lab03',
      body: 'Adds the proposed comparison between normal repository navigation and the dashboard.',
      author: 'milktea7654',
      state: 'merged',
      created_at: '2026-09-24T09:50:00Z',
      merged_at: '2026-09-24T09:57:48Z',
      url: `${REPO_URL}/pull/6`,
    },
    {
      number: 11,
      title: 'Complete Week 12 Track B recovery artifacts',
      body: 'Makes the project direction, evaluation plan, and collaboration evidence visible.',
      author: 'u7chi',
      state: 'open',
      created_at: '2026-11-25T09:31:11Z',
      merged_at: null,
      url: `${REPO_URL}/pull/11`,
    },
    {
      number: 14,
      title: 'chore(decision): Record code steward, FastAPI backend, and SQLite decisions',
      body: 'Records the initial code steward and the backend and database decisions in DECISIONS.md.',
      author: 'HaKkaz',
      state: 'merged',
      created_at: '2026-11-29T02:10:00Z',
      merged_at: '2026-11-29T03:05:00Z',
      url: `${REPO_URL}/pull/14`,
    },
    {
      number: 15,
      title: 'Add versioned SQLite migrations and link schema',
      body: 'Adds numbered SQL migrations under backend/migrations and the links / link_events tables.',
      author: 'iris2617',
      state: 'merged',
      created_at: '2026-11-29T03:20:00Z',
      merged_at: '2026-11-29T05:40:00Z',
      url: `${REPO_URL}/pull/15`,
    },
  ],
  links: [
    {
      id: 1,
      decision_id: '2026-11-29-database-uses-sqlite',
      pr_number: 15,
      status: 'confirmed',
      created_by: 'iris2617',
      created_at: '2026-11-29T05:45:00Z',
      updated_at: '2026-11-29T06:10:00Z',
      events: [
        { id: 1, link_id: 1, actor: 'iris2617', action: 'create', comment: null, at: '2026-11-29T05:45:00Z' },
        { id: 2, link_id: 1, actor: 'HaKkaz', action: 'confirm', comment: 'Schema matches spec §8.', at: '2026-11-29T06:10:00Z' },
      ],
    },
    {
      id: 2,
      decision_id: '2026-11-29-backend-uses-fastapi',
      pr_number: 14,
      status: 'pending',
      created_by: 'HaKkaz',
      created_at: '2026-11-29T06:20:00Z',
      updated_at: '2026-11-29T06:20:00Z',
      events: [
        { id: 3, link_id: 2, actor: 'HaKkaz', action: 'create', comment: '#14 records the decision; the API itself is not merged yet.', at: '2026-11-29T06:20:00Z' },
      ],
    },
  ],
  warnings: [],
}
