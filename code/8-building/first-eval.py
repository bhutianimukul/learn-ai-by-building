"""Your first eval: 20 examples, one check, one number, and a release step that runs it.

Run:  python first-eval.py                  every step, with its numbers checked
      python first-eval.py --gate B A       only the release step: candidate B against live A.
                                            The exit code is 0 for "ship" and 1 for "blocked".

Needs only the Python standard library and two files of this repository:
code/_lib/first_eval.py and code/_lib/json_runs.py.

The idea. A test replaces the model and proves what your code does with one reply. An eval
calls the model on many inputs and counts how often the answer is right. It has three parts:
EXAMPLES (inputs, each with the answer a person wrote down), a CHECK (a program that says
pass or fail for one reply) and a COUNT. The order of work matters: read real replies first,
because they tell you what the check must catch. And one number is never the whole result:
keep the failures, group them, and compare two prompts example by example.

Where the replies come from. Every model reply here is a RECORDING that was already in this
repository (code/_lib/json_runs.py, RUNNER): SmolLM2-1.7B-Instruct, one GitHub Actions runner
(CPU), 2026-12-25, greedy decoding, at most 48 new tokens, one run per message. 100 support
messages, written by us from 20 templates, each answered under two prompts:
  A   instructions, two worked examples and the message in one user message
  B   the same, with the two worked examples as earlier turns of the conversation
Nothing here calls a model. The model is tiny next to a hosted one, so its scores say nothing
about Claude or GPT. What carries over is the method.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, the rest in Go deeper:
  1. read three replies, then write the check
  2. the eval: a count and the list of failures, grouped by kind
  3. two prompts on the same examples, example by example
  4. the release step, which runs the eval itself
  5. an easy set, and the failure it cannot show
  6. another 20: how far the number moves from one set to the next
  7. how often coin flips alone give 14 against 6
  8. a bug in the check
"""
import json
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import first_eval as lib                                    # the examples and the recording
from first_eval import BY_ID, CALLS, FIRST20, INBOX, URGENT_NO_ORDER, ask, field_errors, rate, tokens, well_formed


# ---------- 1. the check ----------

def passes(reply, gold):
    """True when the reply is JSON and every value equals the written answer.

    A reply the check cannot read is a FAIL, never a crash: one bad reply must not stop the run.
    The comparison is on parsed objects, so key order and spacing do not matter, and an extra
    key makes the reply unequal.
    """
    try:
        data = json.loads(reply)
    except ValueError:
        return False
    return data == gold


# ---------- 2. the eval ----------

def run_eval(prompt, examples):
    """Every example goes through the model and the check. A count, and the ids that failed.

    The ids are the useful half. A pass rate tells you how often; the ids tell you where to look.
    """
    failed = []
    for e in examples:
        reply = ask(prompt, e)                  # where the call to a model's API would be
        if not passes(reply, e["gold"]):
            failed.append(e["id"])
    return {"prompt": prompt, "ids": [e["id"] for e in examples], "total": len(examples),
            "passed": len(examples) - len(failed), "failed": failed}


def by_kind(result):
    """{kind: (passed, total)}. An average hides a kind of input that never passes."""
    table = {}
    for i in result["ids"]:
        kind = BY_ID[i]["kind"]
        passed, total = table.get(kind, (0, 0))
        table[kind] = (passed + (i not in result["failed"]), total + 1)
    return table


# ---------- 3. compare ----------

def compare(before, after):
    """Two runs on the SAME examples, example by example.

    Two pass rates can hide a lot of movement: 24 -> 32 of 100 was 14 fixed and 6 broken.
    """
    if before["ids"] != after["ids"]:
        raise ValueError("the two runs are on different examples")
    was, now = set(before["failed"]), set(after["failed"])
    return {"fixed": [i for i in before["ids"] if i in was and i not in now],
            "broke": [i for i in before["ids"] if i not in was and i in now]}


# ---------- 4. the release step ----------

def release(candidate, current, examples=FIRST20):
    """The release step. It runs the eval itself, so a prompt that was never run cannot pass.

    Both prompts run on the same examples, today. Our rule: the candidate must not break more
    examples than it fixes. That is a floor, not proof that the candidate is better.
    """
    old = run_eval(current, examples)
    new = run_eval(candidate, examples)
    diff = compare(old, new)
    ship = len(diff["broke"]) <= len(diff["fixed"])
    return {"ship": ship, "old": old, "new": new, "fixed": diff["fixed"], "broke": diff["broke"]}


def report_text(result):
    """What goes into the pull request: both pass rates, and the examples that changed."""
    old, new = result["old"], result["new"]
    return (f"{old['prompt']} -> {new['prompt']}: {rate(old)} -> {rate(new)}\n"
            f"  fixed {len(result['fixed'])}: {' '.join(result['fixed']) or '-'}\n"
            f"  broke {len(result['broke'])}: {' '.join(result['broke']) or '-'}\n"
            f"  {'SHIP' if result['ship'] else 'BLOCKED: it breaks more examples than it fixes'}")


def gate(candidate, current):
    """The release step as a command: prints the report and returns the exit code."""
    try:
        result = release(candidate, current)
    except LookupError as error:
        print(f"BLOCKED: no eval run. {error}")
        return 1
    print(report_text(result))
    return 0 if result["ship"] else 1


# ---------- 7. coin flips ----------

def as_lopsided(fixed, broke, times=10000, seed=0):
    """Share of runs in which fair coin flips split at least as unevenly as fixed against broke."""
    rng = random.Random(seed)
    n, gap = fixed + broke, abs(fixed - broke)
    hits = 0
    for _ in range(times):
        heads = sum(rng.random() < 0.5 for _ in range(n))
        if abs(heads - (n - heads)) >= gap:
            hits += 1
    return hits / times


def draw_sets(seed, times=10000, size=20):
    """Score both prompts on `times` random sets of `size` different messages."""
    ok = {p: {e["id"]: passes(ask(p, e), e["gold"]) for e in INBOX} for p in "AB"}
    rng = random.Random(seed)
    pairs = []
    for _ in range(times):
        chosen = rng.sample(INBOX, size)
        pairs.append((sum(ok["A"][e["id"]] for e in chosen), sum(ok["B"][e["id"]] for e in chosen)))
    return pairs


def main():
    # ----- the recording is the one this file says it is -----
    try:
        import json_runs
    except ImportError:
        json_runs = None
    if json_runs is not None:
        assert len(INBOX) == 100 and len({e["text"] for e in INBOX}) == 100
        for name, style in (("A", "plain"), ("B", "turns")):
            for item, run in zip(json_runs.INPUTS, json_runs.RUNNER[style]["ask"]):
                assert ask(name, item["id"]) == run["reply"]
                # our check agrees with the validator of the lesson that made the recording
                assert passes(run["reply"], item["gold"]) == (json_runs.verdict(run["reply"], item["gold"]) == "correct")
        assert lib.MODEL["name"] == "SmolLM2-1.7B-Instruct" and "GitHub Actions runner" in lib.MODEL["machine"]
    del CALLS[:]

    print("1. Read three replies, then write the check")
    for i in ("bill1a", "ship3a", "bug1a"):
        e = BY_ID[i]
        print(f"   {e['text']}\n      wanted {json.dumps(e['gold'])}\n      got    {ask('A', e)}")
    replies = [ask("A", e) for e in FIRST20]
    formed = sum(well_formed(r) for r in replies)
    right = sum(passes(r, e["gold"]) for r, e in zip(replies, FIRST20))
    print(f"   a JSON object with the three keys: {formed} of 20.  right: {right} of 20")
    assert (formed, right) == (20, 4)
    assert ask("A", "bill1a") == '{"category": "billing", "order_id": "H5623", "urgent": true}'
    assert ask("A", "ship3a") == '{"category": "account", "order_id": "S4619", "urgent": false}'
    assert ask("A", "bug1a") == '{"category": "bug", "order_id": null, "urgent": false}'
    assert not passes("Sure! Here is the JSON", {"category": "bug", "order_id": None, "urgent": False})
    assert passes('{"urgent": false, "order_id": null, "category": "bug"}', {"category": "bug", "order_id": None, "urgent": False})

    print("\n2. The eval: a count, the failures, and the count by kind")
    a, b = run_eval("A", FIRST20), run_eval("B", FIRST20)
    print(f"   A: {rate(a)}   B: {rate(b)}")
    print(f"   A by kind: {by_kind(a)}")
    assert (a["passed"], b["passed"]) == (4, 5)
    assert a["failed"][:3] == ["acco3a", "ship4b", "bill1a"]
    assert by_kind(a) == {"account": (2, 4), "shipping": (0, 7), "billing": (0, 4), "bug": (2, 5)}
    assert by_kind(a) == lib.by_kind(a)

    print("\n3. Two prompts on the same examples, example by example")
    d20 = compare(a, b)
    a100, b100 = run_eval("A", INBOX), run_eval("B", INBOX)
    d100 = compare(a100, b100)
    print(f"   the 20:  fixed {d20['fixed']}, broke {d20['broke']}")
    print(f"   all 100: {rate(a100)} -> {rate(b100)}, fixed {len(d100['fixed'])}, broke {len(d100['broke'])}")
    print(f"   wrong values per field on all 100: A {field_errors('A', INBOX)}  B {field_errors('B', INBOX)}")
    assert d20 == {"fixed": ["acco2c"], "broke": []}
    assert (a100["passed"], b100["passed"]) == (24, 32)
    assert (len(d100["fixed"]), len(d100["broke"])) == (14, 6)
    assert field_errors("A", INBOX) == {"category": 52, "order_id": 21, "urgent": 21}
    assert field_errors("B", INBOX) == {"category": 51, "order_id": 0, "urgent": 38}
    assert field_errors("A", FIRST20) == {"category": 10, "order_id": 2, "urgent": 5}
    assert field_errors("B", FIRST20) == {"category": 9, "order_id": 0, "urgent": 7}
    # the kinds of mistake behind those counts
    said = {p: {e["id"]: json.loads(ask(p, e)) for e in INBOX} for p in "AB"}
    calm = [e for e in INBOX if not e["gold"]["urgent"]]
    with_order = [e for e in INBOX if e["gold"]["order_id"]]
    assert (len(calm), len(with_order)) == (60, 60)
    assert [sum(said[p][e["id"]]["urgent"] for e in calm) for p in "AB"] == [21, 38]       # calm, marked urgent
    assert [sum(said[p][e["id"]]["order_id"] is None for e in with_order) for p in "AB"] == [21, 0]   # order number left out
    assert all(said[p][e["id"]]["urgent"] for p in "AB" for e in INBOX if e["gold"]["urgent"])       # no urgent one missed
    billing = [e for e in INBOX if e["kind"] == "billing"]
    assert [sum(said[p][e["id"]]["category"] == "bug" for e in billing) for p in "AB"] == [21, 23]
    assert by_kind(a100)["billing"] == (0, 25) and by_kind(b100)["billing"] == (0, 25)
    assert by_kind(b100) == {"account": (14, 25), "shipping": (5, 25), "billing": (0, 25), "bug": (13, 25)}
    assert by_kind(a100) == {"account": (12, 25), "shipping": (3, 25), "billing": (0, 25), "bug": (9, 25)}

    print("\n4. The release step")
    del CALLS[:]
    forward = release("B", "A")
    calls = len(CALLS)
    print("   " + report_text(forward).replace("\n", "\n   "))
    print(f"   model calls: {calls}.  tokens for A's 20: {tokens('A', FIRST20)}  for B's 20: {tokens('B', FIRST20)}")
    back = release("A", "B")
    print("   " + report_text(back).replace("\n", "\n   "))
    assert forward["ship"] and not back["ship"] and back["broke"] == ["acco2c"]
    assert calls == 40
    assert tokens("A", FIRST20) == (4189, 447) and tokens("B", FIRST20) == (4369, 458)
    assert release("B", "A", INBOX)["ship"] and release("B", "B")["ship"]
    assert gate("C", "B") == 1                      # a prompt nobody ran: no result, no release

    print("\n5. An easy set: 20 messages, all urgent, none with an order number")
    easy = [run_eval(p, URGENT_NO_ORDER) for p in "AB"]
    print(f"   A: {rate(easy[0])}  B: {rate(easy[1])}  wrong values: {field_errors('B', URGENT_NO_ORDER)}")
    assert len(URGENT_NO_ORDER) == 20
    assert [r["passed"] for r in easy] == [11, 11]
    assert field_errors("A", URGENT_NO_ORDER) == field_errors("B", URGENT_NO_ORDER) == {"category": 9, "order_id": 0, "urgent": 0}

    print("\n6. Another 20: ten thousand random sets")
    pairs = draw_sets(seed=0)
    scores = sorted(x for x, _ in pairs)
    ahead, tie, behind = (sum(y > x for x, y in pairs), sum(y == x for x, y in pairs), sum(y < x for x, y in pairs))
    print(f"   A on 20: from {scores[0]} to {scores[-1]} right; the middle 95 in 100 from {scores[250]} to {scores[9749]}")
    print(f"   B ahead {ahead}, tie {tie}, A ahead {behind}")
    assert (scores[0], scores[-1], scores[250], scores[9749]) == (0, 11, 2, 8)
    assert (ahead, tie, behind) == (7355, 1541, 1104)
    other = draw_sets(seed=1)                        # another seed: the counts move a little
    assert abs(sum(y > x for x, y in other) - ahead) < 200

    print("\n7. Coin flips: how often is a 20-flip split as uneven as 14 against 6?")
    print(f"   14 against 6: {as_lopsided(14, 6)}   1 against 0: {as_lopsided(1, 0)}   28 against 12: {as_lopsided(28, 12)}")
    assert as_lopsided(14, 6) == 0.1144 and as_lopsided(1, 0) == 1.0 and as_lopsided(28, 12) == 0.0182
    # The flips treat every message as separate evidence. Five messages share each template, so count templates too.
    net = {e["id"][:-1]: 0 for e in INBOX}               # an id is its template plus a letter a to e
    for i in d100["fixed"]:
        net[i[:-1]] += 1
    for i in d100["broke"]:
        net[i[:-1]] -= 1
    up, down = sum(v > 0 for v in net.values()), sum(v < 0 for v in net.values())
    print(f"   by template: {up} gained, {down} lost, {len(net) - up - down} even.  {up} against {down}: {as_lopsided(up, down)}")
    assert (len(net), up, down) == (20, 8, 3) and 0.21 < as_lopsided(8, 3) < 0.245      # exact value 0.2266

    print("\n8. A bug in the check: in Python 1 == True")
    gold = {"category": "bug", "order_id": None, "urgent": True}
    odd = '{"category": "bug", "order_id": null, "urgent": 1}'          # made up by us
    print(f"   passes says {passes(odd, gold)} for a reply with urgent: 1")
    assert passes(odd, gold) is True

    if json_runs is not None:
        # the ten messages the earlier lesson chose its wording on: the opposite order, on ten
        probe = {style: sum(json_runs.verdict(run["reply"], item["gold"]) == "correct"
                            for item, run in zip(json_runs.PROBE, json_runs.RUNNER_PROBE[style]))
                 for style in ("plain", "turns")}
        assert probe == {"plain": 4, "turns": 3}

    print("\nThe release step as a command would exit with", 0 if forward["ship"] else 1)
    return 0


if __name__ == "__main__":
    if len(sys.argv) == 4 and sys.argv[1] == "--gate":
        sys.exit(gate(sys.argv[2], sys.argv[3]))      # a non-zero exit code stops a pipeline
    sys.exit(main())
