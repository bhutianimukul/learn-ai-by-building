# Supplied for the lesson "Patterns 1: chaining and routing" (10-agents/pattern-chaining-and-routing).
#
# The chain: notes of an incident -> facts -> an update for customers -> a headline.
# The router: a customer's message -> one of three desks, or a person.
#
#   1. The data: four incidents and twelve messages, all made up by us.
#   2. call(): a STAND-IN for the model. Rules, not a neural network. It reads only the text it
#      is given, and it makes the same mistakes every time.
#   3. Working versions of what the lesson builds: gates, a step with one retry, the chain, the
#      reader of the router's reply.
#   4. The bill. Tokens are estimated as characters / 4. The two speed settings are ours.
#
# widgets/pattern-chaining-and-routing.js holds a copy of this logic. Standard library only.
import json
import math
import re

# ---------- the data ----------

INCIDENTS = {
    "checkout": "14:02 checkout returns errors for card payments\n14:09 a full disk stops new orders from being saved\n14:31 disk cleared, orders are saved again\n14:40 resolved, error rate back to normal",
    "search": "09:15 search answers slowly\n09:22 a new index build uses all the memory\n09:48 build stopped, watching the numbers",
    "exports": "21:05 exports do not arrive\n21:11 the queue is stuck on worker-eu-07\n21:30 resolved, the queue is moving again",
    "unknown": "11:20 customers report errors\n11:26 nobody can say which page\n11:50 resolved without our help",
}
PRODUCTS = ("checkout", "search", "exports", "login")

PROMPTS = {
    "facts": "Read the notes of an incident. Reply with JSON only, with the keys service, start, end and cause. Use null for end while the incident is not resolved.",
    "update": "Write a status update for customers from these facts. Two or three short sentences. Do not name internal machines.",
    "headline": "Write a headline for the status page from this update. At most 80 characters.",
    "router": "Which desk should answer this message? Reply with one word: howto, billing or incident.",
    "router-all": "Which desks should answer this message? Reply with every one that applies, separated by commas: howto, billing, incident.",
}

ROUTES = {
    "howto": "You answer questions about how to use the product. Give the steps in order, with the exact names of the buttons. Link the page of the manual.",
    "billing": "You answer questions about invoices and payments. Look up the account before you answer. Never promise a refund: say that a person decides, and when they will write. Give amounts with their currency. If a charge appears twice, ask for the two dates.",
    "incident": "You answer reports that something is broken. First check the status page. If the problem is known, give the update from the page and nothing else. If it is not, ask for the time, the page and the exact error text, and open an incident. Never guess a cause. Never promise a time.",
}

# The desk that should answer each message. Labelled by us.
MESSAGES = [
    ("How do I export my data to CSV?", "howto"),
    ("How can I change my password?", "howto"),
    ("Where do I add a teammate?", "howto"),
    ("Your invoice page returns errors.", "incident"),
    ("My invoice shows the wrong address.", "billing"),
    ("Why was my card charged twice?", "billing"),
    ("I want a refund for March.", "billing"),
    ("Checkout is down for all our customers!", "incident"),
    ("Search has returned errors since this morning.", "incident"),
    ("Nothing loads, the whole site is down.", "incident"),
    ("Do you sponsor student events?", "person"),
    ("Exports are down and I was charged twice.", "incident"),
]
WORDS = {"howto": ("how", "where"), "billing": ("invoice", "charged", "payment"), "incident": ("down", "errors", "broken")}


# ---------- the bill ----------

FIRST, SPEED = 0.5, 100          # seconds before the first token, then tokens per second. Our settings
CALLS = []                       # one entry per call: {"step", "input", "output"}


def tokens(text):
    """An estimate: characters / 4, rounded up. Not a tokenizer."""
    return math.ceil(len(text) / 4)


def bill(calls):
    """Calls one after another, so their times add up."""
    return {"calls": len(calls), "input": sum(c["input"] for c in calls), "output": sum(c["output"] for c in calls),
            "seconds": round(sum(FIRST + c["output"] / SPEED for c in calls), 2)}


# ---------- the stand-in for the model ----------

HOST = re.compile(r"\b[a-z]+(?:-[a-z]+)*-[0-9]+\b")          # worker-eu-07, db-3
TIMED = re.compile(r"^([0-9]{2}:[0-9]{2}) (.*)$", re.M)
REFUSED, FIX = "\n\nYour last reply was refused:\n", "\nFix this: "


def write_facts(notes, complaint):
    lines = TIMED.findall(notes)
    return json.dumps({
        "service": next((p for p in PRODUCTS if p in notes.lower()), None),
        "start": lines[0][0] if lines else None,
        # Its mistake: it takes the last time in the notes for the end, whatever the line says.
        "end": lines[-1][0] if len(lines) > 1 and "end:" not in complaint else None,
        "cause": lines[1][1] if len(lines) > 1 else None}, ensure_ascii=False)


def write_update(facts, complaint):
    try:
        f = json.loads(facts)
    except ValueError:
        raise ValueError(f"The update step got text that is not the facts: {facts[:40]!r}. Each step reads the reply of the step before it.") from None
    service, cause = f["service"] or "our service", f["cause"]
    # Its mistake: it copies the cause as it stands, names of machines included.
    if cause and "internal name" in complaint:
        cause = re.sub(r"(?: (?:on|in|at|of))? " + HOST.pattern[2:], "", cause)
    first = f"From {f['start']} to {f['end']} {service} had problems." if f["end"] else f"Since {f['start']} {service} has had problems."
    return " ".join([first] + ([f"Cause: {cause}."] if cause else []) + ["It is fixed." if f["end"] else "We are still working on it."])


def write_headline(update, complaint):
    return update.split(". ")[0] + (". Fixed." if "It is fixed." in update else ". Not fixed yet.")


def desk_scores(message):
    text = re.findall("[a-z]+", message.lower())
    if "refund" in text:
        return {"refunds": 1}                                 # its mistake: a desk that does not exist
    return {desk: sum(word in text for word in words) for desk, words in WORDS.items()}


def pick_desk(message, complaint=""):
    """Counts words. On a tie the first desk in the list wins."""
    scores = desk_scores(message)
    best = max(scores, key=scores.get)
    return f"{best.capitalize()}." if scores[best] else "I am not sure about this one."


def pick_desks(message, complaint=""):
    """The same, but it names every desk that has a word in the message."""
    named = [desk for desk, n in desk_scores(message).items() if n]
    return ", ".join(named).capitalize() + "." if named else "I am not sure about this one."


WRITERS = {"facts": write_facts, "update": write_update, "headline": write_headline, "router": pick_desk, "router-all": pick_desks}


def call(step, text):
    """One call to the model. It knows its prompt and `text`, nothing else."""
    body, _, rest = text.partition(REFUSED)
    reply = WRITERS[step](body, rest.partition(FIX)[2])
    CALLS.append({"step": step, "input": tokens(PROMPTS[step]) + tokens(text), "output": tokens(reply)})
    return reply


# ---------- working versions of what the lesson builds ----------

class Stopped(Exception):
    """A step failed its gate too often. A person has to look."""
    def __init__(self, step, problems):
        super().__init__(f"{step}: {'; '.join(problems)}")
        self.step, self.problems = step, problems


def gate_facts(notes, reply):
    """Problems of the facts, checked against the notes. [] lets them through."""
    try:
        facts = json.loads(reply)
    except ValueError:
        return ["the reply is not JSON"]
    found = [f"{key} is missing" for key in ("service", "start") if not facts.get(key)]
    end = facts.get("end")
    if end and not any(line.startswith(end) and "resolved" in line for line in notes.split("\n")):
        found.append(f"end: no line of the notes says resolved at {end}")
    return found


def gate_update(facts, reply):
    return [f"internal name {name}: customers must not see it" for name in HOST.findall(reply)]


def gate_headline(update, reply):
    return [f"{len(reply)} characters, at most 80 allowed"] if len(reply) > 80 else []


def no_gate(text, reply):
    return []


STEPS = [("facts", gate_facts), ("update", gate_update), ("headline", gate_headline)]


def run_step(step, text, gate, tries=2):
    ask = text
    for _ in range(tries):
        reply = call(step, ask)
        problems = gate(text, reply)
        if not problems:
            return reply
        ask = text + REFUSED + reply + FIX + "; ".join(problems)
    raise Stopped(step, problems)


def chain(notes, steps=STEPS):
    """The output of each step is the input of the next."""
    done, text = {}, notes
    for step, gate in steps:
        text = done[step] = run_step(step, text, gate)
    return done


def one_prompt(notes, texts):
    """The bill of one call that is asked for all three texts at once and writes the same ones."""
    prompt = " ".join(PROMPTS[s] for s in ("facts", "update", "headline"))
    return bill([{"input": tokens(prompt) + tokens(notes), "output": tokens("\n".join(texts))}])


def read_route(reply, fallback="person"):
    """The desk named by the router's reply. Anything not on the list goes to the fallback."""
    word = reply.strip().rstrip(".").lower()
    return word if word in ROUTES else fallback


def route(message, fallback="person"):
    return read_route(call("router", message), fallback)


def score(route_one):
    """Right, passed to a person although a desk could have answered, and sent to a wrong desk."""
    out = {"right": 0, "to a person": 0, "wrong desk": 0}
    for message, desk in MESSAGES:
        got = route_one(message)
        out["right" if got == desk else "to a person" if got == "person" else "wrong desk"] += 1
    return out
