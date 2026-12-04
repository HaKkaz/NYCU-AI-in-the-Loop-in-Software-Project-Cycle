"""Small checked-in repository snapshot for the CP2 walking skeleton.

Live GitHub/DECISIONS.md synchronization is intentionally deferred. The API
combines this snapshot with SQLite-backed links so two browsers can exercise
the real collaboration flow now.
"""

REPOSITORY = "HaKkaz/NYCU-AI-in-the-Loop-in-Software-Project-Cycle"

DECISIONS = [
    {
        "id": "2026-11-29-backend-uses-fastapi",
        "date": "2026-11-29",
        "title": "Backend uses FastAPI",
        "what": "The backend API is implemented in Python with FastAPI.",
        "why": "FastAPI validates requests and generates an OpenAPI reference from the request models.",
        "led_by": "林品安 (HaKkaz)",
        "raw": "## 2026-11-29 — Backend uses FastAPI",
    },
    {
        "id": "2026-11-29-database-uses-sqlite",
        "date": "2026-11-29",
        "title": "Database uses SQLite",
        "what": "Decision–PR links and their event history are persisted in SQLite.",
        "why": "The prototype needs a small shared audit trail without a separate database service.",
        "led_by": "林品安 (HaKkaz)",
        "raw": "## 2026-11-29 — Database uses SQLite",
    },
    {
        "id": "2026-11-29-drop-opens-confirm-step",
        "date": "2026-11-29",
        "title": "Dropping a decision opens a confirm step",
        "what": "A drag opens a composer before the relationship is created.",
        "why": "A mistaken drop should not add an event to the shared history.",
        "led_by": "鄭武謙 (milktea7654)",
        "raw": "## 2026-11-29 — Dropping a decision opens a confirm step",
    },
]

PULL_REQUESTS = [
    {
        "number": 12,
        "title": "Add React timeline data foundation",
        "body": "Adds timeline normalization, polling and tests.",
        "author": "u7chi",
        "state": "merged",
        "created_at": "2026-11-29T10:30:00Z",
        "merged_at": "2026-11-29T14:06:54Z",
        "url": f"https://github.com/{REPOSITORY}/pull/12",
    },
    {
        "number": 15,
        "title": "Add versioned SQLite migrations and link schema",
        "body": "Adds the links and link_events tables.",
        "author": "iris2617",
        "state": "merged",
        "created_at": "2026-11-29T03:20:00Z",
        "merged_at": "2026-11-29T04:36:16Z",
        "url": f"https://github.com/{REPOSITORY}/pull/15",
    },
    {
        "number": 18,
        "title": "Create decision–PR links by drag and drop",
        "body": "Adds actor identity, drag-to-link and the confirmation composer.",
        "author": "milktea7654",
        "state": "merged",
        "created_at": "2026-11-29T11:07:49Z",
        "merged_at": "2026-11-29T14:21:31Z",
        "url": f"https://github.com/{REPOSITORY}/pull/18",
    },
    {
        "number": 22,
        "title": "Add the link store for creating and reading links",
        "body": "Adds transactional SQLite link creation and history reads.",
        "author": "HaKkaz",
        "state": "merged",
        "created_at": "2026-11-29T13:52:50Z",
        "merged_at": "2026-11-29T14:42:54Z",
        "url": f"https://github.com/{REPOSITORY}/pull/22",
    },
]

DECISION_IDS = {decision["id"] for decision in DECISIONS}
PR_NUMBERS = {pull_request["number"] for pull_request in PULL_REQUESTS}
