from itertools import product
from pathlib import Path
import sqlite3
import unittest

from app.links.transitions import RULES, CommentRequired, TransitionNotAllowed, next_status

MIGRATIONS = Path(__file__).resolve().parents[1] / "migrations"
CREATOR, OTHER = "Alex", "Sam"
STATUSES = ("pending", "confirmed", "disputed", "withdrawn")
ACTIONS = ("create", "confirm", "dispute", "respond", "withdraw")
BLANK_COMMENTS = (None, "", "   ", "\n\t", "　")

# The §7 table written out per actor, independently of RULES. Every combination
# of status, action and actor that is absent from this dict must be refused.
ALLOWED = {
    ("pending", "confirm", OTHER): "confirmed",
    ("pending", "dispute", OTHER): "disputed",
    ("pending", "withdraw", CREATOR): "withdrawn",
    ("disputed", "respond", CREATOR): "pending",
    ("disputed", "withdraw", CREATOR): "withdrawn",
    ("confirmed", "dispute", OTHER): "disputed",
    ("confirmed", "dispute", CREATOR): "disputed",
}
COMMENT_REQUIRED = [key for key in ALLOWED if key[1] in ("dispute", "respond")]
COMMENT_OPTIONAL = [key for key in ALLOWED if key not in COMMENT_REQUIRED]


def move(status, action, actor, comment="See PR #5."):
    return next_status(status, action, actor=actor, created_by=CREATOR, comment=comment)


class TransitionTests(unittest.TestCase):
    def test_section_7_every_row_leads_to_its_result(self):
        for (status, action, actor), result in ALLOWED.items():
            with self.subTest(status=status, action=action, actor=actor):
                self.assertEqual(move(status, action, actor), result)

    def test_rule_1_and_3_every_other_combination_is_refused(self):
        for key in product(STATUSES, ACTIONS, (CREATOR, OTHER)):
            if key in ALLOWED:
                continue
            with self.subTest(status=key[0], action=key[1], actor=key[2]):
                with self.assertRaises(TransitionNotAllowed):
                    move(*key)

    def test_rule_1_refusals_explain_the_reason(self):
        cases = [
            ("pending", "confirm", CREATOR, "Link creator cannot confirm their own link"),
            ("pending", "withdraw", OTHER, "Only the link creator (Alex) can perform 'withdraw'"),
            ("disputed", "respond", OTHER, "Only the link creator (Alex) can perform 'respond'"),
            ("confirmed", "confirm", OTHER, "not allowed on a confirmed link. Allowed actions: dispute."),
            ("pending", "respond", CREATOR, "Allowed actions: confirm, dispute, withdraw."),
        ]
        for status, action, actor, reason in cases:
            with self.subTest(status=status, action=action, actor=actor):
                with self.assertRaises(TransitionNotAllowed) as refused:
                    move(status, action, actor)
                self.assertIn(reason, str(refused.exception))

    def test_rule_5_withdrawn_is_terminal_and_points_to_a_new_link(self):
        for action, actor in product(ACTIONS, (CREATOR, OTHER)):
            with self.subTest(action=action, actor=actor):
                with self.assertRaisesRegex(TransitionNotAllowed, "withdrawn link is final.*Create a new link"):
                    move("withdrawn", action, actor)

    def test_rule_2_required_comment_must_not_be_blank(self):
        for (status, action, actor), comment in product(COMMENT_REQUIRED, BLANK_COMMENTS):
            with self.subTest(status=status, action=action, actor=actor, comment=comment):
                with self.assertRaisesRegex(CommentRequired, f"comment is required to {action}"):
                    move(status, action, actor, comment)

    def test_optional_comment_may_be_blank(self):
        for (status, action, actor), comment in product(COMMENT_OPTIONAL, BLANK_COMMENTS):
            with self.subTest(status=status, action=action, actor=actor, comment=comment):
                self.assertEqual(move(status, action, actor, comment), ALLOWED[status, action, actor])

    def test_permission_is_checked_before_the_comment(self):
        with self.assertRaises(TransitionNotAllowed):
            move("pending", "dispute", CREATOR, comment="")
        with self.assertRaises(TransitionNotAllowed):
            move("disputed", "respond", OTHER, comment=None)

    def test_rules_use_only_statuses_and_actions_the_schema_accepts(self):
        db = sqlite3.connect(":memory:")
        self.addCleanup(db.close)
        for script in sorted(MIGRATIONS.glob("*.sql")):
            db.executescript(script.read_text(encoding="utf-8"))
        for pr_number, ((status, action), rule) in enumerate(RULES.items(), 1):
            with self.subTest(status=status, action=action):
                link_id = db.execute(
                    "INSERT INTO link (decision_id, pr_number, created_by, status) VALUES ('d', ?, ?, ?)",
                    (pr_number, CREATOR, status),
                ).lastrowid
                db.execute("UPDATE link SET status = ? WHERE id = ?", (rule.result, link_id))
                db.execute(
                    "INSERT INTO link_event (link_id, actor, action) VALUES (?, ?, ?)",
                    (link_id, CREATOR, action),
                )
