# Supplied for the lesson "Context engineering 1: what fills the window"
# (10-agents/context-engineering-what-fills-the-window).
#
# One agent run, as the seven requests a program would send. The run is SCRIPTED BY US: the
# log, the files, the tool definitions and the model's lines are made up, and no model was
# called. What the lesson measures is real: the text of every piece, counted with
# o200k_base, the tokenizer OpenAI publishes for GPT-4o and the GPT-5 family.
#
# Python in the browser cannot run that tokenizer, so DATA["counts"] holds its counts, one
# number per line of text, taken on 2026-12-26 with js-tiktoken 1.0.21. A text whose lines
# are not in the table is estimated as characters / 4, and noted in GUESSED.
#
# The lesson's widget reads the JSON below from this file, so page and cells show one run.
#
# Standard library only.
import json

DATA = json.loads(r'''
{
 "window": 5000,
 "reserve": 1000,
 "question": "The nightly invoice export has failed since Tuesday. Find out why and fix it. Do not change the retry settings.",
 "system": [
  "You are a maintenance agent for the billing repository.",
  "Work in small steps. Before you change anything, find the cause and say what it is in one sentence.",
  "Use the tools to look things up. Never guess the content of a file, a log or a test result.",
  "Change as little as possible. Do not reformat code you were not asked to touch.",
  "After a change, run the tests of the package you changed. If they fail, fix the cause or undo the change.",
  "Do not deploy, restart jobs or touch customer data. Ask the user to do it and say why.",
  "If you are blocked, say what you tried, what you saw and what you need.",
  "Finish with three lines: the cause, the change, and how you checked it."
 ],
 "file": [
  "# Conventions for this repository",
  "- Python 3.14. Standard library first. New dependencies need a ticket.",
  "- Every nightly job has its settings in <package>/config.py. No settings in code.",
  "- A job's timeout must be at least 1.5 times its longest normal run.",
  "- Times are UTC, written as ISO 8601. Money is an integer number of paise.",
  "- Retry settings are shared by all jobs. Only the platform team changes them.",
  "- Tests live next to the package in tests/. Name them test_<what it proves>.",
  "- A pull request says what broke, why, and how the fix was checked."
 ],
 "tools": [
  {"name": "read_log", "description": "Return the log of a job's most recent run, oldest line first. Use it first when a job has failed. It returns every line, so a long run gives a long result.", "input_schema": {"type": "object", "properties": {"job": {"type": "string", "description": "The job's name, for example invoice-export"}}, "required": ["job"]}},
  {"name": "search_code", "description": "Search the repository for an exact string. Returns one line per match as path:line: text. Use it to find where a name is defined or used.", "input_schema": {"type": "object", "properties": {"text": {"type": "string", "description": "The exact text to find. Not a regular expression"}, "path": {"type": "string", "description": "Only search below this folder. Leave out to search everything"}}, "required": ["text"]}},
  {"name": "read_file", "description": "Return the full content of one file in the repository. Read a file before you edit it.", "input_schema": {"type": "object", "properties": {"path": {"type": "string", "description": "Path from the root of the repository, for example export/config.py"}}, "required": ["path"]}},
  {"name": "edit_file", "description": "Replace one piece of text in a file. The old text must appear exactly once, or nothing is changed and an error says how often it was found.", "input_schema": {"type": "object", "properties": {"path": {"type": "string", "description": "Path from the root of the repository"}, "old": {"type": "string", "description": "The exact text to replace, with its indentation"}, "new": {"type": "string", "description": "The text to put in its place"}}, "required": ["path", "old", "new"]}},
  {"name": "run_tests", "description": "Run the tests of one package and return the output of the test runner. It takes up to two minutes. Tests never touch real data.", "input_schema": {"type": "object", "properties": {"package": {"type": "string", "description": "The package's folder, for example export"}}, "required": ["package"]}}
 ],
 "tracker": [
  {"name": "tracker_search_issues", "description": "Search issues by text, status, label, assignee or date. Returns up to 50 issues with their key, title, status and assignee.", "input_schema": {"type": "object", "properties": {"query": {"type": "string", "description": "Words to look for in the title and the description"}, "status": {"type": "string", "enum": ["open", "in_progress", "in_review", "done"], "description": "Only issues with this status"}, "assignee": {"type": "string", "description": "The user name of the assignee"}, "limit": {"type": "integer", "description": "How many issues to return, at most 50"}}, "required": ["query"]}},
  {"name": "tracker_get_issue", "description": "Get one issue in full: description, status, labels, comments and linked issues.", "input_schema": {"type": "object", "properties": {"key": {"type": "string", "description": "The issue's key, for example BILL-204"}}, "required": ["key"]}},
  {"name": "tracker_create_issue", "description": "Create an issue in a project. Search first, so that you do not create a duplicate. Returns the new issue's key.", "input_schema": {"type": "object", "properties": {"project": {"type": "string", "description": "The project's short name, for example BILL"}, "title": {"type": "string", "description": "One line that says what is wrong"}, "description": {"type": "string", "description": "Details in Markdown"}, "labels": {"type": "array", "items": {"type": "string"}, "description": "Labels to add"}}, "required": ["project", "title"]}},
  {"name": "tracker_update_issue", "description": "Change the title, description, labels or priority of an issue. Fields you leave out stay as they are.", "input_schema": {"type": "object", "properties": {"key": {"type": "string", "description": "The issue's key"}, "title": {"type": "string", "description": "The new title"}, "description": {"type": "string", "description": "The new description in Markdown"}, "priority": {"type": "string", "enum": ["low", "normal", "high", "urgent"], "description": "The new priority"}}, "required": ["key"]}},
  {"name": "tracker_change_status", "description": "Move an issue to another status. Some projects do not allow every move, and the error then lists the moves that are allowed.", "input_schema": {"type": "object", "properties": {"key": {"type": "string", "description": "The issue's key"}, "status": {"type": "string", "enum": ["open", "in_progress", "in_review", "done"], "description": "The status to move to"}}, "required": ["key", "status"]}},
  {"name": "tracker_add_comment", "description": "Add a comment to an issue. Everyone who follows the issue gets an email.", "input_schema": {"type": "object", "properties": {"key": {"type": "string", "description": "The issue's key"}, "text": {"type": "string", "description": "The comment in Markdown"}}, "required": ["key", "text"]}},
  {"name": "tracker_assign_issue", "description": "Give an issue to a person, or to nobody when the user name is empty.", "input_schema": {"type": "object", "properties": {"key": {"type": "string", "description": "The issue's key"}, "assignee": {"type": "string", "description": "The user name of the new assignee"}}, "required": ["key", "assignee"]}},
  {"name": "tracker_link_issues", "description": "Link two issues, for example when one blocks the other.", "input_schema": {"type": "object", "properties": {"from_key": {"type": "string", "description": "The first issue's key"}, "to_key": {"type": "string", "description": "The second issue's key"}, "kind": {"type": "string", "enum": ["blocks", "duplicates", "relates_to"], "description": "How the first issue relates to the second"}}, "required": ["from_key", "to_key", "kind"]}},
  {"name": "tracker_list_sprints", "description": "List the sprints of a project with their dates and state.", "input_schema": {"type": "object", "properties": {"project": {"type": "string", "description": "The project's short name"}, "state": {"type": "string", "enum": ["past", "current", "future"], "description": "Only sprints in this state"}}, "required": ["project"]}},
  {"name": "tracker_upload_file", "description": "Attach a file from the repository to an issue. The limit is 10 MB.", "input_schema": {"type": "object", "properties": {"key": {"type": "string", "description": "The issue's key"}, "path": {"type": "string", "description": "Path from the root of the repository"}}, "required": ["key", "path"]}}
 ],
 "steps": [
  {"say": "I will start with the log of the last run.", "name": "read_log", "input": {"job": "invoice-export"}, "result": [
   "2026-12-25T01:00:02Z INFO  job=invoice-export run=8841 started rows=20000 batches=40",
   {"repeat": 36, "line": "2026-12-25T01:{nn}:04Z INFO  job=invoice-export run=8841 batch={n}/40 rows=500 status=ok"},
   "2026-12-25T01:36:02Z ERROR job=invoice-export run=8841 stopped: ran longer than 36 minutes",
   "Traceback (most recent call last):",
   "  File \"export/run.py\", line 58, in main",
   "    export_batch(batch, deadline)",
   "  File \"export/run.py\", line 31, in export_batch",
   "    raise JobTimeout(f\"ran longer than {EXPORT_TIMEOUT_MINUTES} minutes\")",
   "export.errors.JobTimeout: ran longer than 36 minutes",
   "2026-12-25T01:36:03Z INFO  job=invoice-export run=8841 finished status=failed exported=36/40"]},
  {"say": "The job was stopped by its own timeout, with 4 of 40 batches left. I will find where the timeout is set.", "name": "search_code", "input": {"text": "EXPORT_TIMEOUT_MINUTES"}, "result": [
   "export/config.py:9: EXPORT_TIMEOUT_MINUTES = 36",
   "export/run.py:7: from export.config import BATCH_ROWS, EXPORT_TIMEOUT_MINUTES",
   "export/run.py:24:     deadline = started + timedelta(minutes=EXPORT_TIMEOUT_MINUTES)",
   "export/run.py:31:     raise JobTimeout(f\"ran longer than {EXPORT_TIMEOUT_MINUTES} minutes\")"]},
  {"say": "I will read the settings before I change them.", "name": "read_file", "input": {"path": "export/config.py"}, "result": [
   "\"\"\"Settings of the nightly invoice export. See conventions.md.\"\"\"",
   "from shared.retry import RETRY_LIMIT, RETRY_WAIT_SECONDS",
   "# How many invoices go into one file.",
   "BATCH_ROWS = 500",
   "# The export starts at this time, UTC.",
   "START_AT = \"01:00\"",
   "# A run that takes longer is stopped and marked as failed.",
   "# Set in March, when a full run took 24 minutes.",
   "EXPORT_TIMEOUT_MINUTES = 36",
   "# Where the files go.",
   "TARGET_BUCKET = \"invoices-nightly\"",
   "KEEP_DAYS = 90"]},
  {"say": "The file points to conventions.md for the rule about timeouts. I will read it.", "name": "read_file", "input": {"path": "conventions.md"}, "result": "file"},
  {"say": "Cause: a full run now takes 40 minutes and the timeout is 36. The rule is 1.5 times the longest normal run, so 60.", "name": "edit_file", "input": {"path": "export/config.py", "old": "# Set in March, when a full run took 24 minutes.\nEXPORT_TIMEOUT_MINUTES = 36", "new": "# Set in December, when a full run took 40 minutes.\nEXPORT_TIMEOUT_MINUTES = 60"}, "result": [
   "Edited export/config.py: 2 lines changed."]},
  {"say": "Now the tests of the package.", "name": "run_tests", "input": {"package": "export"}, "result": [
   "============================= test session starts ==============================",
   "collected 11 items",
   {"repeat": 7, "line": "export/tests/test_batches.py::test_batch_{n}_has_every_row PASSED"},
   "export/tests/test_config.py::test_timeout_is_1_5_times_the_longest_run PASSED",
   "export/tests/test_config.py::test_retry_settings_are_the_shared_ones PASSED",
   "export/tests/test_run.py::test_stops_at_the_deadline PASSED",
   "export/tests/test_run.py::test_failed_batch_is_retried PASSED",
   "============================== 11 passed in 4.18s =============================="]}
 ],
 "answer": "Cause: a full export now takes 40 minutes and was stopped at 36. Change: the timeout in export/config.py is now 60 minutes. Retry settings are untouched. Check: all 11 tests of the export package pass.",
 "counts": {
  "system": [10,22,23,18,25,21,18,17], "file": [8,7,17,19,19,21,16,18,17,3], "question": [23],
  "read_log": [93], "search_code": [113], "read_file": [78], "edit_file": [134], "run_tests": [82],
  "tracker_search_issues": [171], "tracker_get_issue": [74], "tracker_create_issue": [148], "tracker_update_issue": [141],
  "tracker_change_status": [116], "tracker_add_comment": [88], "tracker_assign_issue": [95], "tracker_link_issues": [130],
  "tracker_list_sprints": [97], "tracker_upload_file": [92],
  "say 1": [11], "call 1": [17],
  "result 1": [32,35,35,35,35,35,35,35,35,35,35,35,35,35,35,35,35,35,35,35,35,35,35,35,35,35,35,35,35,35,35,35,35,35,35,35,35,31,8,14,7,15,17,12,32],
  "say 2": [27], "call 2": [19], "result 2": [14,19,19,23],
  "say 3": [10], "call 3": [18], "result 3": [12,13,9,7,10,8,13,14,8,6,9,6],
  "say 4": [18], "call 4": [18], "result 4": [7,17,19,19,21,16,18,17],
  "say 5": [34], "call 5": [70], "result 5": [10],
  "say 6": [7], "call 6": [16], "result 6": [8,6,16,16,16,16,16,16,16,21,17,16,16,13],
  "answer": [48]
 },
 "clock_count": 18
}
''')


# ---------- the texts of the run ----------

def expand(lines):
    """A list of lines, in which {"repeat": 3, "line": "batch {n}"} stands for three lines."""
    out = []
    for line in lines:
        if isinstance(line, str):
            out.append(line)
        else:
            for n in range(line["repeat"]):
                out.append(line["line"].replace("{nn}", f"{n:02d}").replace("{n}", str(n + 1)))
    return "\n".join(out)


SYSTEM = expand(DATA["system"])
FILE = expand(DATA["file"])                      # conventions.md
FILE_BLOCK = f'<file path="conventions.md">\n{FILE}\n</file>'
QUESTION = DATA["question"]
TOOLS, TRACKER = DATA["tools"], DATA["tracker"]  # five tools of ours, and ten of an issue tracker
STEPS = [{**s, "result": FILE if s["result"] == "file" else expand(s["result"])} for s in DATA["steps"]]
WINDOW, RESERVE = DATA["window"], DATA["reserve"]
LOG_TAIL = "\n".join(STEPS[0]["result"].split("\n")[-10:])


def as_text(call):
    """What we count for a tool request: its name and its arguments as JSON. Ids are left out."""
    return json.dumps({"name": call["name"], "input": call["input"]})


def _named_texts():
    """Every text of the run with a name, in the order of DATA["counts"]."""
    yield "system", SYSTEM
    yield "file", FILE_BLOCK
    yield "question", QUESTION
    for tool in TOOLS + TRACKER:
        yield tool["name"], json.dumps(tool)
    for i, step in enumerate(STEPS, 1):
        yield f"say {i}", step["say"]
        yield f"call {i}", as_text(step)
        yield f"result {i}", step["result"]
    yield "answer", DATA["answer"]


# ---------- counting ----------

_BY_LINE = {}
for _name, _text in _named_texts():
    _BY_LINE.update(zip(_text.splitlines(keepends=True), DATA["counts"].get(_name, [])))
CLOCKS = [f"The time is 2026-12-26T09:0{i}:00Z." for i in range(len(STEPS) + 1)]
for _clock in CLOCKS:
    _BY_LINE[_clock] = _BY_LINE[_clock + "\n"] = DATA["clock_count"]
_BY_LINE[SYSTEM.split("\n")[-1] + "\n"] = DATA["counts"]["system"][-1]      # the same line, when a clock follows it
GUESSED = []       # texts that were not in the table, so their count is an estimate


def count(text):
    """Tokens in a text, by o200k_base, looked up line by line. Unknown lines: characters / 4.

    Adding up lines is exact here: o200k_base never joins the end of one of these lines with
    the start of the next. That was checked against a count of each whole text.
    """
    total = 0
    for line in text.splitlines(keepends=True):
        if line in _BY_LINE:
            total += _BY_LINE[line]
        else:
            GUESSED.append(line)
            total += -(-len(line) // 4)
    return total


# ---------- the requests ----------

def make_requests(tracker=False, log="all", clock=None):
    """The requests of the run, in order. Each is what a program would send for one call.

    tracker=True connects the issue tracker's ten tools. log="tail" makes read_log return its
    last 10 lines. clock="start" or "end" puts the time of the call at that end of the system prompt.
    """
    tools = TOOLS + (TRACKER if tracker else [])
    messages = [{"role": "user", "content": [{"type": "text", "text": FILE_BLOCK}, {"type": "text", "text": QUESTION}]}]
    out = []
    for i in range(len(STEPS) + 1):
        now = CLOCKS[i]
        system = {None: SYSTEM, "start": f"{now}\n{SYSTEM}", "end": f"{SYSTEM}\n{now}"}[clock]
        out.append({"tools": tools, "system": system, "messages": list(messages)})
        if i < len(STEPS):
            step, call_id = STEPS[i], f"toolu_{i + 1:02d}"
            result = LOG_TAIL if i == 0 and log == "tail" else step["result"]
            messages.append({"role": "assistant", "content": [
                {"type": "text", "text": step["say"]},
                {"type": "tool_use", "id": call_id, "name": step["name"], "input": step["input"]}]})
            messages.append({"role": "user", "content": [
                {"type": "tool_result", "tool_use_id": call_id, "content": result}]})
    return out


REQUESTS = make_requests()


# ---------- working versions of what the lesson builds ----------

CATEGORIES = ["tools", "instructions", "files", "history", "results"]


def pieces(request):
    """Every piece of text in a request, as (category, label, text), in the order it is sent."""
    out = [("tools", tool["name"], json.dumps(tool)) for tool in request["tools"]]
    out.append(("instructions", "system prompt", request["system"]))
    asked = {}
    for message in request["messages"]:
        for block in message["content"]:
            if block["type"] == "tool_use":
                asked[block["id"]] = block["name"]
                out.append(("history", f"asks for {block['name']}", as_text(block)))
            elif block["type"] == "tool_result":
                out.append(("results", f"result of {asked[block['tool_use_id']]}", block["content"]))
            elif block["text"].startswith("<file "):
                out.append(("files", block["text"].split('"')[1], block["text"]))
            else:
                out.append(("history", f"{message['role']} says", block["text"]))
    return out


def inspect(request):
    """Tokens per category."""
    totals = dict.fromkeys(CATEGORIES, 0)
    for category, _, text in pieces(request):
        totals[category] += count(text)
    return totals


def bars(totals, scale=100):
    """One line per category: tokens, share, and a block for every `scale` tokens."""
    whole = sum(totals.values())
    for category, tokens in totals.items():
        print(f"{category:13}{tokens:6,}{tokens / whole:6.0%}  {'█' * round(tokens / scale)}")
    print(f"{'total':13}{whole:6,}")
