# Supplied for the lesson "Subagents" (10-agents/subagents).
#
# The task: check ten nightly jobs and report which failed. The logs are the ones of
# compaction.py, made up by us. Here the agent may hand the reading to helpers. In this file:
#
#   1. The texts: system prompts, the user's task, the brief for a helper, the delegate tool.
#   2. stand_in(): a STAND-IN for the model, used by the main agent and by every helper.
#      Rules, not a neural network. It reads nothing but the request it is given.
#   3. run_agent(): the agent loop. Each call of it has a window of its own.
#   4. Working versions of what the lesson builds, and the bill.
#
# Token counts are o200k_base, from text_tokens.py. The lesson's widget reads the JSON below.
# Needs compaction.py and text_tokens.py. Standard library only.
import json
import re

if "LOGS" not in globals():
    from compaction import LOGS, TOOL, check_pairs, user
if "count_tokens" not in globals():
    from text_tokens import count_tokens

SUB = json.loads(r'''
{
 "main": "You are an operations assistant. Report on every job when you are done.",
 "words": " Write each task for delegate in these words: ",
 "group": " Give each helper {n} jobs.",
 "at_once": " Ask for everything you need at once.",
 "task": "Check these ten nightly jobs and report which of them failed, and why: invoice-export, payroll, ledger-sync, search-index, currency-rates, customer-digest, refund-match, tax-report, archive-cleanup, stock-forecast. Also flag a job that ended ok with fewer than 100 rows per step. Its input was cut short. Do not restart anything.",
 "helper": "You do one task for another agent. It sees only your last message.",
 "brief": "Read the log of {jobs}. Reply with one line per job. Start it with Finding: and give the job, ok or failed, and why.",
 "rule": " Flag a job that ended ok with fewer than 100 rows per step.",
 "quote": " Quote the log below it.",
 "delegate": {"name": "delegate", "description": "Give one task to a helper that starts with an empty context. The helper sees only the text of task. You get back only its last message.", "input_schema": {"type": "object", "properties": {"task": {"type": "string", "description": "The whole task: what to do, every rule that applies, and what to reply"}}, "required": ["task"]}},
 "done": "All jobs are checked."
}
''')

MAIN_SYSTEM, HELPER_SYSTEM, TASK, DELEGATE, READ_LOG = SUB["main"], SUB["helper"], SUB["task"], SUB["delegate"], TOOL
BRIEF_SHORT = SUB["brief"]                       # says nothing about the user's extra rule
BRIEF = SUB["brief"] + SUB["rule"]


def main_system(brief=None, per_helper=1, at_once=False):
    """The main agent's system prompt. The brief stands in it, so the stand-in can copy it."""
    return (MAIN_SYSTEM + (SUB["group"].replace("{n}", str(per_helper)) if per_helper > 1 else "")
            + (SUB["at_once"] if at_once else "") + (SUB["words"] + brief if brief else ""))


# ---------- counting ----------

def block_text(block):
    """What we count for a block. For a tool request: name and arguments as JSON, without the id."""
    if block["type"] == "tool_use":
        return json.dumps({"name": block["name"], "input": block["input"]})
    return block["content"] if block["type"] == "tool_result" else block["text"]


def size(system, tools, messages):
    """Tokens of a whole request: system prompt, tool definitions, every message."""
    return (count_tokens(system) + sum(count_tokens(json.dumps(tool)) for tool in tools)
            + sum(count_tokens(block_text(b)) for m in messages for b in m["content"]))


# ---------- the stand-in for the model ----------

def finding(log, limit):
    job, end = re.search(r"job=(\S+) ((?:failed|ok): .*)$", log).groups()
    rows = int(re.search(r"rows=(\d+)", log).group(1))
    flag = f" Flagged: only {rows} rows per step." if limit and end.startswith("ok") and rows < limit else ""
    return f"Finding: {job} {end}.{flag}"


def stand_in(system, tools, messages):
    """One call to the model. Everything it knows is in its three arguments."""
    check_pairs(messages)
    task = messages[0]["content"][0]["text"]
    jobs = sorted((job for job in LOGS if job in task), key=task.index)
    rule = re.search(r"fewer than (\d+) rows", task)
    limit = int(rule.group(1)) if rule else None
    asked, tool_of, lines, new, logs = [], {}, [], [], []
    for message in messages:
        new = []                                  # what the newest message adds
        for block in message["content"]:
            if block["type"] == "tool_use":
                tool_of[block["id"]] = block
                asked += [job for job in LOGS if job in json.dumps(block["input"])]
            elif block["type"] == "tool_result":
                call = tool_of[block["tool_use_id"]]
                if block.get("is_error"):
                    new.append(f"I could not do {call['name']}: {block['content']}")
                elif call["name"] == "read_log":
                    logs.append(block["content"])
                    new.append(finding(block["content"], limit))
                else:                             # a helper's report: keep its findings
                    new += [line for line in block["content"].split("\n") if line.startswith("Finding: ")]
        lines += new
    todo = [job for job in jobs if job not in asked]
    if not todo:
        head = [SUB["done"]] if "every job" in system else []
        quoted = logs if "Quote the log" in task else []
        return {"role": "assistant", "content": [{"type": "text", "text": "\n".join(head + lines + quoted)}]}
    group, words = re.search(r"Give each helper (\d+)", system), system.partition(SUB["words"])[2]
    step = int(group.group(1)) if group else 1
    groups = [todo[i:i + step] for i in range(0, len(todo), step)]
    content = []
    if tools[0]["name"] == "read_log" and new:
        content.append({"type": "text", "text": "\n".join(new)})         # it notes what it just read
    for names in groups if "at once" in system else groups[:1]:
        ask = {"job": names[0]} if tools[0]["name"] == "read_log" else {"task": words.replace("{jobs}", ", ".join(names))}
        content.append({"type": "tool_use", "id": f"toolu_{len(asked) + len(content) + 1:02d}", "name": tools[0]["name"], "input": ask})
    return {"role": "assistant", "content": content}


# ---------- the loop ----------

CALLS = []           # one entry per call to the model: {"window", "input", "output"}
MISSING = set()      # jobs whose log cannot be read, for one of the experiments


def start_over():
    CALLS.clear()
    MISSING.clear()


def read_log(job):
    if job in MISSING:
        raise TimeoutError(f"the log server did not answer for {job}")
    return LOGS[job]


def last_text(messages):
    return messages[-1]["content"][0]["text"]


def run_agent(window, system, tools, messages, run_tool, max_calls=30):
    """The agent loop. It works on its own copy of `messages`, and returns the full list."""
    messages = list(messages)
    for _ in range(max_calls):
        used = size(system, tools, messages)
        reply = stand_in(system, tools, messages)
        messages.append(reply)
        CALLS.append({"window": window, "input": used, "output": sum(count_tokens(block_text(b)) for b in reply["content"])})
        results = []
        for block in reply["content"]:
            if block["type"] == "tool_use":
                try:
                    results.append({"type": "tool_result", "tool_use_id": block["id"], "content": run_tool(block)})
                except Exception as error:
                    results.append({"type": "tool_result", "tool_use_id": block["id"], "content": str(error), "is_error": True})
        if not results:
            return messages
        messages.append({"role": "user", "content": results})
    return messages + [{"role": "assistant", "content": [{"type": "text", "text": f"Stopped after {max_calls} calls."}]}]


def read_only(call):
    """Runs the one tool a helper has."""
    return read_log(call["input"]["job"])


# ---------- working versions of what the lesson builds ----------

def helper(task):
    """A subagent: a list of its own, and only its last message comes back."""
    window = f"helper {len({c['window'] for c in CALLS if c['window'] != 'main'}) + 1}"
    return last_text(run_agent(window, HELPER_SYSTEM, [READ_LOG], [user(task)], read_only))


def run_main_tool(call):
    return helper(call["input"]["task"])


def alone(at_once=False):
    """One agent reads all ten logs itself."""
    return run_agent("main", main_system(at_once=at_once), [READ_LOG], [user(TASK)], read_only)


def delegated(brief=BRIEF, per_helper=1, at_once=False):
    """The main agent has one tool, delegate, and never sees a log."""
    return run_agent("main", main_system(brief, per_helper, at_once), [DELEGATE], [user(TASK)], run_main_tool)


def measure(calls):
    """The largest request of the main window, the largest of any helper, and all input tokens."""
    return {"main": max(c["input"] for c in calls if c["window"] == "main"),
            "helper": max((c["input"] for c in calls if c["window"] != "main"), default=0),
            "all": sum(c["input"] for c in calls), "calls": len(calls)}


def priced(calls, cached=0.1):
    """All input in units of one fresh token, when the part a window has sent before costs `cached` of it."""
    total, before = 0, {}
    for c in calls:
        seen = before.get(c["window"], 0)
        total += (c["input"] - seen) + cached * seen
        before[c["window"]] = c["input"]
    return round(total)
