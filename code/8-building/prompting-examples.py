"""Prompting 2: examples. Solved cases in a prompt, and what a model takes from them.

Run:  python prompting-examples.py           no key needed, nothing is sent anywhere
      python prompting-examples.py --real    also sends 20 short requests to Claude or GPT, if a key
                                             is set (ANTHROPIC_API_KEY or OPENAI_API_KEY; at most about
                                             $0.011 at the prices of December 2026)

Needs only the Python standard library, and code/_lib/llm.py and code/_lib/example_runs.py
from this repository.

The idea: a few solved cases placed before the real input steer a model (few-shot prompting).
They can carry the shape of a reply and the rule you meant, and also accidents of the list:
which answer is most common in it, and in what order the answers come. So every change to the
examples is scored on a labelled set, and judged against what reordering alone does.

What is real here. The replies in example_runs.py are a RECORDING of a small open model,
SmolLM2-1.7B-Instruct, run on GitHub Actions machines on 2026-12-25 with greedy decoding.
This file computes every number from that recording. It runs no model unless you pass --real,
and the makers of this course never ran it with a key, so it claims no result for Claude or GPT.

What the recording does not show. With no examples every reply was already one of the four
labels, so it does not show examples teaching the shape of a reply. It shows them changing
WHICH label is said, and no run tested why.

Two sets. DEV (40 inputs) is where everything was chosen. HELD (24 inputs) was run once at the
end, on a machine with a different processor. Compare variants inside one set only: a DEV score
beside a HELD score differs in subjects, in count and in machine at once.

The steps. The lesson builds 1 to 4 in Code along:
  1. examples as earlier turns of the conversation
  2. read the label, keep score, count what was said
  3. the lean: said minus true, per label
  4. is a difference bigger than what order alone does?
  5. two experiments: eight examples with one label, and eight with wrong labels
  6. Go deeper: calibration, examples chosen for each request, cost, and the held-out set
"""

import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from example_runs import (ABOUT, DEV, EXAMPLES, HELD, HELD_RUNS, INSTRUCTION, LABELS, MODEL, NA_SCORES, RUNS, SCORES,
                          TOKENS_IN, recorded_messages)
from llm import LLMError, chat


# ----- 1. examples as earlier turns ---------------------------------------------------------

def build_messages(instruction, examples, text):
    """Each example is a user message and the assistant's answer to it. The model cannot tell
    that it never wrote those answers, so a wrong label in an example is a silent bug."""
    messages = []
    for subject, label in examples:
        # The same format as the real input, down to the line break: the format is copied too.
        messages.append({"role": "user", "content": f"Commit: {subject}\nLabel:"})
        messages.append({"role": "assistant", "content": label})
    messages.append({"role": "user", "content": f"Commit: {text}\nLabel:"})
    messages[0]["content"] = instruction + "\n\n" + messages[0]["content"]
    return messages


# ----- 2. read the label and keep score -----------------------------------------------------

def read_label(reply):
    words = re.findall(r"[a-z]+", reply.lower())       # "Chore\n" gives ["chore"]
    return words[0] if words else ""


def score(replies, items=DEV):
    """A pass rate hides which answers the model favours, so the count of each answer comes back too."""
    wrong = []
    said = {name: 0 for name in LABELS + ["other"]}
    for item, reply in zip(items, replies):
        got = read_label(reply)
        said[got if got in LABELS else "other"] += 1
        if got != item["label"]:
            wrong.append({"text": item["text"], "label": item["label"], "got": got})
    return {"right": len(items) - len(wrong), "total": len(items), "wrong": wrong, "said": said}


# ----- 3. the lean ----------------------------------------------------------------------------

def lean(replies, items=DEV):
    """Per label: times said minus times true. Plus means the model says it too often."""
    said = score(replies, items)["said"]
    return {name: said[name] - sum(item["label"] == name for item in items) for name in LABELS}


# ----- 4. order noise -------------------------------------------------------------------------

ORDERS = ["k8", "fix_last", "chore_last"]              # the same eight examples in three orders


def right(variant):
    return score(RUNS[variant])["right"]


def order_noise(variants=ORDERS):
    rights = [right(v) for v in variants]
    return max(rights) - min(rights)


def beyond_noise(a, b):
    """A change in the examples counts only if it moves the score by more than reordering did."""
    return abs(right(a) - right(b)) > order_noise()


# ----- 6. calibration and nearest examples ----------------------------------------------------

def pick(scores):
    return LABELS[scores.index(max(scores))]


def calibrated(scores, na):
    # "N/A" is not a commit, so its scores are what the model and the prompt prefer before any
    # commit is read. Subtract that.
    return pick([s - n for s, n in zip(scores, na)])


def right_from_scores(variant, calibrate):
    na = NA_SCORES[variant]
    got = [calibrated(s, na) if calibrate else pick(s) for s in SCORES[variant]]
    return sum(g == item["label"] for g, item in zip(got, DEV))


def shared(a, b):
    return len(set(a.lower().split()) & set(b.lower().split()))


def nearest(text, pool, k):
    """The k pool examples that share the most words with the input. Ties keep the pool's order."""
    return sorted(pool, key=lambda example: shared(text, example[0]), reverse=True)[:k]


def main():
    print(f"RECORDING: {MODEL['name']}, {MODEL['machine']}, {MODEL['recorded']}, {MODEL['settings']}.")
    print("Not Claude or GPT. Every number below is computed here from the recorded replies.\n")

    print("1. Two examples make five messages")
    messages = build_messages(INSTRUCTION, EXAMPLES["k2"], "remove console logs")
    for m in messages:
        print("  ", m["role"].ljust(9), repr(m["content"]))
    assert [m["role"] for m in messages] == ["user", "assistant", "user", "assistant", "user"]
    for variant in RUNS:
        assert build_messages(*_parts(variant), DEV[0]["text"]) == recorded_messages(variant, DEV[0]["text"])

    print("\n2. and 3. Score, what was said, and the lean (said minus true)")
    for variant in RUNS:
        result = score(RUNS[variant])
        print(f"  {variant:10} {result['right']:2}/40  lean {str(lean(RUNS[variant])):52} {ABOUT[variant]}")
    assert [right(v) for v in ["k0", "k2", "k4", "k8"]] == [15, 25, 26, 25]
    assert score(RUNS["k0"])["said"]["feat"] == 31 and score(RUNS["k8"])["said"]["chore"] == 0
    # With no examples every reply was already a label, in both sets: the examples changed which one.
    assert score(RUNS["k0"])["said"]["other"] == 0 and score(HELD_RUNS["k0"], HELD)["said"]["other"] == 0
    assert (score(RUNS["k2"])["said"]["feat"], score(RUNS["k2"])["said"]["docs"]) == (14, 13)
    assert lean(RUNS["fix8"]) == {"fix": 13, "feat": 4, "docs": -7, "chore": -10}
    docs_right = {v: sum(read_label(r) == "docs" for r, d in zip(RUNS[v], DEV) if d["label"] == "docs") for v in ["k0", "k2", "k4"]}
    assert docs_right == {"k0": 1, "k2": 9, "k4": 2}, docs_right
    print("   docs right with 0, 2 and 4 examples:", docs_right, "(neither of the first two examples is docs)")

    print("\n4. The same eight examples in three orders")
    print("  ", {v: right(v) for v in ORDERS}, "-> order alone moves the score by", order_noise())
    assert [right(v) for v in ORDERS] == [25, 30, 33] and order_noise() == 8
    for a, b in [("k0", "k8"), ("k8", "varied"), ("k0", "policy"), ("k8", "policy_k8")]:
        print(f"   {a:7} {right(a):2}   {b:10} {right(b):2}   beyond the noise: {beyond_noise(a, b)}")
    assert beyond_noise("k0", "k8") and beyond_noise("k8", "policy_k8")
    assert not beyond_noise("k8", "varied") and not beyond_noise("k0", "policy")
    assert (right("policy"), right("k8"), right("policy_k8")) == (16, 25, 36)

    print("\n5. Two experiments")
    fix8, rotated = score(RUNS["fix8"]), score(RUNS["rotated"])
    print(f"   eight fix examples:   {fix8['right']}/40, said {fix8['said']}")
    print(f"   every label wrong:    {rotated['right']}/40, said {rotated['said']}")
    assert fix8["said"]["fix"] == 23 and fix8["right"] == 19
    assert rotated["right"] == 15 and rotated["said"]["fix"] == 0 and rotated["said"]["feat"] == 35

    print("\n6. Go deeper")
    for variant in ["policy", "fix8", "k8", "policy_k8"]:
        print(f"   calibration, {variant:10} {right_from_scores(variant, False)} -> {right_from_scores(variant, True)}")
    assert [right_from_scores(v, True) for v in ["policy", "fix8", "k8", "policy_k8"]] == [27, 27, 31, 34]
    # dict.fromkeys drops the one example that is in two of the lists: 19 solved cases, none twice.
    pool = list(dict.fromkeys(EXAMPLES["k8"] + EXAMPLES["varied"][2:] + EXAMPLES["fix8"][2:]))
    assert len(pool) == 19
    print("   nearest to 'fix typo in the readme':", nearest("fix typo in the readme", pool, 1))
    assert nearest("fix typo in the readme", pool, 1) == [("fix typo in contributing guide", "docs")]
    print("   tokens in per request:", {v: TOKENS_IN[v] for v in ["k0", "k8", "policy_k8"]})
    assert not {d["text"] for d in DEV} & {t for ex in EXAMPLES.values() for t, _ in ex}, "a test input is also an example"

    print("\n   The held-out set: 24 other subjects, run once, after everything above was decided.")
    print(f"   Its machine: {MODEL['held_machine']}. The 40 above: {MODEL['machine']}.")
    print("   So read these lines against each other, never against the lines for the 40.")
    for variant in HELD_RUNS:
        held = score(HELD_RUNS[variant], HELD)
        print(f"   {variant:10} {held['right']:2}/24   said {held['said']}")
    held_checks()

    if "--real" in sys.argv:
        real("k0")
    print("\nAll checks passed.")


def _parts(variant):
    from example_runs import INSTRUCTIONS
    return INSTRUCTIONS[variant], EXAMPLES[variant]


def held_checks():
    """Compare variants inside one set only: the two sets were run on machines with different processors."""
    held = {v: score(HELD_RUNS[v], HELD)["right"] for v in HELD_RUNS}
    assert held == {"k0": 8, "k4": 15, "k8": 15, "fix_last": 15, "chore_last": 18, "policy": 10, "policy_k8": 19}, held
    for runs, items, expected in [(RUNS, DEV, (1, 10, 21)), (HELD_RUNS, HELD, (2, 7, 11))]:
        r = {v: score(runs[v], items)["right"] for v in ["k0", "policy", "k8", "policy_k8"]}
        got = (r["policy"] - r["k0"], r["k8"] - r["k0"], r["policy_k8"] - r["k0"])
        print(f"   gains over no examples, inside the {len(items)}: words {got[0]}, examples {got[1]}, both {got[2]}")
        assert got == expected, got
    assert score(HELD_RUNS["k8"], HELD)["said"]["chore"] == 0       # as on the 40: never said in the first order


def real(variant):
    """20 requests, never more. A failed call is a wrong answer, not a crash."""
    items = DEV[:20]                                   # the first 20 inputs: five of each label
    assert all(sum(item["label"] == name for item in items) == 5 for name in LABELS)
    replies, answered_by = [], "nobody"
    for item in items:
        try:
            reply = chat(recorded_messages(variant, item["text"]))
            replies.append(reply["text"])
            answered_by = reply["model"]
        except LLMError as e:
            replies.append(f"error {e.kind}")
    result = score(replies, items)
    print(f"\n--real: {variant} answered by {answered_by}: {result['right']} of {result['total']}, said {result['said']}")


if __name__ == "__main__":
    main()
