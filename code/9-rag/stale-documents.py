"""Stale documents: a status for every page, a ranking that knows about age, and a job that clears up.

Run:  python stale-documents.py                                       the whole lesson, with its numbers checked
      python stale-documents.py "How do I restart a BX-200?" 365      one search, with a half-life in days

Needs only the Python standard library and code/_lib/ of this repository. No model runs. "Today" is 1 June 2026.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and the rest in Go deeper:
  1. status: replaced, expired, review due or current
  2. rank: the points for words, times a freshness that halves every half-life
  3. two tools on 30 questions: weigh pages down by age, or leave out what is dead
  4. the expiry job, with a brake
  5. shorter half-lives
  6. a typo fixed in an outdated page
  7. a floor under the freshness, and the version of a day in the past
"""
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from freshness import (RECORDS, TODAY, as_of, days_between, freshness, ids, plan_expiry, points, rank, run_expiry,
                       status)
from handbook import QUESTIONS, scoreboard

ONCALL = "On which day does the on-call week start?"
BUTTON = "How long do I hold the service button on a BX-200?"
REFUND = "How large a refund can a support agent approve?"


def section(title):
    print(f"\n--- {title}")


def still_holds(record):
    return status(record) not in ("replaced", "expired")


def right_first(way):
    return {q["id"] for q in QUESTIONS if set(way(q["text"])[:1]) & set(q["answers"])}


def gentle(age, half_life, floor):
    return floor + (1 - floor) * freshness(age, half_life)


def rank_gently(question, half_life, floor):
    rows = [(d, p * gentle(days_between(RECORDS[d]["updated"], TODAY), half_life, floor))
            for d, p in points(question).items() if status(RECORDS[d]) != "replaced"]
    return sorted(rows, key=lambda row: (-row[1], row[0]))


def main():
    section("1. what state are the pages in?")
    states = Counter(status(r) for r in RECORDS.values())
    print("  ", dict(states))
    assert states == {"current": 20, "review due": 3, "replaced": 2, "expired": 1}
    assert status(RECORDS["restart-bx200"]) == "current"

    section("2. words, then words times freshness")
    for half_life in (None, 365):
        print("  ", half_life, [(d, round(p, 2)) for d, p in rank(ONCALL, half_life)[:2]])
    assert [(d, round(p, 2)) for d, p in rank(ONCALL)[:2]] == [("on-call-2025", 3.75), ("on-call", 3.46)]
    assert [(d, round(p, 2)) for d, p in rank(ONCALL, 365)[:2]] == [("on-call", 3.20), ("on-call-2025", 1.44)]

    section("3. two tools, 30 questions")
    words = right_first(lambda q: ids(rank(q)))
    aged = right_first(lambda q: ids(rank(q, 365)))
    alive = right_first(lambda q: ids(rank(q, keep=still_holds)))
    print(f"   words {len(words)}, half-life 365 {len(aged)}, leave out dead pages {len(alive)}")
    assert (len(words), len(aged), len(alive)) == (18, 20, 20)
    assert words - aged == {"q18", "q28"} and aged - words == {"q04", "q14", "q26", "q30"}
    assert words - alive == set() and alive - words == {"q26", "q30"}

    section("4. the expiry job")
    live, plan = run_expiry(RECORDS)
    print("  ", plan)
    assert plan == {"remove": ["refund-policy-2024", "on-call-2025", "courier-strike"],
                    "ask the team": ["battery-swap", "parcel-size", "courier-accounts"]}
    assert len(live) == 23 and run_expiry(live)[1]["remove"] == []
    bad = {d: {**r, "expires": "1970-01-01"} for d, r in RECORDS.items()}
    assert Counter(status(r) for r in bad.values()) == {"expired": 24, "replaced": 2}
    try:
        run_expiry(bad)
        raise AssertionError("the brake did not work")
    except RuntimeError as error:
        print("   stopped:", error)
    assert len(plan_expiry(RECORDS, "2027-01-02")["ask the team"]) == 14

    section("5. shorter half-lives")
    curve = {h: (scoreboard(lambda q: ids(rank(q, h)))["all"][0], ids(rank(BUTTON, h))[0]) for h in (None, 1095, 365, 180, 90, 30)}
    print("  ", curve)
    assert [c[0] for c in curve.values()] == [18, 21, 20, 18, 14, 8]
    assert [c[1] for c in curve.values()] == ["restart-bx200", "restart-bx200", "restart-bx210", "deploy", "deploy", "deploy"]

    section("6. a comma")
    touched = {d: dict(r) for d, r in RECORDS.items()}
    touched["refund-policy-2024"]["updated"] = TODAY
    moved = {d: {**r, "updated": "2026-05-30"} for d, r in RECORDS.items()}
    print("  ", [(d, round(p, 2)) for d, p in rank(REFUND, 365, records=touched)[:2]])
    assert [(d, round(p, 2)) for d, p in rank(REFUND, 365, records=touched)[:2]] == [("refund-policy-2024", 5.71), ("refund-policy", 4.80)]
    assert scoreboard(lambda q: ids(rank(q, 365, records=moved)))["all"][0] == 18
    for records in (RECORDS, touched, moved):
        assert ids(rank(REFUND, keep=still_holds, records=records))[0] == "refund-policy"

    section("7. a floor, and the past")
    floors = {f: [scoreboard(lambda q: ids(rank_gently(q, h, f)))["all"][0] for h in (1095, 365, 180, 90, 30)] for f in (0, 0.5)}
    print("  ", floors)
    assert floors == {0: [21, 20, 18, 14, 8], 0.5: [20, 21, 22, 22, 21]}
    lucky = right_first(lambda q: ids(rank_gently(q, 180, 0.5))) - alive
    assert lucky == {"q04", "q14"}
    days = {day: as_of(RECORDS, "refund-policy", day) for day in ("2024-01-01", "2026-01-15", "2026-03-02", TODAY)}
    print("  ", days)
    assert list(days.values()) == [None, "refund-policy-2024", "refund-policy", "refund-policy"]
    print("\nAll numbers of the lesson check out.")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        half = float(sys.argv[2]) if len(sys.argv) > 2 else None
        for doc_id, final in rank(sys.argv[1], half)[:5]:
            r = RECORDS[doc_id]
            print(f"{final:5.2f}  {doc_id:20} updated {r['updated']}  {status(r)}")
    else:
        main()
