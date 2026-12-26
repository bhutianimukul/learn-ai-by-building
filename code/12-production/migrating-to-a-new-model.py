"""Ship 3b, migrating to a new model: from a retirement date to a finished move, one checked step at a time.

Run:  python migrating-to-a-new-model.py

No key needed, nothing is sent anywhere. Needs only the Python standard library.

NO MODEL RUNS. The old and the new model are stand-ins with invented habits (code/_lib/move_desk.py lists them).
The settings that the new model refuses, the prices and the dates are from Anthropic's pages on 2026-12-26.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 and 8 in Go deeper:
  1. what the new model refuses
  2. case by case, not total against total
  3. repair the prompt, one edit at a time
  4. the next step, from the evidence and the date
  5. an old output limit
  6. a new model and a new judge on the same day
  7. what a request costs after the move
  8. a prompt that was repaired on its own test
"""
import sys
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from move_desk import (ALWAYS, CASES, EDITS, KINDS, MUST_PASS, OLD_ENDS, PROMPT, change, compare, fault, improve, judge,
                       next_step, pasted, request_errors, run, run_with_limit)


def right(results):
    return sum(results.values())


def per_kind(results):
    return {kind: sum(results[c["id"]] for c in CASES if c["kind"] == kind) for kind, _ in KINDS}


def dollars(tokens_in, text_out, price, factor=1.0, thinking=0):
    """One request. factor: how many more tokens the same text takes. thinking: extra output tokens."""
    return (tokens_in * factor * price[0] + (text_out * factor + thinking) * price[1]) / 1e6


def main():
    print("1. The old request, sent to the new model")
    old_request = {"model": "claude-opus-4-5-20251101", "max_tokens": 400, "temperature": 0,
                   "thinking": {"type": "disabled"}, "system": " ".join(PROMPT),
                   "messages": [{"role": "user", "content": "..."}, {"role": "assistant", "content": "{"}]}
    for line in request_errors(old_request):
        print("  ", line)
    assert len(request_errors(old_request)) == 3
    assert request_errors({"messages": [{"role": "user", "content": "..."}]}) == []
    assert len(request_errors({"messages": [{"role": "user"}], "tool_choice": {"type": "any"}})) == 1

    print("\n2. 120 cases, the old prompt")
    old, new = run("old", PROMPT), run("new", PROMPT)
    fixed, broken = compare(old, new)
    print(f"   old {right(old)} right {per_kind(old)}")
    print(f"   new {right(new)} right {per_kind(new)}")
    print(f"   {len(fixed)} fixed, {len(broken)} broken")
    assert (right(old), right(new), len(fixed), len(broken)) == (90, 90, 19, 19)
    assert per_kind(old) == {"fact": 27, "steps": 16, "form": 20, "thanks": 17, "person": 10}
    assert per_kind(new) == {"fact": 43, "steps": 13, "form": 14, "thanks": 10, "person": 10}
    assert [round(100 * x, 1) for x in change(old, new)] == [0.0, -10.1, 10.1]

    print("\n3. The edits, one at a time, against the new model with the old prompt")
    table = {}
    for name, edit in EDITS.items():
        after = run("new", edit(PROMPT))
        f, b = compare(new, after)
        table[name] = (right(after), len(f), len(b), sum(i in MUST_PASS for i in b))
        print(f"   {name:26} {right(after):3} right, {len(f):2} fixed, {len(b):2} broken, {table[name][3]} of them must pass")
    assert table == {"ask for thorough answers": (69, 0, 21, 1), "ask for numbered steps": (99, 9, 0, 0),
                     "ask for JSON only": (96, 6, 0, 0), "delete the ALWAYS line": (95, 10, 5, 5),
                     "offer a person when asked": (100, 10, 0, 0)}, table
    lines, kept = improve(PROMPT)
    best = run("new", lines)
    low, high = (round(100 * x, 1) for x in change(old, best)[1:])
    print(f"   kept: {', '.join(kept)}: {right(best)} right, against today {low:+} to {high:+} points")
    print(f"   the old model with the new prompt: {right(run('old', lines))} right")
    assert kept == ["ask for numbered steps", "ask for JSON only", "offer a person when asked"] and right(best) == 115
    assert (len(compare(old, best)[0]), len(compare(old, best)[1]), low, high) == (25, 0, 13.6, 28.1)
    assert right(run("old", lines)) == 95 and ALWAYS not in lines

    print("\n4. The next step")
    state = {"ends": OLD_ENDS, "errors": [], "must_pass_broken": [], "low": low / 100, "canary": "not started"}
    for today in (date(2026, 12, 26), date(2027, 1, 14), date(2027, 1, 15)):
        print(f"   {today}, {(OLD_ENDS - today).days} days left: {next_step(state, today)}")
    assert next_step(state, date(2027, 1, 14)) == "start the canary"
    assert next_step(state, date(2027, 1, 15)) == "ask for a decision"
    assert next_step({**state, "low": -0.101}, date(2026, 12, 26)) == "repair the prompt"
    assert next_step({**state, "canary": "go on"}, date(2027, 1, 21)) == "give it to everybody"
    assert (OLD_ENDS - date(2026, 12, 26)).days == 27

    print("\n5. The output limit")
    limits = {}
    for limit in (400, 600, 800, 1000):
        limits[limit] = right(run_with_limit("old", PROMPT, limit)), right(run_with_limit("new", lines, limit))
        print(f"   max_tokens {limit:4}: old {limits[limit][0]}, new {limits[limit][1]}")
    assert limits == {400: (87, 81), 600: (90, 103), 800: (90, 113), 1000: (90, 115)}

    print("\n6. Two judges")
    verdicts = {name: (right(judge(name, old)), right(judge(name, best))) for name in ("mild", "strict")}
    for name, (a, b) in verdicts.items():
        print(f"   {name:6} judge: old model {a}, new model {b}")
    assert verdicts == {"mild": (101, 118), "strict": (80, 104)}

    print("\n7. One request, 3,000 tokens in and 300 out")
    before = dollars(3000, 300, (5, 25))
    rows = {"old": before, "new, price only": dollars(3000, 300, (4, 20)), "new, 35% more tokens": dollars(3000, 300, (4, 20), 1.35),
            "and 200 thinking tokens": dollars(3000, 300, (4, 20), 1.35, 200)}
    for name, value in rows.items():
        print(f"   {name:25} ${value:.4f}  {value / before - 1:+.0%}")
    assert [round(100 * (v / before - 1)) for v in rows.values()] == [0, -20, 8, 26]

    print("\n8. Repaired on 60 cases, checked on 60 others")
    seen, unseen = CASES[::2], CASES[1::2]
    failed = [i for i, ok in run("new", PROMPT, seen).items() if not ok]
    scores = {}
    for name, prompt in (("old prompt", PROMPT), ("answers pasted in", PROMPT + [pasted(i) for i in failed]), ("three edits", lines)):
        scores[name] = right(run("new", prompt, seen)), right(run("new", prompt, unseen))
        print(f"   {name:18} seen {scores[name][0]}, unseen {scores[name][1]}")
    assert scores == {"old prompt": (43, 47), "answers pasted in": (60, 47), "three edits": (57, 58)}

    assert all(fault("new", lines, c) in (None, "wrong fact") for c in CASES)
    print("\nall numbers of the lesson check out")


if __name__ == "__main__":
    main()
