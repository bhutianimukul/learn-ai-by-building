"""From a one-line request to a design: "Let AI handle the repair requests."

Run:  python ai-system-design.py
      python ai-system-design.py messages=1000 urgent=1 reply_within=5      your own numbers

No key needed, nothing is sent anywhere. Needs only the Python standard library.

The landlord is invented and so is every number about it. No model runs. The four designs in
code/_lib/design_desk.py carry guesses of the kind you write down before anything is built.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 and 8 in Go deeper:
  1. one design at this traffic: hours, late urgent messages, dollars
  2. the simplest design that keeps every limit
  3. which question to ask first
  4. the failure table, and its holes
  5. 97 in 100 right, and useless
  6. at which traffic each design breaks
  7. two nets for the urgent messages
  8. how many urgent examples the eval needs
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from design_desk import DESIGNS, NEEDS, QUESTIONS, UNKNOWN, broken_limits, choose, month, questions_that_matter

FORM, DRAFT, AUTO, AGENT = DESIGNS

# ----- 4. the failure table ---------------------------------------------------------------------

FIELDS = ("seen by", "then", "test")
PLAN = {
    "an urgent message is read as normal": {
        "seen by": "the person who confirms, and a daily read of 20 normal ones",
        "then": "danger words (gas, water, smoke) put a message on top, whatever the model says",
        "test": "300 urgent messages from last year"},
    "the wrong tradesperson is sent": {
        "seen by": "the visit report says 'wrong trade'", "then": "send the right one, and add the message to the eval",
        "test": "500 messages with the trade that fixed them"},
    "the draft promises a time or a price": {
        "seen by": "a code check for times and amounts in every draft", "then": "the draft is thrown away and the person writes",
        "test": "50 messages that ask 'when' or 'how much'"},
    "the model does not answer": {
        "seen by": "the error rate and the timeout", "then": "the message goes to the queue without a draft",
        "test": "switch the provider off for ten minutes"},
    "people confirm without reading": {
        "seen by": "", "then": "talk to the team, and mix in fewer sure cases", "test": ""},
}
FILLED = {"seen by": "one planted wrong draft in 50: how many are confirmed?",
          "test": "a week of drafts, some of them wrong on purpose"}


def holes(plan):
    return [(failure, field) for failure, row in plan.items() for field in FIELDS if not row.get(field, "").strip()]


# ----- 5 and 6 -----------------------------------------------------------------------------------

def score(found_urgent, urgent, false_alarms, normal):
    """(share right over all messages, share of the urgent ones found)"""
    return (found_urgent + normal - false_alarms) / (urgent + normal), found_urgent / urgent


def breaks_at(design, needs):
    """The highest number of messages a day this design can take, and the limit that breaks after it."""
    messages = 0
    while not broken_limits(design, {**needs, "messages": messages + 1}):
        messages += 1
    return messages, broken_limits(design, {**needs, "messages": messages + 1})[0]


# ----- 7 and 8 -----------------------------------------------------------------------------------

def with_rule(design, missed_too, flagged=5, minutes=2):
    """Put a danger-word rule beside the model. A flagged message goes to a person at once.
    missed_too: of 100 urgent messages that the model misses, how many the rule misses as well."""
    return {**design, "name": design["name"] + " + rule", "late": design["late"] * missed_too / 100,
            "person": design["person"] + flagged / 100 * minutes}


def examples_needed(worst, sure=0.95):
    """Examples in a row without a miss before 'at most `worst` are missed' is supported."""
    return math.ceil(math.log(1 - sure) / math.log(1 - worst))


def own_numbers(arguments):
    needs = dict(NEEDS)
    for argument in arguments:
        name, _, value = argument.partition("=")
        if name not in needs or not value:
            sys.exit(f"write name=number with one of: {', '.join(needs)}")
        needs[name] = float(value)
    print("needs:", needs)
    for design in DESIGNS:
        m = month(design, needs)
        print(f"  {design['name']:6} {m['staff_hours']:6.1f} h a day  {m['late']:6.1f} urgent late a month  ${m['dollars']:8.0f}   "
              f"{', '.join(broken_limits(design, needs)) or 'fits'}")
    print("simplest that fits:", choose(needs))


def main():
    print("1. The four designs at 300 messages a day")
    for design in DESIGNS:
        m = month(design, NEEDS)
        print(f"   {design['name']:6} {m['staff_hours']:5.1f} h a day, {m['late']:5.1f} urgent late a month, ${m['dollars']:.0f} a month   breaks: {broken_limits(design, NEEDS)}")
    assert [round(month(d, NEEDS)["staff_hours"], 1) for d in DESIGNS] == [20.0, 7.5, 1.5, 1.0]
    assert [round(month(d, NEEDS)["late"], 1) for d in DESIGNS] == [21.6, 2.7, 8.1, 8.1]
    assert [round(month(d, NEEDS)["dollars"]) for d in DESIGNS] == [0, 27, 27, 360]
    assert abs(500 * 2 / 1e6 + 200 * 10 / 1e6 - 0.003) < 1e-12

    print("\n2. The simplest that fits, for other answers")
    cases = [({}, "draft"), ({"messages": 40}, "form"), ({"reply_within": 5}, None), ({"reply_within": 5, "urgent": 1}, "auto"),
             ({"messages": 100, "reply_within": 5}, "auto"), ({"messages": 1000}, None)]
    for change, expected in cases:
        got = choose({**NEEDS, **change})
        print(f"   {change or 'as asked'}: {got}")
        assert got == expected

    print("\n3. Ask these first")
    for name in questions_that_matter(NEEDS):
        print(f"   {QUESTIONS[name]}   {[choose({**NEEDS, name: end}) for end in UNKNOWN[name]]}")
    assert questions_that_matter(NEEDS) == ["urgent", "reply_within"]

    print("\n4. Holes in the failure table:", holes(PLAN))
    assert holes(PLAN) == [("people confirm without reading", "seen by"), ("people confirm without reading", "test")]
    PLAN["people confirm without reading"].update(FILLED)
    assert holes(PLAN) == []

    print("\n5. 1,000 messages, 30 of them urgent")
    lazy, model = score(0, 30, 0, 970), score(28, 30, 60, 970)
    print(f"   everything is normal: {lazy[0]:.1%} right, finds {lazy[1]:.0%} of the urgent ones")
    print(f"   the model:            {model[0]:.1%} right, finds {model[1]:.0%} of the urgent ones")
    assert (round(lazy[0], 3), lazy[1], round(model[0], 3), round(model[1], 3)) == (0.97, 0, 0.938, 0.933)

    print("\n6. How far each design goes")
    for design in DESIGNS:
        print(f"   {design['name']:6} up to {breaks_at(design, NEEDS)[0]:4} messages a day, then {breaks_at(design, NEEDS)[1]}")
    assert [breaks_at(d, NEEDS) for d in DESIGNS] == [(41, "late urgent"), (320, "staff hours"), (111, "late urgent"), (111, "late urgent")]
    assert choose({**NEEDS, "messages": 450}) is None

    print("\n7. auto with a danger-word rule beside it, at 1,000 messages a day")
    for missed_too in (8, 50, 100):
        design = with_rule(AUTO, missed_too)
        m = month(design, {**NEEDS, "messages": 1000})
        print(f"   the rule misses {missed_too:3} of 100 that the model misses: {m['late']:5.1f} late a month, {m['staff_hours']:.1f} h, good up to {breaks_at(design, NEEDS)[0]} a day")
    assert [breaks_at(with_rule(AUTO, x), NEEDS)[0] for x in (8, 50, 100)] == [1200, 222, 111]
    assert [round(month(with_rule(AUTO, x), {**NEEDS, "messages": 1000})["late"], 1) for x in (8, 50, 100)] == [2.2, 13.5, 27.0]

    print("\n8. Urgent examples without a single miss, before the promise is supported")
    for worst in (0.05, 0.03, 0.01):
        n = examples_needed(worst)
        print(f"   at most {worst:.0%} missed: {n} urgent messages. Reading everything: {n / 0.03:,.0f} messages, {n / 9:.0f} days")
    assert [examples_needed(w) for w in (0.05, 0.03, 0.01)] == [59, 99, 299]
    assert (round(299 / 0.03), round(299 / 9)) == (9967, 33)
    assert 0.99 ** 299 <= 0.05 < 0.99 ** 298
    print("\nall numbers of the lesson check out")


if __name__ == "__main__":
    own_numbers(sys.argv[1:]) if sys.argv[1:] else main()
