"""MCP 9: when not to use MCP. One capability behind a function, a command, a skill and an MCP server, with both counts.

Run:  python mcp-9-when-not-to.py                                 everything the lesson prints, with its numbers checked
      python mcp-9-when-not-to.py oncall checkout 2026-12-26      the command alone
      python mcp-9-when-not-to.py --server                        the server alone: one JSON message per line on stdin and stdout

No key, no network, nothing to install. The server runs on MiniServer (code/_lib/mcp_kit.py), a hand-made server, NOT the
official SDK. No model runs. The people are made up. Token counts are characters divided by 4.
"""
import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from mcp_kit import definition
from mcp_messages import encode, request
from oncall_ways import (COSTS, HOSTS, PIECES, QUESTION, SEARCH_REQUEST, SEARCH_TOOL, SHELL_TOOL, bill, command, function_way, mcp_way, on_call,
                         simplest, tokens, works)


def serve():
    server = mcp_way()
    for line in sys.stdin:
        reply = server.handle(line)
        if reply is not None:
            sys.stdout.write(reply)
            sys.stdout.flush()


def start(*words, send=None):
    return subprocess.run([sys.executable, __file__, *words], input=send, capture_output=True, text=True, encoding="utf-8", timeout=20)


def ask_server(method, params=None):
    return json.loads(start("--server", send=encode(request(1, method, params or {}))).stdout)["result"]


def waiting(count):
    """The cost of `count` MCP tools that are listed by name only."""
    return {"standing": tokens(SEARCH_TOOL) + tokens("\n".join(["on_call"] * count)), "first": tokens(SEARCH_REQUEST) + tokens([definition(on_call)]),
            "each": COSTS["mcp"]["each"]}


def first_where(better, worse):
    return next((n for n in range(1, 501) if better(n) < worse(n)), None)


def main():
    print("1. One answer, through three doors, two of them in another process")
    definitions, run = function_way()
    by_function = run("on_call", QUESTION)
    by_command = start("oncall", *QUESTION.values())
    by_server = ask_server("tools/call", {"name": "on_call", "arguments": QUESTION})
    print("  ", by_function, by_command.stdout.strip(), by_server["content"][0]["text"])
    assert by_function == by_command.stdout.strip() == by_server["content"][0]["text"] == "Ana" and by_command.returncode == 0

    wrong = {**QUESTION, "service": "chekout"}
    by_command, by_server = start("oncall", *wrong.values()), ask_server("tools/call", {"name": "on_call", "arguments": wrong})
    print("  ", run("on_call", wrong), "\n  ", by_command.returncode, by_command.stderr.strip(), "\n  ", by_server["isError"], by_server["content"][0]["text"])
    assert (by_command.returncode, by_command.stdout, by_server["isError"]) == (2, "", True)
    assert ask_server("tools/list")["tools"] == definitions and tokens(definitions) == 65

    print("\n2. Tokens over 20 requests")
    table = {way: [bill(cost, 20, 1), bill(cost, 20, 1, 20), bill(cost, 20, 20)] for way, cost in COSTS.items()}
    for way, row in table.items():
        print(f"   {way:10}", row, COSTS[way])
    assert table == {"function": [1680, 26380, 5100], "command": [990, 8970, 6120], "skill": [3734, 14754, 8864], "mcp": [1680, 26380, 5100]}
    assert tokens(SHELL_TOOL) == 59 and bill(COSTS["command"], 20, 1) + 20 * tokens(SHELL_TOOL) == 2170

    print("\n3. Definitions on demand")
    late = {n: bill(waiting(n), 20, 1) for n in (1, 6, 7, 20)}
    print("  ", late)
    assert late == {1: 3041, 6: 3241, 7: 3281, 20: 3801}

    def total(way, uses=1):
        return lambda n: bill(COSTS[way], 20, uses, n)

    def total_late(n):
        return bill(waiting(n), 20, 1)
    turns = [first_where(total("skill"), total("mcp")), first_where(total("skill", 20), total("mcp", 20)),
             first_where(total_late, total("command")), first_where(total("skill"), total_late)]
    print("   turning points:", turns)
    assert turns == [4, 7, 7, None]

    print("\n4. Who can reach it, and with how many pieces")
    for name, host in HOSTS.items():
        print(f"   {name:28} {simplest(host)!s:10}", [way for way in PIECES if works(way, host)])
    assert [simplest(host) for host in HOSTS.values()] == ["function", "command", "mcp", "function"]
    assert [len(pieces) for pieces in PIECES.values()] == [2, 4, 4, 6]
    agent = HOSTS["a coding agent on a laptop"]
    assert simplest(agent, know_how=True) == "skill"
    assert [way for way in PIECES if works(way, {**agent, "shell": False})] == ["mcp"]
    print("\nAll checks passed.")


if __name__ == "__main__":
    if sys.argv[1:2] == ["oncall"]:
        sys.exit(command(sys.argv[2:]))
    serve() if "--server" in sys.argv else main()
