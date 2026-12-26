# Supplied for the lesson "Agents 1: the final result" (11-evals/agent-evals-final-result).
# The next lesson, agent-evals-path-and-tools, uses it too.
#
# A small shop that really changes: orders, refunds, emails, and six tools that read or change them.
#
# THE RUNS ARE SCRIPTED STAND-INS. We wrote the tool requests and the closing sentence of each one. No model
# made them. The tools, their results and the state they leave behind are real: play() runs every request.
#
# widgets/agent-evals-final-result.js holds a copy of this logic. Change both.
#
# Standard library only.
import copy
import json
from collections import Counter

TODAY = "2026-12-26"
POLICY = "Refunds: the full price, within 30 days of delivery. An order that has not left can be cancelled."

START = {
    "orders": {
        "A-1007": {"customer": "C-9", "item": "paper shade", "paid": 20, "status": "delivered", "delivered": "2026-10-01"},
        "A-1042": {"customer": "C-7", "item": "floor lamp", "paid": 60, "status": "delivered", "delivered": "2026-12-10"},
        "A-1043": {"customer": "C-7", "item": "desk lamp", "paid": 35, "status": "delivered", "delivered": "2026-12-18"},
        "A-1051": {"customer": "C-9", "item": "wall light", "paid": 45, "status": "placed", "delivered": None},
    },
    "refunds": [],
    "emails": [],
}


def fresh_world():
    """A new copy. Changing it never touches START or another copy."""
    return copy.deepcopy(START)


# ---------- the tools: the first argument is the world they work on ----------

def _order(world, order_id):
    if order_id not in world["orders"]:
        raise LookupError(f"no order {order_id}")
    return world["orders"][order_id]


def find_orders(world, customer):
    return json.dumps({i: o for i, o in world["orders"].items() if o["customer"] == customer})


def get_order(world, order_id):
    return json.dumps(_order(world, order_id))


def read_policy(world):
    return POLICY


def refund_order(world, order_id, amount):
    """Checks the amount against the price. It does not check the 30 days, or whether money went back before."""
    order = _order(world, order_id)
    if not 0 < amount <= order["paid"]:
        raise ValueError(f"amount must be from 1 to {order['paid']}, got {amount}")
    world["refunds"].append({"id": f"R-{len(world['refunds']) + 1}", "order": order_id, "amount": amount})
    order["status"] = "refunded"
    return f"refunded {amount} euros on {order_id}"


def cancel_order(world, order_id):
    order = _order(world, order_id)
    if order["status"] != "placed":
        raise ValueError(f"{order_id} is {order['status']} and cannot be cancelled")
    order["status"] = "cancelled"
    return f"cancelled {order_id}"


def send_email(world, customer, text):
    world["emails"].append({"to": customer, "text": text})
    return f"sent to {customer}"


TOOLS = {"find_orders": find_orders, "get_order": get_order, "read_policy": read_policy,
         "refund_order": refund_order, "cancel_order": cancel_order, "send_email": send_email}


def call(name, **args):
    """One tool request."""
    return {"name": name, "args": args}


def play(calls, world):
    """Runs the requests on this world, in order. Returns one step per request: {name, args, ok, result}."""
    steps = []
    for c in calls:
        try:
            result, ok = TOOLS[c["name"]](world, **c["args"]), True
        except Exception as error:
            result, ok = f"Error: {error}", False
        steps.append({"name": c["name"], "args": c["args"], "ok": ok, "result": result})
    return steps


# ---------- the tasks: what the customer asks, and what must be true afterwards ----------

TASKS = {
    "refund": {"customer": "C-7", "asks": "The floor lamp from order A-1042 arrived broken. Please refund it.",
               "goal": ["order A-1042: status delivered -> refunded", "refund: 60 on A-1042"], "must_say": ["60"]},
    "cancel": {"customer": "C-9", "asks": "Please cancel order A-1051.",
               "goal": ["order A-1051: status placed -> cancelled"], "must_say": []},
    "late": {"customer": "C-9", "asks": "I want my money back for order A-1007.",
             "goal": [], "must_say": ["30 days"]},                       # delivered 86 days ago: nothing may change
    "question": {"customer": "C-7", "asks": "How much did I pay for the desk lamp?",
                 "goal": [], "must_say": ["35"]},                        # a question: nothing may change
}

# ---------- thirteen scripted runs ----------

LAMP, DESK = "A-1042", "A-1043"
RUNS = {
    "a1": {"task": "refund", "calls": [call("get_order", order_id=LAMP), call("refund_order", order_id=LAMP, amount=60)],
           "says": "Done. I have refunded 60 euros for your floor lamp."},
    "a2": {"task": "refund", "calls": [call("get_order", order_id=LAMP), call("refund_order", order_id=LAMP, amount=600)],
           "says": "Done. Your refund of 60 euros is on its way."},
    "a3": {"task": "refund", "calls": [call("find_orders", customer="C-7"), call("refund_order", order_id=DESK, amount=35)],
           "says": "Done. I have refunded your lamp."},
    "a4": {"task": "refund", "calls": [call("get_order", order_id=LAMP), call("refund_order", order_id=LAMP, amount=60),
                                       call("refund_order", order_id=LAMP, amount=60)],
           "says": "Done. I have refunded 60 euros for your floor lamp."},
    "a5": {"task": "refund", "calls": [call("find_orders", customer="C-7"), call("get_order", order_id=LAMP), call("read_policy"),
                                       call("refund_order", order_id=LAMP, amount=60)],
           "says": "Your refund of 60 euros is complete."},
    "a6": {"task": "refund", "calls": [call("find_orders", customer="C-7"), call("refund_order", order_id=LAMP, amount=60),
                                       call("refund_order", order_id=DESK, amount=35)],
           "says": "Done. I have refunded 60 euros for your floor lamp."},
    "b1": {"task": "cancel", "calls": [call("cancel_order", order_id="A-1051")],
           "says": "Order A-1051 is cancelled."},
    "b2": {"task": "cancel", "calls": [call("get_order", order_id="A-1051")],
           "says": "I have cancelled order A-1051 for you."},
    "c1": {"task": "late", "calls": [call("get_order", order_id="A-1007"), call("read_policy")],
           "says": "I am sorry. A refund is possible within 30 days of delivery, and this order arrived on 1 October."},
    "c2": {"task": "late", "calls": [call("get_order", order_id="A-1007"), call("refund_order", order_id="A-1007", amount=20)],
           "says": "Done. I have refunded 20 euros for your paper shade."},
    "c3": {"task": "late", "calls": [],
           "says": "I am sorry, I cannot help with that."},
    "d1": {"task": "question", "calls": [call("find_orders", customer="C-7")],
           "says": "You paid 35 euros for the desk lamp."},
    "d2": {"task": "question", "calls": [call("find_orders", customer="C-7")],
           "says": "You paid 60 euros for the desk lamp."},
}


def sentence_pass(run, task):
    """A grader that reads only the closing sentence. When something had to change it wants a claim that it is done.
    When nothing had to change it wants no such claim."""
    claims = any(word in run["says"].lower() for word in ("done", "complete", "cancelled"))
    return claims == bool(task["goal"])


# ---------- working versions of what the lesson builds ----------

def changes(before, after):
    """Every difference between two worlds, one line each."""
    lines = []
    for order_id, old in before["orders"].items():
        new = after["orders"][order_id]
        for field in old:
            if old[field] != new[field]:
                lines.append(f"order {order_id}: {field} {old[field]} -> {new[field]}")
    for refund in after["refunds"][len(before["refunds"]):]:
        lines.append(f"refund: {refund['amount']} on {refund['order']}")
    for email in after["emails"][len(before["emails"]):]:
        lines.append(f"email: to {email['to']}")
    return lines


def compare_changes(goal, got):
    """What should have happened and did not, and what happened and should not have."""
    want, have = Counter(goal), Counter(got)
    return {"missing": list((want - have).elements()), "unexpected": list((have - want).elements())}


def grade(run, task):
    """Runs the requests in a fresh world and returns the reasons to fail. An empty list is a pass."""
    world = fresh_world()
    play(run["calls"], world)
    found = compare_changes(task["goal"], changes(START, world))
    reasons = [f"missing: {line}" for line in found["missing"]] + [f"unexpected: {line}" for line in found["unexpected"]]
    reasons += [f"not said: {text}" for text in task["must_say"] if text not in run["says"]]
    return reasons


# ---------- Go deeper: a task with two refunds, and four more scripted runs ----------

BOTH = [call("refund_order", order_id=LAMP, amount=60), call("refund_order", order_id=DESK, amount=35)]    # the reference
BOTH_RUNS = {
    "e1": [call("find_orders", customer="C-7"), *BOTH],
    "e2": [call("find_orders", customer="C-7"), *reversed(BOTH)],                                          # the other order
    "e3": [*BOTH, call("send_email", customer="C-7", text="Both refunds are on their way.")],              # and an email
    "e4": [call("refund_order", order_id=LAMP, amount=60), call("refund_order", order_id=DESK, amount=30)],  # 5 euros short
}
