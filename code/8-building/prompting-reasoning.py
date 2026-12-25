"""Prompting 3: reasoning. Three ways to answer the same problems, scored and billed.

Run:  python prompting-reasoning.py           no key needed, nothing is sent anywhere
      python prompting-reasoning.py --real    also sends 16 short requests to Claude or GPT, if a key
                                              is set (ANTHROPIC_API_KEY or OPENAI_API_KEY; at most about
                                              $0.01 at the prices of December 2026)

Needs only the Python standard library, and code/_lib/llm.py and code/_lib/reasoning_runs.py
from this repository.

The idea: a model writes one token at a time and works each token out from the tokens before
it. So an answer can use working only if the working was written first. There are three ways
to answer: at once (direct), after working written in the reply (steps), and after thinking
that the model was trained to do before it replies (think).

What is real here. The replies in reasoning_runs.py are a RECORDING of a small open model,
Qwen3-0.6B, run in a browser on 2026-12-25 with greedy decoding. This file computes every
score from that recording. It runs no model unless you pass --real, and the makers of this
course never ran it with a key, so it claims no result for Claude or GPT.

A warning about the `think` numbers. The model's own page says of thinking mode: "DO NOT use
greedy decoding, as it can lead to performance degradation and endless repetitions." The
recording used greedy decoding anyway, to get one fixed text, and stopped thinking runs at 1,000
tokens. So every thinking-mode score and token count printed below may be partly caused by those
settings. They describe this setup and are not a property of thinking. The recommended settings
were never run.

The steps. The lesson builds 1 to 3 in Code along, 4 and 5 in Break it, the rest in Go deeper:
  1. find the answer in a reply that also holds working
  2. score each way of answering, by kind of problem
  3. choose a way for each kind
  4. a tight output limit on a model that thinks
  5. answer first, explain after
  6. the bill: tokens for each right answer, and tokens that bought nothing
  7. vote over several sampled replies
  8. the chosen table on problems it was not chosen on
"""

import re
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from llm import LLMError, chat
from reasoning_runs import (EXTRA_RUNS, HELD_OUT, HELD_OUT_RUNS, KINDS, MODEL, MODES, OTHER_MODEL_RUNS, PROBLEMS,
                            RUNS, VOTES)


# ----- 1. find the answer -------------------------------------------------------------------

NUMBER = re.compile(r"\d[\d,]*(?:\.\d+)?")


def numbers(text):
    """Every number in a text, in order. "10,063" is one number."""
    found = []
    for raw in NUMBER.findall(text):
        raw = raw.replace(",", "")
        found.append(float(raw) if "." in raw else int(raw))
    return found


def visible(reply):
    """What a user would see. Thinking is not part of the answer, however many numbers it holds."""
    if "</think>" in reply:
        return reply.split("</think>")[-1]
    if "<think>" in reply:
        return ""                      # cut off while thinking: nothing was answered
    return reply


def final_answer(reply):
    """The number a reply ends on, or None.

    The rule is fixed before looking at results, because a different rule gives different scores.
    After the LAST "Answer:" marker, take the first line that has a number, and its last number.
    With no marker, take the last number in the visible text.
    """
    text = visible(reply)
    if "Answer:" in text:
        text = text.split("Answer:")[-1]
        lines = [line for line in text.split("\n") if numbers(line)]
        text = lines[0] if lines else ""
    found = numbers(text)
    return found[-1] if found else None


# ----- 2. score -----------------------------------------------------------------------------

def score(mode, kind=None, runs=RUNS, problems=PROBLEMS):
    """Right answers and output tokens. A total alone hides which kind of problem failed."""
    right = total = tokens = 0
    for problem in problems:
        if kind and problem["kind"] != kind:
            continue
        run = runs[mode][problem["id"]]
        total += 1
        right += final_answer(run["reply"]) == problem["answer"]
        tokens += run["out"]           # thinking is output: it is billed and it is waited for
    return {"right": right, "total": total, "tokens": tokens}


# ----- 3. choose a way for each kind ---------------------------------------------------------

def route(kind, modes=MODES, runs=RUNS, problems=PROBLEMS):
    """Most right answers first, then fewest tokens. Tuples compare left to right."""
    best_mode, best_key = None, None
    for mode in modes:
        result = score(mode, kind, runs, problems)
        key = (-result["right"], result["tokens"])
        if best_key is None or key < best_key:
            best_mode, best_key = mode, key
    return best_mode


def routed(table, runs, problems):
    """Score a fixed table of kind -> way on any set of problems."""
    right = tokens = 0
    for problem in problems:
        run = runs[table[problem["kind"]]][problem["id"]]
        right += final_answer(run["reply"]) == problem["answer"]
        tokens += run["out"]
    return {"right": right, "total": len(problems), "tokens": tokens}


# ----- 4. a tight output limit ---------------------------------------------------------------

def under_limit(limit, mode="think"):
    """Greedy picking gives the same text up to any limit, so a recorded run can be cut afterwards."""
    answered = right = billed = 0
    for problem in PROBLEMS:
        run = RUNS[mode][problem["id"]]
        billed += min(run["out"], limit)
        if run["out"] <= limit and not run["cut"]:
            answered += 1
            right += final_answer(run["reply"]) == problem["answer"]
    return answered, right, billed


# ----- 6. the bill ---------------------------------------------------------------------------

def bill(mode, runs=RUNS, problems=PROBLEMS):
    result = score(mode, runs=runs, problems=problems)
    wasted = sum(runs[mode][p["id"]]["out"] for p in problems
                 if final_answer(runs[mode][p["id"]]["reply"]) != p["answer"])
    per_right = result["tokens"] / result["right"] if result["right"] else None
    return {"tokens": result["tokens"], "per_right": per_right, "wasted": wasted}


# ----- 7. vote -------------------------------------------------------------------------------

def vote(replies):
    """The most common answer. `is not None`, because 0 is an answer too."""
    answers = [a for a in (final_answer(r) for r in replies) if a is not None]
    return Counter(answers).most_common(1)[0][0] if answers else None


def main(real=False):
    print(f"Recording: {MODEL['name']}, {MODEL['settings']}, {MODEL['recorded']}. Not Claude or GPT.")
    print("The think runs used greedy decoding, against the advice of the model's makers: read them as this setup's.\n")

    print(f"{'':11}" + "".join(f"{mode:>15}" for mode in MODES))
    for kind in KINDS + [None]:
        row = [score(mode, kind) for mode in MODES]
        print(f"{kind or 'all':11}" + "".join(f"{r['right']:>5}/{r['total']:<2} {r['tokens']:>6}" for r in row))
    assert [score(m)["right"] for m in MODES] == [8, 15, 15]
    assert [score(m)["tokens"] for m in MODES] == [220, 2198, 8812]
    assert score("think", "multi-step") == {"right": 0, "total": 5, "tokens": 4137}

    table = {kind: route(kind) for kind in KINDS}
    print("\nroute:", table, routed(table, RUNS, PROBLEMS))
    assert table == {"lookup": "direct", "two-step": "think", "multi-step": "steps", "big-sum": "think"}
    assert routed(table, RUNS, PROBLEMS) == {"right": 18, "total": 20, "tokens": 5016}

    print("\nA tight limit on thinking:")
    for limit in [64, 128, 256, 512, 1000]:
        answered, right, billed = under_limit(limit)
        print(f"  limit {limit:5}: {answered:2} of 20 answered, {right:2} right, {billed:5} tokens billed")
    assert under_limit(256) == (7, 7, 4443) and under_limit(64) == (0, 0, 1280)
    assert [final_answer(r["reply"]) for r in EXTRA_RUNS["think_long"].values()] == [240, 26, 12]

    print("\nAnswer first, explain after:")
    first = sum(final_answer(EXTRA_RUNS["explain"][p["id"]]["reply"].split("\n")[0]) == p["answer"] for p in PROBLEMS)
    end = score("explain", runs=EXTRA_RUNS)["right"]
    print(f"  right on the first line: {first} of 20.  Right at the end of the reply: {end} of 20.")
    assert (first, end) == (8, 14)

    print("\nThe bill:")
    for mode in MODES:
        b = bill(mode)
        print(f"  {mode:7} {b['tokens']:5} tokens  {b['per_right']:6.1f} per right answer  {b['wasted']:5} on wrong or missing answers")
    assert bill("think")["wasted"] == 4137 and round(bill("think")["per_right"], 1) == 587.5

    print("\nOther recordings on the same model:")
    for mode in ["told", "think_steps"]:
        print(f"  {mode:12} {score(mode, runs=EXTRA_RUNS)}")
    assert score("told", runs=EXTRA_RUNS)["right"] == 1
    assert score("think_steps", runs=EXTRA_RUNS) == {"right": 13, "total": 20, "tokens": 10273}

    wanted = {p["id"]: p["answer"] for p in PROBLEMS}
    voted = sum(vote([r["reply"] for r in runs]) == wanted[pid] for pid, runs in VOTES.items())
    single = sum(final_answer(r["reply"]) == wanted[pid] for pid, runs in VOTES.items() for r in runs)
    print(f"\nVoting: one sample right {single} of 50, the vote right {voted} of {len(VOTES)}.")
    assert (single, voted) == (27, 7)

    print("\nThe table on problems it was not chosen on:")
    print("  routed", routed(table, HELD_OUT_RUNS, HELD_OUT))
    print("  steps ", score("steps", runs=HELD_OUT_RUNS, problems=HELD_OUT))
    assert routed(table, HELD_OUT_RUNS, HELD_OUT) == {"right": 6, "total": 8, "tokens": 2534}
    assert score("steps", runs=HELD_OUT_RUNS, problems=HELD_OUT) == {"right": 6, "total": 8, "tokens": 821}

    print("\nAnother model, SmolLM2-1.7B-Instruct:")
    for mode in ["direct", "steps"]:
        print(f"  {mode:7} {score(mode, runs=OTHER_MODEL_RUNS)}")
    assert [score(m, runs=OTHER_MODEL_RUNS)["right"] for m in ["direct", "steps"]] == [6, 12]

    if real:
        ids = ["days", "sum", "pens", "eggs", "tank", "bus", "mul3x2", "add3"]
        ways = {"number only": "\nReply with the number only.",
                "work first": "\nWork out the calculation briefly, then write the last line as: Answer: <number>"}
        print("\nEight problems, asked two ways (16 requests):")
        for way, asked in ways.items():
            right = tokens = 0
            answered_by = "nobody"
            for problem in PROBLEMS:
                if problem["id"] not in ids:
                    continue
                try:
                    reply = chat([{"role": "user", "content": problem["question"] + asked}])
                except LLMError as e:              # a failed call is a wrong answer, not a crash
                    print(f"     {problem['id']:8} error: {e.kind}")
                    continue
                if reply["stop_reason"] != "end":  # cut off by the limit, or declined
                    print(f"     {problem['id']:8} stopped with: {reply['stop_reason']}")
                right += final_answer(reply["text"]) == problem["answer"]
                tokens += reply["usage"]["output_tokens"]
                answered_by = reply["model"]
            print(f"  {way:12} {right}/8 right   {tokens:5} output tokens   answered by {answered_by}")


if __name__ == "__main__":
    main(real="--real" in sys.argv)
