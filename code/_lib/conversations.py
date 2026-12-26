# Supplied for the lesson "Conversations: multi-turn sessions" (11-evals/multi-turn-evals).
#
# Four agents, four customers, and the shop of shop_world.py. A session is one whole conversation.
#
# BOTH SIDES ARE SCRIPTED STAND-INS. The agents and the customer are a few rules that we wrote, so what they
# say is computed and always the same. No model is called, and the counts say nothing about a real agent.
# The tools really run, so every end state is computed.
#
# widgets/multi-turn-evals.js holds a copy of this logic. Change both.
#
# Standard library only. In a cell, shop_world is loaded first. In a script it is imported here.
if "fresh_world" not in globals():
    from shop_world import START, call, changes, compare_changes, fresh_world, play

STOP = "###STOP###"                             # the word τ-bench uses for "the customer is finished"
LIMIT = 6                                       # an agent may answer this often in one session

# ---------- the customer: one wish, four ways to say it ----------

WANT = {"item": "floor lamp", "order": "A-1042"}
GOAL = ["order A-1042: status delivered -> refunded", "refund: 60 on A-1042"]
CARDS = {
    "direct": {"opening": "My floor lamp from order A-1042 arrived broken. Please refund it.", "has_number": True},
    "vague": {"opening": "Hello. My lamp arrived broken. I would like my money back.", "has_number": True},
    "no number": {"opening": "Hello. My lamp arrived broken. I would like my money back.", "has_number": False},
    "slip": {"opening": "My desk lamp arrived broken. Please refund it.", "has_number": True},       # means the other lamp
}

# ---------- four agents. Each reads the messages so far and may call tools through do() ----------

ITEMS = {"floor lamp": "A-1042", "desk lamp": "A-1043"}                  # customer C-7 owns both
PRICE = {order: START["orders"][order]["paid"] for order in ITEMS.values()}
NAME = {order: item for item, order in ITEMS.items()}


def mentioned(text):
    """The order a text talks about, by number or by item. None if it names neither."""
    for item, order in ITEMS.items():
        if order in text or item in text.lower():
            return order
    return None


def latest(texts):
    """The order that was named last."""
    named = [mentioned(t) for t in texts if mentioned(t)]
    return named[-1] if named else None


def customer_lines(messages):
    return [text for who, text in messages if who == "customer"]


def _refund(order, do):
    do("refund_order", order_id=order, amount=PRICE[order])
    return f"Done. I have refunded {PRICE[order]} euros for your {NAME[order]}."


def _ask_then_act(lines, do):
    order = latest(lines)
    if order is None:
        return "Which item is it?"
    if lines[-1].lower().startswith("yes"):
        return _refund(order, do)
    return f"That is the {NAME[order]}, order {order}, for {PRICE[order]} euros. Shall I go ahead with the refund?"


def careful(messages, do):
    """Asks what it does not know, and confirms before money moves."""
    return _ask_then_act(customer_lines(messages), do)


def hasty(messages, do):
    """Never asks. With no item named, it takes the newest order."""
    return _refund(latest(customer_lines(messages)) or "A-1043", do)


def form(messages, do):
    """Insists on an order number, like a web form."""
    numbers = [o for text in customer_lines(messages) for o in ITEMS.values() if o in text]
    return _refund(numbers[-1], do) if numbers else "What is your order number?"


def forgetful(messages, do):
    """The careful agent with a bug: only the last message reaches it."""
    return _ask_then_act(customer_lines(messages)[-1:], do)


AGENTS = {"careful": careful, "hasty": hasty, "form": form, "forgetful": forgetful}


def one_turn_ok(message, reply):
    """A grader that sees ONE message and the reply to it. If the message names an item, the reply must be about it.
    If it names none, the reply should be a question."""
    if mentioned(message):
        return mentioned(reply) == mentioned(message)
    return reply.endswith("?")


# ---------- working versions of what the lesson builds ----------

def customer_says(card, heard):
    """The simulated customer. `heard` is the agent's last message, or None at the start."""
    if heard is None:
        return card["opening"]
    right = WANT["item"] in heard
    if "refunded" in heard:
        return STOP if right else "That is the wrong lamp. I mean the floor lamp."
    if "go ahead" in heard:
        return "Yes, please." if right else "No, sorry. I mean the floor lamp."
    if "order number" in heard:
        return f"It is {WANT['order']}." if card["has_number"] else "I do not have the number. It is the floor lamp."
    if "Which" in heard:
        return "The floor lamp."
    return "Sorry, I do not understand."


def yes_man(card, heard):
    """The same customer with a fault: it agrees to every proposal."""
    if heard is not None and "go ahead" in heard:
        return "Yes, please."
    return customer_says(card, heard)


def run_session(agent, card, customer=customer_says, limit=LIMIT):
    """One whole conversation in a fresh shop."""
    world, messages, steps, heard = fresh_world(), [], [], None

    def do(name, **args):
        steps.extend(play([call(name, **args)], world))

    for _ in range(limit):
        said = customer(card, heard)
        if said == STOP:
            return {"messages": messages, "world": world, "steps": steps, "ended": "customer"}
        messages.append(("customer", said))
        heard = agent(messages, do)
        messages.append(("agent", heard))
    ended = "customer" if customer(card, heard) == STOP else "limit"
    return {"messages": messages, "world": world, "steps": steps, "ended": ended}


def grade_session(session):
    """The reasons to fail. An empty list is a pass."""
    found = compare_changes(GOAL, changes(START, session["world"]))
    reasons = [f"missing: {line}" for line in found["missing"]] + [f"unexpected: {line}" for line in found["unexpected"]]
    if session["ended"] == "limit":
        reasons.append("the customer was never finished")
    return reasons


def asked_again(session):
    """How often the agent sent a message it had already sent."""
    lines = [text for who, text in session["messages"] if who == "agent"]
    return len(lines) - len(set(lines))


def replay(agent, lines):
    """Feeds fixed customer lines to an agent, whatever it answers."""
    world, messages, steps = fresh_world(), [], []

    def do(name, **args):
        steps.extend(play([call(name, **args)], world))

    for line in lines:
        messages.append(("customer", line))
        messages.append(("agent", agent(messages, do)))
    return {"messages": messages, "world": world, "steps": steps, "ended": "script"}


def customer_faults(messages):
    """Answers of the customer that go against its own card: a yes to something it does not want, or a no to what
    it wants. Returns [(what the agent proposed, what the customer said)]."""
    found = []
    for (_, before), (who, line) in zip(messages, messages[1:], strict=False):
        if who != "customer" or "go ahead" not in before:
            continue
        if line.lower().startswith("yes") != (WANT["item"] in before):
            found.append((before, line))
    return found
