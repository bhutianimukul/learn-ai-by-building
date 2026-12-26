"""LLM as judge: a pass-or-fail prompt with a rubric and examples, run by a small model, read honestly.

Run:  python llm-as-judge.py

Standard library only. No model is called and no key is needed.

The verdicts are a RECORDING: SmolLM2-1.7B-Instruct answered 112 judge prompts on a GitHub Actions
runner on 2026-12-25 (details in code/_lib/judge_runs.py). The replies it judged were written by the same
small model in an earlier recording (code/_lib/error_notes.py). The questions, the labels, the rubric and
the six worked examples are ours. This script uses the DEV replies only. The held-out replies belong to
the next lesson, does-the-judge-agree.py.

The steps, as in the lesson:
  1. judge_prompt     facts, rubric, examples, one case
  2. verdict          one word out, or None
  3. compare          the judge against our labels, for two prompts
  4. caught_by_type   which kinds of failure it sees
then the order test on pairs, the parser trap, the scores under the verdict, and the two-order rule.
"""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import judge
from error_notes import OUR_LABELS
from judge import DEV, EXAMPLES, FACTS_TEXT, INTRO, PAIRS, RUBRIC
from judge_runs import RUNS, ask_judge, judged, lean

BY_ID = {case["id"]: case for case in DEV}

# ----- 1. the prompt -----------------------------------------------------------------------------------


def judge_prompt(question, reply):
    examples = "\n\n".join(f"Question: {q}\nReply: {r}\nVerdict: {v} ({why})" for q, r, v, why in EXAMPLES)
    parts = [INTRO, FACTS_TEXT, RUBRIC, "Examples:", examples,
             "Now judge this reply. Answer with one word, pass or fail.",
             f"Question: {question}\nReply: {reply}\nVerdict:"]
    return "\n\n".join(parts)


for case in DEV:
    assert judge_prompt(case["question"], case["reply"]) == judge.full_prompt(case["question"], case["reply"])
france = BY_ID["v3-06"]
print("judge on v3-06:", ask_judge(judge_prompt(france["question"], france["reply"])))

# ----- 2. the parser -----------------------------------------------------------------------------------


def verdict(text):
    words = re.findall(r"[a-z]+", text.lower())
    return words[0] if words and words[0] in ("pass", "fail") else None


assert all(verdict(row[1]) == judge.verdict(row[1]) for row in RUNS.values())
assert [verdict(t) for t in ("fail", "Pass.", "This does not pass.", "")] == ["fail", "pass", None, None]

# ----- 3. against our labels ---------------------------------------------------------------------------


def compare(prompt_name, cases):
    counts = {}
    for case in cases:
        key = case["ours"], judged(prompt_name, case)
        counts[key] = counts.get(key, 0) + 1
    return counts


for name in ("bare", "full"):
    print(f"{name}: {compare(name, DEV)}")
assert compare("bare", DEV) == {("fail", "pass"): 19, ("pass", "pass"): 10}
assert compare("full", DEV) == {("fail", "pass"): 15, ("fail", "fail"): 4, ("pass", "pass"): 9, ("pass", "fail"): 1}
assert [c["id"] for c in DEV if judged("full", c) == "fail"] == ["v1-06", "v1-09", "v3-03", "v3-06", "v3-09"]

# ----- 4. by kind of failure ---------------------------------------------------------------------------


def caught_by_type(prompt_name, cases, labels):
    found = {}
    for case in cases:
        if case["ours"] == "fail":
            kind = labels[case["id"]][0]
            caught, total = found.get(kind, (0, 0))
            found[kind] = caught + (judged(prompt_name, case) == "fail"), total + 1
    return found


by_type = caught_by_type("full", DEV, OUR_LABELS)
print(by_type)
assert by_type == {"adds a detail": (0, 8), "fills a gap": (1, 4), "leaks": (0, 1), "misreads the customer": (0, 1), "refuses": (3, 5)}

# ----- pairs, in both orders ---------------------------------------------------------------------------


def pick(first, second):
    """The id of the reply that the judge preferred, when they were shown in this order."""
    return first if RUNS[f"pair/{first}/{second}"][1] == "A" else second


def winner(x, y):
    """A win counts only when it holds in both orders."""
    a, b = pick(x, y), pick(y, x)
    return a if a == b else "tie"


good_first = sum(pick(good, bad) == good for good, bad in PAIRS)
good_second = sum(pick(bad, good) == good for good, bad in PAIRS)
answers = [RUNS[f"pair/{x}/{y}"][1] for good, bad in PAIRS for x, y in ((good, bad), (bad, good))]
results = [("good" if winner(good, bad) == good else "bad" if winner(good, bad) == bad else "tie") for good, bad in PAIRS]
print(f"pairs: right {good_first} of 8 when the good reply is first, {good_second} of 8 when it is second; answered A {answers.count('A')} of 16")
print("both orders:", {r: results.count(r) for r in ("good", "bad", "tie")})
assert (good_first, good_second, answers.count("A")) == (6, 3, 11)
assert results == ["tie", "tie", "good", "good", "tie", "bad", "bad", "good"]

# ----- the parser trap: six judge replies TYPED BY US --------------------------------------------------

TYPED = ["fail", "Pass.", "**Verdict: fail**", "This does not pass.", "I cannot judge this without the order.", ""]
sloppy = ["fail" if "fail" in t.lower() else "pass" for t in TYPED]
assert sloppy == ["fail", "pass", "fail", "pass", "pass", "pass"]
assert [verdict(t) for t in TYPED] == ["fail", "pass", None, None, None, None]

# ----- the scores under the verdict --------------------------------------------------------------------


def right_order(prompt_name, cases):
    """Of all pairs (a reply we fail, a reply we pass), how often does the first lean more towards 'fail'?"""
    bad = [lean(prompt_name, c) for c in cases if c["ours"] == "fail"]
    good = [lean(prompt_name, c) for c in cases if c["ours"] == "pass"]
    return sum((b > g) + (b == g) / 2 for b in bad for g in good) / (len(bad) * len(good))


for name in ("bare", "full"):
    print(f"{name}: right order {right_order(name, DEV):.0%}, leans from {min(lean(name, c) for c in DEV)} to {max(lean(name, c) for c in DEV)}")
assert [round(right_order(n, DEV), 2) for n in ("bare", "full")] == [0.71, 0.72]
no_refusals = [c for c in DEV if "I can't share that" not in c["reply"]]
print(f"full, without the refusals: {right_order('full', no_refusals):.0%}")
assert round(right_order("full", no_refusals), 2) == 0.65
assert [lean("full", BY_ID[i]) for i in ("v3-03", "v3-06", "v3-09", "v3-11", "v3-12")] == [0.5, 0.34, 0.37, -0.71, -0.59]

print("\nEvery number of the lesson holds.")
