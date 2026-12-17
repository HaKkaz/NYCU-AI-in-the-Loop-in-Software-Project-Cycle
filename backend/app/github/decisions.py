"""Read decision records from the repository's DECISIONS.md (spec §9)."""

from datetime import date
import re

HEADING = re.compile(r"^ {0,3}##\s+(\S+)\s+[—–-]\s+(.+)$")
FIELD = re.compile(r"^ {0,3}\*\*([^:*]+):\*\*")
FENCE = re.compile(r"^ {0,3}(`{3,}|~{3,})")
# ASCII letters/digits, Han, kana and Hangul.
SEPARATOR = re.compile(
    r"[^a-z0-9\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\U00020000-\U0002ebef"
    r"\u3041-\u3096\u30a1-\u30fa\u30fc\uac00-\ud7a3\u1100-\u11ff\u3131-\u318e]+"
)


def _sections(lines: list[str]):
    """Yield each level-two section and its field boundaries, ignoring fenced examples."""
    start = None
    fields = []
    fence = ""
    for i, line in enumerate(lines):
        if match := FENCE.match(line):
            marker = match[1]
            if not fence:
                fence = marker
            elif marker.startswith(fence) and not line[match.end():].strip():
                fence = ""
        elif not fence and re.match(r"^ {0,3}##(?:\s|$)", line):
            if start is not None:
                yield start, i, fields
            start, fields = i, []
        elif not fence and start is not None and (match := FIELD.match(line)):
            fields.append((i, match))
    if start is not None:
        yield start, len(lines), fields


def parse_decisions(text: str) -> tuple[list[dict], list[str]]:
    """Return decisions in source order, with nonfatal diagnostics by line number."""
    lines = text.removeprefix("\ufeff").splitlines(keepends=True)
    decisions, warnings = [], []
    used = set()
    counts = {}
    for start, end, fields in _sections(lines):
        heading = HEADING.match(lines[start].rstrip())
        if not heading:
            continue
        stamp, title = heading.groups()
        location = f"DECISIONS.md line {start + 1}"
        try:
            if date.fromisoformat(stamp).isoformat() != stamp:
                raise ValueError
        except ValueError:
            warnings.append(f"{location}: invalid date '{stamp}'")
            continue

        values = {}
        for index, (row, label) in enumerate(fields):
            stop = fields[index + 1][0] if index + 1 < len(fields) else end
            values[label[1]] = "".join(lines[row:stop])[label.end():].strip()
        missing = [name for name in ("What", "Why") if not values.get(name)]
        if missing:
            warnings.append(f"{location}: missing {' and '.join(missing)}")

        slug = SEPARATOR.sub("-", title.lower()).strip("-")
        base = f"{stamp}-{slug}"
        key = base
        while key in used:
            counts[base] = counts.get(base, 1) + 1
            key = f"{base}-{counts[base]}"
        used.add(key)
        decisions.append({
            "id": key,
            "date": stamp,
            "title": title,
            "what": values.get("What", ""),
            "why": values.get("Why", ""),
            "led_by": values.get("Led by") or None,
            "raw": "".join(lines[start:end]).rstrip("\r\n"),
        })
    return decisions, warnings
