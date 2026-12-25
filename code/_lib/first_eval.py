"""Supplied for the lesson "Your first eval" (8-building/first-eval).

A cell loads this file with uses="json_runs,first_eval": json_runs.py first, because the
replies live there. A script imports it. Standard library only.

Where the replies come from
  Every model reply this file hands out is a RECORDING that was already in this repository:
  code/_lib/json_runs.py, RUNNER. Nothing here calls a model, and nothing here was invented.
    model     SmolLM2-1.7B-Instruct, repository HuggingFaceTB/SmolLM2-1.7B-Instruct at commit
              31b70e2e869a7173562077fd711b654946d38674, the file onnx/model_q4f16.onnx.
              1.7 billion weights: far smaller and weaker than any hosted model.
    where     one GitHub Actions runner (CPU), by tools/record.mjs, on 2026-12-25
    settings  greedy decoding (always the most likely next token), at most 48 new tokens,
              one run per message
    what      100 support messages, each with the answer a person wrote down (`gold`),
              each answered under two prompts
  That file also holds a recording of a smaller model made in a browser. This file never
  touches it, so no number here mixes two machines.

The two prompts. Same instructions, same two worked examples, same model.
  A   everything in one user message (json_runs.prompt_plain)
  B   the two examples are earlier turns of the conversation (json_runs.prompt_turns)

The lesson that made the recording asked how often the reply is valid JSON. This lesson asks
a different question of the same replies: is the answer RIGHT, and may the change from A to B ship?

What the lesson builds, with working versions here under the same names:
  passes(reply, gold)              the check
  run_eval(prompt, examples)       the eval: a count and the list of failures
  compare(before, after)           two runs on the same examples, example by example
  release(candidate, current, ..)  the release step, which runs the eval itself
"""
import hashlib
import json

try:
    RUNNER, RUNNER_MODEL, INPUTS, prompt_plain, prompt_turns      # a cell loaded json_runs.py first
except NameError:
    from json_runs import INPUTS, RUNNER, RUNNER_MODEL, prompt_plain, prompt_turns   # a script

MODEL = dict(RUNNER_MODEL)

BUILD = {"A": prompt_plain, "B": prompt_turns}
ABOUT = {
    "A": "instructions, two worked examples and the message, all in one user message",
    "B": "the same instructions; the two worked examples are earlier turns of the conversation",
}
_STYLE = {"A": "plain", "B": "turns"}

FIELDS = ["category", "order_id", "urgent"]

# ---------- the examples ----------
# Each example: an id, the customer's text, the answer a person wrote down, and its kind
# (the queue the person chose). The messages were made by us from 20 templates. They are
# not a sample of anybody's real inbox.
INBOX = [{"id": item["id"], "text": item["text"], "gold": dict(item["gold"]), "kind": item["gold"]["category"]}
         for item in INPUTS]
BY_ID = {example["id"]: example for example in INBOX}
_ID_OF_TEXT = {example["text"]: example["id"] for example in INBOX}

FIRST20 = INBOX[:20]            # the first 20 in file order: the lesson's eval set

# Two sets chosen by a rule about the message. We picked these rules AFTER seeing the results,
# to show how far the make-up of a set can move the number.
URGENT_NO_ORDER = [e for e in INBOX if e["gold"]["urgent"] and e["gold"]["order_id"] is None]         # 20 messages
CALM_WITH_ORDER = [e for e in INBOX if not e["gold"]["urgent"] and e["gold"]["order_id"] is not None]  # 40 messages

_REPLY = {name: {item["id"]: run["reply"] for item, run in zip(INPUTS, RUNNER[_STYLE[name]]["ask"])}
          for name in BUILD}
_TOKENS = {name: {item["id"]: (run["in"], run["out"]) for item, run in zip(INPUTS, RUNNER[_STYLE[name]]["ask"])}
           for name in BUILD}

CALLS = []                      # every (prompt, example id) that ask() answered. It stands for calls to an API


def ask(prompt, example):
    """The model's reply to one example under prompt "A" or "B".

    This is where a call to a model's API would be. On this page it reads a recording.
    A prompt or a message that was never recorded is an error, never a made-up reply.
    """
    if prompt not in _REPLY:
        raise LookupError(f"no recording for prompt {prompt!r}. Only A and B were recorded, and nothing here can call a model")
    if isinstance(example, dict):
        key = example.get("id")
    else:
        key = _ID_OF_TEXT.get(example, example) if isinstance(example, str) else None
    if key not in _REPLY[prompt]:
        raise LookupError(f"no recording for the example {key!r}. Pass one of the examples, its id or its text")
    CALLS.append((prompt, key))
    return _REPLY[prompt][key]


def tokens(prompt, examples):
    """(input tokens, output tokens) the recorded run used for these examples. Measured, not estimated."""
    pairs = [_TOKENS[prompt][e["id"]] for e in examples]
    return sum(p[0] for p in pairs), sum(p[1] for p in pairs)


# ---------- working versions of what the lesson builds ----------

def well_formed(reply):
    """The check you might write before reading any reply: is it a JSON object with the three keys?"""
    try:
        data = json.loads(reply)
    except ValueError:
        return False
    return isinstance(data, dict) and sorted(data) == sorted(FIELDS)


def passes(reply, gold):
    """The check: the reply is JSON and every value equals the answer a person wrote down."""
    try:
        data = json.loads(reply)
    except ValueError:
        return False
    return data == gold


def run_eval(prompt, examples, check=None):
    """Run every example through the model and the check. A count, and the ids that failed."""
    check = passes if check is None else check
    failed = [e["id"] for e in examples if not check(ask(prompt, e), e["gold"])]
    return {"prompt": prompt, "ids": [e["id"] for e in examples], "total": len(examples),
            "passed": len(examples) - len(failed), "failed": failed}


def compare(before, after):
    """Two runs on the same examples, example by example."""
    if before["ids"] != after["ids"]:
        raise ValueError("the two runs are on different examples, so they cannot be compared example by example")
    was, now = set(before["failed"]), set(after["failed"])
    return {"fixed": [i for i in before["ids"] if i in was and i not in now],
            "broke": [i for i in before["ids"] if i not in was and i in now],
            "both_pass": sum(1 for i in before["ids"] if i not in was and i not in now),
            "both_fail": sum(1 for i in before["ids"] if i in was and i in now)}


def release(candidate, current, examples=None):
    """The release step. It runs the eval itself, on the same examples for both prompts."""
    examples = FIRST20 if examples is None else examples
    old = run_eval(current, examples)
    new = run_eval(candidate, examples)
    diff = compare(old, new)
    ship = len(diff["broke"]) <= len(diff["fixed"])
    return {"ship": ship, "old": old, "new": new, "fixed": diff["fixed"], "broke": diff["broke"]}


# ---------- reading a result ----------

def rate(result):
    return f"{result['passed']} of {result['total']} ({100 * result['passed'] // result['total']}%)"


def wrong_fields(reply, gold):
    """Which of the three fields differ from the written answer. All three when the reply is not JSON."""
    try:
        data = json.loads(reply)
    except ValueError:
        return list(FIELDS)
    if not isinstance(data, dict):
        return list(FIELDS)
    return [f for f in FIELDS if f not in data or data[f] != gold[f] or type(data[f]) is not type(gold[f])]


def field_errors(prompt, examples):
    """For each field, on how many examples the reply's value differs from the written answer."""
    counts = {f: 0 for f in FIELDS}
    for e in examples:
        for f in wrong_fields(ask(prompt, e), e["gold"]):
            counts[f] += 1
    return counts


def by_kind(result, examples=None):
    """{kind: (passed, total)} for one result. The kind is the queue a person chose."""
    table = {}
    failed = [i for i in result["failed"] if isinstance(i, str)]
    for i in result["ids"]:
        kind = BY_ID[i]["kind"]
        passed, total = table.get(kind, (0, 0))
        table[kind] = (passed + (i not in failed), total + 1)
    return table


def show_failures(prompt, result, limit=3):
    """Print the first few failures: the text, what was wanted, what the model wrote."""
    for i in result["failed"][:limit]:
        if not isinstance(i, str) or i not in BY_ID:
            print("  (this entry of `failed` is not an example id, so there is nothing to show for it)")
            continue
        e = BY_ID[i]
        print(f"  {i}: {e['text']}")
        print(f"     wanted {json.dumps(e['gold'])}")
        print(f"     got    {ask(prompt, e)}")


def set_id(examples):
    """A short id for a set of examples: it changes when a text or a written answer changes."""
    body = json.dumps([[e["id"], e["text"], e["gold"]] for e in examples], sort_keys=True)
    return hashlib.sha256(body.encode("utf-8")).hexdigest()[:8]
