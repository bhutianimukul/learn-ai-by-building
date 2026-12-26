# Supplied for the lesson "Context engineering 2: trim it" (10-agents/context-engineering-trimming).
#
# It works on the run of context_run.py: seven requests of an agent, SCRIPTED BY US, with real
# token counts (o200k_base). Here are three ways to make that run smaller, the facts that each next
# step needs from the window, and the price of a run with and without a prompt cache.
#
# The run does not change when a fact is missing: no model is called. missing() says which fact the
# next step could no longer have found. That is a test of the window, not of a model.
#
# widgets/context-engineering-trimming.js reads the JSON below from this file. Standard library only.
import copy
import json

if "make_requests" not in globals():             # on the page, context_run.py has already run
    from context_run import _BY_LINE, TRACKER, count, inspect, make_requests, pieces

TRIM = json.loads(r'''
{
 "placeholder": "[Old result removed to save space. Call the tool again if you need it.]",
 "placeholder_count": 17,
 "find_tools": {"name": "find_tools", "description": "Search the tools that are not listed here, by what they do. The issue tracker has ten: search, read, create, change and comment on issues.", "input_schema": {"type": "object", "properties": {"query": {"type": "string", "description": "What you want to do"}}, "required": ["query"]}},
 "find_tools_count": 83,
 "price": {"input": 2.0, "write": 2.5, "read": 0.1},
 "needs": [
  [["which job failed", ["invoice export"]]],
  [["the name of the setting", ["EXPORT_TIMEOUT_MINUTES"]]],
  [["the file that sets it", ["export/config.py"]]],
  [["where the rule is written", ["conventions.md"]]],
  [["the exact text to replace", ["# Set in March, when a full run took 24 minutes."]], ["the rule about timeouts", ["1.5 times"]], ["how far the job got", ["exported=36/40", "4 of 40 batches"]], ["the user's limit", ["Do not change the retry settings"]]],
  [["the package that changed", ["Edited export/config.py", "\"path\": \"export/config.py\", \"old\""]]],
  [["the cause", ["a full run now takes 40 minutes"]], ["the new value", ["so 60"]], ["the test result", ["11 passed"]], ["the user's limit", ["Do not change the retry settings"]]]
 ]
}
''')
PLACEHOLDER = TRIM["placeholder"]                # what a removed result is replaced with
FIND_TOOLS = TRIM["find_tools"]                  # one tool that stands for the tracker's ten
PRICE = TRIM["price"]                            # dollars per million input tokens: Claude Sonnet 5.6, 2026-12-26
# For each request: the facts the scripted next step uses, and texts of which one must be in the window.
NEEDS = TRIM["needs"]

_BY_LINE[PLACEHOLDER] = TRIM["placeholder_count"]
_BY_LINE[json.dumps(FIND_TOOLS)] = TRIM["find_tools_count"]


def total(request):
    return sum(inspect(request).values())


# ---------- working versions of what the lesson builds ----------

def clear_old(request, keep):
    """A copy of the request in which only the newest `keep` tool results have their text."""
    new = copy.deepcopy(request)
    results = [b for m in new["messages"] for b in m["content"] if b["type"] == "tool_result"]
    for block in results[:max(0, len(results) - keep)]:
        if count(block["content"]) > count(PLACEHOLDER):
            block["content"] = PLACEHOLDER
    return new


def window_text(request):
    """All text of a request except the tool definitions."""
    return "\n".join(text for category, _, text in pieces(request) if category != "tools")


def missing(request, needs):
    text = window_text(request)
    return [name for name, options in needs if not any(option in text for option in options)]


def shared_prefix(old, new):
    """Tokens at the start of `new` that are exactly the start of `old`, line by line."""
    lines = lambda request: [line for _, _, text in pieces(request) for line in text.splitlines(keepends=True)]
    tokens = 0
    for a, b in zip(lines(old), lines(new)):
        if a != b:
            break
        tokens += count(b)
    return tokens


def cached_cost(requests):
    """Dollars for the input of a run when each request is written to the cache for the next one."""
    dollars, before = 0, None
    for request in requests:
        read = shared_prefix(before, request) if before else 0
        dollars += (read * PRICE["read"] + (total(request) - read) * PRICE["write"]) / 1e6
        before = request
    return dollars


def plain_cost(requests):
    return sum(total(r) for r in requests) * PRICE["input"] / 1e6


# ---------- other ways to trim ----------

def swap_tracker(request):
    """The tracker's ten definitions out, one search tool in."""
    names = {tool["name"] for tool in TRACKER}
    return {**request, "tools": [t for t in request["tools"] if t["name"] not in names] + [FIND_TOOLS]}


def last_messages(request, n):
    """Only the newest n messages. What the user asked for is in the first one."""
    return {**request, "messages": request["messages"][-n:]}


def clear_once(requests, at, how_many):
    """From request number `at` on, the oldest `how_many` results are gone. Before it, nothing changes."""
    out = []
    for n, request in enumerate(requests, 1):
        done = sum(b["type"] == "tool_result" for m in request["messages"] for b in m["content"])
        out.append(clear_old(request, done - how_many) if n >= at else request)
    return out
