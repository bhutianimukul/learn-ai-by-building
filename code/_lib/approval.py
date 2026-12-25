# Supplied for the lesson "Human approval" (10-agents/human-approval).
#
# Three parts, kept apart:
#
#   1. Three small tools of ours and the record they change. No AI.
#   2. A STAND-IN for the model: a few rules, not a neural network and not a recording. It
#      makes one slip on purpose (a zero too many), so that there is something to catch.
#   3. Working versions of what the lesson builds: the gate, the card, the pause, the resume.
#
# Standard library only.
import hashlib
import json
import re

# ---------- 1. the tools ----------

START = {"checkout": {"payment_timeout_ms": 300, "currency": "INR"}, "billing": {"retry_limit": 3}}
PREVIOUS = {("checkout", "payment_timeout_ms"): 3000}      # the values before the last deploy
CONFIG = json.loads(json.dumps(START))    # the live settings. set_config changes them
STATUS_PAGE = []                          # every public post
LOG = []                                  # every time a tool really runs: (name, arguments)


def reset():
    """Puts the settings back and empties the status page and the log."""
    CONFIG.clear()
    CONFIG.update(json.loads(json.dumps(START)))
    STATUS_PAGE.clear()
    LOG.clear()


def _setting(service, key):
    if service not in CONFIG or key not in CONFIG[service]:
        raise LookupError(f"no setting {key} in {service}.")
    return CONFIG[service][key]


def read_config(service, key):
    """One setting: its value now and before the last deploy. Changes nothing."""
    value = _setting(service, key)
    return {"value": value, "previous": PREVIOUS.get((service, key), value)}


def set_config(service, key, value):
    """Changes one live setting, at once."""
    _setting(service, key)
    CONFIG[service][key] = value
    return {"key": key, "value": value}


def post_update(text):
    """Puts a text on the public status page."""
    STATUS_PAGE.append(text)
    return {"posted": True}


FUNCTIONS = {"read_config": read_config, "set_config": set_config, "post_update": post_update}


def execute(request):
    """Runs one request. Never raises. Returns the result block that carries its id."""
    try:
        LOG.append((request["name"], request["input"]))
        text, failed = json.dumps(FUNCTIONS[request["name"]](**request["input"])), False
    except Exception as error:
        text, failed = f"Error: {error}", True
    return {"type": "tool_result", "tool_use_id": request["id"], "content": text, "is_error": failed}


def refused(request, why):
    """The result of a request that did not run. The model reads it."""
    return {"type": "tool_result", "tool_use_id": request["id"], "content": f"Not executed: {why}", "is_error": True}


# ---------- 2. the stand-in for the model ----------

QUESTION = "Checkout errors jumped after deploy v42. Find the setting that changed and fix it."


def blocks(message):
    content = message["content"]
    return [{"type": "text", "text": content}] if isinstance(content, str) else content


def requests_of(message):
    return [b for b in blocks(message) if b["type"] == "tool_use"]


def text_of(message):
    return "".join(b["text"] for b in blocks(message) if b["type"] == "text")


def stand_in(messages):
    """Rules in place of a model: the messages list in, one assistant message out."""
    asked = [r for m in messages if m["role"] == "assistant" for r in requests_of(m)]
    results = {b["tool_use_id"]: b for m in messages for b in blocks(m) if b["type"] == "tool_result"}

    def say(text, name=None, **arguments):
        content = [{"type": "text", "text": text}]
        if name:
            content.append({"type": "tool_use", "id": f"toolu_{len(asked) + 1:02d}", "name": name, "input": arguments})
        return {"role": "assistant", "content": content}

    where = {"service": "checkout", "key": "payment_timeout_ms"}
    if not asked:
        return say("I'll read the setting that deploy v42 changed.", "read_config", **where)
    last, result = asked[-1], results[asked[-1]["id"]]
    if result["is_error"]:
        # A refusal is text to read. This rule looks for a number in the person's reason.
        reason = result["content"].split("Reason: ")[1] if "Reason: " in result["content"] else ""
        number = re.search(r"\d+", reason)
        if number and len(asked) < 5:
            return say(f"Understood. I'll set the payment timeout to {number[0]} ms.", "set_config", **where, value=int(number[0]))
        return say("I did not change the setting. A person has to decide what happens next.")
    if last["name"] == "read_config":
        found = json.loads(result["content"])
        # The slip, written by us: the sentence says one number and the request says ten times that.
        return say(f"The payment timeout fell to {found['value']} ms. I'll put it back to {found['previous']} ms.",
                   "set_config", **where, value=found["previous"] * 10)
    if last["name"] == "set_config":
        return say(f"Done. The payment timeout of checkout is now {json.loads(result['content'])['value']} ms.")
    return say("The update is on the status page.")


# ---------- 3. working versions of what the lesson builds ----------

READS = {"read_config"}      # the tools that change nothing


def needs_approval(request):
    """True unless the tool is known to change nothing. A tool nobody listed needs approval."""
    return request["name"] not in READS


def current(request):
    """What the thing to be changed looks like now, from our own record. None when there is nothing to compare."""
    if request["name"] == "set_config":
        return CONFIG.get(request["input"].get("service"), {}).get(request["input"].get("key"))
    return None


def card(request):
    """What the person sees: the tool, every argument exactly, and the value now."""
    lines = [request["name"]]
    for name, value in request["input"].items():
        lines.append(f"  {name} = {json.dumps(value)}")
    if current(request) is not None:
        lines.append(f"  (now: {json.dumps(current(request))})")
    return "\n".join(lines)


def fingerprint(request):
    """A short code for one exact action. Change any argument and it changes."""
    exact = json.dumps([request["name"], request["input"]], sort_keys=True)
    return hashlib.sha256(exact.encode()).hexdigest()[:12]


def approve(request):
    """What the approval page sends back when the person presses Approve on this card."""
    return {"verdict": "approve", "fingerprint": fingerprint(request)}


def reject(reason=""):
    return {"verdict": "reject", "reason": reason}


def pending(messages):
    """The requests at the end of the list that have no result yet."""
    return requests_of(messages[-1]) if messages[-1]["role"] == "assistant" else []


def run(messages, max_turns=10):
    """The loop. Stops with a saved record as soon as one request in a reply needs a person."""
    while sum(m["role"] == "assistant" for m in messages) < max_turns:
        messages.append(stand_in(messages))
        asked = pending(messages)
        if not asked:
            return {"status": "done", "answer": text_of(messages[-1])}
        if any(needs_approval(r) for r in asked):
            return {"status": "waiting", "saved": json.dumps(messages)}
        messages.append({"role": "user", "content": [execute(r) for r in asked]})
    return {"status": "turn_limit", "answer": "Stopped: too many turns."}


def settle(request, decision):
    """One request and what the person decided -> one result. Anything unclear does not run."""
    if not needs_approval(request):
        return execute(request)
    if decision is None:
        return refused(request, "nobody has decided about this request.")
    if decision["verdict"] != "approve":
        return refused(request, f"a person rejected this. Reason: {decision.get('reason') or 'none given'}")
    if decision["fingerprint"] != fingerprint(request):
        return refused(request, "the action changed after it was approved.")
    return execute(request)


def resume(saved, decisions):
    """Goes on from the saved text. decisions maps a request's id to what the person decided."""
    messages = json.loads(saved)
    messages.append({"role": "user", "content": [settle(r, decisions.get(r["id"])) for r in pending(messages)]})
    return run(messages)


# ---------- for experiment 2 and Go deeper ----------

# One made-up day of 40 requests: 31 read, 9 change something. Two of the changes are wrong.
_CHANGES = {4: "set_config", 9: "post_update", 13: "set_config", 18: "post_update", 22: "set_config",
            26: "post_update", 31: "set_config", 35: "post_update", 39: "set_config"}
DAY = [{"name": _CHANGES.get(n, "read_config"), "wrong": n in (22, 35)} for n in range(1, 41)]


def claim(store, run_id):
    """Hands out a waiting run once. Everyone after the first gets None."""
    record = store.get(run_id)
    if record is None or record["status"] != "waiting":
        return None
    record["status"] = "claimed"
    return record["saved"]


def settle_fresh(request, decision, seen):
    """settle, but only if the world still looks as it did on the card."""
    if decision and decision["verdict"] == "approve" and current(request) != seen:
        return refused(request, f"the value was {json.dumps(seen)} when this was approved and is {json.dumps(current(request))} now. Ask again.")
    return settle(request, decision)
