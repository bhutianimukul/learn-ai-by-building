"""System design: an extraction service.

Run:  python system-design-building.py
      python system-design-building.py docs=2000 people_hours=30      your own numbers

No key needed, nothing is sent anywhere. Needs only the Python standard library.

Oakmere, a hotel group, is invented and so is every number about it. No model runs. The rates in
code/_lib/intake_desk.py are guesses of the kind you write down before anything is built.

The steps. The lesson builds 1 to 3 in Code along, 4 and 5 in Break it, and 6 and 7 in Go deeper:
  1. where an invoice goes after it was read
  2. hours of people, and the design that keeps both limits
  3. one key for one debt
  4. the end of the month
  5. an average that hides one supplier
  6. which accepted invoices to read again
  7. who is paid late: oldest first, or first due first
  8. what the model calls cost
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
import intake_desk
from intake_desk import (DAYS, DESIGNS, NEEDS, READ, broken_limits, choose, door, month_end, pay_key, people_hours, slips,
                         wrong_money)

# 5. One week of accepted invoices that a person read again: (supplier, read again, right)
AGAIN = [("Linen House", 700, 698), ("Alder Foods", 640, 637), ("City Water", 380, 380), ("Mill Bakery", 240, 239), ("Brook Farm", 40, 16)]

# 7. The day on which each waiting invoice must be paid, in the order in which they arrived
DUE = [9, 8, 7, 6, 3, 9, 1, 2, 8, 1, 3, 2]


def late(due, per_day=3):
    """People finish `per_day` invoices a day, in this order. How many are finished after their day?"""
    return sum(1 for place, day in enumerate(due) if place // per_day + 1 > day)


def noticed(sample, wrong_share):
    """The chance that at least one of `sample` invoices is wrong."""
    return 1 - (1 - wrong_share) ** sample


def bill(docs, price_in, price_out, tokens_in=5000, tokens_out=800):
    """Dollars. Prices are per million tokens."""
    return docs * (tokens_in * price_in + tokens_out * price_out) / 1e6


def own_numbers(arguments):
    needs = dict(NEEDS)
    for argument in arguments:
        name, _, value = argument.partition("=")
        if name not in needs or not value:
            sys.exit(f"write name=number with one of: {', '.join(needs)}")
        needs[name] = float(value)
    print("needs:", needs)
    show(needs)


def show(needs):
    for d in DESIGNS:
        print(f"   {d['name']:22} {people_hours(d, needs):5.1f} h a day   ${wrong_money(d, needs):>12,.0f} wrong a month   {', '.join(broken_limits(d, needs)) or 'fits'}")
    print("   chosen:", choose(needs))


def main():
    print("0. 99 of 100 fields right, 20 fields: whole invoices right", round(0.99 ** 20, 3), "wrong of 3,000:", round(3000 * (1 - 0.99 ** 20)))
    assert round(3000 * (1 - 0.99 ** 20)) == 546 and round(0.995 ** 20, 2) == 0.90

    print("\n1. After the reading")
    for doc in READ:
        print("  ", doc["id"], door(doc))
    assert [door(d) for d in READ] == ["pay", "repair", "confirm", "repair", "stop", "confirm", "stop"]

    print("\n2. The designs at 3,000 invoices a day")
    show(NEEDS)
    assert [round(people_hours(d, NEEDS), 1) for d in DESIGNS] == [0.0, 25.2, 25.6, 29.6, 42.7, 50.0]
    assert [round(wrong_money(d, NEEDS)) for d in DESIGNS] == [11682000, 1168200, 851400, 471240, 281160, 2336400]
    assert choose(NEEDS) == "rules, from $5,000" and round(3000 * 5 / 60) == 250
    chosen = DESIGNS[3]
    good = max(n for n in range(1, 9000) if not broken_limits(chosen, {**NEEDS, "docs": n}))
    print(f"   good until {good:,} a day.  Slip through: {slips(chosen)} of 100, or {3000 * DAYS * slips(chosen) / 100:.0f} a month")
    assert good == 3183 and choose({**NEEDS, "docs": 2000}) == "rules, from $5,000" and choose({**NEEDS, "docs": 1000}) == "rules"

    print("\n3. Keys")
    docs = [{"supplier": "S-17", "number": n} for n in ("INV-1042", "inv 1042", "INV-1043")]
    print("  ", [pay_key(d) for d in docs])
    assert len({pay_key(d) for d in docs}) == 2

    print("\n4. The end of the month, hours of work that wait")
    hours = {n: people_hours(chosen, {**NEEDS, "docs": n}) for n in (2400, 6800)}
    days = [hours[2400]] * 2 + [hours[6800]] * 3 + [hours[2400]] * 6
    waiting = [round(w, 1) for w in month_end(days, 40)]
    print("  ", {n: round(h, 1) for n, h in hours.items()}, waiting)
    assert waiting == [0, 0, 27.0, 54.1, 81.1, 64.7, 48.4, 32.0, 15.7, 0, 0] and 19 * 2400 + 3 * 6800 == 22 * 3000

    print("\n5. Accepted invoices, read again")
    total, right = sum(n for _, n, _ in AGAIN), sum(r for _, _, r in AGAIN)
    print(f"   all: {right} of {total} = {100 * right / total:.1f}%", {name: round(100 * r / n) for name, n, r in AGAIN})
    assert (total, right, round(100 * right / total, 1)) == (2000, 1970, 98.5)

    print("\n6. A supplier's new layout: 20 of its 50 accepted invoices are wrong, of 2,600 accepted that day")
    chances = [noticed(60, 20 / 2600), noticed(2, 0.4), noticed(5, 0.4)]
    print("   60 at random, 2 of each supplier, 5 of each new layout:", [f"{c:.0%}" for c in chances])
    assert [round(100 * c) for c in chances] == [37, 64, 92]

    print("\n7. Paid late:", late(DUE), "oldest first,", late(sorted(DUE)), "first due first")
    assert (late(DUE), late(sorted(DUE))) == (5, 0)

    a_month = 3000 * DAYS
    strong, small = bill(a_month, 2, 10), bill(a_month, 0.10, 0.50)
    people = people_hours(chosen, NEEDS) * DAYS * 30
    print(f"\n8. {a_month:,} invoices: ${strong:,.0f} at $2 and $10, ${strong / 2:,.0f} as batches, ${small:,.0f} at $0.10 and $0.50. People at $30 an hour: ${people:,.0f}")
    assert (round(strong), round(strong / 2), round(small, 1), round(people)) == (1188, 594, 59.4, 19516)

    print("\n9. One change at a time: hours, and dollars wrong")
    was = {}
    for name, value in {"WRONG": 5, "REPAIR_MINUTES": 2, "FALSE_ALARM": {"shape": 0, "rules": 1}}.items():
        old = getattr(intake_desk, name)
        setattr(intake_desk, name, value)
        was[name] = (round(people_hours(chosen, NEEDS), 1), round(wrong_money(chosen, NEEDS)))
        setattr(intake_desk, name, old)
        print("  ", name, value, was[name])
    assert was == {"WRONG": (21.2, 235620), "REPAIR_MINUTES": (17.0, 471240), "FALSE_ALARM": (24.3, 471240)}
    print("\nall numbers of the lesson check out")


if __name__ == "__main__":
    own_numbers(sys.argv[1:]) if sys.argv[1:] else main()
