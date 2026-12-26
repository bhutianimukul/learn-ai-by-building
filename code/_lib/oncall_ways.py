"""One capability, "who is on call?", offered to a model in four ways: a function, a command, a skill and an MCP server.

Used by the lesson 10-agents/mcp-9-when-not-to. The capability is on_call(service, day). The people are made up. Around it
stand four small adapters, all real code, and a count of the tokens and the pieces that each one needs.

on_call(service, day)     the capability itself. It raises Refused with a sentence for the model
function_way()            the tool list and the runner of an app of ours that calls on_call directly
command(argv)             the command line program `oncall`. Returns the exit code
SKILL_LINE, SKILL_BODY    what a skill puts into the window: always, and after it is loaded
mcp_way()                 the same function on MiniServer (mcp_kit.py), our hand-made server, not the official SDK
COSTS                     {way: {"standing", "first", "each", "extra"}} in tokens and requests, measured on the texts above
PIECES                    {way: [pieces]}: what must exist and keep working. Our own list: another engineer may count differently
HOSTS                     four places where a model or a program needs the answer

Token counts are an estimate: characters divided by 4, rounded up. No model runs. Standard library only.
"""
import datetime
import json
import sys

if "MiniServer" not in globals():
    from mcp_kit import MiniClient, MiniServer, ToolError, definition


def tokens(obj):
    text = obj if isinstance(obj, str) else json.dumps(obj, ensure_ascii=False)
    return -(-len(text) // 4)


# ---------- the capability ----------

ROTA = {"checkout": ["Ana", "Ben", "Chi"], "billing": ["Dov", "Eli"], "search": ["Fay", "Gus", "Hal", "Ida"]}      # made up
FIRST_MONDAY = datetime.date(2026, 11, 30)


class Refused(Exception):
    """A request that cannot be answered, with a sentence that says what to change."""


def on_call(service: str, day: str) -> str:
    """Get the engineer who is on call for one service on one day. day is YYYY-MM-DD."""
    if service not in ROTA:
        raise Refused(f"No service {service!r}. Services: {', '.join(ROTA)}.")
    try:
        date = datetime.date.fromisoformat(day)
    except ValueError:
        raise Refused(f"{day!r} is not a day. Write it as YYYY-MM-DD.")
    people = ROTA[service]
    return people[(date - FIRST_MONDAY).days // 7 % len(people)]


QUESTION = {"service": "checkout", "day": "2026-12-26"}

# ---------- way 1: a function in your own app ----------


def function_way():
    """(tool definitions for the model, run(name, arguments) -> text)"""
    table = {"on_call": on_call}

    def run(name, arguments):
        try:
            return table[name](**arguments)
        except Refused as error:
            return f"Error: {error}"
    return [definition(function) for function in table.values()], run


# ---------- way 2: a command ----------

HELP = """usage: oncall SERVICE DAY

Prints the engineer who is on call for SERVICE on DAY (YYYY-MM-DD).
Services: checkout, billing, search
Exit code 0: found. Exit code 2: the request was wrong, and the reason is on stderr."""

COMMAND_LINE = "Who is on call: run `oncall SERVICE DAY`, for example `oncall billing 2026-12-24`."      # one line in the instructions
SHELL_TOOL = {"name": "run_command", "description": "Run one shell command in the project folder. Returns the exit code, stdout and stderr.",
              "inputSchema": {"type": "object", "properties": {"command": {"type": "string"}}, "required": ["command"]}}


def command(argv):
    """The program `oncall`. argv is the list of words after its name."""
    if argv in (["--help"], ["-h"]):
        print(HELP)
        return 0
    if len(argv) != 2:
        print("oncall: expected SERVICE and DAY. See oncall --help", file=sys.stderr)
        return 2
    try:
        print(on_call(*argv))
        return 0
    except Refused as error:
        print(f"oncall: {error}", file=sys.stderr)
        return 2


# ---------- way 3: a skill that knows the command ----------

SKILL_LINE = "- on-call: Finds who is on call and says how to reach them. Use for an incident, an escalation or \"who do I call\"."
SKILL_BODY = """# Find the engineer on call
1. Run `oncall SERVICE DAY`. DAY is YYYY-MM-DD, today if the user does not say.
2. If the exit code is 2, read stderr. It lists the services. Do not guess a service.
3. Give the name and the service. Do not give a phone number: the pager calls the engineer.
4. If the user says that nobody answered for 10 minutes, run the command for the day one week later and
   offer that engineer as the second choice.
5. On a public holiday, say that the answer may be late."""

# ---------- way 4: an MCP server ----------


def mcp_way():
    server = MiniServer("On call")

    def tool(service: str, day: str) -> str:
        try:
            return on_call(service, day)
        except Refused as error:
            raise ToolError(str(error))
    tool.__name__, tool.__doc__ = on_call.__name__, on_call.__doc__
    server.tool()(tool)
    return server


MCP_CONFIG = {"mcpServers": {"on-call": {"command": "python", "args": ["on_call_server.py"]}}}       # one entry in every app

# ---------- the bill ----------


def exchange(name, arguments, result):
    """What one use leaves in the window: the request of the model, and the result."""
    return tokens({"name": name, "input": arguments}) + tokens(result)


_ANSWER = on_call(**QUESTION)
_BY_TOOL = exchange("on_call", QUESTION, _ANSWER)
_BY_SHELL = exchange("run_command", {"command": f"oncall {QUESTION['service']} {QUESTION['day']}"}, {"exit": 0, "stdout": _ANSWER + "\n", "stderr": ""})

# standing: in every request. first: added once, at the first use. each: added by every use. extra: requests more than a plain tool call
COSTS = {
    "function": {"standing": tokens(function_way()[0]), "first": 0, "each": _BY_TOOL, "extra": 0},
    "command": {"standing": tokens(COMMAND_LINE), "first": 0, "each": _BY_SHELL, "extra": 0},
    "skill": {"standing": tokens(SKILL_LINE), "first": exchange("load_skill", {"name": "on-call"}, SKILL_BODY), "each": _BY_SHELL, "extra": 1},
    "mcp": {"standing": tokens(MiniClient(mcp_way()).ask("tools/list")["result"]["tools"]), "first": 0, "each": _BY_TOOL, "extra": 0},
}


def bill(cost, requests, uses, capabilities=1):
    """Tokens over a session, with the window sent again every time. The first `uses` requests each use the capability once."""
    total, added = 0, 0
    for i in range(requests):
        total += cost["standing"] * capabilities + added
        if i == 0 and uses:
            added += cost["first"]
        if i < uses:
            added += cost["each"]
    return total


# ---------- a server whose definitions wait: tool search ----------

SEARCH_TOOL = {"name": "tool_search", "description": "Find tools by name or purpose. Returns their full definitions, ready to call.",
               "inputSchema": {"type": "object", "properties": {"query": {"type": "string"}}, "required": ["query"]}}
SEARCH_REQUEST = {"name": "tool_search", "input": {"query": "on call"}}

# ---------- the pieces, and where each way works ----------

# What you add. What the host must already have (a shell, a loader for skills, an MCP client) is in works(), not here.
PIECES = {
    "function": ["on_call", "an entry in the tool table of your app"],
    "command": ["on_call", "the command around it", "an installed copy on each machine", "a line in the instructions"],
    "skill": ["on_call", "the command around it", "an installed copy on each machine", "SKILL.md, in each app"],
    "mcp": ["on_call", "the server around it", "an installed copy on each machine, or a host for it", "a second process that must be running",
            "an entry in the settings of each app", "a protocol version that both sides speak"],
}

# own_code: you can change the app. shell: the model may run commands there. skills, mcp: the app supports them. model: is there one at all?
HOSTS = {
    "your own support bot": {"model": True, "own_code": True, "shell": False, "skills": False, "mcp": False},
    "a coding agent on a laptop": {"model": True, "own_code": False, "shell": True, "skills": True, "mcp": True},
    "a chat app you bought": {"model": True, "own_code": False, "shell": False, "skills": False, "mcp": True},
    "a nightly script": {"model": False, "own_code": True, "shell": True, "skills": False, "mcp": False},
}


def works(way, host):
    """Can this way reach the capability from this host?"""
    if way == "function":
        return host["own_code"]
    if way == "command":
        return host["shell"]
    if way == "skill":
        return host["model"] and host["skills"] and host["shell"]
    return host["mcp"]


def simplest(host, know_how=False):
    """The way with the fewest pieces that works here. know_how: the model also needs instructions, more than one line."""
    order = ["skill"] if know_how else []
    order += sorted(PIECES, key=lambda way: len(PIECES[way]))
    return next((way for way in order if works(way, host)), None)


if __name__ == "__main__":
    for way, cost in COSTS.items():
        print(way, cost, len(PIECES[way]))
