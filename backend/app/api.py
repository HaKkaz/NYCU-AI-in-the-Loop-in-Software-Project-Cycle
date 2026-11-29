"""Minimal CP2 HTTP adapter for the timeline and link collaboration flow."""

from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field

from app.links.store import (
    DuplicateLink,
    LinkNotFound,
    create_link,
    list_links,
    update_link,
)
from app.links.transitions import CommentRequired, TransitionNotAllowed
from app.timeline_data import DECISION_IDS, DECISIONS, PR_NUMBERS, PULL_REQUESTS, REPOSITORY

router = APIRouter(prefix="/api")


class RequestModel(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)


class CreateLinkRequest(RequestModel):
    decision_id: str = Field(min_length=1)
    pr_number: int = Field(gt=0)
    actor: str = Field(min_length=1, max_length=100)
    comment: str | None = Field(default=None, max_length=1000)


class UpdateLinkRequest(RequestModel):
    action: Literal["confirm", "dispute", "respond", "withdraw"]
    actor: str = Field(min_length=1, max_length=100)
    comment: str | None = Field(default=None, max_length=1000)


def optional_comment(value: str | None) -> str | None:
    return value or None


@router.get("/timeline")
def timeline() -> dict:
    return {
        "repo": REPOSITORY,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "decisions": DECISIONS,
        "pull_requests": PULL_REQUESTS,
        "links": list_links(),
        "warnings": [
            "CP2 uses a checked-in repository snapshot; live GitHub synchronization is future work."
        ],
    }


@router.post("/links", status_code=status.HTTP_201_CREATED)
def create(body: CreateLinkRequest) -> dict:
    if body.decision_id not in DECISION_IDS:
        raise HTTPException(404, f"Decision '{body.decision_id}' was not found in the CP2 snapshot.")
    if body.pr_number not in PR_NUMBERS:
        raise HTTPException(404, f"Pull request #{body.pr_number} was not found in the CP2 snapshot.")
    try:
        return create_link(
            body.decision_id,
            body.pr_number,
            body.actor,
            optional_comment(body.comment),
        )
    except DuplicateLink as error:
        raise HTTPException(409, str(error)) from error


@router.patch("/links/{link_id}")
def update(link_id: int, body: UpdateLinkRequest) -> dict:
    try:
        return update_link(
            link_id,
            body.action,
            body.actor,
            optional_comment(body.comment),
        )
    except LinkNotFound as error:
        raise HTTPException(404, str(error)) from error
    except TransitionNotAllowed as error:
        raise HTTPException(409, str(error)) from error
    except CommentRequired as error:
        raise HTTPException(422, str(error)) from error
