"""Structured output: JSON from a model three ways, and what none of them fixes.

Run:  python structured-output.py        no key needed, nothing is sent anywhere

Needs only the Python standard library and code/_lib/json_runs.py from this repository.

The idea. When code reads a model's reply, the reply must be data with a fixed shape. You can
ask for it in the prompt, you can validate each reply and ask again, or you can constrain the
loop that writes the reply: at every step, each token that would break the format gets
probability zero. The third way blocks every wrong token, so a reply that reaches its end has
the right shape. None of the three makes the values right: valid JSON is not correct JSON.

What is real here. json_runs.py holds two different things.
  * A RECORDING of a small open model, SmolLM2-135M-Instruct, run in a browser on 2026-12-25
    with greedy decoding: 100 support messages, two prompts, three ways. The constrained
    decoding in it was done by our own harness, with the grammar that is rebuilt below.
  * A second RECORDING, free decoding only, of SmolLM2-1.7B-Instruct on a GitHub Actions
    runner (CPU). Another machine, so its numbers are printed as their own table.
  * A TOY model: a lookup table with numbers we chose, to show the mechanism by hand.
This file runs no model. The makers of this course had no API key, so it claims no result
for Claude or GPT.

The steps. The lesson builds 1 to 4 in Code along, 5 in Break it, and 6 to 8 in Go deeper:
  1. allowed: which tokens may come next
  2. mask: zero for the others, and scale the rest up
  3. the loop, with and without the grammar, and with a token limit
  4. count the recording: invalid, valid but wrong, correct
  5. two experiments: a lower token limit, and a schema with no null
  6. the grammar as a state machine, one character at a time
  7. how hard the grammar pushed the model, and why the retries fixed nothing
  8. a repair in code, and what it cannot repair
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from json_runs import (AGAIN, EPS, GRAMMAR, GRAMMAR_NO_NULL, INPUTS, MODEL, NO_NULL_RUNS, OFF, OFF_RUNS, RUNNER, RUNNER_MODEL, RUNS, TOY_VALID,
                       VOCAB, alt, calls, cls, fits, lit, problem, replies, seq, toy_probs)

# ----- 1. which tokens may come next --------------------------------------------------------


def allowed(text):
    """The tokens that can follow `text` without leaving the schema.

    The test is on the text with the token added, not on the token alone: after {"urgent":
    the token {" is still a fine token, and a wrong continuation.
    """
    ok = [tok for tok in VOCAB if tok != "<end>" and fits(text + tok)]
    if text in TOY_VALID:                # the model may stop only when the object is whole
        ok.append("<end>")
    return ok


# ----- 2. the mask --------------------------------------------------------------------------

def mask(probs, ok):
    """Zero for every token not in `ok`. The rest keep their ratio and add up to 1 again."""
    kept = [p if tok in ok else 0.0 for p, tok in zip(probs, VOCAB)]
    total = sum(kept)                    # the share the model itself gave the allowed tokens
    return [p / total for p in kept]


# ----- 3. the loop --------------------------------------------------------------------------

def generate(model="chatty", grammar=True, max_tokens=12):
    """Greedy generation with the toy model. The grammar is one extra line in the loop."""
    tokens, text, shares = [], "", []
    while len(tokens) < max_tokens:
        probs = toy_probs(tokens, model)
        if grammar:
            ok = allowed(text)
            shares.append(round(sum(p for p, tok in zip(probs, VOCAB) if tok in ok), 4))
            probs = mask(probs, ok)
        best = VOCAB[probs.index(max(probs))]
        if best == "<end>":
            return {"text": text, "stop": "end", "kept": shares}
        tokens.append(best)
        text += best
    return {"text": text, "stop": "max_tokens", "kept": shares}


# ----- 4. count the recording ---------------------------------------------------------------

def verdict(reply, gold):
    """'invalid', 'wrong' (valid, but a value differs from the message) or 'correct'."""
    if problem(reply) is not None:       # the validator first: parsing an invalid reply would raise
        return "invalid"
    return "correct" if json.loads(reply) == gold else "wrong"


def count(texts, items=INPUTS):
    tally = {"invalid": 0, "wrong": 0, "correct": 0}
    for reply, item in zip(texts, items):
        tally[verdict(reply, item["gold"])] += 1
    return tally


# ----- 5. the experiments -------------------------------------------------------------------

def cut(run, limit):
    """The text the same greedy run gives with a lower token limit: the same tokens, fewer of them."""
    return "".join(tok for tok in run["tokens"][:limit] if tok != "<end>")


# ----- 6. the grammar as a state machine ----------------------------------------------------

def step(node, ch):
    """What must still follow after reading `ch`, or None when `ch` is not allowed here."""
    kind = node[0]
    if kind == "eps":
        return None
    if kind == "lit":
        return lit(node[1][1:]) if node[1][0] == ch else None
    if kind == "cls":
        return EPS if ch in node[1] else None
    if kind == "seq":
        rest = step(node[1], ch)
        return None if rest is None else seq(rest, *node[2:])
    left = [r for r in (step(option, ch) for option in node[1:]) if r is not None]
    return alt(*left) if left else None


def feed(node, text):
    for ch in text:
        if node is None:
            return None
        node = step(node, ch)
    return node


# ----- 7. how hard the grammar pushed -------------------------------------------------------

def forced(run, threshold=0.5):
    """(step, token taken, token the model wanted) where the allowed tokens had less than `threshold`."""
    return [(i, run["tokens"][i], run["wanted"].get(i)) for i, share in enumerate(run["kept"]) if share < threshold]


# ----- 8. a repair in code ------------------------------------------------------------------

KEYS = ["category", "order_id", "urgent"]


def repair(reply):
    """Drops unknown keys from a reply that is a JSON object. It never invents a value."""
    try:
        data = json.loads(reply)
    except ValueError:
        return reply
    if not isinstance(data, dict):
        return reply
    return json.dumps({k: data[k] for k in KEYS if k in data})


def main():
    print(f"Recording: {MODEL['name']}, {MODEL['settings']}, {MODEL['recorded']}")
    print("The toy model below is a lookup table, not a recording.\n")

    print("1. Which tokens may come next (toy)")
    for text in ["", '{"urgent":', '{"urgent": true', '{"urgent": true}']:
        print(f"   {text!r:20} -> {allowed(text)}")
    assert allowed("") == ['{"'] and allowed('{"urgent":') == [" true", " false"]
    assert allowed('{"urgent": true}') == ["<end>"]          # the end token only when the object is whole

    print("\n2. The mask (toy), after {\"urgent\":")
    probs = toy_probs(['{"', "urgent", '":'])
    after = mask(probs, allowed('{"urgent":'))
    for tok, p, q in zip(VOCAB, probs, after):
        if p or q:
            print(f"   {tok!r:9} {p:.2f} -> {q:.2f}")
    assert abs(dict(zip(VOCAB, after))[" true"] - 0.6) < 1e-9 and abs(sum(after) - 1) < 1e-9

    print("\n3. The loop (toy)")
    off, on, short = generate(grammar=False), generate(grammar=True), generate(grammar=True, max_tokens=4)
    print("   grammar off:", off["text"])
    print("   grammar on: ", on["text"], " share kept per step:", on["kept"])
    print("   limit of 4: ", short["text"], " stop:", short["stop"])
    assert off["text"] == 'Sure!{"urgent": yes}' and on["text"] == '{"urgent": true}'
    assert short == {"text": '{"urgent": true', "stop": "max_tokens", "kept": [0.3, 1.0, 1.0, 0.5]}   # every token allowed, and not JSON
    assert generate("unwilling", True)["text"] == '{"urgent": false}'      # a refusal turned into a confident value

    print("\n4. The recording: 100 messages, two prompts, three ways")
    table = {}
    for prompt in ["plain", "turns"]:
        for way in ["ask", "retry", "constrained"]:
            table[prompt, way] = count(replies(prompt, way))
            print(f"   {prompt:6} {way:12} {table[prompt, way]}   calls: {calls(prompt, way)}")
    assert table["plain", "ask"] == {"invalid": 100, "wrong": 0, "correct": 0}
    assert table["plain", "retry"] == {"invalid": 100, "wrong": 0, "correct": 0} and calls("plain", "retry") == 300
    assert table["plain", "constrained"] == {"invalid": 0, "wrong": 97, "correct": 3}
    assert table["turns", "ask"] == {"invalid": 3, "wrong": 90, "correct": 7}
    assert table["turns", "retry"] == {"invalid": 3, "wrong": 90, "correct": 7} and calls("turns", "retry") == 106
    assert table["turns", "constrained"] == {"invalid": 0, "wrong": 91, "correct": 9}      # valid is not correct

    print("\n5a. A limit of 20 tokens on the constrained replies (turns)")
    texts = [cut(run, 20) for run in RUNS["turns"]["constrained"]]
    print("   ", count(texts))
    assert count(texts)["invalid"] == 18
    # the ones that break are the ones in which the model wrote an order number
    assert all(json.loads(run["reply"])["order_id"] is not None
               for run, text in zip(RUNS["turns"]["constrained"], texts) if problem(text))

    print("\n5b. A schema with no null, on the 40 messages without an order number")
    ids = [json.loads(run["reply"])["order_id"] for run in NO_NULL_RUNS]
    print("    order numbers written:", {i: ids.count(i) for i in set(ids)})
    assert ids == ["K2210"] * 40                                           # the number in the prompt's example
    with_null = [json.loads(r)["order_id"] for r, item in zip(replies("turns", "constrained"), INPUTS) if item["gold"]["order_id"] is None]
    assert with_null.count(None) == 35 and with_null.count("K2210") == 5   # null allowed: possible, not certain

    print("\n6. The grammar, one character at a time")
    both = [r for p in RUNS for r in replies(p, "constrained")]
    assert all(feed(GRAMMAR, r) == EPS for r in both) and len(both) == 200
    assert all(feed(GRAMMAR_NO_NULL, run["reply"]) == EPS for run in NO_NULL_RUNS)
    assert feed(GRAMMAR, '{"category": "suspension"') is None
    print("   all 200 constrained replies are accepted by the grammar")

    print("\n7. How hard the grammar pushed")
    for prompt in ["plain", "turns"]:
        n = sum(1 for run in RUNS[prompt]["constrained"] if forced(run))
        print(f"   {prompt}: {n} of 100 runs have a step where the allowed tokens had under half")
    assert sum(1 for run in RUNS["plain"]["constrained"] if forced(run)) == 100
    assert sum(1 for run in RUNS["turns"]["constrained"] if forced(run)) == 4
    assert forced(RUNS["turns"]["constrained"][5]) == [(5, "hip", "usp"), (6, "ping", '",')]     # "suspension" became "shipping"
    same = sum(1 for run in RUNS["plain"]["retry"] if all(a["reply"] == run["attempts"][0]["reply"] for a in run["attempts"]))
    print(f"   plain, retry: {same} of 100 messages got the same invalid reply three times")
    assert same == 68
    assert [run["reply"] for run in AGAIN] == [run["reply"] for run in RUNS["turns"]["ask"]]    # the same decoder, twice

    print("\n8. A repair in code: drop unknown keys (plain, ask)")
    fixed = count([repair(r) for r in replies("plain", "ask")])
    print("   ", fixed)
    assert fixed == {"invalid": 75, "wrong": 25, "correct": 0}             # shape repaired, no value right

    print("\nTexts that are not support messages, under the grammar")
    for item, run in list(zip(OFF, OFF_RUNS["constrained"]))[:3]:
        print(f"   {item['text']!r} -> {run['reply']}")
    assert all(problem(run["reply"]) is None for run in OFF_RUNS["constrained"])
    assert sum(1 for run in OFF_RUNS["ask"] if problem(run["reply"]) is not None) == 4

    print(f"\nA larger model, on another machine: {RUNNER_MODEL['name']}, {RUNNER_MODEL['machine']}")
    # Its own table: a runner's CPU and a browser's graphics card do not give exactly the same replies.
    for prompt in ["plain", "turns"]:
        print(f"   {prompt:6} ask {count([run['reply'] for run in RUNNER[prompt]['ask']])}")
    assert count([run["reply"] for run in RUNNER["plain"]["ask"]]) == {"invalid": 0, "wrong": 76, "correct": 24}
    assert count([run["reply"] for run in RUNNER["turns"]["ask"]]) == {"invalid": 1, "wrong": 67, "correct": 32}   # shape nearly solved, values not

    print("\nAll checks passed.")


if __name__ == "__main__":
    main()
