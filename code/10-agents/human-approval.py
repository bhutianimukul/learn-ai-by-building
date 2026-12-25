"""Human approval: pause before a risky tool call, show the exact action, resume or reject.

Run:  python human-approval.py        no key needed, nothing is sent anywhere

Needs only the Python standard library and code/_lib/approval.py from this repository, which
holds the tools, the gate, the card, the pause and the resume that the lesson builds.

The idea: a reply that asks for a change stops the loop. The messages list is saved as text, a
person sees every argument, and the approval is tied to those exact arguments. A rejection goes
back to the model as a result that it can read.

The model is a STAND-IN: a few rules, not a neural network and not a recording. Its slip (a zero
too many) is written by us. It says nothing about how often a real model makes one.
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from approval import (CONFIG, DAY, LOG, QUESTION, READS, STATUS_PAGE, approve, card, claim, current, execute,
                      needs_approval, pending, refused, reject, reset, resume, run, settle, settle_fresh, text_of)


def start():
    reset()
    return run([{"role": "user", "content": QUESTION}])


def waiting(paused):
    messages = json.loads(paused["saved"])
    return messages, pending(messages)[0]


def timeout():
    return CONFIG["checkout"]["payment_timeout_ms"]


# ---------- 1. the pause, and two cards for one request ----------
paused = start()
messages, request = waiting(paused)
print("the model's sentence:", text_of(messages[-1]))
print("the exact action:\n" + card(request))
assert paused["status"] == "waiting" and timeout() == 300 and [name for name, _ in LOG] == ["read_config"]
assert request["input"]["value"] == 30000 and "3000 ms" in text_of(messages[-1])
print(f"saved record: {len(paused['saved'])} characters\n")

# ---------- 2. approve it, or reject it with a reason ----------
done = resume(paused["saved"], {request["id"]: approve(request)})
print("approved: ", done["answer"])
assert timeout() == 30000

paused = start()
again = resume(paused["saved"], {request["id"]: reject("The old value was 3000.")})
second = waiting(again)[1]
assert again["status"] == "waiting" and timeout() == 300 and second["input"]["value"] == 3000
done = resume(again["saved"], {second["id"]: approve(second)})
print("rejected, asked again, approved: ", done["answer"])
assert timeout() == 3000 and [name for name, _ in LOG] == ["read_config", "set_config"]
silent = start()
print("rejected without a reason: ", resume(silent["saved"], {request["id"]: reject()})["answer"], "\n")
assert timeout() == 300

# ---------- 3. experiment 1: the arguments change after the approval ----------
approved = approve(second)
late = {**second, "input": {**second["input"], "value": second["input"]["value"] * 1000}}


def settle_by_id(request, decision):
    return execute(request) if decision["verdict"] == "approve" else refused(request, "rejected")


reset()
settle_by_id(late, approved)
print("tied to the id alone:     ", timeout())
assert timeout() == 3_000_000
reset()
print("tied to the arguments too:", settle(late, approved)["content"], timeout(), "\n")
assert timeout() == 300


# ---------- 4. experiment 2: what gets past a person who reads the first 10 prompts ----------
def day(asks, careful=10, always=False):
    prompts = slipped = 0
    trusted = set()
    for item in DAY:
        prompted = asks(item) and item["name"] not in trusted
        prompts += prompted
        if always and prompted:
            trusted.add(item["name"])
        slipped += item["wrong"] and not (prompted and prompts <= careful)
    return prompts, slipped


table = {"ask about everything": day(lambda i: True), "ask about changes": day(lambda i: i["name"] not in READS),
         "changes, 'always allow'": day(lambda i: i["name"] not in READS, always=True)}
for name, (prompts, slipped) in table.items():
    print(f"{name:26} prompts {prompts:3}   wrong changes that ran: {slipped}")
assert list(table.values()) == [(40, 2), (9, 0), (2, 2)] and day(lambda i: i["name"] not in READS, 5) == (9, 1)
assert len(DAY) == 40 and sum(i["name"] not in READS for i in DAY) == 9

# ---------- 5. go deeper: once only, and only if the world is still the same ----------
post = {"type": "tool_use", "id": "toolu_01", "name": "post_update", "input": {"text": "Checkout is back to normal."}}
saved = json.dumps([{"role": "user", "content": "Tell our users."}, {"role": "assistant", "content": [post]}])
reset()
for click in (1, 2):
    resume(saved, {"toolu_01": approve(post)})
print("\ntwo clicks, no claim: posts =", len(STATUS_PAGE))
assert len(STATUS_PAGE) == 2
reset()
store = {"run-7": {"status": "waiting", "saved": saved}}
for click in (1, 2):
    text = claim(store, "run-7")
    if text:
        resume(text, {"toolu_01": approve(post)})
print("two clicks, one claim: posts =", len(STATUS_PAGE))
assert len(STATUS_PAGE) == 1

reset()
seen, decision = current(second), approve(second)
CONFIG["checkout"]["payment_timeout_ms"] = 5000        # a colleague was faster
print(settle_fresh(second, decision, seen)["content"])
assert timeout() == 5000 and needs_approval({"name": "delete_service", "input": {}})
print("\nEvery number above was asserted.")
