"""MCP 8: move a server from revision 2025-06-18 to 2026-07-28, and find the signs of an outdated tutorial.

Run:  python mcp-8-old-against-new.py                  everything the lesson prints, with its numbers checked
      python mcp-8-old-against-new.py page.md          which signs does this file show?
      python mcp-8-old-against-new.py --server         the server with two doors: one JSON message per line on stdin and stdout

Standard library only, no key, no network. Both servers are ours, made for learning, and NOT the official SDK.
"""
import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from mcp_eras import (NEW, NEW_LOOKING, NEW_SIGNS, OLD_SIGNS, SAMPLES, TOOLS, OldDoor, connect_old, hello, meet, modern, new_only, old_request,
                      open_connection, said, session_tools, signs, two_doors)
from mcp_messages import encode, request, review


def date_it(text):
    old, new = signs(text, OLD_SIGNS), signs(text, NEW_SIGNS)
    if old and new:
        return "both: read it", old + new
    return ("old", old) if old else ("new", new) if new else ("no sign", [])


def serve():
    handle = two_doors(TOOLS)
    for line in sys.stdin:
        reply = handle(line)
        if reply is not None:
            sys.stdout.write(reply)
            sys.stdout.flush()


def call(name, **arguments):
    return old_request(1, "tools/call", {"name": name, "arguments": arguments})


def main():
    print("1. The state gets a name")
    connect_old(session_tools()).handle(call("add_note", text="checkout is slow"))
    lost = said(connect_old(session_tools()).handle(call("read_notes")))
    door = connect_old(TOOLS)
    incident = json.loads(said(door.handle(call("open_incident"))))["incident_id"]
    door.handle(call("add_note", incident_id=incident, text="checkout is slow"))
    kept = said(connect_old(TOOLS).handle(call("read_notes", incident_id=incident)))
    print("   after a restart, in the connection:", lost, "| with an id:", kept)
    assert (lost, kept) == ("no notes", "checkout is slow")
    assert "open_incident first" in said(door.handle(call("add_note", text="lost")))

    print("2. The new answer")
    for method, params in (("server/discover", {}), ("tools/list", {}), ("tools/call", {"name": "open_incident"})):
        asked = request(1, method, params)
        assert all(rule[0] for rule in review(modern(asked, TOOLS), asked))
    assert modern(request(2, "tools/list", version="2025-06-18"), TOOLS)["error"]["code"] == -32022
    assert modern(request(3, "ping"), TOOLS)["error"]["code"] == -32601

    print("3. Who can talk to whom, in this program")
    table = {(client, server): meet(client, server)[0] for client in ("old", "new", "both") for server in ("old", "new", "both")}
    for pair, works in table.items():
        print(f"   {pair[0]:5}client, {pair[1]:5}server: {'works' if works else 'FAILS'}")
    assert [pair for pair, works in table.items() if not works] == [("old", "new"), ("new", "old")]
    both = two_doors(TOOLS)
    for line in hello():
        both(line)
    assert "resultType" not in json.loads(both(old_request(2, "tools/list", {"_meta": {"progressToken": "a"}})))["result"]

    print("   and with the server in its own process:")
    lines = "".join([encode(request(1, "tools/list")), *hello(), old_request(2, "tools/list")])
    done = subprocess.run([sys.executable, __file__, "--server"], input=lines, capture_output=True, text=True, encoding="utf-8", timeout=20)
    keys = [list(json.loads(line)["result"]) for line in done.stdout.splitlines()]
    print("  ", keys)
    assert keys == [["resultType", "tools", "ttlMs", "cacheScope", "_meta"], ["protocolVersion", "capabilities", "serverInfo"], ["tools"]]

    print("4. Signs in a text")
    found = [date_it(text)[0] for text in SAMPLES.values()]
    print("  ", found)
    assert found == ["old", "new", "both: read it", "old", "no sign"] and len(OLD_SIGNS) == len(NEW_SIGNS) == 7

    print("Experiment 1: only the date is new")
    door, asked = OldDoor(TOOLS, version=NEW), request(1, "tools/list")
    first = json.loads(door.handle(encode(asked)))["error"]["message"]
    for line in hello(NEW):
        door.handle(line)
    broken = [rule[2] for rule in review(json.loads(door.handle(encode(asked))), asked) if not rule[0]]
    print("  ", first, "|", broken)
    assert first == "Not initialized" and broken == ["resultType is there", "_meta names the server"]

    print("Experiment 2: new words, old design")

    def new_call(name, **arguments):
        return encode(request(1, "tools/call", {"name": name, "arguments": arguments}))
    a, b = new_only(session_tools()), new_only(session_tools())
    seen = [date_it(NEW_LOOKING)[0], said(a(new_call("add_note", text="checkout is slow"))), said(b(new_call("add_note", text="rolled back v412"))),
            said(a(new_call("read_notes")))]
    print("  ", seen)
    assert seen == ["new", "1 notes", "1 notes", "checkout is slow"]

    assert [open_connection(h) for h in (OldDoor(TOOLS).handle, new_only(TOOLS), two_doors(TOOLS), lambda line: None)] == ["old", "new", "new", "old"]
    print("All numbers of the lesson hold.")


if __name__ == "__main__":
    if sys.argv[1:] == ["--server"]:
        serve()
    elif sys.argv[1:]:
        print(*date_it(Path(sys.argv[1]).read_text(encoding="utf-8")))
    else:
        main()
