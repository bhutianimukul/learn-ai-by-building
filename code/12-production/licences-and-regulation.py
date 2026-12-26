"""Licences and regulation: a compliance checklist for a help chat.

Run:  python licences-and-regulation.py
      python licences-and-regulation.py day=2027-06-01 purpose="sort job applications"

NOT LEGAL ADVICE. The rules are a small, shortened selection, read on 26 December 2026. See code/_lib/rule_desk.py.
No key, nothing is sent anywhere. Needs only the Python standard library.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 and 8 in Go deeper:
  1. read one licence
  2. look inside the parts
  3. which rules reach the app
  4. the checklist
  5. another purpose
  6. only the date moves
  7. how long to keep the logs
  8. a gate for changes
"""
import sys
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from rule_desk import APP, LICENCES, TODAY, TUNED_CLEAN, TUNED_MIXED, all_parts, checklist, duties, read_licence, show


def problems(item, use):
    """Every 'stop' and 'ask' in the whole chain."""
    return [(part["name"], text) for part in all_parts(item)
            for text in read_licence(part["licence"], use) if not text.startswith("do")]


def window(demands):
    """(shortest, longest) number of days that keeps every demand, or None if they clash."""
    shortest = max([days for _, kind, days in demands if kind == "at least"], default=0)
    longest = min([days for _, kind, days in demands if kind == "at most"], default=float("inf"))
    return (shortest, longest) if shortest <= longest else None


def gate(before, after, day, proof):
    """What a change brings: duties that block it today, and duties to plan for."""
    known = {rule["id"] for rule in duties(before)}
    new = [rule for rule in duties(after) if rule["id"] not in known and rule["id"] not in proof]
    block = [rule["id"] for rule in new if rule["since"] <= day]
    return block, [rule["id"] for rule in new if rule["id"] not in block]


def main():
    mine = dict(pair.split("=", 1) for pair in sys.argv[1:])
    if mine:
        app = {**APP, "purpose": mine.get("purpose", APP["purpose"])}
        show(checklist(app, date.fromisoformat(mine.get("day", TODAY.isoformat())), {}))
        return

    print("1. Licences, for a shop with 40,000 users")
    for name in LICENCES:
        print(f"   {name:<26}", read_licence(name, APP))
    assert read_licence("CC-BY-NC-4.0", APP) == ["stop: not for commercial use"]
    assert read_licence("CC-BY-NC-4.0", {**APP, "sells": False}) == []
    assert any(x.startswith("ask") for x in read_licence("Llama 4", {**APP, "monthly_users": 700_000_001}))

    print("\n2. Inside the two fine-tuned models")
    for model in (TUNED_CLEAN, TUNED_MIXED):
        print("  ", model["name"], problems(model, APP))
    assert problems(TUNED_CLEAN, APP) == [] and len(problems(TUNED_MIXED, APP)) == 2 and len(all_parts(TUNED_MIXED)) == 4

    print("\n3 and 4. The checklist today")
    proof = {"eu-tell": "first-message.png", "gdpr-notice": "/privacy", "gdpr-contract": "signed 2026-11-02"}
    rows = checklist(APP, TODAY, proof)
    show(rows)
    count = [sum(s == "done" for s, _ in rows), sum(s == "OPEN" for s, _ in rows), sum(s == "in 138 days" for s, _ in rows)]
    assert count == [3, 4, 3] and len(rows) == 10
    assert "in-notice" in {r["id"] for r in duties({**APP, "users_in": {"EU"}})}

    print("\n5. The same assistant sorts job applications")
    hiring = {**APP, "purpose": "sort job applications"}
    known = {r["id"] for r in duties(APP)}
    new = {r["id"]: status for status, r in checklist(hiring, TODAY, {}) if r["id"] not in known}
    print("  ", new)
    assert new == {"eu-high": "in 341 days", "co-notice": "in 6 days"}

    print("\n6. Nothing changes until 1 June 2027")
    filed = {r["id"]: "filed" for status, r in checklist(APP, TODAY, {}) if status == "OPEN"}
    later = [r["id"] for status, r in checklist(APP, date(2027, 6, 1), filed) if status == "OPEN"]
    print("  ", len(filed), "filed today, open in June:", later)
    assert len(filed) == 7 and later == ["in-notice", "in-safe", "in-breach"]

    india, notice = ("India, rule 8(3)", "at least", 365), ("our privacy notice", "at most", 30)
    print("\n7. Keep the logs:", window([india, ("notice", "at most", 400)]), "and with a notice of 30 days:", window([india, notice]))
    assert window([india, ("notice", "at most", 400)]) == (365, 400) and window([india, notice]) is None

    home = {**APP, "users_in": {"India"}}
    opened = gate(home, {**home, "users_in": {"India", "EU"}}, TODAY, {"gdpr-notice": "/privacy"})
    print("8. Hiring:", gate(APP, hiring, TODAY, {}), " Opening to the EU:", opened)
    assert gate(APP, hiring, date(2027, 1, 1), {}) == (["co-notice"], ["eu-high"]) and len(opened[0]) == 5


if __name__ == "__main__":
    main()
