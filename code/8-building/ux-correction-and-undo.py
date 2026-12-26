"""Design: correction, waiting and undo. The state behind a streaming answer with stop, edit, regenerate and undo.

    python code/8-building/ux-correction-and-undo.py

The streams are scripted and the times are invented (code/_lib/answer_turns.py). No model runs. Standard library only.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from answer_turns import (EFFECTS, FIRST, QUESTION, SECOND, TIMELINES, copy_of, facts, is_false, merges,  # noqa: E402
                          new_state, on_screen, script)


def on_piece(state, run, piece):
    version = state["versions"][run]           # the answer this piece was written for, not the one on screen
    if version["end"] is None:
        version["text"] += piece


def stop(state):
    version = state["versions"][state["shown"]]
    if version["end"] is None:
        version["end"] = "stopped"


def new_version(state, question=None):
    """Regenerate, or edit when a new question is given. The old answer stays."""
    stop(state)
    old = state["shown"]
    state["trail"].append(old)
    state["versions"].append({"question": question or state["versions"][old]["question"], "text": "", "end": None})
    state["shown"] = len(state["versions"]) - 1


def undo(state):
    if state["trail"]:
        stop(state)                            # nobody will read the answer that is being written
        state["shown"] = state["trail"].pop()


def status(known, now):
    if known["end"]:
        return "Finished."
    if known["pieces"] == 0:
        return f"Request sent. No text yet after {now} s."
    return f"Last new text {now - known['last_piece_at']} s ago."


def false_seconds(says, timeline):
    return sum(is_false(says(facts(timeline, now), now), timeline, now) for now in range(timeline["watch"] + 1))


def undo_label(effect, now):
    if effect["cancelled"]:
        return "Cancelled. It was never sent."
    if now < effect["hold_until"]:
        return f"Undo ({effect['hold_until'] - now} s left)"
    if effect["reverse"]:
        return f"Done. To reverse it: {effect['reverse']}"
    return "Done. It cannot be undone."


def press_undo(effect, now):
    if now < effect["hold_until"]:
        effect["cancelled"] = True
    return effect["cancelled"]


# ---------- the version with the bug ----------

def on_piece_naive(state, run, piece):
    state["versions"][state["shown"]]["text"] += piece


# ---------- go deeper ----------

SCRIPTS = ["".join(FIRST), "".join(SECOND)]


def play(events, on_piece):
    """Run the events. Return the problems: a text that is not from its own script, or an ended text that grew."""
    state, frozen, found = new_state(), {}, set()
    for event in events:
        if event[0] == "piece":
            on_piece(state, event[1], event[2])
        else:
            {"stop": stop, "regenerate": new_version, "undo": undo}[event[0]](state)
        for i, version in enumerate(state["versions"]):
            if not SCRIPTS[i].startswith(version["text"]):
                found.add("mixed")
            if i in frozen and version["text"] != frozen[i]:
                found.add("grew after its end")
            if version["end"]:
                frozen.setdefault(i, version["text"])
    return found


def messages(thread):
    out = []
    for state in thread:
        version = state["versions"][state["shown"]]
        note = "\n[The user stopped this answer here.]" if version["end"] == "stopped" else ""
        out += [{"role": "user", "content": version["question"]}, {"role": "assistant", "content": version["text"] + note}]
    return out


def main():
    print("1. STOP, AND TWO PIECES THAT WERE ON THEIR WAY")
    for handler in (on_piece_naive, on_piece):
        state = new_state()
        for i, piece in enumerate(FIRST[:5]):
            if i == 3:
                stop(state)
            handler(state, 0, piece)
        print(f"   {handler.__name__:16}{on_screen(state)!r}")
    assert on_screen(state) == "Yes, you can cancel the booking."

    print("\n2. REGENERATE WHILE THE FIRST ANSWER IS STILL COMING")
    events = [(0, FIRST[0]), (0, FIRST[1]), (0, FIRST[2]), "regenerate", (0, FIRST[3]), (1, SECOND[0]), (0, FIRST[4]),
              (1, SECOND[1]), (0, FIRST[5]), (1, SECOND[2]), (1, SECOND[3]), (1, SECOND[4])]
    for handler in (on_piece_naive, on_piece):
        state = new_state()
        for event in events:
            new_version(state) if event == "regenerate" else handler(state, *event)
        print(f"   {handler.__name__:16}{on_screen(state)!r}")
    assert on_screen(state) == SCRIPTS[1]
    undo(state)
    assert on_screen(state) == "Yes, you can cancel the booking." and state["versions"][0]["end"] == "stopped"
    assert [v["end"] for v in state["versions"]] == ["stopped", "stopped"]

    print("\n3. FALSE SECONDS")
    got = {name: (false_seconds(script, t), false_seconds(status, t), t["watch"] + 1) for name, t in TIMELINES.items()}
    for name, row in got.items():
        print(f"   {name:16}timer {row[0]:2}   facts {row[1]}   of {row[2]} seconds")
    assert got == {"quick": (1, 0, 11), "slow start": (12, 0, 21), "dead connection": (17, 0, 21)}, got
    for now in (1, 4, 5, 6, 12, 20):
        known = facts(TIMELINES["dead connection"], now)
        print(f"   {now:2} s   {script(known, now):24}{status(known, now)}")

    print("\n4. UNDO OUTSIDE THE PAGE")
    for now in (4, 12):
        for effect in copy_of(EFFECTS):
            print(f"   {now:2} s  {effect['name']:24}{undo_label(effect, now)}")
    email = copy_of(EFFECTS)[0]
    assert press_undo(email, 4) and undo_label(email, 12) == "Cancelled. It was never sent."
    assert not press_undo(copy_of(EFFECTS)[0], 10)

    print("\n5. EVERY ORDER")
    network = [("piece", 0, p) for p in FIRST]
    rest = [("stop",), ("regenerate",)] + [("piece", 1, p) for p in SECOND] + [("undo",)]
    orders = merges(network, rest)
    for handler in (on_piece_naive, on_piece):
        results = [play(order, handler) for order in orders]
        print(f"   {handler.__name__:16}{sum(map(bool, results))} of {len(orders)} orders break a rule",
              {k: sum(k in r for r in results) for k in ("mixed", "grew after its end")})
    assert not any(results)

    print("\n6. WHAT THE MODEL READS NEXT")
    state = new_state()
    for piece in FIRST[:3]:
        on_piece(state, 0, piece)
    stop(state)
    for message in messages([state]):
        print("  ", message)
    print("\nAll checks passed.")
    assert QUESTION == messages([state])[0]["content"]


if __name__ == "__main__":
    main()
