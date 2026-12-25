# Supplied for the lesson "Compaction 1: build it" (10-agents/compaction-build-it).
#
# A long, dull task: read the logs of ten nightly jobs and report which failed. It does not
# fit the small window, so the agent's program has to compact. In this file:
#
#   1. The task and the logs. Made up by us.
#   2. count(): tokens by o200k_base, the tokenizer OpenAI publishes for GPT-4o and the GPT-5
#      family. Python in the browser cannot run it, so the counts are stored, one per line of
#      text, taken on 2026-12-26 with js-tiktoken 1.0.21. Other lines: characters / 4, and
#      noted in GUESSED.
#   3. send(): a STAND-IN for the model behind an API. Rules, not a neural network. It reads
#      nothing but the list it is given, refuses a request that is too long or badly paired,
#      and then asks for the next log or writes the report.
#   4. summarise(): a STAND-IN for the call that writes the summary. One rule: keep the lines
#      that start with "Finding:". A real model writes prose and chooses for itself.
#   5. Working versions of what the lesson builds.
#
# The lesson's widget reads the JSON below from this file. Standard library only.
import json
import re

DATA = json.loads(r'''
{
 "window": 2400,
 "summary_room": 200,
 "largest_step": 400,
 "keep": 500,
 "system": "You are an operations assistant. Read one log at a time. After each log, write one line that starts with \"Finding:\". Report when every job is done.",
 "tool": {"name": "read_log", "description": "Return the log of a nightly job's last run, oldest line first.", "input_schema": {"type": "object", "properties": {"job": {"type": "string", "description": "The job's name, for example payroll"}}, "required": ["job"]}},
 "task": "Check these ten nightly jobs and report which of them failed, and why: invoice-export, payroll, ledger-sync, search-index, currency-rates, customer-digest, refund-match, tax-report, archive-cleanup, stock-forecast. Do not restart anything.",
 "interrupt": "One more thing: put the failed jobs first in the report.",
 "head": "Summary of the work so far. The messages it covers are gone.",
 "vague": "Several logs were read and some jobs had failed.",
 "done": "All jobs are checked.",
 "jobs": [
  {"job": "invoice-export", "hour": "01", "steps": 9, "rows": 500, "end": "failed: ran longer than 36 minutes"},
  {"job": "payroll", "hour": "02", "steps": 8, "rows": 1204, "end": "ok: 1204 payslips written"},
  {"job": "ledger-sync", "hour": "02", "steps": 10, "rows": 8000, "end": "failed: disk quota of 50 GB exceeded"},
  {"job": "search-index", "hour": "03", "steps": 9, "rows": 25000, "end": "ok: index swapped"},
  {"job": "currency-rates", "hour": "03", "steps": 7, "rows": 34, "end": "failed: HTTP 401, the API key expired on 2026-12-20"},
  {"job": "customer-digest", "hour": "04", "steps": 9, "rows": 640, "end": "ok: 5760 emails queued"},
  {"job": "refund-match", "hour": "04", "steps": 8, "rows": 75, "end": "ok: 600 refunds matched"},
  {"job": "tax-report", "hour": "05", "steps": 10, "rows": 900, "end": "failed: 3 rows have no tax code"},
  {"job": "archive-cleanup", "hour": "05", "steps": 8, "rows": 12000, "end": "ok: 96000 files removed"},
  {"job": "stock-forecast", "hour": "06", "steps": 9, "rows": 310, "end": "failed: out of memory at 8 GB"}
 ],
 "counts": {
  "system": [34], "task": [53], "interrupt": [13], "head": [14], "vague": [10], "done": [5], "tool": [69],
  "invoice-export": [13,9,17,20,28,28,28,28,28,28,28,28,28,26],
  "payroll": [13,8,17,20,29,29,29,29,29,29,29,29,28],
  "ledger-sync": [14,9,17,20,29,29,29,29,29,29,29,29,29,29,27],
  "search-index": [9,9,17,20,29,29,29,29,29,29,29,29,29,23],
  "currency-rates": [24,10,18,21,29,29,29,29,29,29,29,37],
  "customer-digest": [13,10,18,21,29,29,29,29,29,29,29,29,29,27],
  "refund-match": [11,9,17,20,28,28,28,28,28,28,28,28,25],
  "tax-report": [14,9,17,20,28,28,28,28,28,28,28,28,28,28,27],
  "archive-cleanup": [13,10,18,21,30,30,30,30,30,30,30,30,27],
  "stock-forecast": [15,10,18,21,29,29,29,29,29,29,29,29,29,28]
 }
}
''')

WINDOW, SUMMARY_ROOM, LARGEST_STEP, KEEP = (DATA[k] for k in ("window", "summary_room", "largest_step", "keep"))
SYSTEM, TOOL, TASK, INTERRUPT = DATA["system"], DATA["tool"], DATA["task"], DATA["interrupt"]
FIRST = "first in the report"                    # how the stand-in recognises that wish


# ---------- 1. the logs ----------

def make_log(j):
    at = f"2026-12-25T{j['hour']}"
    lines = [f"{at}:00:01Z INFO  job={j['job']} started"]
    lines += [f"{at}:{n:02d}:00Z INFO  job={j['job']} step={n} rows={j['rows']} status=ok" for n in range(1, j["steps"] + 1)]
    level = "ERROR" if j["end"].startswith("failed") else "INFO "
    return "\n".join(lines + [f"{at}:{j['steps'] + 1:02d}:00Z {level} job={j['job']} {j['end']}"])


LOGS = {j["job"]: make_log(j) for j in DATA["jobs"]}
FINDINGS = {j["job"]: f"Finding: {j['job']} {j['end']}." for j in DATA["jobs"]}      # what a correct run finds


def next_line(job):
    return f"Next I read the log of {job}."


def as_text(block):
    """The text we count for a block. For a tool request: its name and arguments as JSON, without the id."""
    if block["type"] == "tool_use":
        return json.dumps({"name": block["name"], "input": block["input"]})
    return block["content"] if block["type"] == "tool_result" else block["text"]


# ---------- 2. counting ----------

def _named_texts():
    """Every text that can appear in a run, in the shape of DATA["counts"]: one number per line."""
    for key in ("system", "task", "interrupt", "head", "vague", "done"):
        yield key, [DATA[key]]
    yield "tool", [json.dumps(TOOL)]
    for j in DATA["jobs"]:
        call = {"type": "tool_use", "name": "read_log", "input": {"job": j["job"]}}
        yield j["job"], [FINDINGS[j["job"]], next_line(j["job"]), as_text(call)] + LOGS[j["job"]].split("\n")


_BY_LINE = {line: n for name, lines in _named_texts() for line, n in zip(lines, DATA["counts"].get(name, []))}
GUESSED = []


def count(text):
    """Tokens in a text, line by line.

    In o200k_base a line break is one more token, except after a full stop, where ".\\n" is one
    token. With that rule the sum was equal to a count of the whole text, for every text here.
    """
    lines = text.split("\n")
    GUESSED.extend(line for line in lines if line not in _BY_LINE)
    return (sum(_BY_LINE.get(line, -(-len(line) // 4)) for line in lines)
            + sum(not line.endswith(".") for line in lines[:-1]))


FIXED = count(SYSTEM) + count(json.dumps(TOOL))      # sent with every request


def message_tokens(message):
    return sum(count(as_text(block)) for block in message["content"])


def request_tokens(messages):
    """The whole request: system prompt, tool definition and every message."""
    return FIXED + sum(message_tokens(m) for m in messages)


# ---------- 3. the stand-in for the model, behind an API that has rules ----------

class RequestError(Exception):
    """What an API answers with status 400."""


BILL = []          # one entry per call to a model: {"kind": "agent" or "summary", "input", "output"}
READ = []          # every log that was really read


def reset():
    BILL.clear()
    READ.clear()


def check_pairs(messages):
    """The pairing rule: a tool result must answer a request in the message just before it, and every request needs one."""
    waiting = set()
    for i, message in enumerate(messages):
        got = {b["tool_use_id"] for b in message["content"] if b["type"] == "tool_result"}
        if got - waiting:
            raise RequestError(f"message {i}: tool_result for {min(got - waiting)}, but the message before it holds no such tool_use")
        if waiting - got:
            raise RequestError(f"message {i}: no tool_result for {min(waiting - got)}")
        waiting = {b["id"] for b in message["content"] if b["type"] == "tool_use"}
    if waiting:
        raise RequestError(f"no tool_result for {min(waiting)}")


def check_fits(tokens, room):
    if tokens + room > WINDOW:
        raise RequestError(f"{tokens:,} tokens and {room} for the reply do not fit in {WINDOW:,}")


def texts(messages):
    return [b["text"] for m in messages for b in m["content"] if b["type"] == "text"]


def found_in(messages):
    """The findings that can be read in a list of messages: {job: line}."""
    lines = [line for text in texts(messages) for line in text.split("\n") if line.startswith("Finding: ")]
    return {line.split(" ")[1]: line for line in lines}


def send(messages, limit=WINDOW):
    """One call to the agent's model. Everything it knows is in `messages`."""
    used = request_tokens(messages)
    if limit:
        check_fits(used, 200)
    check_pairs(messages)
    known = found_in(messages)
    say = []
    for block in messages[-1]["content"]:
        if block["type"] == "tool_result":
            job, end = re.search(r"job=(\S+) ((?:failed|ok): .*)$", block["content"]).groups()
            known[job] = f"Finding: {job} {end}."
            say.append(known[job])
    task = texts(messages)[0]
    todo = [job for job in re.findall(r"[a-z]+-?[a-z]+", task.split(":")[-1].split(".")[0]) if job not in known]
    content = []
    if todo:
        content = [{"type": "text", "text": "\n".join(say + [next_line(todo[0])])},
                   {"type": "tool_use", "id": f"toolu_{len(BILL) + 1:02d}", "name": "read_log", "input": {"job": todo[0]}}]
    else:
        lines = list(known.values())
        if any(FIRST in text for text in texts(messages)):
            lines.sort(key=lambda line: " failed:" not in line)
        content = [{"type": "text", "text": "\n".join([DATA["done"]] + lines)}]
    message = {"role": "assistant", "content": content}
    BILL.append({"kind": "agent", "input": used, "output": message_tokens(message)})
    return {"message": message, "stop_reason": "tool_use" if todo else "end_turn"}


def run_tools(message):
    """Run every request in a reply. Returns the user message with the results."""
    results = []
    for block in message["content"]:
        if block["type"] == "tool_use":
            READ.append(block["input"]["job"])
            results.append({"type": "tool_result", "tool_use_id": block["id"], "content": LOGS[block["input"]["job"]]})
    return {"role": "user", "content": results}


def user(text):
    return {"role": "user", "content": [{"type": "text", "text": text}]}


# ---------- 4. the stand-in for the call that writes the summary ----------

def summarise(messages):
    """Keep every line that starts with "Finding:". A rule of ours, not a model."""
    return _summary_call(messages, "\n".join([DATA["head"]] + list(found_in(messages).values())))


def summarise_vaguely(messages):
    """A summary that reads well and says nothing the agent can use."""
    return _summary_call(messages, DATA["head"] + "\n" + DATA["vague"])


def _summary_call(messages, text):
    used = request_tokens(messages)              # the old messages are the input of this call
    check_fits(used, SUMMARY_ROOM)
    BILL.append({"kind": "summary", "input": used, "output": count(text)})
    return text


# ---------- 5. working versions of what the lesson builds ----------

def trigger(window, summary_room, largest_step):
    return window - summary_room - largest_step


def safe_cut(messages, keep):
    """Index of the first message that stays word for word."""
    cut, used = len(messages), 0
    for i in range(len(messages) - 1, 0, -1):
        used += message_tokens(messages[i])
        if used > keep:
            break
        if messages[i]["role"] == "assistant":
            cut = i
    return cut


def compact(messages, summarise, keep=KEEP):
    cut = safe_cut(messages, keep)
    task, older = messages[0]["content"][0], messages[0]["content"][1:]
    old = [{"role": "user", "content": older}] * bool(older) + messages[1:cut]
    if not old:
        return messages
    summary = {"type": "text", "text": summarise(old)}
    return [{"role": "user", "content": [task, summary]}] + messages[cut:]


def run(compact=compact, summarise=summarise, at=None, max_calls=30, interrupt_after=None, trace=None):
    """The agent loop with one extra step. at=None: compact at the trigger. at=0: never, and no window."""
    limit = trigger(WINDOW, SUMMARY_ROOM, LARGEST_STEP) if at is None else at
    messages = [user(TASK)]
    for call in range(1, max_calls + 1):
        before = request_tokens(messages)
        if limit and before > limit:
            messages = compact(messages, summarise)
        if trace is not None:
            trace.append((call, before, request_tokens(messages)))
        reply = send(messages, limit)
        messages.append(reply["message"])
        if reply["stop_reason"] != "tool_use":
            return reply["message"]["content"][0]["text"], messages
        messages.append(run_tools(reply["message"]))
        if call == interrupt_after:
            messages[-1]["content"].append({"type": "text", "text": INTERRUPT})
    return None, messages


# The run with a window that is large enough, to compare with. Request 6 is its first 11 messages.
FULL_REPORT, FULL = run(at=0)
NEARLY_FULL = FULL[:11]
reset()
