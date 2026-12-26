"""Regression gates in CI: compare two eval runs and answer with an exit code.

Run:  python regression-gates-in-ci.py
          shows every number of the lesson and asserts it
      python regression-gates-in-ci.py --main main.json --new new.json --must-pass must-pass.txt
          the gate itself, as a CI job calls it. Copy this file and code/_lib/ci_gate.py side by side to use it

      main.json, new.json   one eval run each: {"example id": 1 or 0, or null when no grade came back}
      --must-pass           a text file with one example id per line. Optional

Exit code: 0 the change may merge (read the report: it may say "unclear"), 1 a regression, 2 no usable evidence.

No key needed, nothing is sent anywhere. Needs only the Python standard library.

What is real and what is not. RUN_A and RUN_B are grades of recorded replies of a small model to 100 messages.
The pull requests that measure the gate are SIMULATED from settings at the top of imaginary_pr() in ci_gate.py.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and the rest in Go deeper:
  1. compare two runs, example by example
  2. the verdict: evidence first, then must-pass, then the range of the change
  3. the report and the exit code
  4. measure the gate: false alarms and misses
  5. ten small steps down
  6. the timeouts that raise the score
  7. count the flips, a fixed bar, and "re-run until green"
"""
import argparse
import json
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parent))
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from ci_gate import RUN_A, RUN_B, change_range, imaginary_pr, rate

EXIT = {"pass": 0, "unclear": 0, "fail": 1, "no evidence": 2}


# ----- 1. compare ------------------------------------------------------------------------------

def compare(main, new, must_pass=()):
    names = sorted(set(main) | set(new) | set(must_pass))
    missing = [k for k in names if main.get(k) is None or new.get(k) is None]
    both = [k for k in names if k not in missing]
    return {"n": len(both), "missing": missing,
            "main_passed": sum(main[k] for k in both), "new_passed": sum(new[k] for k in both),
            "broke": [k for k in both if main[k] > new[k]],
            "fixed": [k for k in both if main[k] < new[k]],
            "must_failed": [k for k in both if k in must_pass and not new[k]]}


# ----- 2. the verdict --------------------------------------------------------------------------

def verdict(facts):
    if facts["missing"] or not facts["n"]:
        return "no evidence", f"{len(facts['missing'])} examples have no grade on one side"
    if facts["must_failed"]:
        return "fail", "must-pass examples failed: " + ", ".join(facts["must_failed"])
    low, high = change_range(facts["main_passed"], facts["new_passed"], facts["n"])
    if high < 0:
        return "fail", f"the change is between {100 * low:+.1f} and {100 * high:+.1f} points: all of it is a drop"
    if facts["new_passed"] < facts["main_passed"]:
        return "unclear", f"lower, but the change could be anything from {100 * low:+.1f} to {100 * high:+.1f} points"
    return "pass", "not lower than main"


# ----- 3. the report and the exit code ---------------------------------------------------------

def gate(main, new, must_pass=(), say=print):
    facts = compare(main, new, must_pass)
    status, reason = verdict(facts)
    say(f"## Eval gate: {status}")
    say(f"- {reason}")
    if not facts["missing"]:
        say(f"- main {rate(facts['main_passed'], facts['n'])}, this change {rate(facts['new_passed'], facts['n'])}")
    say(f"- broke {len(facts['broke'])}: {', '.join(facts['broke'][:10]) or 'none'}")
    say(f"- fixed {len(facts['fixed'])}")
    return EXIT[status]


def any_drop(main, new):
    """The gate most people write first."""
    return int(sum(v or 0 for v in new.values()) < sum(v or 0 for v in main.values()))


# ----- 4. measure the gate ---------------------------------------------------------------------

def how_often_red(rule, n, drop, prs=500):
    """Of `prs` imaginary pull requests that break `drop` in 100, the share this rule stops."""
    return sum(rule(*imaginary_pr(seed, n, drop)) != 0 for seed in range(prs)) / prs


def quiet_gate(main, new):
    return EXIT[verdict(compare(main, new))[0]]


# ----- 7. go deeper ----------------------------------------------------------------------------

def flip_gate(main, new):
    f = compare(main, new)
    broke, fixed = len(f["broke"]), len(f["fixed"])
    return int(broke - fixed > 1.96 * math.sqrt(broke + fixed))


def wilson(passed, n, z=1.96):
    p, shrink = passed / n, 1 + z * z / n
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / shrink
    middle = (p + z * z / (2 * n)) / shrink
    return middle - half, middle + half


def bar_status(passed, n, bar):
    low, high = wilson(passed, n)
    return "above" if low >= bar else "below" if high < bar else "cannot tell"


def rerun_until_green(rule, n, drop, tries, prs=500):
    """The share of bad pull requests that get in when a red job may be run again."""
    got_in = 0
    for pr in range(prs):
        got_in += any(rule(*imaginary_pr(100_000 * t + pr, n, drop)) == 0 for t in range(tries))
    return got_in / prs


def demo():
    from eval_stats import FAMILY, GRADES_A, GRADES_B, clearly_better
    from eval_stats import wilson as wilson_there
    assert list(RUN_A.values()) == GRADES_A and list(RUN_B.values()) == GRADES_B
    assert [k[:-1] for k in RUN_A] == FAMILY

    print("1. Real grades: main runs prompt B, the pull request brings prompt A")
    facts = compare(RUN_B, RUN_A)
    assert (facts["main_passed"], facts["new_passed"], len(facts["broke"]), len(facts["fixed"])) == (32, 24, 14, 6)
    print("   broke:", facts["broke"])

    print("\n2 and 3. The gate, twice")
    assert gate(RUN_B, RUN_A) == 0 and verdict(facts)[0] == "unclear"
    print()
    assert gate(RUN_B, RUN_A, {"acco3d"}) == 1
    low, high = change_range(32, 24, 100)
    assert (round(100 * low, 1), round(100 * high, 1)) == (-20.4, 4.4)
    for a in range(0, 101, 4):                       # the same decision as clearly_better in eval_stats.py
        for b in range(0, 101, 4):
            assert (change_range(a, b, 100)[1] < -1e-12) == clearly_better(b, a, 100) or abs(change_range(a, b, 100)[1]) < 1e-9

    print("\n4. How often each gate is red, 500 imaginary pull requests per line")
    print("   examples  true drop   any drop   the range   the flips")
    table = {}
    for n in (100, 400):
        for drop in (0, 2, 5, 10, 20):
            table[n, drop] = [how_often_red(g, n, drop) for g in (any_drop, quiet_gate, flip_gate)]
            print(f"   {n:6d} {drop:9d}  " + "".join(f"{x:11.1%}" for x in table[n, drop]))
    assert table[100, 0] == [0.446, 0.0, 0.016] and table[100, 10] == [0.996, 0.302, 0.646]
    assert table[100, 5] == [0.904, 0.016, 0.228] and table[100, 20] == [1.0, 0.988, 0.994]
    assert table[400, 0] == [0.46, 0.0, 0.018] and table[400, 5] == [0.996, 0.298, 0.764]
    assert table[400, 10] == [1.0, 0.992, 1.0]

    print("\n5. Ten pull requests, each 8 of 400 lower than the one before")
    scores = [336 - 8 * i for i in range(11)]
    previous = [change_range(scores[i], scores[i + 1], 400)[1] < 0 for i in range(10)]
    release = [change_range(scores[0], scores[i + 1], 400)[1] < 0 for i in range(10)]
    print("   against the last merge: red on", sum(previous), "of 10. Against the last release: first red on number", release.index(True) + 1)
    assert sum(previous) == 0 and release.index(True) + 1 == 3 and scores[-1] == 256

    print("\n6. The 15 hardest examples time out")
    main, new = timeouts()
    graded = [v for v in new.values() if v is not None]
    print("   main", rate(sum(main.values()), 100), "| new, graded only", rate(sum(graded), len(graded)))
    assert (sum(main.values()), sum(graded), len(graded)) == (80, 70, 85)
    assert gate(main, new) == 2

    print("\n7. A fixed bar of 90%, and re-running")
    assert wilson(46, 50) == wilson_there(46, 50)
    for passed, n in [(46, 50), (34, 34), (35, 35), (96, 100), (83, 100)]:
        low, high = wilson(passed, n)
        print(f"   {passed} of {n}: {low:.1%} to {high:.1%}  {bar_status(passed, n, 0.9)}")
    assert [bar_status(*x, 0.9) for x in [(46, 50), (34, 34), (35, 35), (96, 100), (83, 100)]] == [
        "cannot tell", "cannot tell", "above", "above", "below"]
    got_in = [rerun_until_green(flip_gate, 100, 10, tries) for tries in (1, 2, 3)]
    print("   a 10-point drop gets in, with 1, 2, 3 tries:", [f"{x:.0%}" for x in got_in])
    assert [round(x, 2) for x in got_in] == [0.35, 0.59, 0.71], got_in
    cost = 200 * 2 * (1000 * 2.00 + 200 * 10.00) / 1e6
    print(f"   one gate run, 200 examples, both sides, 1,000 tokens in and 200 out at $2 and $10: ${cost:.2f}")
    assert round(cost, 2) == 1.60


def timeouts():
    """Stand-in runs. Main passes 80 of 100. On the new side 15 examples never come back."""
    main = {f"e{i:03d}": int(i < 80) for i in range(100)}
    new = {f"e{i:03d}": (None if i >= 85 else int(i < 70)) for i in range(100)}
    return main, new


def command_line():
    parser = argparse.ArgumentParser(description="Compare two eval runs. Exit code 0, 1 or 2.")
    parser.add_argument("--main")
    parser.add_argument("--new")
    parser.add_argument("--must-pass")
    args = parser.parse_args()
    if not args.main and not args.new:
        return demo()
    try:
        main, new = (json.loads(Path(p).read_text(encoding="utf-8")) for p in (args.main, args.new))
        lines = Path(args.must_pass).read_text(encoding="utf-8").split("\n") if args.must_pass else []
        return gate(main, new, {line.strip() for line in lines if line.strip()})
    except Exception as error:                       # a broken gate must not look like a green one
        print(f"## Eval gate: no evidence\n- the gate itself failed: {type(error).__name__}: {error}")
        return EXIT["no evidence"]


if __name__ == "__main__":
    sys.exit(command_line())
