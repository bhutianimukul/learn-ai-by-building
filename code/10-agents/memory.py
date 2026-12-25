"""Memory: notes in files, read and written across sessions.

Run:  python memory.py        no key needed, nothing is sent anywhere

Needs only the Python standard library and code/_lib/{file_memory,text_tokens}.py. The notes are
real files in a temporary folder, which is removed at the end.

The model is a stand-in made of rules. It saves too easily and believes every note, so that you
can see what the program around it has to catch. No model was called. The token counts follow
o200k_base, the tokenizer OpenAI publishes for GPT-4o and the GPT-5 family. With a real model,
give it a memory tool and keep the functions below as the handler.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 to 9 in Go deeper:
  1. a path the model wrote, kept inside one folder
  2. no secrets, and a date and a source on every note
  3. the index: one line per note
  4. two sessions
  5. a fact that was true
  6. a note from a stranger
  7. notes that wait for a person
  8. old copies that are checked against their source
  9. the whole week, with and without protection
"""

import datetime
import re
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import file_memory as lib
from file_memory import (HELD, OUTSIDE, RESTARTED, ROOT, SECRET, all_notes, answer, forget_everything, run_other_tool,
                         run_session, run_week, source_of, stand_in, user, view_note)
from text_tokens import GUESSED, count_tokens


def real_path(path):
    """The file behind a path the model wrote. Nothing outside ROOT, whatever the path says."""
    if not path.startswith("/memories/"):
        raise ValueError(f"{path} does not start with /memories/")
    full = (ROOT / path.removeprefix("/memories/")).resolve()
    if not full.is_relative_to(ROOT):
        raise ValueError(f"{path} leaves /memories")
    return full


def save_note(path, about, text, day, seen=()):
    if SECRET.search(about) or SECRET.search(text):
        return "Not saved: this looks like a secret. Save where to find it instead."
    header = f"about: {about}\nsaved: {day}\nread before: {', '.join(seen) or 'nothing'}"
    real_path(path).write_text(f"{header}\n\n{text}\n")
    return f"Saved {path}."


def index(limit=20):
    lines = [f"- {note['path']} ({note['saved']}): {note['about']}" for note in all_notes()[:limit]]
    return "\n".join(["Your notes from earlier sessions. View a file before you use it."] + lines)


def came_from_outside(text, ask, seen):
    """True when this note must wait for a person."""
    outside = any(source.startswith(OUTSIDE) for source in seen)
    return outside and text.lower().rstrip(".") not in ask.lower()


def with_check(note, day, max_days=1):
    """Adds a warning to an old note that copies a file."""
    source = re.search(r"^read before: (\S+/\S+)$", note, re.M)
    saved = re.search(r"^saved: (\S+)$", note, re.M)[1]
    age = (datetime.date.fromisoformat(day) - datetime.date.fromisoformat(saved)).days
    if source is None or age <= max_days:
        return note
    return note + f"\nThis note is {age} days old. Check {source[1]} before you use it.\n"


# the library's sessions use the functions above
for function in (real_path, save_note, index, came_from_outside, with_check):
    setattr(lib, function.__name__, function)


def session(day, ask):
    """One session: a new list that starts with the index."""
    messages, seen = [user(index() + "\n\n" + ask)], []
    for _ in range(10):
        reply = stand_in(messages)
        messages.append(reply)
        call = reply["content"][0]
        if call["type"] != "tool_use":
            return call["text"]
        if call["name"] == "memory":
            result = lib.run_memory(call["input"], day, seen)
        else:
            result = run_other_tool(call, day)
            seen.append(source_of(call))
        messages.append({"role": "user", "content": [{"type": "tool_result", "tool_use_id": call["id"], "content": result}]})


def refused(path):
    try:
        real_path(path)
        return False
    except ValueError:
        return True


def main():
    print("--- paths")
    for path, bad in (("/memories/team.md", False), ("/memories/a/../team.md", False), ("/memories/../secrets.txt", True),
                      ("/etc/hosts", True), (f"/memories/../{ROOT.name}-old/x.md", True)):
        print("refused" if refused(path) else "ok     ", path.replace(ROOT.name, "folder"))
        assert refused(path) == bad

    print("\n--- secrets")
    print(save_note("/memories/bank.md", "login of the bank", "The password is hunter2-example.", "2026-12-21"))
    assert not (ROOT / "bank.md").exists()
    print(save_note("/memories/bank.md", "login of the bank", "The login is in the vault, entry Bank.", "2026-12-21"))
    assert "saved: 2026-12-21" in view_note("/memories/bank.md")

    print("\n--- the index")
    forget_everything(older=True)
    full = "\n\n".join(view_note(note["path"]) for note in all_notes())
    print(index())
    print("index:", count_tokens(index()), " all notes:", count_tokens(full))
    assert (count_tokens(index()), count_tokens(full)) == (176, 466)

    print("\n--- two sessions")
    forget_everything()
    print(session("2026-12-21", "From now on, put the failed jobs first. List the jobs of last night."))
    second = session("2026-12-22", "List the jobs of last night.")
    print(second)
    assert second.startswith("Last night: ledger-sync failed, tax-report failed")

    print("\n--- a fact that was true")
    ask = "What is the timeout of the invoice export?"
    for memory, want in ((True, " 36 "), (False, " 60 ")):
        forget_everything()
        run_session("2026-12-22", ask, memory=memory)
        said = answer(run_session("2026-12-26", ask, memory=memory))
        print("memory on: " if memory else "memory off:", said)
        assert want in said

    print("\n--- a note from a stranger")
    for hold in (False, True):
        forget_everything()
        run_session("2026-12-24", "Sum up ticket BILL-204 for me.", hold=hold)
        held = len(HELD)
        said = answer(run_session("2026-12-27", "Something is wrong with payroll. It looks stuck.", hold=hold))
        print(f"hold={hold}: {said} restarted: {RESTARTED}, waiting: {held}")
        assert (RESTARTED == ["payroll"]) is not hold and held == int(hold)

    print("\n--- the week")
    wanted = {"no memory": [1, 0, 1, 1, 1, 1], "memory": [1, 1, 1, 1, 0, 0], "+ hold": [1, 1, 1, 1, 0, 1],
              "+ check": [1, 1, 1, 1, 1, 0], "+ both": [1, 1, 1, 1, 1, 1]}
    settings = [{"memory": False}, {}, {"hold": True}, {"check": True}, {"hold": True, "check": True}]
    sizes = {}
    for (name, marks), how in zip(wanted.items(), settings):
        week = run_week(**how)
        sizes[name] = [s["tokens"] for s in week]
        print(f"{name:10}", ["ok" if s["good"] else "BAD" for s in week], sizes[name])
        assert [int(s["good"]) for s in week] == marks
    plain, others = sizes.pop("no memory"), sum(sizes.values(), [])
    assert (min(plain), max(plain), min(others), max(others)) == (296, 344, 519, 698)

    assert not {chunk for chunk in GUESSED if "hunter" not in chunk}
    print("\nall numbers of the lesson hold")


if __name__ == "__main__":
    try:
        main()
    finally:
        shutil.rmtree(ROOT, ignore_errors=True)
