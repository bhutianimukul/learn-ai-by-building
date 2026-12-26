"""Three jobs of an invented shop, the checklist that decides about fine-tuning, and one very small model to train.

Used by the lesson "Should you fine-tune at all?". The widget widgets/should-you-fine-tune.js holds a JavaScript copy of
first_fix, monthly_bill, payback_months, decide and JOBS: change both together. Standard library only.

    JOBS                          three jobs. Their numbers are invented
    first_fix(failure)            what repaired one failed reply: "facts", "examples" or "neither"
    monthly_bill(job, cached)     the model bill of the prompt you run now, in dollars
    payback_months(job, cached)   months until the one-off cost is earned back, or None for never
    decide(job, cached)           (action, reason): the first open question of the checklist
    train(rows), ask(model, text) a one-layer softmax classifier over words
    RETURN_DAYS, PHRASES, ASKED   the return rules, and two ways to ask about them
    tickets(count, seed)          invented support tickets with their queue
"""

import math
import random
from collections import Counter

# Prices in dollars per million tokens. Example prices, not a vendor's.
PRICE_IN, PRICE_CACHED, PRICE_OUT = 2.00, 0.20, 10.00
ROWS_NEEDED = 1000                      # our house rule, not a law
BASE_LIFE = 12                          # months until the base model is replaced and the tuning is done again


def _failures(facts, examples, neither):
    """Failed test questions. Each was run again twice: with the right facts, then with the facts and solved examples."""
    return ([{"right_with_facts": True, "right_with_both": True}] * facts
            + [{"right_with_facts": False, "right_with_both": True}] * examples
            + [{"right_with_facts": False, "right_with_both": False}] * neither)


JOBS = {
    "returns": {"what": "answer questions about the return rules", "tests": 50, "failures": _failures(17, 3, 2),
                "rows": 400, "owner": True, "calls": 20_000, "fixed_in": 600, "own_in": 100, "out": 80,
                "one_off": 6000, "run": 600},
    "tags": {"what": "sort tickets by the shop's own 40 codes", "tests": 50, "failures": _failures(3, 5, 12),
             "rows": 3000, "owner": True, "calls": 300_000, "fixed_in": 2400, "own_in": 400, "out": 20,
             "one_off": 6000, "run": 600},
    "letters": {"what": "write apology letters in the house tone", "tests": 50, "failures": _failures(1, 9, 2),
                "rows": 60, "owner": False, "calls": 300, "fixed_in": 500, "own_in": 300, "out": 250,
                "one_off": 6000, "run": 600},
}


def first_fix(failure):
    if failure["right_with_facts"]:
        return "facts"
    if failure["right_with_both"]:
        return "examples"
    return "neither"


def monthly_bill(job, cached=False):
    fixed_price = PRICE_CACHED if cached else PRICE_IN
    per_call = job["fixed_in"] * fixed_price + job["own_in"] * PRICE_IN + job["out"] * PRICE_OUT
    return job["calls"] * per_call / 1_000_000


def payback_months(job, cached=False):
    saved = monthly_bill(job, cached) - job["run"]
    return job["one_off"] / saved if saved > 0 else None


def decide(job, cached=False):
    if not job["tests"]:
        return "build a test set", "nothing can show that a change helped"
    if not job["failures"]:
        return "change nothing", "no test question fails"
    counts = Counter(first_fix(f) for f in job["failures"])
    lever = max(["facts", "examples", "neither"], key=lambda name: counts[name])
    if lever == "facts":
        return "put the facts in the prompt", f"{counts['facts']} of {len(job['failures'])} failures were missing facts"
    if lever == "examples":
        return "put examples in the prompt", f"{counts['examples']} of {len(job['failures'])} failures were cured by examples"
    if job["rows"] < ROWS_NEEDED:
        return "collect rows", f"{job['rows']} good rows, and we ask for {ROWS_NEEDED}"
    if not job["owner"]:
        return "find an owner", "nobody will train and test again when the base model changes"
    months = payback_months(job, cached)
    if months is None or months > BASE_LIFE:
        return "do not tune for the bill", "the saving does not cover the cost before the base model is replaced"
    return "try a small fine-tune", f"the bill pays the cost back in {months:.1f} months"


# ---------- one very small model: a score per class for every word, then softmax ----------

def ask(model, text):
    """The probability of every class for this text."""
    scores = {c: sum(row.get(w, 0.0) for w in text.split()) for c, row in model.items()}
    top = max(scores.values())
    exps = {c: math.exp(s - top) for c, s in scores.items()}
    total = sum(exps.values())
    return {c: e / total for c, e in exps.items()}


def train(rows, passes=40, rate=0.5, model=None):
    """rows are (text, class) pairs. Gradient descent on cross-entropy, one row at a time."""
    classes = sorted({c for _, c in rows} | set(model or {}))
    model = {c: dict((model or {}).get(c, {})) for c in classes}
    for _ in range(passes):
        for text, right in rows:
            probs = ask(model, text)
            for c in classes:
                step = rate * ((c == right) - probs[c])
                for w in text.split():
                    model[c][w] = model[c].get(w, 0.0) + step
    return model


def best(model, text):
    probs = ask(model, text)
    top = max(probs, key=probs.get)
    return top, probs[top]


RETURN_DAYS = {"shoes": 30, "coats": 30, "lamps": 60, "books": 60, "phones": 14, "cables": 14}
PHRASES = ["how long can i return {}", "days to send back {}", "return window for {}", "may i still return my {}"]
ASKED = "until when can i send back {}"            # a phrasing that is not in training

QUEUES = {
    "delivery": "parcel late courier tracking address arrived van delayed",
    "refund": "refund money charged twice card bank amount paid",
    "account": "password login email locked reset code signin profile",
    "defect": "broken cracked stopped noise leaking screen battery loose",
    "sizing": "size small large fit tight length width exchange",
    "stock": "available restock sold waiting colour store reserve soon",
}
_COMMON = "please help order hello my the still today thanks item you when".split()


def tickets(count, seed):
    """Each ticket has 6 words: about a third from its own queue, some from another queue, the rest from everywhere."""
    draw, rows = random.Random(seed), []
    names = sorted(QUEUES)
    for _ in range(count):
        queue = draw.choice(names)
        words = []
        for _ in range(6):
            r = draw.random()
            source = QUEUES[queue].split() if r < 0.33 else QUEUES[draw.choice(names)].split() if r < 0.5 else _COMMON
            words.append(draw.choice(source))
        rows.append((" ".join(words), queue))
    return rows


def share_right(model, rows):
    return sum(best(model, text)[0] == queue for text, queue in rows) / len(rows)
