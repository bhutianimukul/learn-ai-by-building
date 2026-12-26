"""MCP 3: a real server. The deploy desk with tools, resources and a prompt, as a second process on stdin and stdout.

Run:  python mcp-3-a-real-server.py            starts the server as a second process and asks it everything in the lesson
      python mcp-3-a-real-server.py --server   the server alone: one JSON message per line

No key, no network, nothing to install. This runs MiniServer (code/_lib/mcp_kit.py), a hand-made server with the same
decorators as the official Python SDK. It is NOT the SDK, and the SDK was not run for this lesson. No model runs either.
Messages: MCP specification, revision 2026-07-28, read on 2026-12-26. Services, errors and runbooks are made up.
"""

import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from mcp_kit import SERVER_LOG, MiniClient, MiniServer, ToolError, definition, make_desk, match
from mcp_messages import DEPLOYS, encode, request


def serve():
    desk, logged = make_desk(), 0
    for line in sys.stdin:
        reply = desk.handle(line)
        for entry in SERVER_LOG[logged:]:
            print(entry, file=sys.stderr, flush=True)        # a log for people. Never stdout: that is the wire
        logged = len(SERVER_LOG)
        if reply is not None:
            sys.stdout.write(reply)
            sys.stdout.flush()


class DeskProcess:
    def __init__(self):
        self.last_id = 0
        self.process = subprocess.Popen([sys.executable, __file__, "--server"], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                        stderr=subprocess.PIPE, text=True, encoding="utf-8")

    def ask(self, method, params=None):
        self.last_id += 1
        self.process.stdin.write(encode(request(self.last_id, method, params)))
        self.process.stdin.flush()
        answer = json.loads(self.process.stdout.readline())
        assert answer["id"] == self.last_id
        return answer

    def stop(self):
        """Close stdin, wait, and return what the server logged."""
        _, log = self.process.communicate(timeout=5)
        return self.process.returncode, log


def call(client, name, **arguments):
    result = client.ask("tools/call", {"name": name, "arguments": arguments})["result"]
    return result["isError"], result["content"][0]["text"]


def main():
    print("1. One function, one definition")

    def search_books(query: str, limit: int = 10) -> str:
        """Search the catalog by title or author."""

    schema = definition(search_books)["inputSchema"]
    print("  ", schema)
    # The schema that the SDK's documentation prints for this function (servers/tools/, read on 2026-12-26).
    assert schema == {"type": "object", "properties": {"query": {"type": "string"}, "limit": {"default": 10, "type": "integer"}}, "required": ["query"]}

    print("\n2. The desk, in its own process")
    desk = DeskProcess()
    offers = desk.ask("server/discover")["result"]["capabilities"]
    assert list(offers) == ["tools", "resources", "prompts"]
    expected = {("tools/list", "tools", "name"): ["last_deploy", "recent_errors"],
                ("resources/list", "resources", "uri"): ["services://all"],
                ("resources/templates/list", "resourceTemplates", "uriTemplate"): ["runbook://{service}"],
                ("prompts/list", "prompts", "name"): ["incident"]}
    for (method, key, label), names in expected.items():
        found = [item[label] for item in desk.ask(method)["result"][key]]
        print(f"   {method:25} {found}")
        assert found == names

    print("\n3. Model, app, user")
    print("   tool    ", call(desk, "last_deploy", service="checkout"))
    assert call(desk, "last_deploy", service="checkout") == (False, "v412, today 09:40")
    book = desk.ask("resources/read", {"uri": "runbook://checkout"})["result"]["contents"][0]["text"]
    print("   resource", repr(book[:45]))
    assert book.startswith("1. Look at the last deploy.")
    [message] = desk.ask("prompts/get", {"name": "incident", "arguments": {"service": "checkout", "symptom": "slow"}})["result"]["messages"]
    print("   prompt  ", message["role"], repr(message["content"]["text"][:45]))
    assert message["role"] == "user"

    print("\n4. Who reads the reason?")
    expected_failure, crash = call(desk, "last_deploy", service="nope"), call(desk, "recent_errors", service="search")
    print("   ToolError", expected_failure)
    print("   crash    ", crash)
    assert expected_failure == (True, "Error executing tool last_deploy: No service named 'nope'. Known services: checkout, billing, search.")
    assert crash == (True, "Error executing tool recent_errors")
    missing = desk.ask("resources/read", {"uri": "runbook://search"})["error"]
    print("   resource ", missing["code"], missing["message"])
    assert missing["code"] == -32602
    code, log = desk.stop()
    print("   the log, from stderr:", log.strip())
    assert code == 0 and log.count("KeyError") == 1 and "nope" not in log

    print("\n5. Break it: return the error")
    two = MiniServer("Two styles")

    @two.tool()
    def returns_it(service: str) -> str:
        """The colleague's version."""
        return DEPLOYS.get(service, f"No service named {service!r}.")

    @two.tool()
    def raises_it(service: str) -> str:
        """The version of the lesson."""
        if service not in DEPLOYS:
            raise ToolError(f"No service named {service!r}.")
        return DEPLOYS[service]

    flags = {name: call(MiniClient(two), name, service="nope")[0] for name in two.tools}
    print("   isError:", flags)
    assert flags == {"returns_it": False, "raises_it": True}

    print("\n6. Break it: rename service to svc")
    renamed = MiniServer("Cleaned up")

    @renamed.tool()
    def last_deploy(svc: str) -> str:
        """The last deploy."""
        return DEPLOYS[svc]

    @renamed.resource("runbook://{svc}")
    def runbook(svc: str) -> str:
        """The runbook."""
        return f"runbook of {svc}"

    @renamed.prompt()
    def incident(svc: str, symptom: str) -> str:
        """An incident review."""
        return f"{svc}: {symptom}"

    client, works = MiniClient(renamed), []
    for method, params in [("tools/call", {"name": "last_deploy", "arguments": {"service": "checkout"}}),
                           ("resources/read", {"uri": "runbook://checkout"}),
                           ("prompts/get", {"name": "incident", "arguments": {"service": "checkout", "symptom": "slow"}})]:
        answer = client.ask(method, params)
        if "result" in answer and not answer["result"].get("isError"):
            works.append(method)
    print(f"   {len(works)} of 3 old requests still work: {works}")
    assert works == ["resources/read"]

    try:
        renamed.resource("runbook://{service}")(runbook)
        raise SystemExit("a mismatch must fail when the server starts")
    except ValueError as error:
        print("   half a rename fails at once:", error)

    print("\n7. Templates")
    for uri, values in {"runbook://checkout": {"service": "checkout"}, "runbook://checkout/old": None, "runbook://": None,
                        "runbook://..": {"service": ".."}}.items():
        print(f"   {uri:25} {match('runbook://{service}', uri)}")
        assert match("runbook://{service}", uri) == values

    print("\nAll checks passed.")


if __name__ == "__main__":
    serve() if "--server" in sys.argv else main()
