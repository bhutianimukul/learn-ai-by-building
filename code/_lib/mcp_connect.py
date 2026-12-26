"""A toy computer on which a shell, an inspector and a coding agent start the same MCP server.

Used by the lesson 10-agents/mcp-4-inspect-and-connect. Standard library only. Nothing here starts a process, and none of
it is the MCP Inspector, Claude Code or Codex: it is a small model of what happens when one of them runs your start
command. The server behind it is MiniServer (mcp_kit.py), so the messages are real MCP messages, revision 2026-07-28.
The rules it copies from the documentation (read on 2026-12-26) are named next to each function.
"""
import json
import posixpath
import re

if "MiniServer" not in globals():
    from mcp_kit import ERRORS, MiniServer, ToolError
    from mcp_messages import DEPLOYS, encode, request

# ----- the toy computer -----

PROGRAMS = {"/usr/bin/python3"}
FILES = {"/work/desk/server.py": "the deploy desk",
         "/work/desk/noisy.py": "the deploy desk, and it prints a greeting before it serves"}
RIGHT_TOKEN = "t-123"                                   # made up

# Who starts the server. cwd: the folder it is started from. env: what that program itself can see.
# passes: which of those variables the new process gets without being asked. Our rule for the toy: a coding agent passes PATH only.
SHELL = {"cwd": "/work/desk", "env": {"PATH": "/usr/bin", "DESK_TOKEN": RIGHT_TOKEN}, "passes": ["PATH", "DESK_TOKEN"]}
AGENT = {"cwd": "/work/shop", "env": {"PATH": "/usr/bin", "DESK_TOKEN": RIGHT_TOKEN}, "passes": ["PATH"]}


class Died(Exception):
    """The process was not started, or it ended before it answered. The text is what it wrote to stderr."""


class Garbled(Exception):
    """The first line on stdout was not a message."""


def expand(text, env):
    """${NAME} becomes the value. A name that is not set stays as it is, as Claude Code's documentation describes."""
    return re.sub(r"\$\{(\w+)\}", lambda m: env.get(m[1], m[0]), text)


def desk(token):
    """The deploy desk of MCP 3, which now needs a token for the (made-up) deploy service."""
    mcp = MiniServer("Deploy desk")

    @mcp.tool()
    def last_deploy(service: str) -> str:
        """Get the version and time of the last deploy of one service."""
        if token != RIGHT_TOKEN:
            raise ToolError("the deploy service refused the token.")
        if service not in DEPLOYS:
            raise ToolError(f"No service named {service!r}. Known services: {', '.join(DEPLOYS)}.")
        return DEPLOYS[service]

    @mcp.tool()
    def recent_errors(service: str, limit: int = 3) -> str:
        """List the newest error lines of one service."""
        return "\n".join(ERRORS[service][-limit:]) or "no errors"
    return mcp


class Session:
    """One running server and the two pipes to it."""

    def __init__(self, server, greeting=None):
        self.server, self.greeting, self.last_id = server, greeting, 0

    def send(self, message):
        if self.greeting:
            raise Garbled(f"the first line is not JSON: {self.greeting!r}")
        return json.loads(self.server.handle(encode(message)))

    def ask(self, method, params=None):
        self.last_id += 1
        return self.send(request(self.last_id, method, params))


def start(entry, place):
    """Run the start command of one entry from one place. Returns a Session, or raises Died."""
    env = {name: place["env"][name] for name in place["passes"] if name in place["env"]}
    env.update({name: expand(value, place["env"]) for name, value in entry.get("env", {}).items()})
    env.update({name: place["env"][name] for name in entry.get("env_vars", []) if name in place["env"]})
    command = entry["command"]
    if posixpath.join(env.get("PATH", ""), command) not in PROGRAMS:      # an absolute command ignores PATH
        raise Died(f"{command}: command not found")
    path = posixpath.normpath(posixpath.join(place["cwd"], entry["args"][0]))
    if path not in FILES:
        raise Died(f"can't open file '{path}': No such file or directory")
    if not env.get("DESK_TOKEN"):
        raise Died("DESK_TOKEN is not set")
    return Session(desk(env["DESK_TOKEN"]), "Deploy desk is starting" if path.endswith("noisy.py") else None)


# ----- step 1: the exit codes of the Inspector's command line -----


def verdict(answer):
    """(exit code, name) for one answer, with the codes of the Inspector's CLI. None: the server ended first."""
    if answer is None:
        return 14, "server_exited"
    if "error" in answer:
        return 5, "server_error"
    if answer["result"].get("isError"):
        return 5, "tool_is_error"
    return 0, "ok"


# ----- step 3: which rung breaks? -----

RUNGS = ["start", "connect", "list", "call"]


def climb(entry, place, name, arguments):
    """(the first broken rung, what was seen there), or ("model", …) when the server side is fine."""
    try:
        session = start(entry, place)
    except Died as error:
        return "start", str(error)
    try:
        answer = session.ask("server/discover")
    except Garbled as error:
        return "connect", str(error)
    if "error" in answer:
        return "connect", answer["error"]["message"]
    offered = [tool["name"] for tool in session.ask("tools/list")["result"]["tools"]]
    if name not in offered:
        return "list", f"{name} is not in {offered}"
    answer = session.ask("tools/call", {"name": name, "arguments": arguments})
    if verdict(answer)[0] != 0:
        return "call", answer["error"]["message"] if "error" in answer else answer["result"]["content"][0]["text"]
    return "model", "the server works. Look at what the model reads"


# ----- experiment 1: one name in several places (Claude Code: local, then project, then user; entries are not merged) -----


def pick(name, local, project, user):
    for scope, entries in (("local", local), ("project", project), ("user", user)):
        if name in entries:
            return scope, entries[name]
    return None, None


# ----- experiment 2: how a client opens the conversation (the Inspector's setting "protocol era") -----

OLD_HELLO = {"jsonrpc": "2.0", "id": 0, "method": "initialize",
             "params": {"protocolVersion": "2025-11-25", "capabilities": {}, "clientInfo": {"name": "tiny-client", "version": "1.0.0"}}}


def open_with(session, era):
    """legacy: only the old handshake. modern: only server/discover. auto: discover first, then the old handshake."""
    if era in ("auto", "modern"):
        answer = session.ask("server/discover")
        if "result" in answer:
            return "connected, new way"
        if era == "modern":
            return "failed: " + answer["error"]["message"]
    answer = session.send(OLD_HELLO)
    return "connected, old way" if "result" in answer else "failed: " + answer["error"]["message"]
