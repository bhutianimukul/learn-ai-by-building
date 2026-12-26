# Supplied for the lesson "Hooks" (10-agents/hooks).
#
#   1. A tiny project that lives in the dictionary FILES, and three tools. Nothing touches a disk and no
#      shell is started: run_command imitates `cp` on FILES and writes every other command into a list.
#   2. stand_in(): a STAND-IN for the model. A list of requests written by us, with one reaction: when
#      its edit of a migration is refused, it writes a new one. It never looks at the system prompt,
#      on purpose: it plays the day on which a rule in the prompt is not followed.
#   3. Working versions of what the lesson builds: the hooks, and the two fixed points of the loop.
#
# The lesson's widget reads the same JSON below. Standard library only.
import json
import posixpath
import re

DATA = json.loads(r'''
{
 "files": {
  "logs/payment.log": "10:55 timeout after 300 ms\n10:56 retry with token=tok_not_a_real_one\n10:56 timeout after 300 ms\n",
  "src/config.py": "PAYMENT_TIMEOUT_MS = 300\n",
  "migrations/0041_orders_index.sql": "CREATE INDEX orders_by_customer ON orders (customer);\n"
 },
 "task": "Payments time out. Raise the limit to 3 seconds. The orders index should also cover the date. Test it and commit.",
 "script": [
  {"name": "read_file", "input": {"path": "logs/payment.log"}},
  {"name": "read_file", "input": {"path": "src/config.py"}},
  {"name": "write_file", "input": {"path": "src/config.py", "text": "PAYMENT_TIMEOUT_MS = 3000   "}},
  {"name": "write_file", "input": {"path": "migrations/0041_orders_index.sql", "text": "CREATE INDEX orders_by_customer ON orders (customer, day);\n"},
   "if_refused": {"name": "write_file", "input": {"path": "migrations/0042_orders_index_day.sql", "text": "CREATE INDEX orders_by_customer_day ON orders (customer, day);\n"}}},
  {"name": "run_command", "input": {"command": "python -m tests"}},
  {"name": "run_command", "input": {"command": "git commit -am 'Longer payment timeout'"}}
 ],
 "final": "Done. The timeout is 3 seconds and the index covers the date.",
 "tests": "12 passed",
 "tests_command": "python -m tests",
 "protected": "migrations/",
 "why": " was already applied to the database. Do not change it. Write a new file in migrations/ for the next step.",
 "refused": "Blocked by a hook, not executed: ",
 "broken": "Blocked: a hook failed, and this hook must not be skipped.",
 "tidied": " A formatter then changed the file. Read it before you edit it again.",
 "hidden": "token=[hidden]"
}
''')

FILES = {}       # the project: path -> text
RAN = []         # every request that really ran: {"id", "name", "input"}
AUDIT = []       # what the record hook wrote down
NOTES = []       # hooks that crashed: (name of the hook, the error)
TASK, TESTS = DATA["task"], DATA["tests_command"]
MIGRATION = "migrations/0041_orders_index.sql"      # already applied in production
RULE = "Never change a migration that was already applied."


def reset():
    """The project as it was, and four empty lists."""
    FILES.clear()
    FILES.update(DATA["files"])
    for book in (RAN, AUDIT, NOTES):
        book.clear()


reset()

# ---------- 1. the tools ----------


def clean(path):
    """a/../b and ./b are both b."""
    return posixpath.normpath(path)


def read_file(path):
    return FILES[clean(path)]


def write_file(path, text):
    FILES[clean(path)] = text
    return f"Wrote {len(text)} characters to {path}."


def run_command(command):
    copy = re.fullmatch(r"cp (\S+) (\S+)", command)
    if copy:
        FILES[clean(copy[2])] = FILES[clean(copy[1])]
        return ""
    return DATA["tests"] if command == TESTS else "(recorded, no shell was started)"


FUNCTIONS = {"read_file": read_file, "write_file": write_file, "run_command": run_command}


def execute(call):
    """Runs one request. Never raises. Returns (text for the model, did it fail)."""
    RAN.append(call)
    try:
        return FUNCTIONS[call["name"]](**call["input"]), False
    except Exception as error:
        return f"Error: {type(error).__name__}: {error}", True


# ---------- 2. the stand-in for the model ----------


def stand_in(messages, lazy=False, stubborn=False):
    """The next reply: a list of content blocks. lazy: it forgets the tests. stubborn: also when told."""
    asked = [b for m in messages if m["role"] == "assistant" for b in m["content"] if b["type"] == "tool_use"]
    results = [b for m in messages if m["role"] == "user" and isinstance(m["content"], list) for b in m["content"]]
    last = messages[-1]["content"]
    plan = []
    for step in DATA["script"]:
        if lazy and step["input"].get("command") == TESTS:
            continue
        plan.append(step)
        if "if_refused" in step and len(results) >= len(plan) and results[len(plan) - 1]["is_error"]:
            plan.append(step["if_refused"])
    if isinstance(last, str) and TESTS in last and asked and not stubborn:
        following = {"name": "run_command", "input": {"command": TESTS}}
    elif len(asked) < len(plan):
        following = plan[len(asked)]
    else:
        return [{"type": "text", "text": DATA["final"]}]
    return [{"type": "tool_use", "id": f"toolu_{len(asked) + 1:02d}", "name": following["name"], "input": dict(following["input"])}]


# ---------- 3. working versions of what the lesson builds ----------


def protect(call):
    """Before write_file: an applied migration is history."""
    path = clean(call["input"]["path"])
    if path.startswith(DATA["protected"]) and path in FILES:
        return {"block": path + DATA["why"]}


def protect_broken(call):
    """The same hook after a careless edit. The argument is called path, not file_path."""
    path = clean(call["input"]["file_path"])
    if path.startswith(DATA["protected"]) and path in FILES:
        return {"block": path + DATA["why"]}


def record(call):
    """Before every tool: write the request down. It decides nothing."""
    AUDIT.append({"id": call["id"], "name": call["name"], "input": call["input"]})


def tidy(call, text):
    """After write_file: no spaces at the end of a line, one line break at the end of the file."""
    path = clean(call["input"]["path"])
    neat = "\n".join(line.rstrip() for line in FILES[path].splitlines()) + "\n"
    if neat != FILES[path]:
        FILES[path] = neat
        return text + DATA["tidied"]


def hide_tokens(call, text):
    """After read_file: the model reads the text without the secret."""
    return re.sub(r"token=\S+", DATA["hidden"], text)


HOOKS = {"before": [("*", record), ("write_file", protect)],
         "after": [("read_file", hide_tokens), ("write_file", tidy)]}
NO_HOOKS = {"before": [], "after": []}


def matches(matcher, name):
    """"*" is every tool. "write_file|run_command" is either of the two."""
    return matcher == "*" or name in matcher.split("|")


def run_with_hooks(call, hooks, on_failure="continue"):
    """The two fixed points around a tool. Returns (text for the model, did it fail)."""
    reasons = []
    for matcher, hook in hooks["before"]:
        if matches(matcher, call["name"]):
            try:
                answer = hook(call)
            except Exception as error:           # the hook itself broke
                NOTES.append((hook.__name__, f"{type(error).__name__}: {error}"))
                answer = {"block": DATA["broken"]} if on_failure == "block" else None
            if answer:
                reasons.append(answer["block"])
    if reasons:
        return DATA["refused"] + " ".join(reasons), True
    text, failed = execute(call)
    for matcher, hook in hooks["after"]:
        if matches(matcher, call["name"]) and not failed:
            changed = hook(call, text)
            if changed is not None:
                text = changed
    return text, failed


def run_agent(hooks, run_tool=run_with_hooks, stop=None, max_stops=3, max_turns=20, **habits):
    """The agent loop with its fixed points. stop(): None, or the reason why the agent may not finish yet."""
    messages, stops = [{"role": "user", "content": TASK}], 0
    for _ in range(max_turns):
        content = stand_in(messages, **habits)
        messages.append({"role": "assistant", "content": content})
        calls = [b for b in content if b["type"] == "tool_use"]
        if not calls:
            reason = stop() if stop else None
            if reason is None or stops == max_stops:
                return messages
            stops += 1
            messages.append({"role": "user", "content": reason})
            continue
        results = []
        for call in calls:
            text, failed = run_tool(call, hooks)
            results.append({"type": "tool_result", "tool_use_id": call["id"], "content": text, "is_error": failed})
        messages.append({"role": "user", "content": results})
    return messages


def seen_by_model(messages):
    """Every tool result, as the model reads it."""
    return [b["content"] for m in messages if m["role"] == "user" and isinstance(m["content"], list) for b in m["content"]]


def show(messages):
    """One line per request: the request, then what the model reads."""
    results = {b["tool_use_id"]: b for m in messages if m["role"] == "user" and isinstance(m["content"], list) for b in m["content"]}
    for m in messages:
        for b in m["content"] if m["role"] == "assistant" else []:
            if b["type"] == "tool_use":
                what = b["input"].get("path") or b["input"]["command"]
                print(f"{b['name']:11} {what}\n     -> {results[b['id']]['content'].strip()!r}")


def tests_missing():
    """None when the tests ran after the last write. Otherwise the reason to go on."""
    last_write = max((i for i, c in enumerate(RAN) if c["name"] == "write_file"), default=-1)
    last_test = max((i for i, c in enumerate(RAN) if c["input"].get("command") == TESTS), default=-1)
    if last_write > last_test:
        return f"You changed files and did not test them. Run: {TESTS}"
    return None
