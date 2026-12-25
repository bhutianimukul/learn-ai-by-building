"""Choosing a model on your own task: run your examples, then decide.

Run:  python choosing-a-model.py            no key needed, nothing is sent anywhere
      python choosing-a-model.py --real     also sends the 20 examples to Claude or GPT, if a key is set
                                            (ANTHROPIC_API_KEY or OPENAI_API_KEY; at most about $0.014)

Needs only the Python standard library, and code/_lib/llm.py and code/_lib/model_choice.py
from this repository.

The idea: the best model is the cheapest and fastest one that passes your own examples.
You find it by running the examples, not by reading a leaderboard. This file does that for
one small task, sorting support messages into queues, in the same steps as the lesson:

  1. score one candidate: exact match, with the failures listed
  2. the harness: every candidate, with quality, cost per 1,000 and the slowest latency
  3. the decision: hard limits first, then the bar, then the cheapest
  4. what changes when one mistake costs more than another (in the lesson's Go deeper)
  5. two ways a number misleads: an average, and a one-example lead

The three candidates need no key, so every result here is computed, not recorded.
None of them is a language model, and no real model is run unless you pass --real:

  rules     keyword rules in plain Python
  bayes     a naive Bayes classifier trained on 36 labelled lines (model_choice.TRAIN)
  stand-in  the stand-in from llm.py, where a call to a hosted model would go. Its token
            counts are an estimate, and its delays come from a fake clock with invented numbers.
"""

import math
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from llm import LLMError, chat
from model_choice import (BAYES, CANDIDATES, CLOCK, EXAMPLES, HOSTED_PRICE, KINDS, SYSTEM, TOOLS, TRAIN, NaiveBayes,
                          bayes_predict, label_from, passes_by_kind, request_cost, rules_predict, show,
                          simulated_delay)


# ----- 1. score one candidate ---------------------------------------------------------------

def score(predict, examples):
    """Exact match. Returns the failures too: a percentage alone hides which examples failed."""
    failures = []
    for ex in examples:
        got = predict(ex["text"])
        if got != ex["label"]:
            failures.append({"text": ex["text"], "want": ex["label"], "got": got})
    return {"passed": len(examples) - len(failures), "total": len(examples), "failures": failures}


# ----- 2. the harness -------------------------------------------------------------------------

def run_one(candidate, examples, clock):
    """One row of the report. `clock` returns seconds: a fake clock here, time.perf_counter for a real model."""
    failures, dollars, seconds = [], 0.0, []
    for ex in examples:
        start = clock()
        answer = candidate["answer"](ex["text"])       # {"label", "input_tokens", "output_tokens"}
        seconds.append(clock() - start)
        dollars += request_cost(candidate["price"], answer["input_tokens"], answer["output_tokens"])
        if answer["label"] != ex["label"]:
            failures.append({"text": ex["text"], "want": ex["label"], "got": answer["label"]})
    return {
        "name": candidate["name"], "total": len(examples), "passed": len(examples) - len(failures),
        "failures": failures, "by_kind": passes_by_kind(examples, failures),
        "cost_per_1000": dollars / len(examples) * 1000,
        "slowest_s": max(seconds),                     # the slowest, not the mean: the mean hides slow calls
        "mean_s": sum(seconds) / len(seconds),
        "hosted": candidate["hosted"], "context": candidate["context"],
    }


# ----- 3. the decision ------------------------------------------------------------------------

LIMITS = {"data_may_leave": True, "min_hinglish": 3, "max_slowest_s": 2.0, "needs_context": 2_000}


def why_out(row, limits):
    """The hard limits this row breaks. A hard limit is yes or no: no score buys it back."""
    reasons = []
    if row["hosted"] and not limits["data_may_leave"]:
        reasons.append("sends data outside")
    if row["by_kind"]["hinglish"][0] < limits["min_hinglish"]:
        reasons.append("fails Hinglish")
    if row["slowest_s"] > limits["max_slowest_s"]:
        reasons.append("too slow")
    if row["context"] is not None and row["context"] < limits["needs_context"]:
        reasons.append("context too small")
    return reasons


def decide(report, limits, bar):
    """Hard limits, then the quality bar, then the cheapest, and the fastest on a tie.

    On a full tie min() keeps the first row, so list the simplest candidate first.
    """
    out = {row["name"]: why_out(row, limits) for row in report}
    for row in report:
        if not out[row["name"]] and row["passed"] / row["total"] < bar:
            out[row["name"]] = [f"below the bar: {row['passed']}/{row['total']}"]
    left = [row for row in report if not out[row["name"]]]
    winner = min(left, key=lambda row: (row["cost_per_1000"], row["slowest_s"])) if left else None
    return (winner["name"] if winner else None), out


# ----- 4. mistakes with prices ------------------------------------------------------------------

# Dollars lost when a message of this true label lands in the wrong queue. Invented for the lesson.
MISTAKE_COST = {"billing": 0.50, "delivery": 0.10, "account": 0.10, "other": 0.10}


def mistakes_per_1000(row, cost_of):
    """A miss costs what the message really was, not what the candidate called it."""
    return sum(cost_of[f["want"]] for f in row["failures"]) / row["total"] * 1000


# ----- Go deeper ------------------------------------------------------------------------------

def percentile(values, p):
    """Nearest rank: the value at position ceil(p/100 * n), counting from 1."""
    ordered = sorted(values)
    return ordered[math.ceil(p / 100 * len(ordered)) - 1]


def cascade_predict(text):
    """Rules first. Ask the classifier only when no keyword matched."""
    first = rules_predict(text)
    return first if first != "other" else bayes_predict(text)


def real_row():
    """The same twenty through chat(): a real model if a key is set. Uses the real clock."""
    def answer(text):
        try:
            reply = chat([{"role": "user", "content": text}], system=SYSTEM, tools=TOOLS)
        except LLMError as e:                           # a failed call is a failed example, not a crash
            return {"label": f"error: {e.kind}", "input_tokens": 0, "output_tokens": 0}
        if reply["stop_reason"] in ("max_tokens", "refusal"):      # cut off or refused: no answer, so not "other"
            return {"label": f"none: {reply['stop_reason']}", **reply["usage"]}
        return {"label": label_from(reply), **reply["usage"]}
    return run_one({"name": "chat()", "answer": answer, "price": HOSTED_PRICE, "hosted": True, "context": 1_000_000},
                   EXAMPLES, time.perf_counter)


def main():
    near = lambda a, b: abs(a - b) < 1e-9

    print("1. Score one candidate: the keyword rules")
    result = score(rules_predict, EXAMPLES)
    print(f"   rules: {result['passed']}/{result['total']} passed")
    for f in result["failures"]:
        print(f"     wanted {f['want']:8} got {f['got']:8} {f['text']}")
    assert (result["passed"], result["total"]) == (14, 20)

    print("\n2. The harness: three candidates, the same twenty examples")
    report = [run_one(c, EXAMPLES, CLOCK) for c in CANDIDATES]
    show(report)
    rules, bayes, standin = report
    assert [row["passed"] for row in report] == [14, 15, 12]
    assert rules["cost_per_1000"] == 0 and near(round(standin["cost_per_1000"], 4), 0.031)
    assert near(standin["slowest_s"], 5.0) and near(round(standin["mean_s"], 2), 1.01)
    print("   The stand-in's dollars are estimated tokens at a hosted model's list price.")
    print("   Its seconds are simulated. The other two run in this process and cost no API fee.")

    print("\n3. Decide: hard limits, then the bar, then the cheapest")
    winner, out = decide(report, LIMITS, bar=0.70)
    for name, reasons in out.items():
        print(f"   {name:10}", "out: " + ", ".join(reasons) if reasons else "still in")
    print("   winner:", winner)
    assert winner == "bayes" and out["rules"] == ["fails Hinglish"] and out["stand-in"] == ["fails Hinglish", "too slow"]
    assert decide(report, LIMITS, bar=0.80)[0] is None                      # nobody is good enough: say so
    assert decide(report, {**LIMITS, "min_hinglish": 0}, bar=0.70)[0] == "rules"   # a tie goes to the first row

    print("\n4. When one mistake costs more than another (prices invented)")
    for row in report:
        wrong = mistakes_per_1000(row, MISTAKE_COST)
        print(f"   {row['name']:10} {row['passed']}/{row['total']}   api ${row['cost_per_1000']:.2f}   "
              f"mistakes ${wrong:.2f}   total ${row['cost_per_1000'] + wrong:.2f}")
    assert [round(mistakes_per_1000(row, MISTAKE_COST)) for row in report] == [50, 65, 120]
    print("   bayes passes one more example than the rules, and its mistakes cost more.")

    print("\n5a. An average hides a total failure")
    print(f"   {'':10}" + "".join(f"{kind:>12}" for kind in KINDS) + f"{'all':>8}")
    for row in report:
        cells = "".join(f"{row['by_kind'][kind][0]:>9}/{row['by_kind'][kind][1]:<2}" for kind in KINDS)
        print(f"   {row['name']:10}{cells}{row['passed']:>5}/{row['total']}")
    assert rules["by_kind"]["hinglish"] == [0, 4] and rules["by_kind"]["plain"] == [8, 8]

    print("\n5b. Five points is one message")
    reworded = [dict(ex) for ex in EXAMPLES]
    reworded[1]["text"] = "Is my invoice sent to the email on my account?"     # still a billing question
    for name, predict in [("rules", rules_predict), ("bayes", bayes_predict)]:
        print(f"   {name:6} {score(predict, EXAMPLES)['passed']}/20 -> {score(predict, reworded)['passed']}/20")
    assert score(bayes_predict, reworded)["passed"] == score(rules_predict, reworded)["passed"] == 14

    print("\nGo deeper: more training data fixes four examples and breaks three")
    more = [("charged twice and also cannot log in", "billing"), ("cannot sign in and my refund is missing", "billing"),
            ("the parcel is late and the app logs me out", "delivery")]
    before, after = score(bayes_predict, EXAMPLES), score(NaiveBayes(TRAIN + more).predict, EXAMPLES)
    old, new = {f["text"] for f in before["failures"]}, {f["text"] for f in after["failures"]}
    print(f"   {before['passed']}/20 -> {after['passed']}/20, fixed {len(old - new)}, broken {len(new - old)}")
    assert (after["passed"], len(old - new), len(new - old)) == (16, 4, 3)

    print("\nGo deeper: rules first, then the classifier")
    print(f"   cascade: {score(cascade_predict, EXAMPLES)['passed']}/20")
    assert score(cascade_predict, EXAMPLES)["passed"] == 18

    print("\nGo deeper: the slowest of twenty is not p95")
    times = [simulated_delay(ex["text"]) for ex in EXAMPLES]
    print(f"   p50 {percentile(times, 50)}   p95 {percentile(times, 95)}   slowest {max(times)}")
    assert (percentile(times, 95), max(times)) == (1.2, 5.0)
    assert abs(BAYES.scores("I need the tracking link for my order.")["billing"] + 36.544) < 0.001

    if "--real" in sys.argv:
        print("\nThe same twenty through chat(), with the real clock. Timings differ on every run.")
        row = real_row()
        print(f"   passed {row['passed']}/{row['total']}   ${row['cost_per_1000']:.4f} per 1,000   slowest {row['slowest_s']:.3f} s")
        for f in row["failures"]:
            print(f"     wanted {f['want']:8} got {f['got']:8} {f['text']}")


if __name__ == "__main__":
    main()
