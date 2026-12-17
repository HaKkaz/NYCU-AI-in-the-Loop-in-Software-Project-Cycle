"""Read repository content from GitHub and persist collaboration events in SQLite."""

from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, HTTPException, Request, status
from pydantic import BaseModel, ConfigDict, Field

from app.links.store import (
    DuplicateLink,
    LinkNotFound,
    create_link,
    list_links,
    update_link,
)
from app.links.transitions import CommentRequired, TransitionNotAllowed
from app.timeline import repository_scope

router = APIRouter(prefix="/api")


class ActorRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    actor: str = Field(min_length=1, max_length=100)
    comment: str | None = Field(default=None, max_length=1000)


class CreateLinkRequest(ActorRequest):
    decision_id: str = Field(min_length=1)
    pr_number: int = Field(gt=0)


class UpdateLinkRequest(ActorRequest):
    action: Literal["confirm", "dispute", "respond", "withdraw"]


def _load(request: Request, repo: str, refresh: bool = False) -> dict:
    return request.app.state.repository_cache.load(repo, refresh=refresh)


@router.get("/timeline")
def timeline(request: Request, refresh: bool = False) -> dict:
    repo = repository_scope()
    data = _load(request, repo, refresh)
    links = list_links(repo=repo)
    warnings = list(data["warnings"])
    decisions = {item["id"] for item in data["decisions"]}
    pulls = {pr["number"] for pr in data["pull_requests"]}
    for link in links:
        if link["decision_id"] not in decisions or link["pr_number"] not in pulls:
            warnings.append(
                f"Link {link['id']}: decision '{link['decision_id']}' or PR #{link['pr_number']} "
                "is missing from this timeline. Check the heading and PR state."
            )
    return {
        **data,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "links": links,
        "warnings": warnings,
    }


@router.post("/links", status_code=status.HTTP_201_CREATED)
def create(request: Request, body: CreateLinkRequest) -> dict:
    repo = repository_scope()
    data = _load(request, repo)
    if not any(item["id"] == body.decision_id for item in data["decisions"]):
        raise HTTPException(404, f"Decision '{body.decision_id}' was not found. Refresh the timeline.")
    if not any(pr["number"] == body.pr_number for pr in data["pull_requests"]):
        raise HTTPException(404, f"PR #{body.pr_number} was not found. Refresh the timeline.")
    try:
        return create_link(
            body.decision_id, body.pr_number, body.actor, body.comment or None, repo=repo
        )
    except DuplicateLink as error:
        raise HTTPException(409, str(error)) from error


def _change(link_id: int, action: str, body: ActorRequest) -> dict:
    try:
        return update_link(link_id, action, body.actor, body.comment or None, repo=repository_scope())
    except LinkNotFound as error:
        raise HTTPException(404, str(error)) from error
    except TransitionNotAllowed as error:
        raise HTTPException(409, str(error)) from error
    except CommentRequired as error:
        raise HTTPException(422, str(error)) from error


@router.patch("/links/{link_id}")
def update(link_id: int, body: UpdateLinkRequest) -> dict:
    return _change(link_id, body.action, body)


@router.delete("/links/{link_id}")
def remove(link_id: int, body: ActorRequest) -> dict:
    """Withdraw a pending/disputed link as its creator, preserving its event history."""
    return _change(link_id, "withdraw", body)
