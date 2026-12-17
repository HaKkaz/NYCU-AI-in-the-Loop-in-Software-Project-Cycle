"""F1: exercise the actual HTTP requests without requiring credentials or a network."""

import httpx
import pytest

from app.github.client import GitHubError, fetch_repository

REPO = "team/board"
ROOT = f"/repos/{REPO}"
PUBLIC = {"private": False, "visibility": "public"}
NEXT = {"Link": '<https://example.org/untrusted>; rel="next"'}


@pytest.fixture
def serve(monkeypatch):
    client = httpx.Client

    def install(handler):
        def make_client(**kwargs):
            return client(transport=httpx.MockTransport(handler), **kwargs)

        monkeypatch.setattr(httpx, "Client", make_client)

    return install


def pull(number, *, state="open", merged_at=None):
    return {
        "number": number,
        "title": f"Feature {number}",
        "body": None,
        "user": {"login": "Alice"},
        "state": state,
        "created_at": "2026-01-02T08:00:00Z",
        "merged_at": merged_at,
        "html_url": f"https://github.com/{REPO}/pull/{number}",
    }


def test_default_branch_and_paginated_open_or_merged_pulls(serve):
    def handle(request):
        assert request.method == "GET"
        assert request.url.host == "api.github.com"
        assert request.headers["Authorization"] == "Bearer example"
        if request.url.path == ROOT:
            return httpx.Response(200, json=PUBLIC)
        if request.url.path == ROOT + "/contents/DECISIONS.md":
            assert not request.url.query
            assert request.headers["Accept"] == "application/vnd.github.raw+json"
            return httpx.Response(200, text="## 2026-01-01 — A\n**What:** 讀取\n**Why:** Review")
        assert request.url.path == ROOT + "/pulls"
        assert request.url.params["state"] == "all"
        assert request.url.params["per_page"] == "100"
        if request.url.params["page"] == "1":
            return httpx.Response(200, headers=NEXT, json=[pull(3), pull(2, state="closed")])
        assert request.url.params["page"] == "2"
        merged = pull(1, state="closed", merged_at="2026-01-03T12:00:00Z")
        return httpx.Response(200, json=[{**merged, "user": None, "body": "Full text"}])

    serve(handle)
    data = fetch_repository(REPO, "example")
    assert data["repo"] == REPO
    assert data["decisions"][0]["what"] == "讀取"
    assert data["warnings"] == []
    opened, merged = data["pull_requests"]
    assert opened["state"] == "open" and opened["author"] == "Alice" and opened["body"] == ""
    assert merged == {
        "number": 1, "title": "Feature 1", "body": "Full text", "state": "merged",
        "author": "ghost", "created_at": "2026-01-02T08:00:00Z",
        "merged_at": "2026-01-03T12:00:00Z", "url": f"https://github.com/{REPO}/pull/1",
    }


@pytest.mark.parametrize("status,content", [(404, b""), (200, b"\xff")])
def test_unavailable_decisions_still_returns_pulls_without_token(serve, status, content):
    def handle(request):
        assert "Authorization" not in request.headers
        if request.url.path == ROOT:
            return httpx.Response(200, json=PUBLIC)
        if request.url.path.endswith("/DECISIONS.md"):
            return httpx.Response(status, content=content)
        return httpx.Response(200, json=[pull(7)])

    serve(handle)
    data = fetch_repository(REPO)
    assert data["decisions"] == []
    assert "DECISIONS.md" in data["warnings"][0]
    assert data["pull_requests"][0]["number"] == 7


@pytest.mark.parametrize("state,pages,count", [("open", 2, 200), ("closed", 5, 0)])
def test_bounds_even_with_unending_pagination(serve, state, pages, count):
    seen = []

    def handle(request):
        if request.url.path == ROOT:
            return httpx.Response(200, json=PUBLIC)
        if request.url.path.endswith("/DECISIONS.md"):
            return httpx.Response(200, text="")
        page = int(request.url.params["page"])
        seen.append(page)
        rows = [pull(100 * page - i, state=state) for i in range(100)]
        return httpx.Response(200, headers=NEXT, json=rows)

    serve(handle)
    result = fetch_repository(REPO)
    assert len(result["pull_requests"]) == count
    assert len(seen) == pages
    assert result["warnings"]


@pytest.mark.parametrize("repo", ["org", "a/b/c", "x/..", "a/b?ref=x", "https://example.org/a/b"])
def test_rejects_invalid_repositories_before_network_access(serve, repo):
    serve(lambda req: pytest.fail("unexpected HTTP request"))
    with pytest.raises(GitHubError, match="GITHUB_REPO"):
        fetch_repository(repo)


@pytest.mark.parametrize("response, message", [
    (httpx.Response(200, json={"private": True}), "public"),
    (httpx.Response(403, headers={"X-RateLimit-Remaining": "0", "X-RateLimit-Reset": "3600"}), "01:00 UTC"),
    (httpx.Response(429), "rate limit"),
    (httpx.Response(404), "404"),
    (httpx.Response(502, text="example-token"), "502"),
    (httpx.Response(200, text="example-token"), "Invalid response"),
    (httpx.Response(301, headers={"Location": "https://example.org/unsafe"}), "301"),
])
def test_rejects_private_repos_redirects_and_upstream_errors(serve, response, message):
    def handle(request):
        assert request.url.path == ROOT
        return response

    serve(handle)
    with pytest.raises(GitHubError, match=message) as error:
        fetch_repository(REPO, "example-token")
    assert "example-token" not in str(error.value)


def test_network_failures_never_echo_credentials(serve):
    def handle(request):
        raise httpx.ReadTimeout(request.headers["Authorization"])

    serve(handle)
    with pytest.raises(GitHubError, match="Cannot reach GitHub") as error:
        fetch_repository(REPO, "example-token")
    assert "example-token" not in str(error.value)
