"""MCP 5: a remote server. The headers, the sign-in that starts from a 401, and what several copies must share.

Run:  python mcp-5-remote.py

No key, no network, nothing to install, and no port is opened: an HTTP request is a dictionary (code/_lib/mcp_remote.py).
Header names, status codes and error codes are from the MCP specification, revision 2026-07-28, read on 2026-12-26. The
official SDK was not run for this lesson. Tokens are names in a table, and the login of a person is left out.
"""
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from mcp_messages import request
from mcp_remote import (LOGIN, METADATA_URL, RESTARTED, STREAM, TOKENS, URL, Copy, Web, answer, front_door, header_value, low,
                        mismatch, post, read_answer, sign_in)


def call(tool, service="checkout"):
    return request(1, "tools/call", {"name": tool, "arguments": {"service": service}})


def main():
    print("1. One message as a POST")
    http = post(call("last_deploy"), "ana")
    for name, value in http["headers"].items():
        print(f"   {name}: {value}")
    assert front_door(http)["status"] == 200

    print("\n2. The front door")
    evil = post(call("last_deploy"), "ana")
    evil["headers"]["Origin"] = "https://evil.example"
    cases = [("no token", post(call("last_deploy")), 401), ("too old", post(call("last_deploy"), "old"), 401),
             ("for the mail server", post(call("last_deploy"), "mail"), 401), ("Ana reads", post(call("last_deploy"), "ana"), 200),
             ("Ana restarts", post(call("restart_service"), "ana"), 403), ("boss restarts", post(call("restart_service"), "boss"), 200),
             ("a foreign web page", evil, 403), ("GET", {**http, "method": "GET"}, 405),
             ("unknown method", post(request(1, "nope/nope"), "ana"), 404)]
    for label, sent, wanted in cases:
        got = front_door(sent)["status"]
        print(f"   {label:20} {got}")
        assert got == wanted, label

    print("\n3. From a refusal to a token")
    web = Web()
    token = sign_in(front_door(post(call("last_deploy"))), URL, web)
    print("   visited:", web.visited)
    assert web.visited == [METADATA_URL, LOGIN] and TOKENS[token]["aud"] == URL
    assert front_door(post(call("last_deploy"), token))["status"] == 200
    try:
        sign_in(front_door(post(call("last_deploy"))), URL, Web(resource="https://bank.example/mcp"))
        raise AssertionError("the page about another server was accepted")
    except ValueError as error:
        print("   refused:", error)

    print("\n4. A gateway reads the header, the server reads the body")

    def gateway(http):
        return answer(403) if low(http["headers"]).get("mcp-name") == "restart_service" else None

    twisted = post(call("restart_service"), "boss")
    twisted["headers"]["Mcp-Name"] = "last_deploy"
    for compare, wanted in ((None, (200, ["checkout"])), (mismatch, (400, []))):
        RESTARTED.clear()
        status = (gateway(twisted) or front_door(twisted, compare))["status"]
        print(f"   {'with' if compare else 'no'} comparison: {status}, restarted {RESTARTED}")
        assert (status, RESTARTED) == wanted

    print("\n5. Four copies and a confirmation")

    def pairs(copies):
        return sum(second.finish("checkout", first.ask("checkout")) for first in copies for second in copies)
    shared = os.urandom(32)
    own, same = pairs([Copy(os.urandom(32)) for _ in range(4)]), pairs([Copy(shared) for _ in range(4)])
    print(f"   own keys {own} of 16, shared key {same} of 16")
    assert (own, same) == (4, 16)

    print("\n6. Values in headers, and an answer as a stream")
    examples = {"us-west1": "us-west1", "Hello, 世界": "=?base64?SGVsbG8sIOS4lueVjA==?=", " padded ": "=?base64?IHBhZGRlZCA=?=",
                "line1\nline2": "=?base64?bGluZTEKbGluZTI=?=", "=?base64?literal?=": "=?base64?PT9iYXNlNjQ/bGl0ZXJhbD89?="}
    assert {text: header_value(text) for text in examples} == examples
    response, notes = read_answer("text/event-stream", STREAM, 7)
    print(f"   {len(notes)} progress messages, then {response['result']['content'][0]['text']}")
    assert len(notes) == 2 and response["id"] == 7
    print("\nAll numbers as in the lesson.")


if __name__ == "__main__":
    main()
