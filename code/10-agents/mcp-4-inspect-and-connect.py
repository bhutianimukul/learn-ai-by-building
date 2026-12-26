"""MCP 4: Inspector, Claude Code and Codex. One server, started from two places, and a ladder that names the first broken step.

Run:  python mcp-4-inspect-and-connect.py

No key, no network, nothing to install, and no process is started. The computer is a toy (code/_lib/mcp_connect.py) and the
server is MiniServer from MCP 3. This is NOT the MCP Inspector, Claude Code or Codex: none of them was run for this lesson.
The rules it copies are from their documentation, read on 2026-12-26. Folders, tokens and deploys are made up.
"""
import json
import posixpath
import sys
import tomllib
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from mcp_connect import AGENT, RIGHT_TOKEN, SHELL, climb, open_with, pick, start, verdict

CHECKOUT = {"service": "checkout"}
LAUNCH = {"command": "python3", "file": "server.py", "folder": "/work/desk", "secrets": ["DESK_TOKEN"]}


def claude_entry(launch):
    return {"command": launch["command"], "args": [posixpath.join(launch["folder"], launch["file"])],
            "env": {name: "${" + name + "}" for name in launch["secrets"]}}


def codex_table(name, launch):
    return "\n".join([f"[mcp_servers.{name}]", f"command = {json.dumps(launch['command'])}",
                      f"args = {json.dumps([posixpath.join(launch['folder'], launch['file'])])}",
                      f"env_vars = {json.dumps(launch['secrets'])}"])


def main():
    print("1. The same words, two places")
    words = {"command": "python3", "args": ["server.py"]}
    from_shell, from_agent = (climb(words, place, "last_deploy", CHECKOUT) for place in (SHELL, AGENT))
    print("   shell:", from_shell)
    print("   agent:", from_agent)
    assert from_shell[0] == "model" and from_agent[0] == "start"

    print("\n2. Exit codes, as in the Inspector's command line")
    session = start(words, SHELL)
    codes = [verdict(session.ask("tools/list"))]
    for name, service in [("last_deploy", "checkout"), ("last_deploy", "nope"), ("last_deploys", "checkout")]:
        codes.append(verdict(session.ask("tools/call", {"name": name, "arguments": {"service": service}})))
    codes.append(verdict(None))
    print("  ", codes)
    assert codes == [(0, "ok"), (0, "ok"), (5, "tool_is_error"), (5, "server_error"), (14, "server_exited")]

    print("\n3. One start command, two configurations")
    claude, codex = claude_entry(LAUNCH), codex_table("desk", LAUNCH)
    print(json.dumps({"mcpServers": {"desk": claude}}, indent=2))
    print(codex)
    assert RIGHT_TOKEN not in json.dumps(claude) + codex
    for entry in (claude, tomllib.loads(codex)["mcp_servers"]["desk"]):
        assert climb(entry, AGENT, "last_deploy", CHECKOUT)[0] == "model"

    print("\n4. The first broken step")
    cases = [("relative path", {**claude, "args": ["server.py"]}, "last_deploy", "start"),
             ("no token", {**claude, "env": {}}, "last_deploy", "start"),
             ("a greeting", {**claude, "args": ["/work/desk/noisy.py"]}, "last_deploy", "connect"),
             ("wrong name", claude, "last_deploys", "list"),
             ("wrong token", {**claude, "env": {"DESK_TOKEN": "${DESK_TOKN}"}}, "last_deploy", "call"),
             ("all good", claude, "last_deploy", "model")]
    for label, entry, name, wanted in cases:
        rung, seen = climb(entry, AGENT, name, CHECKOUT)
        print(f"   {label:14} {rung:8} {seen}")
        assert rung == wanted

    print("\n5. One name in two scopes")
    scope, entry = pick("desk", local={"desk": {**claude, "env": {}}}, project={}, user={"desk": claude})
    print("   used:", scope, "->", climb(entry, AGENT, "last_deploy", CHECKOUT))
    assert scope == "local" and climb(entry, AGENT, "last_deploy", CHECKOUT) == ("start", "DESK_TOKEN is not set")

    print("\n6. Three ways to say hello to a server that speaks only 2026-07-28")
    hellos = {era: open_with(start(claude, AGENT), era) for era in ("legacy", "auto", "modern")}
    print("  ", hellos)
    assert sum(h.startswith("connected") for h in hellos.values()) == 2 and hellos["legacy"].startswith("failed")
    print("\nAll numbers as in the lesson.")


if __name__ == "__main__":
    main()
