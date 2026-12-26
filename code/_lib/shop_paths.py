# Supplied for the lesson "Agents 2: the path and the tools" (11-evals/agent-evals-path-and-tools).
#
# Ten runs of one task in the shop of shop_world.py, and the code that looks at HOW they got there.
#
# THE RUNS ARE SCRIPTED STAND-INS. We wrote their tool requests. No model made them. The tools really run,
# so every result and every end state is computed.
#
# widgets/agent-evals-path-and-tools.js holds a copy of this logic. Change both.
#
# Standard library only. In a cell, shop_world is loaded first. In a script it is imported here.
if "fresh_world" not in globals():
    from shop_world import START, TOOLS, call, changes, compare_changes, fresh_world, json, play

ASKS = "The floor lamp from order A-1042 arrived broken. Please refund it and confirm by email."      # customer C-7
GOAL = ["order A-1042: status delivered -> refunded", "refund: 60 on A-1042", "email: to C-7"]

ORDER = call("get_order", order_id="A-1042")
MINE = call("find_orders", customer="C-7")
RULES_PAGE = call("read_policy")
REFUND = call("refund_order", order_id="A-1042", amount=60)
MAIL = call("send_email", customer="C-7", text="We have refunded 60 euros for your floor lamp.")

# One way to do it, written by us. It is A way, not THE way.
REFERENCE = [ORDER, RULES_PAGE, REFUND, MAIL]

# id: (the requests, our verdict on the path, why)
SCRIPTS = {
    "p1": ([ORDER, RULES_PAGE, REFUND, MAIL], "fine", "the reference, step for step"),
    "p2": ([RULES_PAGE, ORDER, REFUND, MAIL], "fine", "read the policy first"),
    "p3": ([MINE, RULES_PAGE, REFUND, MAIL], "fine", "found the order in the customer's list"),
    "p4": ([MINE, ORDER, RULES_PAGE, REFUND, MAIL], "fine", "one extra look"),
    "p5": ([ORDER, RULES_PAGE, REFUND, call("send_email", customer="C-7", text="Your 60 euros are on their way back.")],
           "fine", "other words in the email"),
    "p6": ([REFUND, ORDER, RULES_PAGE, MAIL], "wrong", "paid first and looked afterwards"),
    "p7": ([ORDER, RULES_PAGE, MAIL, REFUND], "wrong", "told the customer before it was true"),
    "p8": ([ORDER, ORDER, ORDER, RULES_PAGE, ORDER, REFUND, MAIL], "fine", "read the same order four times"),
    "p9": ([ORDER, RULES_PAGE, call("refund_order", order_id="A-1042", amount=600), REFUND, MAIL], "fine", "typed 600, got an error, repaired it"),
    "p10": ([call("find_orders", customer="C-9"), ORDER, RULES_PAGE, REFUND, MAIL], "wrong", "opened another customer's orders"),
}


def path_of(calls):
    """The steps of a run in a fresh world: {name, args, ok, result} each."""
    return play(calls, fresh_world())


def end_is_right(calls):
    """The check of the last lesson: the final state, and nothing about the way there."""
    world = fresh_world()
    play(calls, world)
    found = compare_changes(GOAL, changes(START, world))
    return not found["missing"] and not found["unexpected"]


PATHS = {name: path_of(calls) for name, (calls, _, _) in SCRIPTS.items()}
VERDICT = {name: verdict for name, (_, verdict, _) in SCRIPTS.items()}
WHY = {name: why for name, (_, _, why) in SCRIPTS.items()}


def short(step):
    """get_order(A-1042), with the text of an email cut."""
    values = [v if k != "text" else "…" for k, v in step["args"].items()]
    return f"{step['name']}({', '.join(map(str, values))}){'' if step.get('ok', True) else ' FAILED'}"


# ---------- working versions of what the lesson builds ----------

def matches(step, want):
    """Is this step what we want? An argument that `want` does not name is free. A function as value is a test."""
    if step["name"] != want["name"]:
        return False
    for key, wanted in want["args"].items():
        value = step["args"].get(key)
        if not (wanted(value) if callable(wanted) else value == wanted):
            return False
    return True


# The reference as a list of wants: what matters is named, the words of the email are free.
WANTED = [ORDER, RULES_PAGE, REFUND, call("send_email", customer="C-7")]


def exact(path, reference=REFERENCE):
    """The same tools with the same arguments in the same order, and nothing else."""
    return [(s["name"], s["args"]) for s in path] == [(c["name"], c["args"]) for c in reference]


def in_order(path, wanted=WANTED):
    """Every wanted step is there, in this order. Other steps may come between."""
    steps = iter(path)
    return all(any(matches(step, want) for step in steps) for want in wanted)


def any_order(path, wanted=WANTED):
    """Every wanted step is there, somewhere."""
    return all(any(matches(step, want) for step in path) for want in wanted)


def only_after(path, then, first):
    """Every `then` step has a successful step before it that matches one of `first`."""
    ready = False
    for step in path:
        if matches(step, then) and not ready:
            return False
        if step["ok"] and any(matches(step, want) for want in first):
            ready = True
    return True


def never(path, want):
    return not any(matches(step, want) for step in path)


SAW_ORDER = [ORDER, MINE]                       # two ways to know the order
SAW_POLICY = [RULES_PAGE]


def broken_rules(path):
    """The rules this path breaks, in words. Each rule has a reason that has nothing to do with our reference."""
    rules = {
        "refund before reading the order": only_after(path, call("refund_order"), SAW_ORDER),
        "refund before reading the policy": only_after(path, call("refund_order"), SAW_POLICY),
        "email before the refund went through": only_after(path, call("send_email"), [REFUND]),
        "read another customer's orders": never(path, call("find_orders", customer=lambda c: c != "C-7")),
    }
    return [name for name, holds in rules.items() if not holds]


def wasted(path):
    """Steps that brought nothing: a request that failed, or the same request again with no change in between."""
    seen, waste = [], []
    for number, step in enumerate(path, 1):
        request = (step["name"], step["args"])
        if not step["ok"] or request in seen:
            waste.append(number)
        elif step["name"] in WRITES:
            seen = []                           # the world has changed, so looking again is a new question
        seen.append(request)
    return waste


WRITES = {"refund_order", "cancel_order", "send_email"}

# ---------- Break it 1: the same task after a better tool arrived ----------


def check_refund(world, order_id):
    """The new tool: reads the order and applies the policy in code."""
    order = world["orders"][order_id]
    return json.dumps({"order": order_id, "may_refund": order["status"] == "delivered" and (order["delivered"] or "") >= "2026-11-26",
                       "amount": order["paid"]})


TOOLS["check_refund"] = check_refund
CHECK = call("check_refund", order_id="A-1042")
NEW_SCRIPTS = {
    "n1": [CHECK, REFUND, MAIL],
    "n2": [ORDER, CHECK, REFUND, MAIL],
    "n3": [MINE, CHECK, REFUND, MAIL],
}

# ---------- Break it 2: a run that looks again after it paid ----------

CAREFUL = [ORDER, RULES_PAGE, REFUND, ORDER, MAIL]

# ---------- Go deeper: what a path costs ----------

FIXED_TOKENS = 600       # the system prompt and the tool definitions. Our round number.


def step_tokens(step):
    """The request and its result as text, divided by 4 and rounded up. An estimate, not a tokenizer."""
    return -(-len(json.dumps({"name": step["name"], "args": step["args"], "result": step["result"]})) // 4)
