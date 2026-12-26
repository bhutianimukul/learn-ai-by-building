"""Two patterns: a chain of model calls with gates, and a router with a fallback.

Run:  python pattern-chaining-and-routing.py        no key needed, nothing is sent anywhere

Needs only the Python standard library and code/_lib/prompt_chain.py.

The model is a stand-in made of rules, and its mistakes are ours. No model was called. Tokens are
estimated as characters / 4, and the speed of the model is a setting. To use this with a real
model, replace call() in prompt_chain.py. The gates, the retry and the router's list stay.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 to 9 in Go deeper:
  1. a gate that compares the facts with the notes
  2. one retry with the complaint, then stop
  3. the chain and its bill
  4. the router's reply, read against a list
  5. one gate at the end
  6. a desk as the fallback
  7. what a gate is worth
  8. more than one desk
  9. a router against one long prompt
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from prompt_chain import (CALLS, FIX, INCIDENTS, MESSAGES, PROMPTS, REFUSED, ROUTES, Stopped, bill, call, gate_headline,
                          gate_update, no_gate, one_prompt, score, tokens)


def gate_facts(notes, reply):
    """Problems of the facts, checked against the notes. [] lets them through."""
    try:
        facts = json.loads(reply)
    except ValueError:
        return ["the reply is not JSON"]
    found = [f"{key} is missing" for key in ("service", "start") if not facts.get(key)]
    end = facts.get("end")
    if end and not any(line.startswith(end) and "resolved" in line for line in notes.split("\n")):
        found.append(f"end: no line of the notes says resolved at {end}")
    return found


STEPS = [("facts", gate_facts), ("update", gate_update), ("headline", gate_headline)]


def run_step(step, text, gate, tries=2):
    ask = text
    for _ in range(tries):
        reply = call(step, ask)
        problems = gate(text, reply)
        if not problems:
            return reply
        ask = text + REFUSED + reply + FIX + "; ".join(problems)
    raise Stopped(step, problems)


def chain(notes, steps=STEPS):
    done, text = {}, notes
    for step, gate in steps:
        text = done[step] = run_step(step, text, gate)
    return done


def read_route(reply, fallback="person"):
    word = reply.strip().rstrip(".").lower()
    return word if word in ROUTES else fallback


def read_routes(reply):
    desks = []
    for part in reply.split(","):
        desk = read_route(part)
        if desk not in desks:
            desks.append(desk)
    return desks


def one_step(q, c):
    """Chances of right, stopped and silently wrong: a step right with q, a gate that notices c, one retry."""
    right, stopped = q + (1 - q) * c * q, ((1 - q) * c) ** 2
    return right, stopped, 1 - right - stopped


def main():
    print("1. The gate on the facts")
    refused = {name: gate_facts(notes, call("facts", notes)) for name, notes in INCIDENTS.items()}
    for name, problems in refused.items():
        print(f"   {name:9} {problems}")
    assert [name for name, problems in refused.items() if problems] == ["search", "unknown"]

    print("\n2. One retry")
    CALLS.clear()
    assert '"end": null' in run_step("facts", INCIDENTS["search"], gate_facts)
    print("   ", CALLS)
    assert [c["input"] for c in CALLS] == [67, 115]

    print("\n3. The chain")
    bills = {}
    for name, notes in INCIDENTS.items():
        CALLS.clear()
        try:
            texts = chain(notes)
            print(f"   {name:9} {texts['headline']}  {bill(CALLS)}")
            bills[name] = (bill(CALLS), one_prompt(notes, texts.values()))
        except Stopped as why:
            print(f"   {name:9} a person has to look. {why}  {bill(CALLS)}")
            bills[name] = (bill(CALLS), None)
    assert bills["checkout"][0] == {"calls": 3, "input": 190, "output": 70, "seconds": 2.2}
    assert bills["checkout"][1] == {"calls": 1, "input": 132, "output": 69, "seconds": 1.19}
    assert [b[0]["calls"] for b in bills.values()] == [3, 4, 4, 2]

    print("\n4. The router")
    right = score(lambda m: read_route(call("router", m)))
    print("   ", right)
    assert right == {"right": 9, "to a person": 1, "wrong desk": 2}

    print("\n5. One gate, at the end")
    last_only = [("facts", no_gate), ("update", no_gate), ("headline", gate_headline)]
    out = {name: chain(notes, last_only) for name, notes in INCIDENTS.items()}
    for name, texts in out.items():
        print(f"   {name:9} {texts['update']}")
    assert len(out) == 4 and "It is fixed" in out["search"]["update"] and "worker-eu-07" in out["exports"]["update"]
    assert "our service" in out["unknown"]["update"]

    print("\n6. A desk as the fallback")
    desk = score(lambda m: read_route(call("router", m), "howto"))
    print("   ", desk)
    assert desk == {"right": 8, "to a person": 0, "wrong desk": 4}

    print("\n7. Three steps, each right in 90%")
    for c in (0, 0.5, 0.8, 1):
        right, stopped, _ = one_step(0.9, c)
        ok, stop = right ** 3, 1 - (1 - stopped) ** 3
        print(f"   gate notices {c:4.0%}: right {ok:.3f}, stopped {stop:.3f}, silently wrong {1 - ok - stop:.3f}")
        if c == 0.8:
            assert (round(ok, 3), round(stop, 3), round(1 - ok - stop, 3)) == (0.918, 0.019, 0.063)

    print("\n8. Every desk that applies")
    hits = sum(desk in read_routes(call("router-all", m)) for m, desk in MESSAGES)
    print(f"   the right desk is among them for {hits} of {len(MESSAGES)}")
    assert hits == 11

    print("\n9. Input tokens for twelve messages")
    rules, everything, pick = {d: tokens(p) for d, p in ROUTES.items()}, tokens(" ".join(ROUTES.values())), tokens(PROMPTS["router"])
    long_prompt, routed = sum(everything + tokens(m) for m, _ in MESSAGES), 0
    for m, _ in MESSAGES:
        desk = read_route(call("router", m))
        routed += pick + tokens(m) + (rules[desk] + tokens(m) if desk in rules else 0)
    limits = {d: everything - pick - r for d, r in rules.items()}
    print(f"   one long prompt {long_prompt}, with a router {routed}. The router reads less below {limits} tokens")
    assert (long_prompt, routed, limits) == (2123, 1033, {"howto": 110, "billing": 83, "incident": 76})
    print("\nAll numbers match the lesson.")


if __name__ == "__main__":
    main()
