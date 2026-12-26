# Supplied for the lesson "Patterns 5b: handoffs between agents" (10-agents/multi-agent-handoffs).
#
#   1. A small shop with four desks. A triage agent talks first, then hands the conversation to refunds, repairs or
#      delivery. The shop, the orders and the conversations are invented.
#   2. stand_in(): the "model" behind every desk. It is a few RULES, not a neural network. It uses only what is in the
#      messages it is given, and that is the point: what a desk was not given, it has to ask for again.
#   3. Working versions of what the lesson builds.
#
# Tokens are an ESTIMATE: characters of the JSON text / 4, rounded up. The widget reads the same JSON and copies the
# rules: change both together. Standard library only.
import json
import re

DATA = json.loads(r'''
{
 "desks": {
  "triage": "You are the front desk. Find out which order it is and what the customer wants. Then transfer. Do not solve anything.",
  "refunds": "You handle money. You need the order and the problem. Everything about couriers belongs to delivery.",
  "repairs": "You repair things. You need the order, the problem and what the customer has tried.",
  "delivery": "You handle parcels and couriers. You need the order and the problem. Everything about money belongs to refunds."
 },
 "needs": {"refunds": ["order", "problem"], "repairs": ["order", "problem", "tried"], "delivery": ["order", "problem"]},
 "wish": {"refunds": ["money back", "charged twice", "refund"], "repairs": ["repair"], "delivery": ["not arrived", "my parcel"]},
 "sends_on": {"refunds": ["courier", "delivery"], "delivery": ["money back", "refunds"]},
 "problem": ["broken", "not switch on", "not arrived", "charged twice", "noise", "my parcel"],
 "tried": ["changed", "cleaned", "neighbour"],
 "ask": {"order": "Which order is it?", "problem": "What happened?", "tried": "What have you tried so far?",
         "wish": "What would you like us to do?"},
 "done": {"refunds": "I am starting the refund.", "repairs": "I am booking the repair.", "delivery": "I am looking for the parcel."},
 "talks": {
  "broken lid": ["Order 4417 came with a broken lid.", "I want my money back, not a new one."],
  "dead kettle": ["My kettle does not switch on. It is order 4420.", "I have changed the fuse.", "Can you repair it?"],
  "lost parcel": ["Order 4431 has not arrived.", "My neighbour does not have it."],
  "charged twice": ["I was charged twice for order 4402."],
  "loud mixer": ["The mixer from order 4455 makes a loud noise.", "Please repair it."],
  "no number": ["Where is my parcel?", "It is 4460."],
  "two desks": ["Order 4417 came with a broken lid. The courier wants it back first, and I want my money back."]
 },
 "record": {"address": "12 Mill Lane", "phone": "555-0142", "card": "ends 9021"}
}
''')
DESKS, NEEDS, TALKS = DATA["desks"], DATA["needs"], DATA["talks"]
SIX = [name for name in TALKS if name != "two desks"]
PRIVATE = list(DATA["record"].values())


def estimate(value):
    """Tokens, roughly: characters of the JSON text / 4. Not a tokenizer."""
    return -(-len(json.dumps(value)) // 4)


def user(text):
    return {"role": "user", "content": text}


def result_message(call, text):
    """Every tool call needs one result, under its own id. A handoff is a tool call too."""
    return {"role": "user", "content": [{"type": "tool_result", "tool_use_id": call["id"], "content": text}]}


def find_order(order):
    """The one tool of the front desk. It returns more than any other desk needs."""
    return json.dumps({"order": order, **DATA["record"]})


# ---------- the rules of the stand-in ----------

def texts(messages, only_user=False):
    """All text in a list of messages. only_user: what the person typed, without tool results."""
    out = []
    for m in messages:
        if isinstance(m["content"], str):
            if m["role"] == "user" or not only_user:
                out.append(m["content"])
        elif not only_user:
            for part in m["content"]:
                out += [part["content"]] if part["type"] == "tool_result" else [str(v) for v in part["input"].values()]
    return "\n".join(out)


def facts_in(text):
    """What a reader of this text knows: the order, the problem, and what was tried. Rules, not understanding."""
    facts = {}
    order = re.search(r"\b4\d{3}\b", text)
    if order:
        facts["order"] = order[0]
    for sentence in re.findall(r"[^.?!\n]+[.?!]?", text):
        for key in ("problem", "tried"):
            if key not in facts and any(w in sentence for w in DATA[key]):
                facts[key] = sentence.strip()
    return facts


def desk_for(text):
    for desk, words in DATA["wish"].items():
        if any(w in text for w in words):
            return desk
    return None


def _call(n, name, args):
    return {"role": "assistant", "content": [{"type": "tool_use", "id": f"call_{n}", "name": name, "input": args}]}


def stand_in(desk, view, n):
    """One model call. desk: whose instructions. view: the messages it gets. n: a number for the id of a tool call."""
    said, facts = texts(view, only_user=True), facts_in(texts(view))
    if desk == "triage":
        mine = facts_in(said)
        if "order" not in mine:
            return {"role": "assistant", "content": DATA["ask"]["order"]}
        if not desk_for(said):
            return {"role": "assistant", "content": DATA["ask"]["wish"]}
        if '"phone"' not in texts(view):
            return _call(n, "find_order", {"order": mine["order"]})
        return _call(n, "transfer_to_" + desk_for(said), mine)
    word, other = DATA["sends_on"].get(desk, (None, None))
    if word and word in said:                              # "that is not my subject"
        return _call(n, "transfer_to_" + other, facts)
    missing = [key for key in NEEDS[desk] if key not in facts]
    if missing:
        return {"role": "assistant", "content": " ".join(DATA["ask"][key] for key in missing)}
    return {"role": "assistant", "content": f"Order {facts['order']}. {DATA['done'][desk]}"}


# ---------- working versions of what the lesson builds ----------

def transfer_tools(me):
    """One tool for each other desk that may take over from `me`."""
    return [{"name": f"transfer_to_{desk}", "description": f"Hand the conversation to {desk}. {DESKS[desk]}",
             "input_schema": {"type": "object", "properties": {key: {"type": "string"} for key in NEEDS[desk]},
                              "required": ["order"]}} for desk in NEEDS if desk != me]


def packet(messages, call, way):
    """What the next desk reads of everything that was said before it."""
    if way == "everything":
        return list(messages)
    last = [m for m in messages if m["role"] == "user" and isinstance(m["content"], str)][-1]
    if way == "last message":
        return [last]
    note = "\n".join(f"{key}: {value}" for key, value in call["input"].items())
    return [user(f"Note from the last desk:\n{note}\n\nThe customer's last message: {last['content']}")]


def new_state(way="note", no_way_back=False):
    return {"active": "triage", "messages": [], "packet": [], "since": 0, "way": way, "path": ["triage"],
            "calls": [], "no_way_back": no_way_back}


def view(state):
    """The messages for the desk that is active now."""
    return state["packet"] + state["messages"][state["since"]:]


def say(state, text, limit=8):
    """The customer writes once. Returns the reply, or None when the limit of model calls is reached."""
    state["messages"].append(user(text))
    for _ in range(limit):
        if state["active"] == "a person":
            return "A colleague is reading this now."
        seen = view(state)
        state["calls"].append({"desk": state["active"], "view": seen})
        reply = stand_in(state["active"], seen, len(state["messages"]))
        state["messages"].append(reply)
        if isinstance(reply["content"], str):
            return reply["content"]
        call = reply["content"][0]
        if call["name"] == "find_order":
            state["messages"].append(result_message(call, find_order(call["input"]["order"])))
            continue
        target = call["name"].removeprefix("transfer_to_")
        if state["no_way_back"] and target in state["path"]:
            target = "a person"
        state["messages"].append(result_message(call, f"{target} has the conversation now."))
        state.update(active=target, packet=packet(state["messages"], call, state["way"]), since=len(state["messages"]))
        state["path"].append(target)
    return None


def play(lines, way="note", no_way_back=False):
    """A whole conversation. Returns the state, with every reply under "replies"."""
    state = new_state(way, no_way_back)
    state["replies"] = [(say(state, line), state["active"]) for line in lines]
    return state


def asked_again(lines, state):
    """Questions of the later desks about something that the customer had already said."""
    count = 0
    for i, (reply, desk) in enumerate(state["replies"]):
        known = facts_in("\n".join(lines[:i + 1]))
        count += sum(desk != "triage" and DATA["ask"][key] in (reply or "") and key in known for key in ("order", "problem", "tried"))
    return count


def first_read(state):
    """The first thing that the desk after triage reads: (tokens, private details in it)."""
    for c in state["calls"]:
        if c["desk"] != "triage":
            text = json.dumps(c["view"])
            return estimate([DESKS[c["desk"]], c["view"]]), sum(p in text for p in PRIVATE)
    return 0, 0


WAYS = ["last message", "everything", "note"]

if __name__ == "__main__":
    for way in WAYS:
        states = {t: play(TALKS[t], way) for t in SIX}
        print(way, "again", sum(asked_again(TALKS[t], s) for t, s in states.items()), "tokens", sum(first_read(s)[0] for s in states.values()),
              "private", sum(first_read(s)[1] for s in states.values()), [asked_again(TALKS[t], s) for t, s in states.items()])
        for t, s in states.items():
            print("   ", t, s["path"], [r for r, _ in s["replies"]])
    for flag in (False, True):
        s = play(TALKS["two desks"], "note", flag)
        print(s["path"], s["replies"], len(s["calls"]))
