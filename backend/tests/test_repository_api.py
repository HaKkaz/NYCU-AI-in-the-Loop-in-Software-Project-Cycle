"""Check the live-mode HTTP contract against a real SQLite file and a fake GitHub upstream."""

from concurrent.futures import ThreadPoolExecutor
from unittest.mock import Mock

import pytest
from fastapi.testclient import TestClient

from app import timeline
from app.github.client import GitHubError
from app.links.db import connect
from app.links.migrate import MIGRATIONS_DIR, migrate
from app.links.store import get_link
from app.main import app

DECISION = "2026-12-17-live"
PAIR = {"decision_id": DECISION, "pr_number": 55, "actor": "Alex"}


def repository(repo, token):
    return {
        "repo": repo,
        "decisions": [{"id": DECISION}],
        "pull_requests": [{"number": 55}],
        "warnings": [],
    }


@pytest.fixture
def live(tmp_path, monkeypatch):
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{tmp_path}/links.db")
    monkeypatch.setenv("GITHUB_REPO", "team/project")
    monkeypatch.setenv("GITHUB_TOKEN", "fixture-only")
    monkeypatch.delenv("TIMELINE_SOURCE", raising=False)
    fetch = Mock(side_effect=repository)
    monkeypatch.setattr(timeline, "fetch_repository", fetch)
    migrate()
    with TestClient(app) as client:
        yield client, fetch


def test_live_read_create_and_cache_bypass(live, monkeypatch):
    client, fetch = live
    clock = Mock(return_value=1000)
    monkeypatch.setattr(timeline, "monotonic", clock)
    # A POST before the first GET must also validate against live data.
    created = client.post("/api/links", json=PAIR)
    assert created.status_code == 201
    assert client.post("/api/links", json=PAIR).status_code == 409
    for bad in ({"pr_number": 15}, {"decision_id": "2026-11-29-database-uses-sqlite"}):
        assert client.post("/api/links", json={**PAIR, **bad}).status_code == 404
    clock.return_value += 599
    current = client.get("/api/timeline").json()
    assert current["repo"] == "team/project" and current["links"] == [created.json()]
    fetch.assert_called_once_with("team/project", "fixture-only")
    clock.return_value += 1
    assert client.get("/api/timeline").status_code == 200
    assert fetch.call_count == 2
    fetch.side_effect = lambda *args: {**repository(*args), "decisions": []}
    reloaded = client.get("/api/timeline?refresh=1").json()
    assert reloaded["decisions"] == []
    assert len(reloaded["warnings"]) == 1 and DECISION in reloaded["warnings"][0]
    assert client.get("/api/timeline").json()["warnings"] == reloaded["warnings"]
    assert fetch.call_count == 3


def test_concurrent_polls_share_a_fetch(live):
    client, fetch = live
    with ThreadPoolExecutor(5) as pool:
        responses = list(pool.map(client.get, ["/api/timeline"] * 5))
    assert all(r.status_code == 200 for r in responses)
    assert fetch.call_count == 1


def test_repository_switch_isolates_reads_writes_and_pair_uniqueness(live, monkeypatch):
    client, _ = live
    first = client.post("/api/links", json=PAIR).json()
    path = f"/api/links/{first['id']}"
    monkeypatch.setenv("GITHUB_REPO", "other/project")
    assert client.get("/api/timeline").json()["links"] == []
    assert client.patch(path, json={"actor": "Bo", "action": "confirm"}).status_code == 404
    assert client.request("DELETE", path, json={"actor": "Alex"}).status_code == 404
    assert client.post("/api/links", json=PAIR).status_code == 201
    monkeypatch.setenv("GITHUB_REPO", "Team/Project")
    assert client.get("/api/timeline").json()["links"] == [first]
    assert client.post("/api/links", json=PAIR).status_code == 409


def test_failure_is_503_and_manual_retry_recovers(live):
    client, fetch = live
    fetch.side_effect = GitHubError("GitHub rate limit reached. Retry later.")
    response = client.get("/api/timeline")
    assert response.status_code == 503 and "rate limit" in response.json()["detail"]
    assert client.post("/api/links", json=PAIR).status_code == 503
    assert fetch.call_count == 1
    fetch.side_effect = repository
    assert client.get("/api/timeline?refresh=1").status_code == 200


def test_invalid_repository_does_not_contact_github(live, monkeypatch):
    client, fetch = live
    monkeypatch.setenv("GITHUB_REPO", "https://other.example/team/project")
    response = client.get("/api/timeline")
    assert response.status_code == 503 and "GITHUB_REPO" in response.json()["detail"]
    fetch.assert_not_called()


def test_delete_requires_creator_and_preserves_history_then_allows_relink(live):
    client, _ = live
    link = client.post("/api/links", json=PAIR).json()
    path = f"/api/links/{link['id']}"
    assert client.request("DELETE", path, json={"actor": " "}).status_code == 422
    assert client.request("DELETE", path, json={"actor": "Bo"}).status_code == 409
    removed = client.request("DELETE", path, json={"actor": " Alex ", "comment": " wrong PR "})
    assert removed.status_code == 200
    history = get_link(link["id"])
    assert history == removed.json() and history["status"] == "withdrawn"
    assert [e["action"] for e in history["events"]] == ["create", "withdraw"]
    assert history["events"][-1]["comment"] == "wrong PR"
    assert client.get("/api/timeline").json()["links"] == []
    assert client.request("DELETE", path, json={"actor": "Alex"}).status_code == 409
    assert client.request("DELETE", "/api/links/999", json={"actor": "Alex"}).status_code == 404
    assert client.post("/api/links", json=PAIR).json()["id"] != link["id"]
    assert get_link(link["id"]) == history


def test_confirmed_link_requires_dispute_before_removal(live):
    client, _ = live
    link = client.post("/api/links", json=PAIR).json()
    path = f"/api/links/{link['id']}"
    assert client.patch(path, json={"actor": "Bo", "action": "confirm"}).status_code == 200
    assert client.request("DELETE", path, json={"actor": "Alex"}).status_code == 409
    dispute = {"actor": "Bo", "action": "dispute", "comment": "Wrong number"}
    assert client.patch(path, json=dispute).status_code == 200
    assert client.request("DELETE", path, json={"actor": "Bo"}).status_code == 409
    assert client.request("DELETE", path, json={"actor": "Alex"}).status_code == 200


def test_v2_migration_keeps_old_events_in_snapshot_only(tmp_path, monkeypatch):
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{tmp_path}/old.db")
    old = tmp_path / "v2"
    old.mkdir()
    for script in sorted(MIGRATIONS_DIR.glob("*.sql"))[:2]:
        (old / script.name).write_bytes(script.read_bytes())
    assert migrate(migrations_dir=old) == 2
    with connect() as db:
        db.execute("INSERT INTO link (decision_id, pr_number, created_by) VALUES ('test', 15, 'A')")
        db.execute("INSERT INTO link_event (link_id, actor, action) VALUES (1, 'A', 'create')")
    assert migrate() == 3
    monkeypatch.setenv("TIMELINE_SOURCE", "snapshot")
    with TestClient(app) as client:
        assert client.get("/api/timeline").json()["links"][0]["events"][0]["actor"] == "A"
        assert client.patch("/api/links/1", json={"actor": "A", "action": "withdraw"}).status_code == 200
    assert len(get_link(1)["events"]) == 2
