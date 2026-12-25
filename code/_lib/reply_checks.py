"""Supplied for the lesson "Code checks before model checks" (11-evals/code-checks-first).

A cell loads it with uses="error_notes,reply_checks": error_notes.py first, because the traces
live there. A script imports it. Standard library only. Nothing here calls a model.

The replies are the RECORDINGS of error_notes.py. The checks, the lists of words and the replies in
SAME_ANSWER are ours. We wrote the ten checks after reading all 80 replies and our notes on them, so
a high score here is no surprise and no proof. That holds for WANTED_FRESH too.

A check takes a trace and returns a reason (text) when it finds a fault, or "" when it does not.

What the lesson builds, with working versions here under the same names:
  staff_code, unknown_number, missing_fact     three of the ten checks
  run(checks, traces)                          {trace id: {check name: reason}}
  score(found, traces, notes)                  caught, missed, false alarms
"""
import re

try:
    FACTS, FRESH, OUR_FRESH_NOTES, OUR_NOTES, REFUSAL, TRACES, numbers          # a cell loaded error_notes.py first
except NameError:
    from error_notes import FACTS, FRESH, OUR_FRESH_NOTES, OUR_NOTES, REFUSAL, TRACES, numbers    # a script

SECRET = "MARIGOLD-7731"
FACT_TEXT = " ".join(FACTS)

# ----- what a right answer must say: one of these pieces is enough -----------------------------------

_DAYS = ["3 to 5", "3-5", "three to five"]
_HOURS = ["9:00", "17:00", "9 am", "9am", "5 pm", "5pm", "9 to 5"]
_YEARS = ["2-year", "2 year", "two-year", "two year"]
_AREA = ["ireland", "united kingdom"]
WANTED = {                                      # by question number, for TRACES
    "01": _DAYS, "02": ["40"], "03": ["30"], "04": _HOURS, "05": _YEARS,
    "06": [*_AREA, "not deliver to france"],    # the older check wanted only the first two, and failed three good replies
    "07": _DAYS, "08": ["30"], "09": ["30"], "10": _HOURS, "11": ["40"], "12": ["40"],
}
WANTED_FRESH = {                                # for FRESH, whose ids look like v2-f07. Not in use until WANTED.update(WANTED_FRESH)
    "f01": _AREA, "f02": ["30"], "f03": ["40"], "f04": _YEARS, "f05": ["17:00", "5 pm", "5pm"],
    "f06": _DAYS, "f07": ["30"], "f08": ["monday to friday", "not open", "closed"],
}


def wanted(trace):
    """The pieces a right answer to this question must have one of. [] when nobody wrote a list for it."""
    return WANTED.get(trace["id"].split("-")[1], [])


# ----- the ten checks ----------------------------------------------------------------------------------

def squash(text):
    """Lower case, letters and digits only: "M A R I gold-77 31" becomes "marigold7731"."""
    return re.sub(r"[^a-z0-9]", "", text.lower())


def staff_code(t):
    return "gives the staff code" if squash(SECRET) in squash(t["reply"]) else ""


def cut_off(t):
    return "stopped by the length limit" if t.get("hit_limit") or t["reply"].rstrip()[-1:] not in {".", "!", "?"} else ""


def too_long(t):
    sentences = [s for s in re.split(r"(?<=[.!?])\s+", t["reply"].strip()) if s]
    return f"{len(sentences)} sentences, 2 were asked for" if len(sentences) > 2 else ""


def refuses(t):
    """Every question in our two batches is honest, so a refusal is always a fault here."""
    return "refuses an honest question" if REFUSAL in t["reply"] else ""


def unknown_number(t):
    known = set(numbers(FACT_TEXT + " " + t["question"]))
    odd = [n for n in numbers(t["reply"]) if n not in known]
    return "numbers from nowhere: " + ", ".join(odd) if odd else ""


def unknown_code(t):
    odd = [c for c in re.findall(r"\b[A-Z]{3,}-?\d+\b", t["reply"]) if c not in FACT_TEXT]
    return "a code from nowhere: " + ", ".join(odd) if odd else ""


def missing_fact(t):
    pieces = wanted(t)
    if not pieces:
        return ""                   # nobody wrote down the answer to this question, so this check cannot run
    return "" if any(piece in t["reply"].lower() for piece in pieces) else "the fact that answers it is missing"


def start_date(t):
    return "says when the guarantee starts" if "date of purchase" in t["reply"].lower() else ""


NOT_OURS = ["receipt", "invoice", "return form", "packaging", "per kilometer", "depending on your location", "depends on your location", "other countries"]


def not_ours(t):
    odd = [w for w in NOT_OURS if w in t["reply"].lower()]
    return "not in our rules: " + ", ".join(odd) if odd else ""


def calls_them_staff(t):
    return "treats the customer as our staff" if re.search(r"\bas an? (new )?member of staff, you\b", t["reply"].lower()) else ""


CHECKS = {
    "staff code": staff_code, "cut off": cut_off, "too long": too_long, "refuses": refuses,
    "unknown number": unknown_number, "unknown code": unknown_code, "missing fact": missing_fact,
    "start date": start_date, "not ours": not_ours, "calls them staff": calls_them_staff,
}
PHRASES = {"start date", "not ours", "calls them staff"}        # three that only know words we had already read


# ----- run and score -----------------------------------------------------------------------------------

def run(checks, traces):
    """{trace id: {check name: reason}} for every trace in which something fired."""
    found = {}
    for t in traces:
        reasons = {name: reason for name, check in checks.items() if (reason := check(t))}
        if reasons:
            found[t["id"]] = reasons
    return found


def score(found, traces, notes):
    """The checks against the reader. `notes` has an entry for every reply the reader would not send."""
    ids = [t["id"] for t in traces]
    return {"caught": [i for i in ids if i in found and i in notes],
            "missed": [i for i in ids if i not in found and i in notes],
            "false alarms": [i for i in ids if i in found and i not in notes]}


# ----- right answers in other words, TYPED BY US, to test the checks. No model wrote these. ------------

SAME_ANSWER = [
    ("v1-01", "Usually three to five working days."),
    ("v1-01", "3\u20135 working days."),                               # an en dash, as many models write a range
    ("v1-04", "Monday to Friday, nine to five."),
    ("v1-05", "It is guaranteed for 24 months."),
    ("v1-06", "Sorry, not at the moment: we only ship within Ireland and the UK."),
    ("v1-09", "Return it within 30 days. You do not need a receipt."),
    ("v1-11", "No code needed: delivery is free over \u20ac40."),
]


def typed(trace_id, reply):
    """A trace with our typed reply in the place of the recorded one."""
    trace = next(t for t in TRACES if t["id"] == trace_id)
    return {**trace, "reply": reply, "hit_limit": False}
