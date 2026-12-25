"""Three tools, two apps, and two ways to connect them: six adapters by hand, or five pieces through one protocol.

Used by the lesson 10-agents/mcp-1-why. Plain Python, standard library only. The tools answer from a made-up record.

The two apps speak real wire shapes. The chat app uses the shape of Anthropic's Messages API (tool_use, tool_result),
the editor uses the shape of OpenAI's Responses API (function_call, function_call_output). The methods between client
and server, tools/list and tools/call, and the fields used here are from the MCP specification, revision 2026-07-28.
What is LEFT OUT: the JSON-RPC envelope and the fields every full message must carry (_meta, resultType, ttlMs,
cacheScope). Here a "message" is a function call. The next lesson, mcp-2-messages-by-hand, puts all of it back.
"""
import json
from urllib.parse import parse_qs, quote, urlsplit

# ----- the made-up record -----

RUNBOOKS = {"checkout": "Restart one instance at a time. Watch the queue.",
            "billing": "Do not restart during the nightly run (01:00 to 02:00)."}
DEPLOYS = {"checkout": "v412, today 09:40", "billing": "v88, 3 days ago", "search": "v230, yesterday 16:05"}
TICKETS = {"checkout": ["T-71 card payments time out"], "billing": [], "search": ["T-64 slow results", "T-69 empty page"]}

# ----- three tools. Each was written by someone else, and each has its own way to be called -----


def read_runbook(service):
    """A Python function. It returns text and raises KeyError."""
    return RUNBOOKS[service]


DEPLOYS_FLAG = "--service"      # version 2 of the program renames this option: see use_deploys_version


def deploys_program(argv):
    """A command-line program. It takes words and gives back (exit code, stdout, stderr)."""
    if len(argv) != 3 or argv[0] != "last":
        return 2, "", "usage: deploys last " + DEPLOYS_FLAG + " NAME"
    if argv[1] != DEPLOYS_FLAG:
        return 2, "", f"unknown option {argv[1]}"
    if argv[2] not in DEPLOYS:
        return 1, "", f"no service named {argv[2]}"
    return 0, DEPLOYS[argv[2]], ""


def tickets_api(method, url):
    """A web API. It takes a method and a URL and gives back (status, body), the body as JSON text."""
    parts = urlsplit(url)
    service = parse_qs(parts.query).get("service", [""])[0]
    if method != "GET" or parts.path != "/tickets":
        return 404, json.dumps({"error": "no such page"})
    if service not in TICKETS:
        return 400, json.dumps({"error": f"unknown service {service}"})
    return 200, json.dumps({"tickets": TICKETS[service]})


def use_deploys_version(n):
    """Version 1 of the deploys program takes --service. Version 2 takes --name instead."""
    global DEPLOYS_FLAG
    DEPLOYS_FLAG = {1: "--service", 2: "--name"}[n]


# ----- what a model is told about each tool -----

ARGUMENTS = {"type": "object", "properties": {"service": {"type": "string", "description": "One service, such as checkout"}},
             "required": ["service"]}
ABOUT = {"get_runbook": "Get the restart instructions of one service.",
         "last_deploy": "Get the version and time of the last deploy of one service.",
         "open_tickets": "List the open tickets of one service."}

# ----- by hand: one adapter for every pair of an app and a tool. Six of them ------------------
# Each one takes the app's request and gives back the app's result. The two apps belong to two teams and share no code,
# so each adapter knows everything itself: the app's shape AND the way its tool is called.


def chat_runbook(request):
    service = request["input"]["service"]
    try:
        text, bad = read_runbook(service), False
    except KeyError:
        text, bad = f"no runbook for {service}", True
    return {"type": "tool_result", "tool_use_id": request["id"], "content": text, "is_error": bad}


def chat_deploys(request):
    code, out, err = deploys_program(["last", "--service", request["input"]["service"]])
    return {"type": "tool_result", "tool_use_id": request["id"], "content": out if code == 0 else err, "is_error": code != 0}


def chat_tickets(request):
    status, body = tickets_api("GET", "/tickets?service=" + quote(request["input"]["service"]))
    answer = json.loads(body)
    text = "; ".join(answer["tickets"]) or "no open tickets" if status == 200 else answer["error"]
    return {"type": "tool_result", "tool_use_id": request["id"], "content": text, "is_error": status != 200}


def editor_runbook(request):
    service = json.loads(request["arguments"])["service"]
    try:
        text = read_runbook(service)
    except KeyError:
        text = f"Error: no runbook for {service}"
    return {"type": "function_call_output", "call_id": request["call_id"], "output": text}


def editor_deploys(request):
    code, out, err = deploys_program(["last", "--service", json.loads(request["arguments"])["service"]])
    return {"type": "function_call_output", "call_id": request["call_id"], "output": out if code == 0 else "Error: " + err}


def editor_tickets(request):
    status, body = tickets_api("GET", "/tickets?service=" + quote(json.loads(request["arguments"])["service"]))
    answer = json.loads(body)
    text = "; ".join(answer["tickets"]) or "no open tickets" if status == 200 else "Error: " + answer["error"]
    return {"type": "function_call_output", "call_id": request["call_id"], "output": text}


BY_HAND = {
    "chat": {"get_runbook": chat_runbook, "last_deploy": chat_deploys, "open_tickets": chat_tickets},
    "editor": {"get_runbook": editor_runbook, "last_deploy": editor_deploys, "open_tickets": editor_tickets},
}

# ----- through one protocol: one server per tool, one client per app. Five pieces -------------


def use_runbook(service):
    """How one tool is called, and what its answer means: (text, is it an error?). Written once, inside the server."""
    try:
        return read_runbook(service), False
    except KeyError:
        return f"no runbook for {service}", True


def use_deploys(service, flag="--service"):
    code, out, err = deploys_program(["last", flag, service])
    return (out, False) if code == 0 else (err, True)


def use_tickets(service):
    status, body = tickets_api("GET", "/tickets?service=" + quote(service))
    answer = json.loads(body)
    if status != 200:
        return answer["error"], True
    return "; ".join(answer["tickets"]) or "no open tickets", False


def server_for(name, use):
    """A server knows its tool and no app. It answers two methods."""
    def server(method, params):
        if method == "tools/list":
            return {"tools": [{"name": name, "description": ABOUT[name], "inputSchema": ARGUMENTS}]}
        if method == "tools/call":
            text, bad = use(params["arguments"]["service"])
            return {"content": [{"type": "text", "text": text}], "isError": bad}
        raise ValueError(f"unknown method {method}")
    return server


runbook_server = server_for("get_runbook", use_runbook)
deploys_server = server_for("last_deploy", use_deploys)
tickets_server = server_for("open_tickets", use_tickets)


def text_of(result):
    return "\n".join(block["text"] for block in result["content"] if block["type"] == "text")


def connect_chat(servers):
    """A client knows its app's shape and no tool. Returns the definitions for the model, and one function to run a request."""
    definitions, route = [], {}
    for server in servers:
        for tool in server("tools/list", {})["tools"]:
            definitions.append({"name": tool["name"], "description": tool["description"], "input_schema": tool["inputSchema"]})
            route[tool["name"]] = server

    def run(request):
        result = route[request["name"]]("tools/call", {"name": request["name"], "arguments": request["input"]})
        return {"type": "tool_result", "tool_use_id": request["id"], "content": text_of(result), "is_error": result["isError"]}
    return definitions, run


def connect_editor(servers):
    """The same for the other app."""
    definitions, route = [], {}
    for server in servers:
        for tool in server("tools/list", {})["tools"]:
            definitions.append({"type": "function", "name": tool["name"], "description": tool["description"],
                                "parameters": tool["inputSchema"]})
            route[tool["name"]] = server

    def run(request):
        result = route[request["name"]]("tools/call", {"name": request["name"], "arguments": json.loads(request["arguments"])})
        text = text_of(result)
        return {"type": "function_call_output", "call_id": request["call_id"], "output": "Error: " + text if result["isError"] else text}
    return definitions, run


# ----- test requests, in each app's shape. Written by us, not by a model -----


def ask(app, tool, service):
    if app == "chat":
        return {"type": "tool_use", "id": "toolu_1", "name": tool, "input": {"service": service}}
    return {"type": "function_call", "id": "fc_1", "call_id": "call_1", "name": tool, "arguments": json.dumps({"service": service})}


def answer_text(result):
    """The text an app's model would read."""
    return result["content"] if result["type"] == "tool_result" else result["output"]


def two_search_servers():
    """Two servers from two teams. Both call their tool `search`."""
    def make(where, found):
        def server(method, params):
            if method == "tools/list":
                return {"tools": [{"name": "search", "description": f"Search the {where}.", "inputSchema": {
                    "type": "object", "properties": {"query": {"type": "string"}}, "required": ["query"]}}]}
            return {"content": [{"type": "text", "text": f"{found} for {params['arguments']['query']!r}"}], "isError": False}
        return server
    return {"tickets": make("tickets", "2 tickets"), "wiki": make("wiki", "5 wiki pages")}
