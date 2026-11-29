"""Link state machine (§7): which action is allowed, who may take it, and where it leads.

This module is pure. It reads no database and performs no writes, so the store
can call it inside the transaction that updates the Link and inserts its LinkEvent.
"""

from enum import Enum
from typing import Literal, NamedTuple

Status = Literal["pending", "confirmed", "disputed", "withdrawn"]
Action = Literal["confirm", "dispute", "respond", "withdraw"]


class TransitionError(Exception):
    """A requested action was refused. The message is the API `detail` (§10)."""


class TransitionNotAllowed(TransitionError):
    """The status, action and actor match no row of the §7 table (HTTP 409)."""


class CommentRequired(TransitionError):
    """The action needs a comment and none was given (HTTP 422)."""


class Who(Enum):
    ANYONE = "anyone"
    CREATOR = "the link creator"
    NOT_CREATOR = "anyone except the link creator"


class Rule(NamedTuple):
    who: Who
    result: Status
    comment_required: bool = False


# One entry per row of the §7 table. Creating a link is the store's insert, which
# starts at the schema's default status, so `create` is not a transition here.
RULES: dict[tuple[Status, Action], Rule] = {
    ("pending", "confirm"): Rule(Who.NOT_CREATOR, "confirmed"),
    ("pending", "dispute"): Rule(Who.NOT_CREATOR, "disputed", comment_required=True),
    ("pending", "withdraw"): Rule(Who.CREATOR, "withdrawn"),
    ("disputed", "respond"): Rule(Who.CREATOR, "pending", comment_required=True),
    ("disputed", "withdraw"): Rule(Who.CREATOR, "withdrawn"),
    ("confirmed", "dispute"): Rule(Who.ANYONE, "disputed", comment_required=True),
}


def next_status(
    status: str,
    action: str,
    *,
    actor: str,
    created_by: str,
    comment: str | None = None,
) -> Status:
    """Return the status that `action` by `actor` moves a link to, or raise TransitionError.

    Permission is checked before the comment: a request that could never succeed
    reports why, even when its comment is also missing. Names are compared exactly.
    """
    rule = RULES.get((status, action))
    if rule is None:
        allowed = [known_action for known_status, known_action in RULES if known_status == status]
        if not allowed:
            raise TransitionNotAllowed(
                f"A {status} link is final and accepts no actions. "
                "Create a new link between the decision and the pull request instead."
            )
        raise TransitionNotAllowed(
            f"Action '{action}' is not allowed on a {status} link. Allowed actions: {', '.join(allowed)}."
        )

    is_creator = actor == created_by
    if rule.who is Who.NOT_CREATOR and is_creator:
        raise TransitionNotAllowed(
            f"Link creator cannot {action} their own link. Only another teammate can {action} it."
        )
    if rule.who is Who.CREATOR and not is_creator:
        raise TransitionNotAllowed(
            f"Only the link creator ({created_by}) can perform '{action}' on a {status} link."
        )

    if rule.comment_required and not (comment and comment.strip()):
        raise CommentRequired(f"A comment is required to {action}. Add a comment that is not blank.")
    return rule.result
