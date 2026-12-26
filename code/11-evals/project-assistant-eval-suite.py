"""Project: the assistant gets an eval suite.

Run:  python project-assistant-eval-suite.py                the whole lesson, with every number asserted
      python project-assistant-eval-suite.py gate rule      the gate alone: may this version replace the live one?
      python project-assistant-eval-suite.py gate check     the exit code is 0 (may merge), 1 (worse) or 2 (cannot tell)

No key needed, nothing is sent anywhere. Needs only the Python standard library.

The replies are a RECORDING of SmolLM2-1.7B-Instruct, a small model (code/_lib/cited_runs.py, 2026-12-25). The handbook,
the questions and the wanted answers are ours, written before any model answered. The "word judge" is a rule that
compares words. It stands where a model judge would stand.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 and 8 in Go deeper:
  1. name every failure and count           5. the judge inside the product
  2. the score for each kind of question     6. a pull request that edits the eval set
  3. validate the judge                      7. the live pass rate, corrected for the judge's mistakes
  4. the gate                                8. the comment on the pull request
"""
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from assistant_suite import (CASES, HELD_CASES, MUST_PASS, PRACTICE_CASES, answer, by_slice, failure, gate, run_suite,
                             validate, word_judge)
from judge import HELD
from judge_runs import judged
from judge_scores import corrected_range, rates, table, true_pass_rate, wilson

QUESTION = {c["id"]: c["question"] for c in CASES}


def comment(main, new, must_pass=MUST_PASS):
    """What the job writes under the pull request: the lost questions first, those that must pass on top."""
    a, b = main["grades"], new["grades"]
    lost = sorted((i for i in a if a[i] > b[i]), key=lambda i: (i not in must_pass, i))
    won = [i for i in a if a[i] < b[i]]
    lines = [f"{sum(a.values())} -> {sum(b.values())} of {len(a)}. Lost {len(lost)}, won {len(won)}."]
    lines += [f"- {'MUST PASS: ' if i in must_pass else ''}{QUESTION[i]}" for i in lost[:5]]
    return lines + ([f"- and {len(lost) - 5} more"] if len(lost) > 5 else [])


def lesson():
    print("1. NAME AND COUNT")
    want = {"live": {"makes up an answer": 16, "wrong fact": 3, "search missed it": 1},
            "rule": {"refuses, though it could answer": 14, "makes up an answer": 3, "search missed it": 1},
            "check": {"wrong fact": 3, "makes up an answer": 3, "refuses, though it could answer": 1, "search missed it": 1}}
    for version, counts in want.items():
        found = Counter(f for c in CASES if (f := failure(c, answer(version, c))))
        print(f"   {version:6}", dict(found.most_common()))
        assert found == counts, found

    print("\n2. BY KIND OF QUESTION")
    runs = {v: run_suite(v) for v in want}
    slices = {v: by_slice(r["grades"]) for v, r in runs.items()}
    for v, s in slices.items():
        print(f"   {v:6} total {sum(runs[v]['grades'].values())} of 36   known {s['known'][0]} of 20   unknown {s['unknown'][0]} of 16")
    assert slices == {"live": {"known": (16, 20), "unknown": (0, 16)}, "rule": {"known": (5, 20), "unknown": (13, 16)},
                      "check": {"known": (15, 20), "unknown": (13, 16)}}
    held = {v: by_slice(r["grades"], HELD_CASES) for v, r in runs.items()}
    print("   held-out half only:", held)
    assert held["live"] == {"known": (8, 10), "unknown": (0, 8)} and held["check"] == {"known": (7, 10), "unknown": (6, 8)}

    print("\n3. VALIDATE THE JUDGE")
    for name, cases, counts in (("practice", PRACTICE_CASES, (7, 3, 0, 8)), ("held out", HELD_CASES, (7, 3, 1, 7))):
        catch, clear, t = validate(word_judge, cases)
        low, high = wilson(t["caught"], t["caught"] + t["missed"])
        print(f"   {name}: catches {catch:.0%} ({low:.0%} to {high:.0%}), clears {clear:.1%}   {t}")
        assert tuple(t.values()) == counts
    model = table([c["ours"] for c in HELD], [judged("full", c) for c in HELD])
    print("   a real small model as judge, on another app:", model, [f"{r:.0%}" for r in rates(model)])
    assert model == {"caught": 2, "missed": 9, "false_alarms": 0, "cleared": 8}

    print("\n4. THE GATE")
    results = {v: gate(runs["live"], runs[v]) for v in ("rule", "check")}
    print("  ", results)
    assert results == {"rule": (1, ["must pass, and fails: a19", "known: 11 lost, 0 won"]), "check": (0, [])}

    print("\n5. THE JUDGE INSIDE THE PRODUCT")
    given = [(c, r) for c in CASES if word_judge(c, r := answer("check", c)) is not None]
    passed = sum(word_judge(c, r) == "pass" for c, r in given)
    right = sum(failure(c, r) == "" for c, r in given)
    print(f"   answers {len(given)}, the judge passes {passed}, really right {right}")
    assert (len(given), passed, right) == (21, 21, 15)

    print("\n6. A SMALLER SET")
    lost = [i for i in runs["live"]["grades"] if runs["live"]["grades"][i] > runs["rule"]["grades"][i]]
    kept = [c for c in CASES if c["id"] not in lost]
    small = run_suite("rule", kept)
    print(f"   {sum(small['grades'].values())} of {len(kept)}", gate(runs["live"], small))
    assert (sum(small["grades"].values()), len(kept)) == (18, 25) and gate(runs["live"], small)[0] == 2
    assert gate(run_suite("live", kept), small, kept, [i for i in MUST_PASS if i not in lost])[0] == 0

    print("\n7. THE LIVE RATE, CORRECTED")
    catch, clear, t = validate(word_judge, PRACTICE_CASES)
    says = sum(word_judge(c, answer("live", c)) == "pass" for c in HELD_CASES) / len(HELD_CASES)
    truth = sum(failure(c, answer("live", c)) == "" for c in HELD_CASES) / len(HELD_CASES)
    fixed = true_pass_rate(says, catch, clear)
    low, high = corrected_range(says, t["caught"], 10, t["cleared"], 8)
    print(f"   the judge says {says:.0%}, corrected {fixed:.0%} ({low:.0%} to {high:.0%}), the written answers say {truth:.0%}")
    assert [round(100 * x) for x in (says, fixed, truth, low, high)] == [56, 37, 44, 0, 56]

    print("\n8. THE COMMENT")
    lines = comment(runs["live"], runs["rule"])
    print("   " + "\n   ".join(lines))
    assert lines[0] == "16 -> 18 of 36. Lost 11, won 13." and lines[1].startswith("- MUST PASS: May I read") and len(lines) == 7
    print("\nAll checks passed.")


if __name__ == "__main__":
    if sys.argv[1:2] == ["gate"]:
        old, new = run_suite("live"), run_suite(sys.argv[2])
        code, reasons = gate(old, new)
        print("\n".join(comment(old, new) + ["", *(reasons or ["No reason to stop."]), f"exit code {code}"]))
        sys.exit(code)
    lesson()
