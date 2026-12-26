"""Design: showing uncertainty. One recorded answer on three screens, and a count of what each screen says.

    python code/8-building/ux-showing-uncertainty.py

The search runs here. The answers are recorded (code/_lib/cited_runs.py). No person looked at these screens: the
counts compare what a screen says with whether the answer is right. Standard library only.
"""
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from cite_check import cite_or_reject  # noqa: E402
from three_screens import CELLS, HELD_ROWS, LIMIT, PRACTICE_ROWS, show  # noqa: E402

ALL_ROWS = PRACTICE_ROWS + HELD_ROWS


def track_record(rows, strong):
    """(right, total) of the rows on one side of the limit."""
    side = [r for r in rows if (r["score"] >= LIMIT) == strong]
    return sum(r["right"] for r in side), len(side)


RECORD = {strong: track_record(PRACTICE_ROWS, strong) for strong in (True, False)}


def bare(row):
    return {"text": row["answer"], "note": "", "signal": "none"}


def with_source(row):
    return {"text": row["answer"], "note": f"Source: {row['title']}", "signal": "go"}


def with_confidence(row):
    strong = row["score"] >= LIMIT
    right, total = RECORD[strong]
    note = f"{'Good' if strong else 'Weak'} match. Answers like this one were right {right} of {total} times."
    return {"text": row["answer"], "note": note + ("" if strong else " Check it before you use it."),
            "signal": "go" if strong else "check"}


def count(screen, rows):
    n = Counter()
    for row in rows:
        signal = screen(row)["signal"]
        if row["right"]:
            n["right, warned" if signal == "check" else "right, not warned"] += 1
        else:
            n[{"go": "wrong, backed", "none": "wrong, silent", "check": "wrong, warned"}[signal]] += 1
    return n


def misleading(n, price):
    """A wrong answer without a warning costs `price`. A right answer with a warning costs 1."""
    return price * (n["wrong, backed"] + n["wrong, silent"]) + n["right, warned"]


# ---------- go deeper ----------

def checked_source(row):
    if cite_or_reject(row["answer"], {"doc": row["passage"]}):
        return {"text": row["answer"], "note": f"Source: {row['title']}", "signal": "go"}
    return {"text": row["answer"], "note": "We found no document that says this. Check it before you use it.", "signal": "check"}


def both(row):
    a, b = with_confidence(row), checked_source(row)
    return b if a["signal"] == "go" else a


def percent(row):
    best = max(r["score"] for r in PRACTICE_ROWS)
    return min(100, round(100 * row["score"] / best))


def brier(says, rows):
    return sum((says(r) - r["right"]) ** 2 for r in rows) / len(rows)


def main():
    print("1. THE TRACK RECORD, ON PRACTICE")
    print("   strong", RECORD[True], "  weak", RECORD[False])
    assert RECORD == {True: (6, 9), False: (2, 9)}
    print("   the same two groups on the held-out rows:", track_record(HELD_ROWS, True), track_record(HELD_ROWS, False))
    assert (track_record(HELD_ROWS, True), track_record(HELD_ROWS, False)) == ((7, 9), (1, 9))

    print("\n2. ONE ANSWER, THREE SCREENS")
    row = next(r for r in HELD_ROWS if r["id"] == "u06")
    print("  ", row["question"], "| right:", row["right"])
    for screen in (bare, with_source, with_confidence):
        show(screen(row))

    print("3. WHAT EACH SCREEN SAYS, HELD OUT")
    want = {bare: (0, 10, 0, 0, 8), with_source: (10, 0, 0, 0, 8), with_confidence: (2, 0, 8, 1, 7)}
    for screen, counts in want.items():
        n = count(screen, HELD_ROWS)
        print(f"   {screen.__name__:16}", {c: n[c] for c in CELLS}, "cost at 1, 3, 10:", [misleading(n, p) for p in (1, 3, 10)])
        assert tuple(n[c] for c in CELLS) == counts
    print("   wrong and backed by the confidence screen:",
          [(r["id"], r["answer"]) for r in HELD_ROWS if not r["right"] and with_confidence(r)["signal"] == "go"])

    print("\n4. A PERCENTAGE MADE FROM THE SCORE")
    print("  ", sorted(((percent(r), "right" if r["right"] else "WRONG", r["id"]) for r in HELD_ROWS), reverse=True))
    assert next(percent(r) for r in HELD_ROWS if r["id"] == "u04") == 100

    print("\n5. ONLY QUESTIONS THAT THE HANDBOOK ANSWERS")
    easy = [r for r in ALL_ROWS if r["id"].startswith("a")]
    print("   strong", track_record(easy, True), "  weak", track_record(easy, False))
    assert (track_record(easy, True), track_record(easy, False)) == ((13, 16), (3, 4))

    print("\n6. A SOURCE THAT CAN FAIL")
    for name, rows in (("practice", PRACTICE_ROWS), ("held out", HELD_ROWS)):
        for screen in (with_confidence, checked_source, both):
            n = count(screen, rows)
            print(f"   {name:9}{screen.__name__:16} not warned {n['wrong, backed']}  right but warned {n['right, warned']}"
                  f"  cost at 1, 3: {misleading(n, 1)}, {misleading(n, 3)}")

    print("\n7. THE BRIER SCORE, HELD OUT")
    promised = {"always 8 of 18": lambda r: 8 / 18, "percentage": lambda r: percent(r) / 100,
                "track record": lambda r: RECORD[r["score"] >= LIMIT][0] / RECORD[r["score"] >= LIMIT][1]}
    for name, says in promised.items():
        print(f"   {name:16}{brier(says, HELD_ROWS):.3f}")
    print("\nAll checks passed.")


if __name__ == "__main__":
    main()
