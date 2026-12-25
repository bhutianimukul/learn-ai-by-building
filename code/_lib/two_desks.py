# Supplied for the lesson "When a plain workflow beats an agent" (10-agents/workflow-or-agent).
#
# Three parts, kept apart:
#
#   1. A made-up refund desk: 40 messages, their orders, a policy, and the right actions for each.
#   2. A STAND-IN for the model. It reads nothing. Our script hands it the right next step and one
#      wrong step, and a random number decides which one it "chooses". The error rate is OUR
#      setting, not a measurement. Same seed, same choices.
#   3. Working versions of what the lesson builds: the workflow, the agent, the router, the score.
#
# Standard library only. widgets/workflow-or-agent.js is a copy of the logic: change both together.
import re

# ---------- 1. the refund desk ----------

LIMIT = {"damaged": 90, "changed mind": 30}       # the policy: refund up to this many days after delivery
_DAYS = [5, 12, 45, 20, 60, 100, 8, 33]           # days since delivery, repeated over the orders
_SAYS = {"damaged": "it arrived broken", "changed mind": "I no longer want it"}
ORDERS = {}                                       # order id -> {"email", "days"}


def make_tickets(off_path=6, n=40):
    """n messages. off_path of them are not the usual kind: half give no order number, half name two orders."""
    ORDERS.clear()
    tickets, odd = [], 0
    for i in range(n):
        email, reason = f"user{i + 1}@example.com", ("damaged", "changed mind")[i % 2]
        kind = "usual"
        if (i + 1) * off_path // n != i * off_path // n:
            kind = ("no number", "two orders")[odd % 2]
            odd += 1
        ids = [f"A{1000 + 2 * i}"] + ([f"A{1001 + 2 * i}"] if kind == "two orders" else [])
        for k, order in enumerate(ids):
            ORDERS[order] = {"email": email, "days": _DAYS[(i + 3 * k) % 8]}
        named = {"usual": f"order {ids[0]}", "no number": "my last order", "two orders": " and ".join(ids)}[kind]
        tickets.append({"n": i + 1, "kind": kind, "email": email, "reason": reason, "text": f"Refund for {named}, please: {_SAYS[reason]}.",
                        "wants": [(policy(ORDERS[order]["days"], reason), order) for order in ids]})
    return tickets


def policy(days, reason):
    """The refund rule, in code. No model."""
    return "refund" if days <= LIMIT[reason] else "decline"


def order_ids(text):
    """Every order number written in a message."""
    return re.findall(r"A\d{4}", text)


# ---------- 2. the stand-in for the model ----------

class Dice:
    """A small random number generator (mulberry32), so that Python and the page's JavaScript roll the same numbers."""

    def __init__(self, seed):
        self.state = seed & 0xFFFFFFFF

    def roll(self):
        self.state = (self.state + 0x6D2B79F5) & 0xFFFFFFFF
        t = self.state
        t = ((t ^ (t >> 15)) * (t | 1)) & 0xFFFFFFFF
        t ^= (t + ((t ^ (t >> 7)) * (t | 61) & 0xFFFFFFFF)) & 0xFFFFFFFF
        return (t ^ (t >> 14)) / 4294967296


# Token counts are our assumptions, to make cost countable. Prices: Claude Haiku 5.5, read on 2026-12-26.
ONE_QUESTION = (300, 20)          # one narrow question: tokens in, tokens out
FIRST_TURN = (900, 60)            # an agent's first turn: instructions, four tool definitions, the message
PER_TURN = 150                    # what each earlier turn adds to the input of the next one
PRICE_IN, PRICE_OUT = 0.10, 0.50  # dollars per million tokens


class StandIn:
    """Not a model. choose() returns the right option, or the wrong one with chance `error`."""

    def __init__(self, error=0.04, seed=0):
        self.error, self.dice = error, Dice(seed)
        self.calls, self.tokens_in, self.tokens_out = 0, 0, 0

    def choose(self, right, wrong, tokens):
        self.calls += 1
        self.tokens_in += tokens[0]
        self.tokens_out += tokens[1]
        return wrong if self.dice.roll() < self.error else right

    def reason(self, ticket):
        """One narrow question: is this about damage, or a change of mind?"""
        other = "damaged" if ticket["reason"] == "changed mind" else "changed mind"
        return self.choose(ticket["reason"], other, ONE_QUESTION)

    def next_step(self, ticket, history):
        """One agent turn: which tool now, with which argument, or finish?"""
        right, wrong = _script(ticket, history)
        return self.choose(right, wrong, (FIRST_TURN[0] + PER_TURN * len(history), FIRST_TURN[1]))

    def dollars(self):
        return (self.tokens_in * PRICE_IN + self.tokens_out * PRICE_OUT) / 1_000_000


def _neighbour(order):
    """Another customer's order: the wrong one to look at."""
    known = list(ORDERS)
    return known[(known.index(order) + 2) % len(known)]


def _script(ticket, history):
    """The right next step and one plausible wrong one, worked out from what has happened so far."""
    ids, looked, acted = order_ids(ticket["text"]), [], []
    for (name, value), result in history:
        if name == "find_orders":
            ids = result
        elif name == "get_order":
            looked.append(value)
        else:
            acted.append((name, value))
    if not ids:
        return ("find_orders", ticket["email"]), ("find_orders", ORDERS[_neighbour(ticket["wants"][0][1])]["email"])
    if len(looked) < len(ids):
        return ("get_order", ids[len(looked)]), ("get_order", _neighbour(ids[len(looked)]))
    if len(acted) < len(looked):
        order = looked[len(acted)]
        right = policy(ORDERS[order]["days"], ticket["reason"])
        return (right, order), ("decline" if right == "refund" else "refund", order)
    return ("finish", ""), acted[-1]                    # the wrong step here: do the last action again


def run_tool(step):
    """The tools an agent may ask for. refund and decline are only noted down."""
    name, value = step
    if name == "find_orders":
        return [order for order, o in ORDERS.items() if o["email"] == value]
    if name == "get_order":
        return ORDERS[value]
    return "done"


# ---------- 3. working versions of what the lesson builds ----------

def workflow(ticket, model):
    """Our code picks every step. The model answers one narrow question. None means: a person takes this one."""
    ids = order_ids(ticket["text"])
    if len(ids) != 1:
        return None
    days = ORDERS[ids[0]]["days"]
    return [(policy(days, model.reason(ticket)), ids[0])]


def agent(ticket, model, max_turns=8):
    """The stand-in picks every step. Our code runs it and keeps the history."""
    history = []
    for _ in range(max_turns):
        step = model.next_step(ticket, history)
        if step[0] == "finish":
            break
        history.append((step, run_tool(step)))
    return [step for step, _ in history if step[0] in ("refund", "decline")]


def router(ticket, model):
    """The usual kind goes to the workflow, and what the workflow gives up goes to the agent."""
    done = workflow(ticket, model)
    return agent(ticket, model) if done is None else done


def grade(ticket, done):
    """right: exactly the wanted actions. person: handed over. wrong: anything else."""
    if done is None:
        return "person"
    return "right" if sorted(done) == sorted(ticket["wants"]) else "wrong"


def one_run(system, tickets, error=0.04, seed=0):
    """Every ticket once -> {"right", "wrong", "person", "calls", "dollars"}."""
    out = {"right": 0, "wrong": 0, "person": 0, "calls": 0, "dollars": 0.0}
    for ticket in tickets:
        model = StandIn(error, seed * 1000 + ticket["n"])
        out[grade(ticket, system(ticket, model))] += 1
        out["calls"] += model.calls
        out["dollars"] += model.dollars()
    return out


def many_runs(system, tickets, runs=20, error=0.04):
    """The same tickets again and again. Only the stand-in's dice change."""
    return [one_run(system, tickets, error, seed) for seed in range(runs)]


def summary(results, n=40):
    """What to report about many runs of one system."""
    def mean(key):
        return sum(r[key] for r in results) / len(results)
    rights = [r["right"] for r in results]
    return {"right": mean("right"), "low": min(rights), "high": max(rights), "wrong": mean("wrong"), "person": mean("person"),
            "calls": mean("calls") / n, "per_1000": mean("dollars") / n * 1000}


TICKETS = make_tickets()
