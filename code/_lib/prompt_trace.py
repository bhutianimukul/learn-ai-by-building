# Supplied for the lesson "One prompt, end to end" (13-inside-claude-codex/one-prompt-end-to-end).
#
# A STAND-IN TRACE of a coding agent that fixes one failing test. It is NOT a recording of Codex or Claude Code, and no
# model runs. What is what:
#
#   the order and the shapes   of the opening items: OpenAI, "Unrolling the Codex agent loop", 23 January 2026
#   7,589                      the size in bytes of gpt-5.2-codex_prompt.md in openai/codex at commit f8cc658. Only its
#                              size is used here, not its text
#   every other text           written by us: tool definitions, permissions, project rules, the prompt
#   the model                  stand_in(): rules written by us. It reads the request it is given, and nothing else
#   the tools                  real code. They work on a folder that is a dictionary, and the test really runs
#   tokens                     an estimate: characters / 4, rounded up
#
# Standard library only.
import json
import math

INSTRUCTIONS_BYTES = 7589

TOOLS = [
    {"type": "function", "name": "shell", "description": "Runs a command in the project folder and returns its output.",
     "parameters": {"type": "object", "properties": {"command": {"type": "string", "description": "The command to run"}},
                    "required": ["command"]}},
    {"type": "function", "name": "edit_file", "description": "Replaces one piece of text in a file. The old text must occur exactly once.",
     "parameters": {"type": "object", "properties": {"path": {"type": "string"}, "old": {"type": "string"}, "new": {"type": "string"}},
                    "required": ["path", "old", "new"]}},
]

START_FILES = {
    "AGENTS.md": "- Run `python test_late_fee.py` after every change.\n- Do not edit the tests.",
    "late_fee.py": "def late_fee(days):\n    return days * 2\n",
    "test_late_fee.py": ("from late_fee import late_fee\n\n"
                         "for days, fee in [(3, 6), (9, 10)]:\n"
                         "    got = late_fee(days)\n"
                         "    assert got == fee, f\"late_fee({days}) should be {fee}, got {got}\"\n"),
}

PROMPT = "The late fee test fails. Fix it."


def message(role, text):
    return {"type": "message", "role": role, "text": text}


def opening():
    """What the model reads on request 1, in order. The server's own system text comes before it and is not public."""
    return [
        {"type": "tools", "tools": TOOLS},
        {"type": "instructions", "text": "(the model's instructions file, not printed here)", "chars": INSTRUCTIONS_BYTES},
        message("developer", "<permissions instructions>\nYou may write files in /work/shop. The network is off. "
                             "Ask before you run a command that needs more.\n</permissions instructions>"),
        message("user", "# AGENTS.md instructions for /work/shop\n\n<INSTRUCTIONS>\n" + START_FILES["AGENTS.md"] + "\n</INSTRUCTIONS>"),
        message("user", "<environment_context>\n  <cwd>/work/shop</cwd>\n  <shell>zsh</shell>\n</environment_context>"),
        message("user", PROMPT),
    ]


# ---------- the tools: real code on a small folder ----------

def run_test(files):
    code = files["test_late_fee.py"].replace("from late_fee import late_fee\n", "")
    scope = {}
    try:
        exec(files["late_fee.py"], scope)
        exec(code, scope)
    except AssertionError as error:
        return f"FAILED: {error}"
    return "1 test passed"


def run_tool(files, call):
    args = json.loads(call["arguments"])
    if call["name"] == "shell":
        command = args["command"]
        if command == "python test_late_fee.py":
            return run_test(files)
        if command.startswith("cat ") and command[4:] in files:
            return files[command[4:]]
        return f"command not found: {command}"
    if files.get(args["path"], "").count(args["old"]) != 1:
        return "Error: the old text must occur exactly once."
    files[args["path"]] = files[args["path"]].replace(args["old"], args["new"])
    return f"Edited {args['path']}."


# ---------- the stand-in for the model ----------

def ask(n, name, **args):
    return {"type": "function_call", "call_id": f"call_{n}", "name": name, "arguments": json.dumps(args)}


def stand_in(items, careless=False):
    """Rules, not a model: it counts the results it can see, and takes the next step. `careless` skips the last test."""
    results = [i["output"] for i in items if i["type"] == "function_call_output"]
    n = len(results) + 1
    if n == 1:
        return [ask(n, "shell", command="python test_late_fee.py")]
    if n == 2:
        return [ask(n, "shell", command="cat late_fee.py")]
    if n == 3:
        cap = 100 if careless else 10
        return [ask(n, "edit_file", path="late_fee.py", old="return days * 2", new=f"return min(days * 2, {cap})")]
    if n == 4 and not careless:
        return [ask(n, "shell", command="python test_late_fee.py")]
    return [message("assistant", "I capped the late fee in late_fee.py. The test passes now.")]


def run_agent(careless=False):
    """One turn. Returns the opening, the steps (reply, results), and the folder as it was left."""
    files, items, steps = dict(START_FILES), opening(), []
    start = list(items)
    for _ in range(10):
        reply = stand_in(items, careless)
        results = [{"type": "function_call_output", "call_id": i["call_id"], "output": run_tool(files, i)}
                   for i in reply if i["type"] == "function_call"]
        steps.append({"reply": reply, "results": results})
        items = items + reply + results
        if not results:
            break
    return {"opening": start, "steps": steps, "files": files}


RUN = run_agent()


# ---------- measuring ----------

def tokens(items):
    """Characters / 4, rounded up for each item. An estimate."""
    return sum(math.ceil(i.get("chars", len(json.dumps(i))) / 4) for i in items)


def shared(old, new):
    """The items at the start of `new` that repeat `old` exactly."""
    same = 0
    for a, b in zip(old, new):
        if a != b:
            break
        same += 1
    return new[:same]


# ---------- working versions of what the lesson builds ----------

def wrote(item):
    """Who wrote this item: harness, project, person, model or tool."""
    if item["type"] in ("tools", "instructions"):
        return "harness"
    if item["type"] == "function_call_output":
        return "tool"
    if item["type"] == "function_call" or item["role"] == "assistant":
        return "model"
    if item["text"].startswith("# AGENTS.md instructions"):
        return "project"
    if item["role"] == "developer" or item["text"].startswith("<environment_context>"):
        return "harness"
    return "person"


def request(run, k):
    """Everything the model read on request k. The first request is number 1."""
    items = list(run["opening"])
    for step in run["steps"][:k - 1]:
        items += step["reply"] + step["results"]
    return items


def requests(run):
    return [request(run, k) for k in range(1, len(run["steps"]) + 1)]


def ledger(sent):
    """One row for each request: (tokens sent, read from the cache, new)."""
    rows, previous = [], []
    for items in sent:
        total, read = tokens(items), tokens(shared(previous, items))
        rows.append((total, read, total - read))
        previous = items
    return rows


def about(item):
    """One short line for an item, for printing."""
    if item["type"] == "tools":
        return "tool definitions: " + ", ".join(t["name"] for t in item["tools"])
    if item["type"] == "instructions":
        return "the model's instructions"
    if item["type"] == "function_call":
        return f"asks for {item['name']} {item['arguments']}"
    text = item.get("text", item.get("output", ""))
    return text.split("\n")[0]
