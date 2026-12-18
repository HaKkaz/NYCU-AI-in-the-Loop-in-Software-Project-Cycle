"""Read and write Link rows and their LinkEvent history with hand-written SQL.

Each function opens its own connection and runs as one transaction, so a caller
never sees a link without its history. Timestamps come from the schema defaults.
"""

import sqlite3
from typing import Any

from .db import connect
from .transitions import next_status


class LinkNotFound(Exception):
    """No link has the requested id (HTTP 404). The message is the API `detail`."""


class DuplicateLink(Exception):
    """The decision and pull request already share a link that is not withdrawn (HTTP 409)."""


def _read(db: sqlite3.Connection, link_id: int) -> dict[str, Any]:
    link = db.execute(
        "SELECT id, decision_id, pr_number, status, created_by, created_at, updated_at "
        "FROM link WHERE id = ?", (link_id,),
    ).fetchone()
    if link is None:
        raise LinkNotFound(f"Link {link_id} does not exist. Reload the timeline to see the current links.")
    events = db.execute("SELECT * FROM link_event WHERE link_id = ? ORDER BY at, id", (link_id,))
    return {**dict(link), "events": [dict(event) for event in events]}


def get_link(link_id: int) -> dict[str, Any]:
    """Return a link in any status, with its events from oldest to newest."""
    with connect(read_only=True) as db:
        return _read(db, link_id)


def list_links(*, repo: str = "snapshot") -> list[dict[str, Any]]:
    """Return active links and their histories in creation order."""
    with connect(read_only=True) as db:
        # Read the ids and all their events from the same SQLite snapshot.
        db.execute("BEGIN")
        rows = db.execute(
            "SELECT id FROM link WHERE repo = ? AND status <> 'withdrawn' ORDER BY created_at, id",
            (repo,),
        )
        return [_read(db, row["id"]) for row in rows]


def create_link(
    decision_id: str, pr_number: int, actor: str, comment: str | None = None, *, repo: str = "snapshot"
) -> dict[str, Any]:
    """Create a pending link and its `create` event together, and return the link (F4)."""
    with connect() as db:
        try:
            link_id = db.execute(
                "INSERT INTO link (repo, decision_id, pr_number, created_by) VALUES (?, ?, ?, ?)",
                (repo, decision_id, pr_number, actor),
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


def update_link(
    link_id: int,
    action: str,
    actor: str,
    comment: str | None = None,
    *,
    repo: str = "snapshot",
) -> dict[str, Any]:
    """Apply one state-machine action and append its event atomically."""
    with connect() as db:
        # Serialize the read/check/write sequence so two reviewers cannot both
        # transition the same stale state.
        db.execute("BEGIN IMMEDIATE")
        current = db.execute(
            "SELECT status, created_by FROM link WHERE id = ? AND repo = ?", (link_id, repo)
        ).fetchone()
        if current is None:
            raise LinkNotFound(
                f"Link {link_id} does not exist. Reload the timeline to see the current links."
            )

        status = next_status(
            current["status"],
            action,
            actor=actor,
            created_by=current["created_by"],
            comment=comment,
        )
        db.execute(
            "UPDATE link SET status = ?, "
            "updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?",
            (status, link_id),
        )
        db.execute(
            "INSERT INTO link_event (link_id, actor, action, comment, at) "
            "SELECT id, ?, ?, ?, updated_at FROM link WHERE id = ?",
            (actor, action, comment, link_id),
        )
        return _read(db, link_id)
