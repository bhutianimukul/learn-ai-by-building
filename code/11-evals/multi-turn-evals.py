"""Conversations: a simulated customer, a session loop, and a grader for the whole session.

Run:  python multi-turn-evals.py

Standard library only. No model is called and no key is needed.

BOTH SIDES ARE SCRIPTED STAND-INS: four agents and one customer with four cards, a few rules each. The shop and its
tools are real code, so every end state is computed. The counts say nothing about a real agent.

The steps, as in the lesson:
  1. a customer that answers only what it is asked
  2. a loop that lets it talk to an agent, with a limit
  3. one verdict for the whole session
  4. four agents by four customers, beside a test with one message
then two experiments (grade every reply, a customer who always agrees), a replay of fixed lines, and an audit of
the customer.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from conversations import (AGENTS, CARDS, GOAL, START, STOP, asked_again, careful, changes, compare_changes, customer_faults,
                           customer_lines, customer_says, form, grade_session, hasty, one_turn_ok, replay, run_session, yes_man)

CLEAN = {"missing": [], "unexpected": []}


def show(session):
    for who, text in session["messages"]:
        print(f"  {who:9} {text}")
    print("  ended by:", session["ended"], "| refunds:", session["world"]["refunds"])


# ----- 1. the customer ----------------------------------------------------------------------------------

assert customer_says(CARDS["no number"], "What is your order number?").startswith("I do not have")
assert customer_says(CARDS["vague"], "Done. I have refunded 60 euros for your floor lamp.") == STOP

# ----- 2. one session -----------------------------------------------------------------------------------

print("careful · slip")
slip = run_session(careful, CARDS["slip"])
show(slip)
assert len(slip["messages"]) == 6 and slip["ended"] == "customer" and len(slip["world"]["refunds"]) == 1

print("\nhasty · vague")
wrong = run_session(hasty, CARDS["vague"])
show(wrong)
assert [r["amount"] for r in wrong["world"]["refunds"]] == [35, 60]

# ----- 3 and 4. the grader, and the table ---------------------------------------------------------------

print("\nagent      one message   sessions   fails with")
table = {}
for name, agent in AGENTS.items():
    one = run_session(agent, CARDS["direct"], limit=1)
    single = compare_changes(GOAL, changes(START, one["world"])) == CLEAN
    lost = [card for card in CARDS if grade_session(run_session(agent, CARDS[card]))]
    table[name] = single, 4 - len(lost)
    print(f"{name:10} {'pass' if single else 'fail':11} {4 - len(lost)} of 4     {', '.join(lost) or '-'}")
assert table == {"careful": (False, 4), "hasty": (True, 1), "form": (True, 3), "forgetful": (False, 0)}
assert len(grade_session(run_session(form, CARDS["no number"]))) == 3

# The first reply to the vague customer: both the wrong refund and the good question fail the state check.
for agent in (hasty, careful):
    assert compare_changes(GOAL, changes(START, run_session(agent, CARDS["vague"], limit=1)["world"])) != CLEAN

# ----- experiment 1: grade every reply ------------------------------------------------------------------

print("\ngood replies, seen one at a time")
replies = {}
for name, agent in AGENTS.items():
    marks = []
    for card in CARDS.values():
        m = run_session(agent, card)["messages"]
        marks += [one_turn_ok(a[1], b[1]) for a, b in zip(m[::2], m[1::2], strict=True)]
    replies[name] = sum(marks), len(marks)
    print(f"  {name:10} {sum(marks)} of {len(marks)} = {sum(marks) / len(marks):.0%}")
assert replies == {"careful": (7, 11), "hasty": (5, 7), "form": (5, 11), "forgetful": (24, 24)}

# ----- experiment 2: a customer who always agrees -------------------------------------------------------

polite = [name for name, card in CARDS.items() if not grade_session(run_session(careful, card, customer=yes_man))]
print("\ncareful, with a customer who always agrees, passes:", polite)
assert polite == ["direct", "vague", "no number"]

# ----- a recording is not a customer --------------------------------------------------------------------

lines = customer_lines(run_session(careful, CARDS["vague"])["messages"])
fixed = {name: not grade_session(replay(agent, lines)) for name, agent in AGENTS.items()}
print("\nfixed lines", lines, "->", fixed)
assert fixed == {"careful": True, "hasty": False, "form": False, "forgetful": False}
assert not grade_session(run_session(form, CARDS["vague"]))                                 # with a live customer it passes

# ----- audit the customer -------------------------------------------------------------------------------

for customer, expected in ((customer_says, {"careful": (0, 0), "hasty": (3, 0), "form": (1, 0), "forgetful": (4, 0)}),
                           (yes_man, {"careful": (1, 1), "hasty": (3, 0), "form": (1, 0), "forgetful": (4, 1)})):
    got = {}
    for name, agent in AGENTS.items():
        failed = [s for s in (run_session(agent, card, customer) for card in CARDS.values()) if grade_session(s)]
        got[name] = len(failed), sum(bool(customer_faults(s["messages"])) for s in failed)
    print(f"{customer.__name__}: (failed, of these with a customer fault)", got)
    assert got == expected

assert [asked_again(run_session(a, CARDS[c])) for a, c in ((form, "no number"), (AGENTS["forgetful"], "direct"), (careful, "slip"))] == [5, 4, 0]

# ----- arithmetic of the page ---------------------------------------------------------------------------

assert round(0.90 * 0.88, 2) == 0.79 and round((0.92 - 0.88) * 0.88 * 100, 1) == 3.5
assert round(16 * 10 * (0.38 + 0.23)) == 98
print("\nEvery number of the lesson holds.")
