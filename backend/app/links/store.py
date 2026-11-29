"""Read and write Link rows and their LinkEvent history with hand-written SQL.

Each function opens its own connection and runs as one transaction, so a caller
never sees a link without its history. Timestamps come from the schema defaults.
"""

import sqlite3
from typing import Any

from .db import connect


class LinkNotFound(Exception):
    """No link has the requested id (HTTP 404). The message is the API `detail`."""


class DuplicateLink(Exception):
    """The decision and pull request already share a link that is not withdrawn (HTTP 409)."""


def _read(db: sqlite3.Connection, link_id: int) -> dict[str, Any]:
    link = db.execute("SELECT * FROM link WHERE id = ?", (link_id,)).fetchone()
    if link is None:
        raise LinkNotFound(f"Link {link_id} does not exist. Reload the timeline to see the current links.")
    events = db.execute("SELECT * FROM link_event WHERE link_id = ? ORDER BY at, id", (link_id,))
    return {**dict(link), "events": [dict(event) for event in events]}


def get_link(link_id: int) -> dict[str, Any]:
    """Return a link in any status, with its events from oldest to newest."""
    with connect(read_only=True) as db:
        return _read(db, link_id)


def create_link(decision_id: str, pr_number: int, actor: str, comment: str | None = None) -> dict[str, Any]:
    """Create a pending link and its `create` event together, and return the link (F4)."""
    with connect() as db:
        try:
            link_id = db.execute(
                "INSERT INTO link (decision_id, pr_number, created_by) VALUES (?, ?, ?)",
                (decision_id, pr_number, actor),
            ).lastrowid
        except sqlite3.IntegrityError as exc:
            # The partial unique index is the only authority on duplicates: checking
            # first would let two simultaneous requests both pass.
            if exc.sqlite_errorname != "SQLITE_CONSTRAINT_UNIQUE":
                raise
            raise DuplicateLink(
                f"Decision '{decision_id}' is already linked to PR #{pr_number}. "
                "Withdraw that link before creating a new one."
            ) from exc
        # Copy the creator and time from the link so both records always agree.
        db.execute(
            "INSERT INTO link_event (link_id, actor, action, comment, at) "
            "SELECT id, created_by, 'create', ?, created_at FROM link WHERE id = ?",
            (comment, link_id),
        )
        return _read(db, link_id)
