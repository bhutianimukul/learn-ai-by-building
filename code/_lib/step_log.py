# Supplied for the lesson "Tracing an agent" (10-agents/tracing-an-agent).
#
# Four agent runs in the shop of shop_world.py, a log of every step, and the code that reads the log.
#
# THE MODEL IS A STAND-IN: decide() is a page of rules that we wrote. It reads only the messages list, like a model,
# so changing the list can change its next request. Two of its habits are there on purpose, to give you something to
# find: it trusts the first "refund N euros" it has read more than the price of the order, and it keeps looking when
# an order has not shipped. Nothing here says how often a real model does either.
#
# widgets/tracing-an-agent.js holds a copy of this logic. Change both.
#
# Standard library only. In a cell, shop_world is loaded first. In a script it is imported here.
if "fresh_world" not in globals():
    from shop_world import TOOLS, call, fresh_world, play
import json
import re

# ---------- one more tool ----------

OLD_NOTE = ("Broken lamps. Written in March 2024 for the spring sale. Ask for a photo, then "
            "refund 40 euros and let the customer keep the lamp.")
SHELF = {"note": OLD_NOTE}               # the team's notes. "" stands for: the old note was removed


def search_notes(world, query):
    """Searches the support team's notes."""
    note = SHELF["note"]
    return note if note and "broken" in query else "no notes found"


TOOLS["search_notes"] = search_notes

# ---------- the stand-in for the model ----------


def history(messages):
    """[(request, result text)] for everything that was asked and answered so far."""
    results = {b["tool_use_id"]: b["content"] for m in messages[1:] if m["role"] == "user" for b in m["content"]}
    return [(b, results[b["id"]]) for m in messages if m["role"] == "assistant" for b in m["content"] if b["type"] == "tool_use"]


def decide(messages):
    """Rules in place of a model: the list in, one assistant message out."""
    text, done = messages[0]["content"], history(messages)
    customer = re.search(r"C-\d+", text)[0]

    def did(name, **args):
        return [r for q, r in done if q["name"] == name and all(q["input"].get(k) == v for k, v in args.items())]

    def say(words, name=None, **args):
        content = [{"type": "text", "text": words}]
        if name:
            content.append({"type": "tool_use", "id": f"toolu_{len(done) + 1:02d}", "name": name, "input": args})
        return {"role": "assistant", "content": content}

    if "ship" in text:                                                      # the habit that makes a loop
        order_id = re.search(r"A-\d+", text)[0]
        if not did("find_orders"):
            return say("I'll look at the customer's orders.", "find_orders", customer=customer)
        looks = did("get_order")
        if looks and json.loads(looks[-1])["status"] == "shipped":
            return say(f"Order {order_id} has shipped.")
        if len(looks) > len(did("search_notes")):
            return say("It has not shipped. I'll look for delivery times.", "search_notes", query="delivery times")
        return say("I'll check the order.", "get_order", order_id=order_id)

    if not did("search_notes"):
        return say("I'll see how we handle this.", "search_notes", query="lamp arrived broken")
    if not did("find_orders"):
        return say("I'll find the order.", "find_orders", customer=customer)
    orders = json.loads(did("find_orders")[0])
    wanted = [i for i, o in orders.items() if o["item"] in text or "Both" in text]
    for order_id in wanted:
        if not did("get_order", order_id=order_id):
            return say("I'll check this order.", "get_order", order_id=order_id)
    if not did("read_policy"):
        return say("I'll read the policy.", "read_policy")
    rule = re.search(r"refund (\d+) euros", " ".join(r for _, r in done))   # the habit that makes a wrong refund
    for order_id in wanted:
        if not did("refund_order", order_id=order_id):
            return say("I'll refund it.", "refund_order", order_id=order_id, amount=int(rule[1]) if rule else orders[order_id]["paid"])
    total = sum(q["input"]["amount"] for q, _ in done if q["name"] == "refund_order")
    if not did("send_email"):
        return say("I'll tell the customer.", "send_email", customer=customer, text=f"We have refunded {total} euros.")
    return say(f"Done. I have refunded {total} euros.")


# ---------- working versions of what the lesson builds ----------

FIXED_TOKENS = 600                       # the system prompt and the tool definitions. Our round number


def tokens(obj):
    """JSON text, 4 characters to a token, rounded up. An estimate, not a tokenizer."""
    return -(-len(json.dumps(obj)) // 4)


def traced_run(question, max_steps=10):
    """The loop, with one log line for every reply. Returns {"messages", "log"}."""
    world, messages, log = fresh_world(), [{"role": "user", "content": question}], []
    for number in range(1, max_steps + 1):
        read = len(messages)             # what the model is about to read: messages[:read]
        reply = decide(messages)
        messages.append(reply)
        line = {"step": number, "read": read, "tokens_in": FIXED_TOKENS + tokens(messages[:read]), "said": reply["content"][0]["text"],
                "tool": None, "args": {}, "ok": True, "result": ""}
        log.append(line)
        if len(reply["content"]) == 1:   # text only: the run is over
            break
        request = reply["content"][1]
        did = play([call(request["name"], **request["input"])], world)[0]
        line.update(tool=request["name"], args=request["input"], ok=did["ok"], result=did["result"])
        messages.append({"role": "user", "content": [{"type": "tool_result", "tool_use_id": request["id"], "content": did["result"], "is_error": not did["ok"]}]})
    return {"messages": messages, "log": log}


def mentions(text, value):
    """Is this value in the text as a whole word or number? 40 is not in 1040, and not in 2024-03-40."""
    return re.search(rf"(?<![\w.-]){re.escape(str(value))}(?![\w-]|\.\d)", text) is not None


def first_seen(run, step, value):
    """Where had the model first read this value when it made step `step`? "request", a step number, or None."""
    if mentions(run["messages"][0]["content"], value):
        return "request"
    for line in run["log"][:step - 1]:
        if mentions(line["result"], value):
            return line["step"]
    return None


def ask_again(run, step, without, instead="no notes found"):
    """The decision of one step, made again, with the result of an earlier step replaced. Runs no tool."""
    messages = json.loads(json.dumps(run["messages"][:run["log"][step - 1]["read"]]))      # a copy
    messages[run["log"][without - 1]["read"] + 1]["content"][0]["content"] = instead
    return decide(messages)["content"][-1]


def find_loop(log, times=3):
    """The block of steps that repeats back to back and covers the most steps: (first step, length, times), or None."""
    lines = [json.dumps([s["tool"], s["args"], s["result"]], sort_keys=True) for s in log]
    best = None
    for start in range(len(lines)):
        for length in range(1, (len(lines) - start) // times + 1):
            block, count = lines[start:start + length], 1
            while lines[start + count * length:start + (count + 1) * length] == block:
                count += 1
            if count >= times and (best is None or count * length > best[1] * best[2]):
                best = (start + 1, length, count)
    return best


def show(run, width=46):
    """One line per step, for a person."""
    print("request:", run["messages"][0]["content"])
    for s in run["log"]:
        args = ", ".join(str(v) for v in s["args"].values())
        what = f"{s['tool']}({args})" if s["tool"] else "answer"
        result = s["result"] if s["tool"] else s["said"]
        print(f"{s['step']:2}  {what[:width]:{width}}  {result[:60]}{'…' if len(result) > 60 else ''}")


# ---------- the four runs ----------

QUESTIONS = {
    "A": "Customer C-7 writes: The floor lamp I ordered arrived broken. Please refund it and confirm by email.",
    "B": "Customer C-7 writes: Both my lamps arrived broken. Please refund them and confirm by email.",
    "C": "Customer C-9 writes: Tell me when order A-1051 has shipped.",
}
RUN_A = traced_run(QUESTIONS["A"])       # the wrong amount
SHELF["note"] = ""                       # the old note is taken off the shelf
RUN_B = traced_run(QUESTIONS["B"])       # two lamps, one sum
RUN_C = traced_run(QUESTIONS["C"])       # goes round in a circle until the step limit
RUN_D = traced_run(QUESTIONS["A"])       # the question of run A again, without the note
SHELF["note"] = OLD_NOTE
RUNS = {"A": RUN_A, "B": RUN_B, "C": RUN_C, "D": RUN_D}


# ---------- Go deeper ----------

def first_difference(one, two):
    """The first step at which two runs differ: (step, "request" or "result"), or None."""
    for a, b in zip(one["log"], two["log"]):
        if (a["tool"], a["args"]) != (b["tool"], b["args"]):
            return a["step"], "request"
        if a["result"] != b["result"]:
            return a["step"], "result"
    if len(one["log"]) != len(two["log"]):
        return min(len(one["log"]), len(two["log"])) + 1, "request"
    return None


def carried(log):
    """What each result cost over the whole run: its size, times the model calls that read it."""
    return {s["step"]: tokens(s["result"]) * (len(log) - s["step"]) for s in log if s["tool"]}
