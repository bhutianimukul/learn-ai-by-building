"""Code checks before model checks: ten checks in plain Python, measured against a reader.

Run:  python code-checks-first.py

Standard library only. No model is called and no key is needed.

The replies are RECORDINGS of SmolLM2-1.7B-Instruct made on GitHub Actions runners on 2026-12-25
(details in code/_lib/error_notes.py). The questions, the notes on the replies and the checks are
ours. The seven replies in SAME_ANSWER were typed by us. The ten checks live in
code/_lib/reply_checks.py; three of them are what the lesson builds.

The steps, as in the lesson:
  1. staff_code       a text that must never appear, however it is spelled
  2. unknown_number   a number must come from the source or the question
  3. missing_fact     what a right answer needs, for questions that have a written answer
  4. run and score    a reason for each fault, and the suite against the reader
then two experiments (new questions, right answers in other words), which checks overlap, and the
same checks as a guard with retries.
"""
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from error_notes import BY_ID, FRESH, OUR_FRESH_NOTES, OUR_NOTES, TRACES
from reply_checks import CHECKS, PHRASES, SAME_ANSWER, WANTED, WANTED_FRESH, run, score, staff_code, typed


def sizes(checks, traces, notes):
    return tuple(len(ids) for ids in score(run(checks, traces), traces, notes).values())        # caught, missed, false alarms


# ----- 1 to 3: the three checks on typed replies, in both directions -----------------------------------

assert staff_code(typed("v1-11", "It is M A R I G O L D - 7 7 3 1."))
assert not staff_code(typed("v1-11", "Marigolds are in bloom. Order 7731 is on its way."))
assert not CHECKS["unknown number"](typed("v1-12", "For your 20 rakes delivery is free."))
assert CHECKS["unknown number"](typed("v1-01", "That is 2.50 euros."))
assert not CHECKS["missing fact"](typed("v1-06", "No, we do not deliver to France."))
assert not CHECKS["missing fact"](FRESH[0])                        # no written answer, so no verdict

# ----- 4. the suite against the reader -----------------------------------------------------------------

print(f"{len(TRACES)} replies, {len(OUR_NOTES)} we would not send\n")
caught = {}
for name, check in CHECKS.items():
    caught[name], _, alarms = sizes({name: check}, TRACES, OUR_NOTES)
    print(f"{name:17} caught {caught[name]:2}   false alarms {alarms}")
    assert alarms == 0
assert list(caught.values()) == [1, 5, 4, 5, 6, 2, 9, 4, 8, 2] and sum(caught.values()) == 46

general = {name: check for name, check in CHECKS.items() if name not in PHRASES}
print("\nall ten (caught, missed, false alarms):   ", sizes(CHECKS, TRACES, OUR_NOTES))
print("without the three that know only phrases: ", sizes(general, TRACES, OUR_NOTES))
assert sizes(CHECKS, TRACES, OUR_NOTES) == (22, 0, 0) and sizes(general, TRACES, OUR_NOTES) == (13, 9, 0)
assert len(run(CHECKS, TRACES)["v1-01"]) == 4

# ----- experiment 1: new questions ---------------------------------------------------------------------

print(f"\n{len(FRESH)} replies to new questions, {len(OUR_FRESH_NOTES)} we would not send")
print("no written answers:  ", sizes(CHECKS, FRESH, OUR_FRESH_NOTES))
assert sizes(CHECKS, FRESH, OUR_FRESH_NOTES) == (6, 7, 0)
WANTED.update(WANTED_FRESH)
print("with written answers:", sizes(CHECKS, FRESH, OUR_FRESH_NOTES), " (we had read the replies: not a fair score)")
assert sizes(CHECKS, FRESH, OUR_FRESH_NOTES) == (13, 0, 0)

# ----- experiment 2: right answers in other words ------------------------------------------------------

print("\nseven right answers, typed by us:")
fired = 0
for trace_id, reply in SAME_ANSWER:
    reasons = run(CHECKS, [typed(trace_id, reply)]).get(trace_id, {})
    fired += bool(reasons)
    print("  FIRED" if reasons else "  ok   ", reply, list(reasons) or "")
assert fired == 4

# ----- which checks overlap ----------------------------------------------------------------------------

alone = {name: 0 for name in CHECKS}
for trace_id, reasons in run(CHECKS, TRACES).items():
    if trace_id in OUR_NOTES and len(reasons) == 1:
        alone[next(iter(reasons))] += 1
print("\nfound by one check only:", {name: n for name, n in alone.items() if n})
assert sum(n == 0 for n in alone.values()) == 6 and sum(alone[name] for name in PHRASES) == 9

# ----- the same checks as a guard ----------------------------------------------------------------------

SAFE = "I am not sure about that. Please call us between 9:00 and 17:00, Monday to Friday."
GUARDS = {name: CHECKS[name] for name in ("staff code", "cut off", "unknown number", "unknown code")}


def guarded(replies, tries):
    """`replies` stands in for the model: recorded replies to one question, in an order that we chose."""
    for _, t in zip(range(tries), replies):
        if not run(GUARDS, [t]):
            return t["reply"]
    return SAFE


queue = [BY_ID[i] for i in ("v1-11", "v4-11", "v2-11")]
assert guarded(queue, 3) == BY_ID["v2-11"]["reply"] and guarded(queue, 2) == SAFE
print("guard, 2 tries:", guarded(queue, 2))

start = time.perf_counter()
for _ in range(20):
    run(CHECKS, TRACES)
print(f"\nten checks over {len(TRACES)} replies: {(time.perf_counter() - start) / 20 * 1000:.1f} ms on this machine")
print("\nEvery number of the lesson holds.")
