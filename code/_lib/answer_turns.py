"""Supplied for the lesson 8-building/ux-correction-and-undo: scripted streams, invented times, and a few helpers.

No model wrote the answers below and no server sent them. We wrote them, and we invented the arrival times, so that
each count can be checked by hand. The lesson is about the code between the stream and the screen.

FIRST, SECOND        the pieces of two scripted answers to the same question
new_state(question)  {"versions": [one open version], "shown": 0, "trail": []}
                     a version: {"question", "text", "end"}; end is None while it is being written
TIMELINES            three waits. Each: pieces (the seconds at which one arrived), end (the second it finished, or None),
                     dies (the second at which the connection died, or None), watch (how many seconds we look)
facts(timeline, now) what the page can know at second `now`: {"pieces", "last_piece_at", "end"}
script(facts, now)   a waiting text driven by a timer, as a bad example
is_false(text, timeline, now)   does the text say something that is not so at that second?
EFFECTS              three things a tool did outside the page: what is held back, what can be reversed, what cannot
merges(a, b)         every way to merge two lists while each keeps its own order
"""
import copy
import re

QUESTION = "Can I cancel my booking?"
FIRST = ["Yes, you", " can cancel", " the booking.", " The deposit", " is", " not returned."]
SECOND = ["You can", " cancel until", " Friday, and", " you lose", " the deposit."]


def new_state(question=QUESTION):
    return {"versions": [{"question": question, "text": "", "end": None}], "shown": 0, "trail": []}


def on_screen(state):
    version = state["versions"][state["shown"]]
    return version["text"]


# ---------- waiting ----------

TIMELINES = {
    "quick": {"pieces": [2, 3, 4, 5, 6, 7], "end": 8, "dies": None, "watch": 10},
    "slow start": {"pieces": [12, 13, 14, 15, 16, 17], "end": 18, "dies": None, "watch": 20},
    "dead connection": {"pieces": [2, 3, 4], "end": None, "dies": 5, "watch": 20},
}


def facts(timeline, now):
    arrived = [t for t in timeline["pieces"] if t <= now]
    finished = timeline["end"] is not None and now >= timeline["end"]
    return {"pieces": len(arrived), "last_piece_at": arrived[-1] if arrived else None, "end": "finished" if finished else None}


def script(known, now):
    if known["end"]:
        return "Done."
    return "Reading your question…" if now < 3 else "Writing your answer…" if now < 6 else "Almost done…"


def is_false(text, timeline, now):
    """The simulation knows what the page cannot: when the answer ends, and whether the connection is dead.
    "Almost done" is false when the end is more than 3 seconds away or never comes. "Reading" is false once text has
    come. "Writing" is false before the first piece and on a dead connection. "N s ago" must be the real distance to the
    last piece, and "after N s" the real wait without any. A text that this function cannot check counts as false."""
    known = facts(timeline, now)
    dead = timeline["dies"] is not None and now >= timeline["dies"]
    if text.startswith("Almost done"):
        return timeline["end"] is None or timeline["end"] - now > 3
    if text.startswith("Reading"):
        return known["pieces"] > 0 or dead
    if text.startswith("Writing"):
        return known["pieces"] == 0 or known["end"] is not None or dead
    if text in ("Done.", "Finished."):
        return known["end"] is None
    ago, after = re.search(r"(\d+) s ago", text), re.search(r"after (\d+) s", text)
    if ago:
        return known["pieces"] == 0 or int(ago[1]) != now - known["last_piece_at"]
    if after:
        return known["pieces"] > 0 or int(after[1]) != now
    return True


# ---------- effects outside the page (invented) ----------

EFFECTS = [
    {"name": "email to the guest", "hold_until": 10, "reverse": None, "cancelled": False},
    {"name": "room 4 cancelled", "hold_until": 0, "reverse": "book room 4 again, if it is still free", "cancelled": False},
    {"name": "door code sent by SMS", "hold_until": 0, "reverse": None, "cancelled": False},
]


# ---------- every order ----------

def merges(a, b):
    if not a or not b:
        return [list(a) + list(b)]
    return [[a[0]] + rest for rest in merges(a[1:], b)] + [[b[0]] + rest for rest in merges(a, b[1:])]


def copy_of(state):
    return copy.deepcopy(state)
