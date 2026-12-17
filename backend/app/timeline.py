"""Load a single public repository per server, keeping local writes out of the cache."""

import os
from threading import Lock
from time import monotonic

from app import timeline_data as demo
from app.github.client import GitHubError, fetch_repository, validate_repo


def repository_scope() -> str:
    source = os.getenv("TIMELINE_SOURCE", "github")
    if source == "snapshot":
        return "snapshot"
    if source != "github":
        raise GitHubError("Set TIMELINE_SOURCE to github or snapshot.")
    return validate_repo(os.getenv("GITHUB_REPO", demo.REPOSITORY).strip())


class RepositoryCache:
    """Share one fetch across simultaneous browser polls in this process."""

    def __init__(self):
        self._lock = Lock()
        self._repo = None
        self._expires = 0
        self._data = None
        self._error = None

    def load(self, repo: str, *, refresh: bool = False) -> dict:
        if repo == "snapshot":
            return {
                "repo": demo.REPOSITORY,
                "decisions": demo.DECISIONS,
                "pull_requests": demo.PULL_REQUESTS,
                "warnings": ["Offline demo. Set TIMELINE_SOURCE=github to load live data."],
            }
        with self._lock:
            if not refresh and repo == self._repo and monotonic() < self._expires:
                if self._error:
                    raise GitHubError(self._error)
                return self._data
            try:
                data = fetch_repository(repo, os.getenv("GITHUB_TOKEN") or None)
            except GitHubError as exc:
                # A five-second poll from each browser should not amplify a rate limit.
                self._repo, self._error, self._expires = repo, str(exc), monotonic() + 30
                raise
            self._repo, self._data, self._error = repo, data, None
            self._expires = monotonic() + 600
            return data
