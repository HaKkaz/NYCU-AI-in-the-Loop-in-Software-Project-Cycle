"""F1: read one public repository through the GitHub REST API."""

from datetime import datetime, timezone
import re

import httpx

from .decisions import parse_decisions

MAX_PRS = 200
MAX_PAGES = 5  # Bound work even if most PRs were closed without merging.


class GitHubError(Exception):
    """A safe explanation for the API's 503 detail. Never expose upstream bodies."""


def validate_repo(repo: str) -> str:
    valid = re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9-]{0,38}/[A-Za-z0-9_.-]{1,100}", repo)
    if not valid or repo.endswith(("/.", "/..")):
        raise GitHubError("Set GITHUB_REPO to a public GitHub repository in owner/name format.")
    return repo


def _get(client: httpx.Client, path: str, *, optional: bool = False, **kwargs) -> httpx.Response:
    response = client.get(path, **kwargs)
    status = response.status_code
    if status == 200 or (status == 404 and optional):
        return response
    limited = status == 403 and (
        response.headers.get("X-RateLimit-Remaining") == "0"
        or "Retry-After" in response.headers
        or "rate limit" in response.text.lower()
    )
    if status == 429 or limited:
        try:
            reset = datetime.fromtimestamp(int(response.headers["X-RateLimit-Reset"]), timezone.utc)
        except (KeyError, ValueError, OSError, OverflowError):
            raise GitHubError("GitHub rate limit reached. Retry later.") from None
        raise GitHubError(f"GitHub rate limit reached. Retry at {reset:%H:%M UTC}.")
    raise GitHubError(f"GitHub returned HTTP {status}. Check GITHUB_REPO and GITHUB_TOKEN or retry later.")


def _decisions(client: httpx.Client, path: str) -> tuple[list[dict], list[str]]:
    # The Contents API uses the default branch when ref is omitted.
    response = _get(client, path, optional=True, headers={"Accept": "application/vnd.github.raw+json"})
    if response.status_code == 404:
        return [], ["DECISIONS.md was not found at the root of the default branch."]
    try:
        text = response.content.decode("utf-8-sig")
    except UnicodeDecodeError:
        return [], ["Cannot read DECISIONS.md. Save it as UTF-8 and refresh."]
    return parse_decisions(text)


def _pull_requests(client: httpx.Client, path: str, warnings: list[str]) -> list[dict]:
    pulls = {}
    for page in range(1, MAX_PAGES + 1):
        # Use only the presence of rel="next", never forward credentials to a Link URL.
        response = _get(client, path, params={"state": "all", "per_page": 100, "page": page})
        rows = response.json()
        if not isinstance(rows, list):
            raise GitHubError("GitHub returned an invalid pull request list. Retry later.")
        for index, pr in enumerate(rows):
            if pr["state"] != "open" and not pr["merged_at"]:
                continue
            number = pr["number"]
            pulls[number] = {
                "number": number,
                "title": pr["title"],
                "body": pr["body"] or "",
                "author": (pr["user"] or {}).get("login") or "ghost",
                "state": "merged" if pr["merged_at"] else "open",
                "created_at": pr["created_at"],
                "merged_at": pr["merged_at"],
                "url": pr["html_url"],
            }
            if len(pulls) == MAX_PRS:
                if index + 1 < len(rows) or "next" in response.links:
                    warnings.append(f"Showing only the first {MAX_PRS} open or merged pull requests.")
                return list(pulls.values())
        if "next" not in response.links:
            break
    else:
        warnings.append(f"Stopped at {MAX_PAGES} GitHub pages. Older pull requests may be missing.")
    return list(pulls.values())


def fetch_repository(repo: str, token: str | None = None) -> dict:
    """Load GitHub data only. The caller caches this independently of SQLite links."""
    path = f"/repos/{validate_repo(repo)}"
    headers = {"Accept": "application/vnd.github+json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    try:
        with httpx.Client(base_url="https://api.github.com", headers=headers, timeout=10) as client:
            metadata = _get(client, path).json()
            if metadata["private"] is not False or metadata.get("visibility", "public") != "public":
                raise GitHubError("Only public GitHub repositories are supported. Check GITHUB_REPO.")
            decisions, warnings = _decisions(client, f"{path}/contents/DECISIONS.md")
            pulls = _pull_requests(client, f"{path}/pulls", warnings)
    except (httpx.RequestError, ImportError):
        raise GitHubError("Cannot reach GitHub. Check the server network and proxy settings, then retry.") from None
    except (ValueError, KeyError, TypeError, AttributeError):
        raise GitHubError("Invalid response from GitHub. Check GitHub availability and retry.") from None
    return {"repo": repo, "decisions": decisions, "pull_requests": pulls, "warnings": warnings}
