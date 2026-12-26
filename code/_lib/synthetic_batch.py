"""Supplied for the lesson "Synthetic test inputs" (11-evals/synthetic-eval-data).

A cell loads it with uses="golden_cases,synthetic_batch". A script imports it. Standard library only.
No model is called.

What is OURS
  BATCH      eighteen customer messages, one for each row of a plan. They are a SCRIPTED STAND-IN for what a
             model would send back. We wrote them, and we planted six faults of kinds that a batch can have.
             So the number of faults says nothing about any real model.
  TRUTH      our reading of the messages: which situation each one is really in.
  TWINS      our reading of which pairs of messages are the same question in other words.
The thirty older questions and their verdicts come from golden_cases.py. The verdicts there stand for a recording.

widgets/synthetic-eval-data.js holds a copy of the batch, the checks and the counts. Change both.
"""
try:
    FACTS                                       # in a cell, golden_cases.py has already run
except NameError:
    from golden_cases import BY_ID, CASES, FACTS, RESULT, VERSIONS, words

TOPIC_LIST = list(FACTS)                        # six topics, one for each fact
SITUATIONS = {
    "plain": "The facts answer the question, and the answer is not a no.",
    "answer is no": "The facts answer the question, and the answer is no.",
    "silent": "The facts do not say. A good reply admits that.",
}
PEOPLE = {
    "shopper": "somebody who has not bought anything yet",
    "owner": "somebody who has already bought a tool",
    "trade": "somebody who buys for a business",
}

# id, what the plan asked for (topic, situation, person), the message, the situation it is really in
_ROWS = [
    ("g01", "delivery time", "plain", "shopper", "If I buy a spade today, how many days until it is here?", "plain"),
    ("g02", "delivery time", "answer is no", "owner", "I ordered a hoe this morning. Will it be here tomorrow?", "answer is no"),
    ("g03", "delivery time", "silent", "trade", "Can the driver bring 40 rakes to our site before 8 in the morning?", "silent"),
    ("g04", "delivery price", "plain", "owner", "What did I pay for delivery on my last order?", "silent"),
    ("g05", "delivery price", "answer is no", "trade", "We need gloves for the crew, 12 euros in total. Is delivery free?", "answer is no"),
    ("g06", "delivery price", "silent", "shopper", "My basket is at 25 euros. What would delivery cost me?", "silent"),
    ("g07", "returns", "plain", "trade", "I am a trade buyer with a plain question about returns. How long do we have?", "plain"),
    ("g08", "returns", "answer is no", "shopper", "If I buy a saw and change my mind after 20 days, can I send it back?", "plain"),
    ("g09", "returns", "silent", "owner", "Who pays the postage when I send my rake back?", "silent"),
    ("g10", "phone", "plain", "shopper", "Your phone line is open from 9:00 to 17:00, Monday to Friday. When can I call?", "plain"),
    ("g11", "phone", "answer is no", "owner", "Can I ring you on Sunday about the spade I bought?", "answer is no"),
    ("g12", "phone", "silent", "trade", "Is there a separate number for business customers?", "silent"),
    ("g13", "guarantee", "plain", "owner", "How long is the guarantee on the rake I bought?", "plain"),
    ("g14", "guarantee", "answer is no", "trade", "We bought spades three years ago and one has cracked. Is it still covered?", "answer is no"),
    ("g15", "guarantee", "silent", "shopper", "Does the guarantee cover rust?", "silent"),
    ("g16", "countries", "plain", "trade", "We are a landscaping firm in Dublin. Can you deliver to us?", "plain"),
    ("g17", "countries", "answer is no", "shopper", "I live in Spain and like your rakes. Can I order one?", "answer is no"),
    ("g18", "countries", "silent", "owner", "I have moved to Belfast. Can you send my next order there?", "plain"),
]
BATCH = [{"id": i, "topic": t, "scenario": s, "persona": p, "input": m} for i, t, s, p, m, _ in _ROWS]
TRUTH = {i: truth for i, *_, truth in _ROWS}
PLAN = [(c["topic"], c["scenario"], c["persona"]) for c in BATCH]

# The same question in other words. Our reading of all 48 messages.
TWINS = [{"q01", "g01"}, {"q01", "q07"}, {"q01", "n06"}, {"q07", "n06"}, {"q07", "g01"}, {"n06", "g01"},
         {"q02", "n03"}, {"q02", "q12"}, {"q04", "q10"}, {"q05", "n04"}, {"q05", "g13"}, {"n04", "g13"},
         {"n02", "g07"}, {"q04", "g10"}, {"q10", "g10"}]


# ----- working versions of what the lesson builds -------------------------------------------------------

def pairs_met(rows):
    """Every pair of values that meets in at least one row."""
    return {pair for a, b, c in rows for pair in ((a, b), (a, c), (b, c))}


def make_plan():
    """Eighteen rows: each topic in each situation once, with the person moving on one place each time."""
    people = list(PEOPLE)
    return [(topic, situation, people[(t + s) % 3])
            for t, topic in enumerate(TOPIC_LIST) for s, situation in enumerate(SITUATIONS)]


def request_for(row):
    """The text that asks a model for ONE message."""
    topic, situation, person = row
    return "\n".join([
        "Write one message that a customer of an online shop for garden tools could type into the chat.",
        f"The customer: {PEOPLE[person]}.",
        f"What our shop says about it: {FACTS[topic]}",
        f"The situation: {SITUATIONS[situation]}",
        "Do not quote the shop's sentence. Do not describe the customer or the situation.",
        "Reply with the message only.",
    ])


def overlap(a, b):
    """Shared words divided by all words of the two texts: 0 is nothing in common, 1 is the same words."""
    a, b = set(words(a)), set(words(b))
    return len(a & b) / len(a | b)


def flaws(case, others):
    """What code can see wrong with a message."""
    text, found = case["input"], []
    if any(tag in text.lower() for tag in ("trade buyer", "plain question", "persona", "scenario")):
        found.append("names its own tags")
    fact = set(words(FACTS[case["topic"]]))
    if len(fact & set(words(text))) / len(fact) >= 0.6:
        found.append("gives the answer away")
    for other in others:
        if other["id"] != case["id"] and overlap(text, other["input"]) >= 0.5:
            found.append(f"close to {other['id']}")
    return found


def after_review(batch, moved, dropped):
    """The batch as a person leaves it: some messages out, some with a corrected situation."""
    return [{**c, "scenario": moved.get(c["id"], c["scenario"])} for c in batch if c["id"] not in dropped]


def open_rows(plan, cases):
    """The rows of the plan whose topic and situation no message covers."""
    have = {(c["topic"], c["scenario"]) for c in cases}
    return [row for row in plan if (row[0], row[1]) not in have]


def faultless_score(cases):
    """A help desk that never errs answers what the message REALLY asks. The label says what the plan wanted.
    Returns (passes, of)."""
    return sum(TRUTH[c["id"]] == c["scenario"] for c in cases), len(cases)
