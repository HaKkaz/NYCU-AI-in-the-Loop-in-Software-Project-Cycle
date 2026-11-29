from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
import os
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory
from threading import Barrier
import unittest
from unittest.mock import patch

from app.links.db import connect
from app.links.migrate import migrate
from app.links.store import DuplicateLink, LinkNotFound, create_link, get_link

DECISION = "2026-09-21-initial-code-steward"


class LinkStoreTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        url = f"sqlite:///{Path(temp.name) / 'data' / 'app.db'}"
        self.enterContext(patch.dict(os.environ, DATABASE_URL=url))
        migrate()

    def sql(self, statement, *params):
        with connect() as db:
            return [tuple(row) for row in db.execute(statement, params)]

    def counts(self):
        return self.sql("SELECT (SELECT COUNT(*) FROM link), (SELECT COUNT(*) FROM link_event)")[0]

    def test_f4_new_link_is_pending_and_starts_its_history(self):
        link = create_link(DECISION, 3, "Alex", "Implements the decision.")
        at = link["created_at"]
        self.assertEqual(datetime.fromisoformat(at.replace("Z", "+00:00")).utcoffset(), timedelta(0))
        self.assertEqual(
            link,
            {
                "id": 1,
                "decision_id": DECISION,
                "pr_number": 3,
                "status": "pending",
                "created_by": "Alex",
                "created_at": at,
                "updated_at": at,
                "events": [
                    {
                        "id": 1,
                        "link_id": 1,
                        "actor": "Alex",
                        "action": "create",
                        "comment": "Implements the decision.",
                        "at": at,
                    }
                ],
            },
        )
        self.assertEqual(get_link(1), link)

    def test_comment_is_optional_when_creating(self):
        self.assertIsNone(create_link(DECISION, 3, "Alex")["events"][0]["comment"])

    def test_f4_pair_with_an_active_link_cannot_be_linked_again(self):
        link_id = create_link(DECISION, 3, "Alex")["id"]
        for status in ("pending", "confirmed", "disputed"):
            with self.subTest(status=status):
                self.sql("UPDATE link SET status = ? WHERE id = ?", status, link_id)
                with self.assertRaisesRegex(DuplicateLink, f"'{DECISION}' is already linked to PR #3"):
                    create_link(DECISION, 3, "Sam")
        self.assertEqual(self.counts(), (1, 1))

    def test_other_decisions_and_pull_requests_are_separate_pairs(self):
        create_link(DECISION, 3, "Alex")
        create_link(DECISION, 4, "Alex")
        create_link("2026-11-29-backend-uses-fastapi", 3, "Alex")
        self.assertEqual(self.counts(), (3, 3))

    def test_rule_5_withdrawn_pair_can_be_linked_again_and_keeps_its_history(self):
        first = create_link(DECISION, 3, "Alex")
        self.sql("UPDATE link SET status = 'withdrawn' WHERE id = ?", first["id"])
        second = create_link(DECISION, 3, "Sam")
        self.assertEqual((second["status"], second["created_by"]), ("pending", "Sam"))
        self.assertNotEqual(second["id"], first["id"])
        withdrawn = get_link(first["id"])
        self.assertEqual((withdrawn["status"], withdrawn["events"]), ("withdrawn", first["events"]))

    def test_f9_history_is_ordered_by_time_then_insertion(self):
        link_id = create_link(DECISION, 3, "Alex")["id"]
        self.sql("UPDATE link_event SET at = '2026-11-29T10:00:00.000Z'")
        later = [("respond", "2026-11-29T12:00:00.000Z"), ("dispute", "2026-11-29T11:00:00.000Z")]
        for action, at in [*later, ("confirm", "2026-11-29T12:00:00.000Z")]:
            self.sql(
                "INSERT INTO link_event (link_id, actor, action, comment, at) VALUES (?, 'Sam', ?, 'x', ?)",
                link_id, action, at,
            )
        actions = [event["action"] for event in get_link(link_id)["events"]]
        self.assertEqual(actions, ["create", "dispute", "respond", "confirm"])

    def test_missing_link_is_reported(self):
        with self.assertRaisesRegex(LinkNotFound, "Link 99 does not exist"):
            get_link(99)

    def test_link_is_not_saved_when_its_creation_event_cannot_be_written(self):
        self.sql("CREATE TRIGGER refuse_event BEFORE INSERT ON link_event BEGIN SELECT RAISE(ABORT, 'refused'); END")
        with self.assertRaisesRegex(sqlite3.IntegrityError, "refused"):
            create_link(DECISION, 3, "Alex")
        self.assertEqual(self.counts(), (0, 0))

    def test_only_a_duplicate_pair_is_reported_as_duplicate(self):
        with self.assertRaises(sqlite3.IntegrityError) as refused:
            create_link(DECISION, 0, "Alex")
        self.assertNotIsInstance(refused.exception, DuplicateLink)
        self.assertEqual(self.counts(), (0, 0))

    def test_simultaneous_creates_leave_one_link(self):
        barrier = Barrier(4)

        def create(actor):
            barrier.wait()
            try:
                return create_link(DECISION, 3, actor)["created_by"]
            except DuplicateLink:
                return None

        with ThreadPoolExecutor(4) as pool:
            winners = [actor for actor in pool.map(create, ["Alex", "Sam", "Kim", "Lee"]) if actor]
        self.assertEqual(len(winners), 1)
        self.assertEqual(self.sql("SELECT created_by FROM link"), [(winners[0],)])
        self.assertEqual(self.sql("SELECT actor, action FROM link_event"), [(winners[0], "create")])
