"""MCP 2: the messages by hand. A client and a server that are two real processes, joined by stdin and stdout.

Run:  python mcp-2-messages-by-hand.py            starts the server as a second process and talks to it
      python mcp-2-messages-by-hand.py --server   the server alone: type one JSON message per line

No key, no network, nothing to install. The page version of this lesson uses two queues in place of the two streams.
The messages follow the MCP specification, revision 2026-07-28, read on 2026-12-26. Every message printed here is also
checked against a list of its rules (`review` in code/_lib/mcp_messages.py), each with the sentence it comes from.
This server was not tested with the official SDK or with MCP Inspector.
"""

import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from mcp_messages import CAPABILITIES_KEY, VERSION, VERSION_KEY, asking_server, encode, request, review


def serve():
    """Read a line, answer a line, until the client closes stdin. Anything for people goes to stderr, never to stdout."""
    print("tiny-server is ready", file=sys.stderr)
    for line in sys.stdin:
        reply = asking_server(line)
        if reply is not None:
            sys.stdout.write(reply)
            sys.stdout.flush()           # without this the line can wait in a buffer and the client waits forever


class StdioClient:
    def __init__(self):
        self.last_id = 0
        self.start()

    def start(self):
        self.process = subprocess.Popen([sys.executable, __file__, "--server"], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                        stderr=subprocess.DEVNULL, text=True, encoding="utf-8")

    def raw(self, line):
        self.process.stdin.write(line)
        self.process.stdin.flush()
        return json.loads(self.process.stdout.readline())

    def call(self, method, params=None, **options):
        self.last_id += 1
        message = request(self.last_id, method, params, **options)
        reply = self.raw(encode(message))
        for what, checks in (("request", review(message)), ("answer", review(reply, message))):
            broken = [text for holds, _, text, _, _ in checks if not holds]
            assert not broken, f"the {what} breaks: {broken}"
        return reply

    def stop(self):
        """The specification's order: close stdin, then wait for the server to exit."""
        self.process.stdin.close()
        code = self.process.wait(timeout=5)
        self.process.stdout.close()
        return code


def show(title, reply):
    print(f"\n{title}\n   {json.dumps(reply.get('result', reply.get('error')))}")


def main():
    client = StdioClient()

    reply = client.call("server/discover")
    show("1. What do you speak?", reply)
    assert reply["result"]["supportedVersions"] == [VERSION]

    reply = client.call("tools/list")
    show("2. What tools do you have?", reply)
    assert [t["name"] for t in reply["result"]["tools"]] == ["last_deploy", "restart_service"]

    reply = client.call("tools/call", {"name": "last_deploy", "arguments": {"service": "checkout"}})
    show("3. A call that works", reply)
    assert reply["result"]["content"][0]["text"] == "v412, today 09:40" and reply["result"]["isError"] is False

    reply = client.call("tools/call", {"name": "last_deploy", "arguments": {"service": "nope"}})
    show("4. The tool failed: a result, for the model to read", reply)
    assert reply["result"]["isError"] is True

    reply = client.call("tools/call", {"name": "delete_all", "arguments": {}})
    show("5. No such tool: an error, for the program", reply)
    assert reply["error"]["code"] == -32602

    reply = client.call("tools/list", version="1900-01-01")
    show("6. A version nobody speaks", reply)
    assert reply["error"]["code"] == -32022 and reply["error"]["data"]["supported"] == [VERSION]

    old = {"jsonrpc": "2.0", "id": 90, "method": "initialize", "params": {"protocolVersion": "2025-11-25", "capabilities": {}, "clientInfo": {"name": "old", "version": "1"}}}
    reply = client.raw(encode(old))
    show("7. An older client knocks with initialize", reply)
    assert reply["error"]["code"] == -32602 and VERSION in reply["error"]["message"]

    code = client.stop()
    client.start()
    reply = client.call("tools/call", {"name": "last_deploy", "arguments": {"service": "billing"}})
    print(f"\n8. The server stopped (exit code {code}). A new process, no greeting, and the next request works:")
    print("  ", reply["result"]["content"][0]["text"])
    assert code == 0 and reply["result"]["content"][0]["text"] == "v88, 3 days ago"

    can_ask = {"elicitation": {"form": {}}}
    call = {"name": "restart_service", "arguments": {"service": "search"}}
    reply = client.call("tools/call", call)
    assert reply["error"]["code"] == -32021
    first = client.call("tools/call", call, capabilities=can_ask)["result"]
    print("\n9. A tool that has to ask the user:", first["resultType"], "·", first["inputRequests"]["confirm"]["params"]["message"])
    again = {**call, "requestState": first["requestState"], "inputResponses": {"confirm": {"action": "accept", "content": {"yes": True}}}}
    final = client.call("tools/call", again, capabilities=can_ask)["result"]
    print("   after the user agreed:", final["content"][0]["text"])
    assert first["resultType"] == "input_required" and final["content"][0]["text"] == "search restarted"
    stolen = {**again, "arguments": {"service": "billing"}}
    assert client.call("tools/call", stolen, capabilities=can_ask)["error"]["code"] == -32602
    print("   the same yes, sent for billing: refused")

    size = len(encode(request(1, "tools/call", {"name": "last_deploy", "arguments": {"service": "checkout"}})))
    bare = request(1, "tools/call", {"name": "last_deploy", "arguments": {"service": "checkout"}})
    del bare["params"]["_meta"]
    print(f"\n10. The price of being stateless: this request is {size} bytes, {size - len(encode(bare))} of them _meta")
    assert {VERSION_KEY, CAPABILITIES_KEY} <= set(request(1, "x")["params"]["_meta"])
    assert client.stop() == 0
    print("\nAll checks passed.")


if __name__ == "__main__":
    serve() if "--server" in sys.argv else main()
