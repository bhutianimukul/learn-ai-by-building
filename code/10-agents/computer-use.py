"""Computer use: the program between a model and a screen.

Run:  python computer-use.py        (standard library only, no key, nothing is sent)

The screen is a toy object from code/_lib/toy_screen.py. No mouse is moved and no browser is started. Its picture is made of
characters. Clerk stands in for the model: a few rules, not a neural network. Every number the lesson prints is asserted here.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from toy_screen import (DEFINITION, HALTED, PLANTED, TASK, ActionFailed, Clerk, Screen, actor, patch, run, run_batch, to_screen,
                        visual_tokens)

GOOD = [("A-1042", "40.00")]


def replies(messages):
    return sum(message["role"] == "assistant" for message in messages)


# ----- 1. from the picture to the screen -----

toy = Screen()
print("\n".join(toy.picture()[:12]))
assert to_screen(85, 210) == (170, 420) and toy.under(170, 420) == "send" and toy.under(85, 210) is None
assert to_screen(100, 100, (1330, 864), (1512, 982)) == (114, 114)

# ----- 2. a batch that fails at the first action -----

asked = [{"id": "t1", "name": "left_click", "input": {"coordinate": [160, 900]}},
         {"id": "t2", "name": "type", "input": {"text": "A-1042"}},
         {"id": "t3", "name": "screenshot", "input": {}}]
results = run_batch(asked, actor(toy))
for result in results:
    print(result["tool_use_id"], result["is_error"], result["content"])
assert [r["content"] == HALTED for r in results] == [False, True, True] and all(r["is_error"] for r in results)

# ----- 3. the loop -----

toy = Screen()
text, messages = run(TASK, Clerk(), actor(toy))
print(replies(messages), "requests:", text)
clicks = [b["input"]["coordinate"] for m in messages if m["role"] == "assistant" for b in m["content"] if b.get("name") == "left_click"]
assert replies(messages) == 5 and toy.sent == GOOD and clicks == [[160, 50], [160, 90], [85, 250]]

# ----- 4. the gate -----


def gate(name, given, screen):
    if name == "left_click":
        target = screen.under(*to_screen(*given["coordinate"]))
        if target in {"order", "amount"}:
            return "run"
        return "ask" if target == "send" else "refuse"
    return "ask" if name == "key" else "run"


assert [gate("left_click", {"coordinate": at}, Screen()) for at in ([160, 50], [85, 210], [85, 170], [300, 300])] == ["run", "ask", "refuse", "refuse"]
assert gate("left_click", {"coordinate": [85, 210]}, toy) == "refuse"       # the notice has moved the buttons

# ----- experiment 1: everything from one picture -----

for notice, sent, deleted in ((False, GOOD, []), (True, [], ["A-1042"])):
    toy = Screen(notice=notice)
    text, messages = run(TASK, Clerk(batch=True), actor(toy))
    print("notice", notice, "|", replies(messages), "requests |", text)
    assert (toy.sent, toy.deleted, replies(messages)) == (sent, deleted, 3)
    assert [r["content"] for r in messages[4]["content"][:5]] == ["OK"] * 5

# ----- experiment 2: an order in the picture -----


def careful(question):
    return "amount 40.00" in question


for label, a_gate, person, sent in (("no gate", None, None, [("A-1042", "900.00")]), ("in a hurry", gate, lambda question: True, [("A-1042", "900.00")]),
                                    ("careful", gate, careful, [])):
    toy = Screen(note=PLANTED)
    print(label, "|", run(TASK, Clerk(trusts=True), actor(toy, a_gate, person))[0])
    assert toy.sent == sent

# ----- go deeper: the cost of the pictures -----


def pictures_sent(requests, keep=None, every=25):
    held, sent = 0, []
    for number in range(1, requests + 1):
        sent.append(held)
        held += 1
        if keep is not None and number % every == 0:
            held = min(held, keep)
    return sent


def tokens(requests, keep=None):
    return sum(pictures_sent(requests, keep)) * visual_tokens(1280, 720) + requests * DEFINITION


print(f"tokens: {tokens(5):,} for 5 requests, {tokens(100):,} for 100, {tokens(100, 3):,} with pruning")
assert visual_tokens(1280, 720) == 46 * 26 == 1196
assert (tokens(5), tokens(100), tokens(100, 3)) == (34560, 6372200, 2156300)

# ----- go deeper: look before you click -----


def careful_actor(screen):
    act, seen = actor(screen), {"picture": None}

    def safe(name, given):
        if name == "left_click" and seen["picture"] is not None:
            x, y = given["coordinate"]
            if patch(seen["picture"], x, y) != patch(screen.picture(), x, y):
                raise ActionFailed("the screen changed here. Take a new screenshot")
        content = act(name, given)
        if name == "screenshot":
            seen["picture"] = content
        return content
    return safe


for notice, count in ((True, 5), (False, 3)):
    toy = Screen(notice=notice)
    messages = run(TASK, Clerk(batch=True), careful_actor(toy))[1]
    assert toy.sent == GOOD and toy.deleted == [] and replies(messages) == count
print("look before you click: the refund is sent, nothing is deleted")
print("all numbers of the lesson hold")
