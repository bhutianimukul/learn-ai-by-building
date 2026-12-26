"""Hooks: your own code at fixed points of the agent loop.

Run:  python hooks.py        no key needed, nothing is sent anywhere

Needs only the Python standard library and code/_lib/hooks.py. The project is a dictionary. No file on
your disk is changed and no shell is started.

The model is a stand-in: a list of requests written by us. No model was called.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 to 9 in Go deeper:
  1. a hook before a tool: protect
  2. the two fixed points
  3. hooks after a tool: tidy changes the file, hide_tokens changes what the model reads
  4. record everything, and run the whole task
  5. a rule in the prompt against a rule in code
  6. a hook with a bug: fail open or fail closed
  7. a command that goes round the hook
  8. a hook at the end: no finish without tests
  9. the same hook in the format of a real product
"""
import json
import posixpath
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import hooks as lib
from hooks import AUDIT, FILES, MIGRATION, NO_HOOKS, NOTES, RAN, TESTS, clean, execute, matches, reset, run_agent, seen_by_model, show

NOTE = " A formatter then changed the file. Read it before you edit it again."


# 1. before a tool
def protect(call):
    path = clean(call["input"]["path"])
    if path.startswith("migrations/") and path in FILES:
        return {"block": f"{path} was already applied to the database. Do not change it. Write a new file in migrations/ for the next step."}


# 2. the two fixed points
def run_with_hooks(call, hooks):
    reasons = []
    for matcher, hook in hooks["before"]:
        if matches(matcher, call["name"]):
            answer = hook(call)
            if answer:
                reasons.append(answer["block"])
    if reasons:
        return "Blocked by a hook, not executed: " + " ".join(reasons), True
    text, failed = execute(call)
    for matcher, hook in hooks["after"]:
        if matches(matcher, call["name"]) and not failed:
            changed = hook(call, text)
            if changed is not None:
                text = changed
    return text, failed


# 3. after a tool
def tidy(call, text):
    path = clean(call["input"]["path"])
    neat = "\n".join(line.rstrip() for line in FILES[path].splitlines()) + "\n"
    if neat != FILES[path]:
        FILES[path] = neat
        return text + NOTE


def hide_tokens(call, text):
    return re.sub(r"token=\S+", "token=[hidden]", text)


# 4. record
def record(call):
    AUDIT.append(call)


HOOKS = {"before": [("*", record), ("write_file", protect)],
         "after": [("read_file", hide_tokens), ("write_file", tidy)]}


def intact():
    return FILES[MIGRATION] == lib.DATA["files"][MIGRATION]


print("1-4. the whole task, with hooks")
reset()
messages = run_agent(HOOKS, run_tool=run_with_hooks)
show(messages)
print(f"asked {len(AUDIT)}, ran {len(RAN)}, applied migration intact: {intact()}")
assert (len(AUDIT), len(RAN), intact()) == (7, 6, True)
assert "token=tok" not in " ".join(seen_by_model(messages)) and "token=tok" in FILES["logs/payment.log"]
assert FILES["src/config.py"] == "PAYMENT_TIMEOUT_MS = 3000\n"
assert "migrations/0042_orders_index_day.sql" in FILES

print("\n5. a rule that is followed 99 times in 100")
for rate in (0.99, 0.999):
    print(f"   followed {rate:.1%}:", ", ".join(f"{n} chances: {1 - rate ** n:.1%} broken" for n in (1, 10, 40, 100)))
assert round(100 * (1 - 0.99 ** 100)) == 63 and round(100 * (1 - 0.999 ** 100), 1) == 9.5
reset()
messages = run_agent(NO_HOOKS, run_tool=run_with_hooks)
print("   without hooks, applied migration intact:", intact())
assert not intact() and len(RAN) == 6 and "token=tok" in " ".join(seen_by_model(messages))

print("\n6. the hook has a bug")
BROKEN = {"before": [("*", record), ("write_file", lib.protect_broken)], "after": []}
for rule, wanted in (("continue", (False, 6, 2)), ("block", (True, 4, 3))):
    reset()
    run_agent(BROKEN, run_tool=lambda call, hooks: lib.run_with_hooks(call, hooks, on_failure=rule))
    print(f"   on failure {rule}: intact {intact()}, ran {len(RAN)}, crashes noted {len(NOTES)}")
    assert (intact(), len(RAN), len(NOTES)) == wanted

print("\n7. round the hook, and a check of the result")


def run_and_restore(call):
    before = {path: text for path, text in FILES.items() if path.startswith("migrations/")}
    text, failed = execute(call)
    changed = [path for path in before if FILES.get(path) != before[path]]
    for path in changed:
        FILES[path] = before[path]
    if changed:
        return "Undone, protected files were changed: " + ", ".join(changed), True
    return text, failed


copy = {"id": "toolu_90", "name": "run_command", "input": {"command": f"cp src/config.py {MIGRATION}"}}
reset()
print("  ", run_with_hooks(copy, HOOKS), "intact:", intact())
assert not intact()
reset()
print("  ", run_and_restore(copy), "intact:", intact())
assert intact()

print("\n8. no finish without tests")


def tests_missing():
    last_write = max((i for i, c in enumerate(RAN) if c["name"] == "write_file"), default=-1)
    last_test = max((i for i, c in enumerate(RAN) if c["input"].get("command") == TESTS), default=-1)
    if last_write > last_test:
        return f"You changed files and did not test them. Run: {TESTS}"
    return None


for habits, wanted in (({}, (0, True)), ({"lazy": True}, (1, True)), ({"lazy": True, "stubborn": True}, (3, False))):
    reset()
    messages = run_agent(HOOKS, run_tool=run_with_hooks, stop=tests_missing, **habits)
    told = sum(m["role"] == "user" and isinstance(m["content"], str) for m in messages) - 1
    print(f"   {habits or 'normal'}: sent back {told} times, tested at the end: {tests_missing() is None}")
    assert (told, tests_missing() is None) == wanted

print("\n9. as a program that a product starts: (exit code, text for the model)")


def hook_program(stdin_text, exists):
    try:
        event = json.loads(stdin_text)
        path = posixpath.normpath(event["tool_input"]["file_path"])
    except (ValueError, KeyError, TypeError) as error:
        return 2, f"The hook could not read its input: {type(error).__name__}"
    if "/migrations/" in path and exists(path):
        return 2, f"{path} was already applied. Write a new migration."
    return 0, ""


for name, wanted in (("migrations/0041.sql", 2), ("migrations/0042.sql", 0), ("src/config.py", 0)):
    event = {"hook_event_name": "PreToolUse", "tool_name": "Write", "tool_input": {"file_path": f"/shop/{name}", "content": "x"}}
    answer = hook_program(json.dumps(event), exists=lambda path: not path.endswith("0042.sql"))
    print("  ", name, answer)
    assert answer[0] == wanted
assert hook_program("not json", exists=lambda path: True)[0] == 2
print("\nall numbers of the lesson hold")
