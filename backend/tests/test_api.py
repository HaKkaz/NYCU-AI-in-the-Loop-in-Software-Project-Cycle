import os
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.links.migrate import migrate
from app.main import app

DECISION = "2026-11-29-database-uses-sqlite"
PR_NUMBER = 15


class TestApi:
    def setup_method(self):
        self.temp = TemporaryDirectory()
        database_url = f"sqlite:///{Path(self.temp.name) / 'data' / 'app.db'}"
        self.environment = patch.dict(os.environ, {"DATABASE_URL": database_url, "TIMELINE_SOURCE": "snapshot"})
        self.environment.start()
        migrate()
        self.client = TestClient(app)
        self.client.__enter__()

    def teardown_method(self):
        self.client.__exit__(None, None, None)
        self.environment.stop()
        self.temp.cleanup()

    def test_two_actor_create_and_confirm_flow_is_visible_in_timeline(self):
        empty = self.client.get("/api/timeline")
        assert empty.status_code == 200
        assert empty.json()["links"] == []

        created = self.client.post(
            "/api/links",
            json={
                "decision_id": DECISION,
                "pr_number": PR_NUMBER,
                "actor": " Alice ",
                "comment": " Implements the decision. ",
            },
        )
        assert created.status_code == 201
        link = created.json()
        assert link["status"] == "pending"
        assert link["created_by"] == "Alice"
        assert link["events"][0]["comment"] == "Implements the decision."

        confirmed = self.client.patch(
            f"/api/links/{link['id']}",
            json={"action": "confirm", "actor": "Bob", "comment": None},
        )
        assert confirmed.status_code == 200
        assert confirmed.json()["status"] == "confirmed"
        assert [event["action"] for event in confirmed.json()["events"]] == [
            "create",
            "confirm",
        ]

        timeline = self.client.get("/api/timeline").json()
        assert timeline["links"][0]["status"] == "confirmed"
        assert timeline["links"][0]["events"][1]["actor"] == "Bob"

    def test_api_surfaces_contract_errors(self):
        missing_decision = self.client.post(
            "/api/links",
            json={"decision_id": "missing", "pr_number": PR_NUMBER, "actor": "Alice"},
        )
        assert missing_decision.status_code == 404

        created = self.client.post(
            "/api/links",
            json={"decision_id": DECISION, "pr_number": PR_NUMBER, "actor": "Alice"},
        ).json()

        own_confirm = self.client.patch(
            f"/api/links/{created['id']}",
            json={"action": "confirm", "actor": "Alice"},
        )
        assert own_confirm.status_code == 409

        blank_dispute = self.client.patch(
            f"/api/links/{created['id']}",
            json={"action": "dispute", "actor": "Bob", "comment": "   "},
        )
        assert blank_dispute.status_code == 422
