# Supplied for the lesson "Patterns 3: reflection and evaluator-optimizer" (10-agents/pattern-reflection).
#
# A cell loads it with uses="error_notes,judge,judge_runs,second_look", in that order. A script imports it.
#
# Everything a model said here is RECORDED (SmolLM2-1.7B-Instruct, greedy). Nothing here calls a model.
#
#   drafts     20 questions of customers of a made-up garden tool shop, four replies each. They come from four
#              versions of one system prompt (error_notes.py). So a later draft is a new try, and NOT a
#              rewrite: its writer never read what was wrong with the draft before.
#   judge      the verdicts of the same model, used as a critic, on every one of these drafts (judge_runs.py)
#   person     our own labels. Is this a reply we would send?
#
# widgets/pattern-reflection.js holds a copy of the drafts and verdicts. Standard library only.
import re

try:
    DEV, FACTS, FRESH, HELD, TRACES, judged                              # a cell loaded the three files first
except NameError:
    from error_notes import FACTS, FRESH, TRACES                         # a script
    from judge import DEV, HELD
    from judge_runs import judged

_CASES = {(c["question"], c["reply"]): c for c in DEV + HELD}

DRAFTS = {}                                  # question -> its four replies, in the order v1, v2, v3, v4
for _t in sorted(TRACES + FRESH, key=lambda t: t["version"]):
    DRAFTS.setdefault(_t["question"], []).append(_t["reply"])
QUESTIONS = list(DRAFTS)


def good(question, reply):
    """Our label: would we send this reply?"""
    return _CASES[question, reply]["ours"] == "pass"


# ---------- critics: "" lets a reply pass, any other text is the complaint ----------

def nobody(question, reply):
    return ""


def small_judge(question, reply):
    """The recorded verdict of the small model. It was asked for one word, so it gives no reason."""
    return "the judge says fail" if judged("full", _CASES[question, reply]) == "fail" else ""


def person(question, reply):
    return "" if good(question, reply) else "a person would not send this"


def numbers_in(text):
    """Every number in a text, as strings: "9:00 to 17:00" gives {"9:00", "17:00"}."""
    return set(re.findall(r"\d+(?:[.:]\d+)?", text))


KNOWN = numbers_in(" ".join(FACTS))          # the numbers that the shop's facts contain


# ---------- working versions of what the lesson builds ----------

def code_check(question, reply):
    """A critic made of two rules. It cannot read, but it says exactly what is wrong."""
    unknown = numbers_in(reply) - KNOWN
    if unknown:
        return "not in the facts: " + ", ".join(sorted(unknown))
    if "can't share" in reply:
        return "it refuses to answer"
    return ""


def improve(question, critic, limit=4):
    """Draft, criticise, draft again. Stops at the first draft without a complaint, or after `limit` drafts."""
    complaints = []
    for reply in DRAFTS[question][:limit]:
        complaint = critic(question, reply)
        if not complaint:
            return {"status": "sent", "reply": reply, "complaints": complaints}
        complaints.append(complaint)
    return {"status": "gave up", "reply": None, "complaints": complaints}


def score(critic, limit=4):
    """What happens to the 20 questions: good and bad replies sent, questions for a person, drafts written."""
    count = {"sent good": 0, "sent bad": 0, "gave up": 0, "drafts": 0}
    for question in QUESTIONS:
        result = improve(question, critic, limit)
        count["drafts"] += len(result["complaints"]) + (result["status"] == "sent")
        if result["status"] == "gave up":
            count["gave up"] += 1
        else:
            count["sent good" if good(question, result["reply"]) else "sent bad"] += 1
    return count
