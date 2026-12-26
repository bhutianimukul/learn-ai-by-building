"""Tracing an agent: read a finished run, find where a wrong value came in, and test the suspect.

Run:  python tracing-an-agent.py

Standard library only. No model is called and no key is needed. The model is a STAND-IN: a page of rules that we wrote
(decide() in code/_lib/step_log.py). It reads only the list of messages, so a changed list can change its next step. The
shop and its tools are real code (code/_lib/shop_world.py).

The steps, as in the lesson:
  1. traced_run         one log line per reply, with the number of messages the model had read
  2. first_seen         the first place where the model had read a value
  3. ask_again          one decision, made again without one earlier result
  4. find_loop          a block of steps that repeats
then two experiments (a computed sum, a log that is cut), and two parts of Go deeper: the first difference between two
runs, and what each result cost.
"""
import copy
import re
import sys
from itertools import combinations
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from step_log import (FIXED_TOKENS, QUESTIONS, RUNS, ask_again, carried, decide, find_loop, first_difference, first_seen,
                      show, traced_run)

A, B, C, D = (RUNS[name] for name in "ABCD")


def total(run):
    return sum(line["tokens_in"] for line in run["log"])


# ----- 1: the log, and the input of any step ------------------------------------------------------------------

show(A)
assert traced_run(QUESTIONS["A"]) == A
assert [line["read"] for line in A["log"]] == [1, 3, 5, 7, 9, 11, 13]
assert A["log"][4]["tokens_in"] == 1086
for run in RUNS.values():                            # the first `read` messages are enough to repeat every decision
    for line in run["log"]:
        assert decide(run["messages"][:line["read"]]) == run["messages"][line["read"]]
assert all(line["ok"] for run in RUNS.values() for line in run["log"])           # nothing ever failed

# ----- 2: trace a value back --------------------------------------------------------------------------------------

assert [first_seen(A, 5, v) for v in (40, "A-1042", 60)] == [1, 2, 2] and first_seen(A, 6, "C-7") == "request"
print("\nThe 40 euros of step 5 were first read in the result of step", first_seen(A, 5, 40))

# ----- 3: decide again without the suspect --------------------------------------------------------------------------

amounts = {without: ask_again(A, 5, without)["input"]["amount"] for without in (1, 3, 4)}
print("Step 5 again, without the result of step ...:", amounts)
assert amounts == {1: 60, 3: 40, 4: 40}

# ----- 4: a block that repeats ----------------------------------------------------------------------------------------

assert [find_loop(run["log"]) for run in (A, B, C, D)] == [None, None, (2, 2, 4), None]
first, length, times = find_loop(C["log"])
wasted = sum(line["tokens_in"] for line in C["log"][first - 1 + length:])
print(f"Run C: a block of {length} steps, {times} times, from step {first}. {wasted} of {total(C)} input tokens after the first round.")
assert (wasted, total(C)) == (8681, 10937)

# ----- experiment 1: a value from nowhere --------------------------------------------------------------------------------

read = {int(n) for line in B["log"][:7] for n in re.findall(r"(?<![\w.-])\d+(?![\w-])", line["result"])}
assert first_seen(B, 8, 95) is None and read == {30, 35, 60}
assert [pair for pair in combinations(sorted(read), 2) if sum(pair) == 95] == [(35, 60)]
print("Run B: 95 was read nowhere, and it is 35 + 60")

# ----- experiment 2: a log that is cut --------------------------------------------------------------------------------------

cut = copy.deepcopy(A)
for line in cut["log"]:
    if len(line["result"]) > 60:
        line["result"] = line["result"][:60] + "…"
print("Results cut at 60 characters: 40 was first read in", first_seen(cut, 5, 40))
assert first_seen(cut, 5, 40) is None and len(A["log"][0]["result"]) == 130

# ----- Go deeper ----------------------------------------------------------------------------------------------------------------

assert first_difference(A, D) == (1, "result")
assert next(a["step"] for a, b in zip(A["log"], D["log"]) if a["args"] != b["args"]) == 5
print("Runs A and D differ first in", first_difference(A, D), "and ask for something else first at step 5")
print("Run A, tokens of each result times the calls that read it:", carried(A["log"]))
assert carried(A["log"]) == {1: 198, 2: 340, 3: 124, 4: 75, 5: 16, 6: 4}
assert (total(A), FIXED_TOKENS * len(A["log"])) == (6772, 4200)
print("\nAll numbers of the lesson hold.")
