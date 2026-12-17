"""DECISIONS.md examples for F1 and §9."""

from pathlib import Path

from app.github.decisions import parse_decisions


def test_project_log_matches_existing_link_keys_and_original_text():
    log = Path(__file__).resolve().parents[2] / "DECISIONS.md"
    records, warnings = parse_decisions(log.read_text(encoding="utf-8"))
    assert not warnings
    sqlite = next(r for r in records if r["id"] == "2026-11-29-database-uses-sqlite")
    assert sqlite["title"] == "Database uses SQLite"
    assert sqlite["led_by"] == "林品安 (HaKkaz)"
    assert "**Code steward:**" in sqlite["raw"]
    assert "**Alternative rejected:**" not in sqlite["why"]


def test_multiline_fields_unknown_labels_and_raw_markdown():
    entry = (
        "## 2026-12-17 – 連結 / PR: カタカナ・ひらがな + 한글!\r\n"
        "**What:** First line\r\nnext line\r\n"
        "**Why:**\r\nA reason\r\n\r\nAnother reason\r\n"
        "**Alternative rejected:** ignored\r\n"
        "**Led by:** Team\r\n#13"
    )
    records, warnings = parse_decisions("# Log\r\n" + entry + "\r\n\r\n## Notes\r\nOther")
    assert not warnings
    assert records == [{
        "id": "2026-12-17-連結-pr-カタカナ-ひらがな-한글",
        "date": "2026-12-17",
        "title": "連結 / PR: カタカナ・ひらがな + 한글!",
        "what": "First line\r\nnext line",
        "why": "A reason\r\n\r\nAnother reason",
        "led_by": "Team\r\n#13",
        "raw": entry,
    }]


def test_invalid_dates_skipped_missing_fields_kept_and_next_entry_parsed():
    records, warnings = parse_decisions(
        "## 2026-02-29 - Impossible\n"
        "## 20261129 - Bad format\n"
        "## 2026-12-17 - Partial\n**Why:** Reason\n"
        "## 2026-12-18 - Empty\n"
        "## 2026-12-19 — Complete\n**What:** X\n**Why:** Y"
    )
    assert [r["title"] for r in records] == ["Partial", "Empty", "Complete"]
    assert records[0]["led_by"] is None
    assert records[0]["what"] == records[1]["what"] == records[1]["why"] == ""
    assert warnings == [
        "DECISIONS.md line 1: invalid date '2026-02-29'",
        "DECISIONS.md line 2: invalid date '20261129'",
        "DECISIONS.md line 3: missing What",
        "DECISIONS.md line 5: missing What and Why",
    ]


def test_duplicate_slugs_do_not_collide_with_numbered_titles():
    records, _ = parse_decisions("\n".join(
        f"## 2026-12-17 - {title}" for title in ("A1", "A1", "a1!", "A1-2", "a1")
    ))
    assert [r["id"] for r in records] == [
        f"2026-12-17-{slug}" for slug in ("a1", "a1-2", "a1-3", "a1-2-2", "a1-4")
    ]


def test_fenced_examples_neither_create_entries_nor_overwrite_fields():
    sample = "```md\n## 2026-12-15 - Example\n**Why:** Example only\n```"
    assert parse_decisions(sample) == ([], [])
    records, warnings = parse_decisions(
        f"## 2026-12-16 - Actual\n**What:** See below\n{sample}\n**Why:** Real"
    )
    assert not warnings
    assert len(records) == 1
    assert records[0]["what"] == f"See below\n{sample}"
    assert records[0]["why"] == "Real"
