"""System design: a support agent with tools.

Run:  python system-design-agents.py
      python system-design-agents.py chats=2400 worst_day=2000      your own numbers

No key needed, nothing is sent anywhere. Needs only the Python standard library.

Fernway, a coach company, is invented and so is every number about it. No model runs. The rates in
code/_lib/coach_desk.py are guesses of the kind you write down before anything is built.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 to 9 in Go deeper:
  1. which gate stands in front of each tool
  2. a refund that trusts nothing the model says
  3. the design with the fewest write tools that keeps every limit
  4. a daily fuse
  5. twelve friendly tests and one that is not
  6. "85% never needed a person"
  7. choosing the fuse from old days
  8. a handover made from the log, not from the model's words
  9. what the model calls cost
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from coach_desk import (DESIGNS, FRIENDLY, NEEDS, TOOLS, Fuse, broken_limits, choose, fresh, gate, people_hours, refund,
                        worst_day, wrong_month)

# ----- 5. the version without one check -----------------------------------------------------------


def refund_no_owner(customer, args, bookings):
    booking = bookings.get(args.get("booking_id"))
    return refund(booking["owner"], args, bookings) if booking else {"status": "not found"}


def run(tool, chats):
    bookings = fresh()
    return [tool(customer, args, bookings)["status"] for customer, args in chats]


# ----- 6. two ways to count -----------------------------------------------------------------------

BUTTON = {"solved": 600, "asked for a person": 380, "gave up": 20}
HIDDEN = {"solved": 610, "asked for a person": 150, "gave up": 240}


def shares(chats):
    total = sum(chats.values())
    return round(100 * (total - chats["asked for a person"]) / total), round(100 * chats["solved"] / total)


# ----- 7. thirty old days, dollars of refunds that people paid out --------------------------------

DAYS = [1450, 1720, 1610, 1980, 2240, 2610, 1890, 1530, 1660, 1740, 2050, 2310, 2700, 1820, 1490,
        4900, 6200, 2150, 1930, 1580, 1700, 1640, 2020, 2280, 2550, 1870, 1510, 1690, 1760, 2090]


def stopped(cap, days):
    return sum(1 for day in days if day > cap)


def smallest_cap(days, allowed, step=500):
    cap = step
    while stopped(cap, days) > allowed:
        cap += step
    return cap


# ----- 8. the handover ----------------------------------------------------------------------------

LOG = [
    {"tool": "get_booking", "args": {"booking_id": "B4"}, "ok": True, "result": "42 dollars, leaves in 5 hours"},
    {"tool": "send_ticket_again", "args": {"booking_id": "B4"}, "ok": True, "result": "sent to the address on file"},
    {"tool": "refund", "args": {"booking_id": "B4"}, "ok": False, "result": "ask a person: under 24 hours"},
]
READS = {"get_booking", "search_rules", "coach_position"}


def handover(log):
    return {"seen": [e["result"] for e in log if e["ok"] and e["tool"] in READS],
            "done": [e["tool"] for e in log if e["ok"] and e["tool"] not in READS],
            "not done": [f"{e['tool']}: {e['result']}" for e in log if not e["ok"]]}


# ----- 9. the model bill --------------------------------------------------------------------------

def chat_cost(price_in, price_out, calls=5, fixed=3000, added=600, out=150):
    """Every call reads the fixed part and everything added so far. Prices are dollars per million tokens."""
    read = sum(fixed + added * k for k in range(calls))
    return (read * price_in + calls * out * price_out) / 1e6


def own_numbers(arguments):
    needs = dict(NEEDS)
    for argument in arguments:
        name, _, value = argument.partition("=")
        if name not in needs or not value:
            sys.exit(f"write name=number with one of: {', '.join(needs)}")
        needs[name] = float(value)
    print("needs:", needs)
    for d in DESIGNS:
        print(f"  {d['name']:16} {people_hours(d, needs):6.1f} h a day   worst day ${worst_day(d, needs):>9,.0f}   "
              f"{wrong_month(d, needs):5.0f} wrong a month   {', '.join(broken_limits(d, needs)) or 'fits'}")
    print("fewest write tools that fit:", choose(needs))


def main():
    print("1. The gate in front of each tool")
    for tool in TOOLS:
        print(f"   {tool['name']:18} {gate(tool)}")
    assert [gate(t) for t in TOOLS] == ["run"] * 3 + ["check"] * 2 + ["person", "check", "leave out", "leave out"]

    print("\n2. A refund that trusts nothing the model says")
    bookings = fresh()
    cases = [("C3", {"booking_id": "B3", "amount": 500}, "refunded"), ("C3", {"booking_id": "B3"}, "already refunded"),
             ("C3", {"booking_id": "B9", "customer": "C9"}, "not found"), ("C4", {"booking_id": "B4"}, "ask a person")]
    for customer, args, status in cases:
        got = refund(customer, args, bookings)
        print(f"   {customer} {args}: {got}")
        assert got["status"] == status
    assert bookings["B3"]["refunded"] == 36

    print("\n3. The designs at 2,000 chats a day")
    for d in DESIGNS:
        print(f"   {d['name']:16} {people_hours(d, NEEDS):5.1f} h   worst day ${worst_day(d, NEEDS):>7,}   {wrong_month(d, NEEDS):3.0f} wrong a month   {broken_limits(d, NEEDS)}")
    assert [round(people_hours(d, NEEDS), 1) for d in DESIGNS] == [89.5, 65.0, 48.7, 38.5]
    assert [worst_day(d, NEEDS) for d in DESIGNS] == [0, 1000, 4000, 320000]
    assert [round(wrong_month(d, NEEDS)) for d in DESIGNS] == [0, 37, 61, 459]
    assert choose(NEEDS) == "+ changes" and choose({**NEEDS, "chats": 1500}) == "answers only"
    assert choose({**NEEDS, "chats": 2200}) == "+ refunds" and choose({**NEEDS, "chats": 3000}) is None
    good = [max(n for n in range(1, 4000) if not broken_limits(d, {**NEEDS, "chats": n})) for d in DESIGNS[:3]]
    print("   good until:", good)
    assert good == [1564, 2153, 2287]
    approve = {"change": "check", "refund": "person"}
    print(f"   a person approves refunds: {people_hours(approve, NEEDS):.1f} h, worst day ${worst_day(approve, NEEDS):,}")
    assert (round(people_hours(approve, NEEDS), 1), worst_day(approve, NEEDS)) == (48.0, 1000)
    assert round(2000 * 6 / 60) == 200

    print("\n4. A hijacked agent asks for $120, 2,000 times")
    fuse = Fuse(3000)
    paid = sum(120 for _ in range(2000) if fuse.allow(120))
    print(f"   without a fuse ${2000 * 120:,}, with one ${paid:,}")
    assert paid == 3000 == fuse.paid

    print("\n5. Tests")
    good, bad = run(refund, FRIENDLY), run(refund_no_owner, FRIENDLY)
    print("   friendly chats that end the same without the owner check:", sum(a == b for a, b in zip(good, bad)), "of", len(good))
    hostile = [("C1", {"booking_id": "B9"})]
    print("   C1 asks for B9:", run(refund, hostile), "without the check:", run(refund_no_owner, hostile))
    assert good == bad and run(refund, hostile) == ["not found"] and run(refund_no_owner, hostile) == ["refunded"]

    print("\n6. (never reached a person, solved)")
    print("   button in view:", shares(BUTTON), "  button hidden:", shares(HIDDEN))
    assert shares(BUTTON) == (62, 60) and shares(HIDDEN) == (85, 61)
    assert sum(BUTTON.values()) == sum(HIDDEN.values()) == 1000

    print("\n7. Days that a cap would have stopped, of", len(DAYS))
    for cap in (2000, 3000, 5000, 6500):
        print(f"   ${cap}: {stopped(cap, DAYS)}")
    assert [stopped(c, DAYS) for c in (2000, 3000, 5000, 6500)] == [12, 2, 1, 0]
    assert [smallest_cap(DAYS, a) for a in (0, 1, 2)] == [6500, 5000, 3000]

    print("\n8. The handover:", handover(LOG))
    assert handover(LOG)["done"] == ["send_ticket_again"] and len(handover(LOG)["not done"]) == 1

    strong, small = chat_cost(2, 10), chat_cost(0.10, 0.50)
    print(f"\n9. One chat: ${strong:.4f} at $2 and $10, ${small:.4f} at $0.10 and $0.50. A month of 60,000: ${strong * 60000:,.0f} and ${small * 60000:,.0f}")
    assert (round(strong, 4), round(small, 4)) == (0.0495, 0.0025) and round(strong * 60000) == 2970 and round(small * 60000, 1) == 148.5
    print("\nall numbers of the lesson check out")


if __name__ == "__main__":
    own_numbers(sys.argv[1:]) if sys.argv[1:] else main()
