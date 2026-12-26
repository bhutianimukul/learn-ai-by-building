"""MCP 6: a useful server. The same 27 notes behind a thin server and behind a useful one, and the bill of both.

Run:  python mcp-6-a-useful-one.py             everything the lesson prints, with its numbers checked
      python mcp-6-a-useful-one.py --server    the useful server alone: one JSON message per line on stdin and stdout

No key, no network, nothing to install. The servers run on MiniServer (code/_lib/mcp_kit.py), a hand-made server, NOT the
official SDK. No model runs: we wrote the calls that answer each question. The notes are made up. Token counts are
characters divided by 4.
"""
import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from handbook_long import LONG_QUESTIONS
from mcp_kit import MiniClient, ToolError
from mcp_messages import encode, request
from notes_desk import (NOTES, PLANS, answer_long_question, compare, definition_tokens, find, paged_tools, play, read_part, search_page,
                        thin_server, useful_server)


def serve():
    server = useful_server()
    for line in sys.stdin:
        reply = server.handle(line)
        if reply is not None:
            sys.stdout.write(reply)
            sys.stdout.flush()


def ask_fresh_process(query, cursor=""):
    """Start a new server, ask it one thing, stop it. Nothing can be remembered between two of these."""
    arguments = {"query": query, "cursor": cursor}
    line = encode(request(1, "tools/call", {"name": "search_notes", "arguments": arguments}))
    done = subprocess.run([sys.executable, __file__, "--server"], input=line, capture_output=True, text=True, encoding="utf-8", timeout=20)
    return json.loads(json.loads(done.stdout)["result"]["content"][0]["text"])


def error_of(function, *arguments):
    try:
        function(*arguments)
    except ToolError as error:
        return str(error)
    raise AssertionError("this call should fail")


def main():
    assert len(NOTES) == 27 and sum(len(note["parts"]) for note in NOTES.values()) == 42

    print("1. The bill")
    compare(useful_server())
    thin = [play(thin_server(), plan["thin"]) for plan in PLANS]
    useful = [play(useful_server(), plan["useful"]) for plan in PLANS]
    totals = [sum(run[key] for run in runs) for runs in (thin, useful) for key in ("calls", "tokens")]
    print("all four:", totals)
    assert totals == [34, 9072, 7, 1336]
    assert (definition_tokens(thin_server()), definition_tokens(useful_server())) == (72, 194)
    assert (thin[3]["tokens"], useful[3]["tokens"]) == (4675, 536)

    print("\n2. Three pages from three different processes")
    cursor, seen = "", []
    for _ in range(3):
        page = ask_fresh_process("depot", cursor)
        seen += [(hit["note"], hit["section"]) for hit in page["hits"]]
        cursor = page.get("next_cursor", "")
        print("  ", [hit["note"] for hit in page["hits"]], cursor or "(the end)")
    assert seen == find("depot") and len(seen) == 8 and not cursor

    print("\n3. Errors that name the next step")
    for text in (error_of(search_page, "refund", search_page("depot")["next_cursor"]), error_of(search_page, "refund", "page2"),
                 error_of(read_part, "leave_policy"), error_of(read_part, "leave-policy", "Illness")):
        print("  ", text)
    assert search_page("refund")["total"] == 3

    print("\n4. The protocol's own paging, with an empty string as a cursor")
    ask, tools, cursor = paged_tools(), [], None
    while True:
        page = ask(cursor)
        tools += page["tools"]
        cursor = page.get("nextCursor")
        if cursor is None:
            break
    print("  ", len(tools), "tools")
    assert len(tools) == 23

    print("\n5. How long should a piece of text be?")
    table = {}
    for width in (40, 80, 160, 240, 320, 480, 1000):
        rows = [answer_long_question(q, width, definition_tokens(useful_server())) for q in LONG_QUESTIONS]
        table[width] = [sum(column) for column in zip(*rows)]
        print("  ", width, table[width])
    assert table[40] == [33, 4869, 17900, 0] and table[240] == [26, 5538, 18043, 6] and table[1000] == [24, 7018, 20624, 8]
    middle = [table[width][2] for width in (80, 160, 240, 320)]
    assert max(middle) / min(middle) < 1.1
    assert len(MiniClient(useful_server()).ask("tools/list")["result"]["tools"]) == 2
    print("\nAll checks passed.")


if __name__ == "__main__":
    serve() if "--server" in sys.argv else main()
