"""MCP 1: why it exists. Three tools and two apps, connected twice.

Run:  python mcp-1-why.py        no key, no network, nothing to install

By hand, every pair of an app and a tool needs its own adapter: 3 x 2 = 6. Through one protocol, every tool gets one
server and every app gets one client: 3 + 2 = 5. This script runs all six pairs both ways, checks that the answers are
the same, changes one tool, and then looks at what a protocol does not fix.

The tools answer from a made-up record. The requests are written by us, in the shapes of Anthropic's and OpenAI's APIs.
No model runs. The messages between client and server are shortened: mcp-2-messages-by-hand.py has them in full.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from mcp_wiring import (ABOUT, BY_HAND, answer_text, ask, connect_chat, connect_editor, deploys_server, runbook_server,
                        server_for, tickets_server, two_search_servers, use_deploys, use_deploys_version)

SERVERS = [runbook_server, deploys_server, tickets_server]
APPS = ("chat", "editor")


def by_hand(tools, apps):
    return tools * apps


def with_protocol(tools, apps):
    return tools + apps


def by_hand_answers(service):
    return {(app, tool): BY_HAND[app][tool](ask(app, tool, service)) for app in APPS for tool in ABOUT}


def protocol_answers(service, servers):
    runs = {"chat": connect_chat(servers)[1], "editor": connect_editor(servers)[1]}
    return {(app, tool): runs[app](ask(app, tool, service)) for app in APPS for tool in ABOUT}


def failing(answers):
    return [pair for pair, result in answers.items() if "unknown option" in answer_text(result)]


def connect_with_prefix(servers):
    """Names are unique only inside one server. A host that joins several servers has to make them unique itself."""
    definitions, route = [], {}
    for label in sorted(servers):
        for tool in sorted(servers[label]("tools/list", {})["tools"], key=lambda t: t["name"]):
            full = f"{label}__{tool['name']}"
            definitions.append({"name": full, "description": tool["description"], "input_schema": tool["inputSchema"]})
            route[full] = (servers[label], tool["name"])

    def run(request):
        server, name = route[request["name"]]
        result = server("tools/call", {"name": name, "arguments": request["input"]})
        return {"type": "tool_result", "tool_use_id": request["id"], "content": result["content"][0]["text"], "is_error": result["isError"]}
    return definitions, run


if __name__ == "__main__":
    print("1. All six pairs, both ways")
    for service in ("checkout", "search", "nope"):
        hand, protocol = by_hand_answers(service), protocol_answers(service, SERVERS)
        assert hand == protocol and len(hand) == 6
    for pair, result in by_hand_answers("checkout").items():
        print(f"   {pair[0]:7}{pair[1]:14}{answer_text(result)}")
    print("   by hand and through the protocol: the same six answers, for three services")

    print("\n2. Pieces to write")
    for tools, apps in ((3, 1), (2, 2), (3, 2), (10, 2), (10, 10)):
        print(f"   {tools:3} tools, {apps:3} apps:  by hand {by_hand(tools, apps):4}   protocol {with_protocol(tools, apps):4}")
    assert (by_hand(3, 2), with_protocol(3, 2)) == (6, 5)
    assert (by_hand(3, 1), with_protocol(3, 1)) == (3, 4)
    assert (by_hand(10, 10), with_protocol(10, 10)) == (100, 20)
    for t in range(1, 30):
        for a in range(1, 30):
            assert (with_protocol(t, a) < by_hand(t, a)) == ((t - 1) * (a - 1) > 1)

    print("\n3. The deploys program renames its option")
    use_deploys_version(2)
    broken_hand, broken_protocol = failing(by_hand_answers("checkout")), failing(protocol_answers("checkout", SERVERS))
    print("   pairs broken by hand:             ", len(broken_hand), "  functions to edit: 2")
    print("   pairs broken through the protocol:", len(broken_protocol), "  functions to edit: 1")
    fixed = server_for("last_deploy", lambda service: use_deploys(service, flag="--name"))
    assert len(broken_hand) == len(broken_protocol) == 2
    assert failing(protocol_answers("checkout", [runbook_server, fixed, tickets_server])) == []
    use_deploys_version(1)

    print("\n4. Two servers, one tool name")
    servers = two_search_servers()
    definitions, run = connect_chat(servers.values())
    request = {"type": "tool_use", "id": "toolu_1", "name": "search", "input": {"query": "timeout"}}
    print("   definitions:", len(definitions), "  answered by:", run(request)["content"])
    assert len(definitions) == 2 and run(request)["content"] == "5 wiki pages for 'timeout'"
    definitions, run = connect_with_prefix(servers)
    names = [d["name"] for d in definitions]
    print("   with a prefix:", names, "->", run({**request, "name": "tickets__search"})["content"])
    assert names == ["tickets__search", "wiki__search"]
    assert run({**request, "name": "tickets__search"})["content"] == "2 tickets for 'timeout'"

    print("\nAll checks passed.")
