"""A small MCP server and client in plain Python that exchange real JSON-RPC messages, one per line.

Used by the lesson 10-agents/mcp-2-messages-by-hand. Standard library only. Every message, field name and rule is from
the MCP specification, revision 2026-07-28, read on 2026-12-26: https://modelcontextprotocol.io/specification/2026-07-28
It covers server/discover, tools/list and tools/call, and one tool that asks the user a question first. It leaves out
resources, prompts, subscriptions, progress, cancellation, paging and HTTP. For learning, not for production.
"""
import base64
import hashlib
import hmac
import json
from collections import deque

VERSION = "2026-07-28"
VERSION_KEY = "io.modelcontextprotocol/protocolVersion"
CAPABILITIES_KEY = "io.modelcontextprotocol/clientCapabilities"
CLIENT_KEY = "io.modelcontextprotocol/clientInfo"
SERVER_KEY = "io.modelcontextprotocol/serverInfo"
LEFT_OUT = object()

# ----- messages -----


def request(id, method, params=None, version=VERSION, capabilities=None):
    """One request. It carries everything the server needs to know about the client, every time."""
    meta = {VERSION_KEY: version, CLIENT_KEY: {"name": "tiny-client", "version": "1.0.0"}, CAPABILITIES_KEY: capabilities or {}}
    return {"jsonrpc": "2.0", "id": id, "method": method, "params": {**(params or {}), "_meta": meta}}


def result_message(id, fields):
    return {"jsonrpc": "2.0", "id": id,
            "result": {"resultType": "complete", **fields, "_meta": {SERVER_KEY: {"name": "tiny-server", "version": "1.0.0"}}}}


def error_message(id, code, message, data=None):
    """id LEFT_OUT: the request's id could not be read, and the specification says to leave the field out."""
    body = {"code": code, "message": message}
    if data is not None:
        body["data"] = data
    return {"jsonrpc": "2.0", **({} if id is LEFT_OUT else {"id": id}), "error": body}


def encode(message):
    """One message is one line. json.dumps writes a line break inside a string as \\n, so none is left."""
    return json.dumps(message) + "\n"


def good_id(id):
    return isinstance(id, str) or (isinstance(id, int) and not isinstance(id, bool))


# ----- the tools. The record is made up -----

DEPLOYS = {"checkout": "v412, today 09:40", "billing": "v88, 3 days ago", "search": "v230, yesterday 16:05"}
ARGUMENTS = {"type": "object", "properties": {"service": {"type": "string", "description": "One service, such as checkout"}},
             "required": ["service"]}
LAST_DEPLOY = {"name": "last_deploy", "description": "Get the version and time of the last deploy of one service.", "inputSchema": ARGUMENTS}
RESTART = {"name": "restart_service", "description": "Restart one service. A person is asked first.", "inputSchema": ARGUMENTS}
RESTARTED = []                  # what restart_service really did


def text_result(text, failed=False):
    return {"content": [{"type": "text", "text": text}], "isError": failed}


def wrong_service(arguments):
    """A sentence for the model when the arguments do not fit, else None."""
    if "service" not in arguments:
        return "missing argument 'service'"
    service = arguments["service"]
    if not isinstance(service, str):
        return f"'service' must be a string, got {json.dumps(service)}"
    if service not in DEPLOYS:
        return f"no service named {service}. Known services: {', '.join(DEPLOYS)}"
    return None


def last_deploy(params, meta):
    wrong = wrong_service(params.get("arguments", {}))
    return text_result(wrong, True) if wrong else text_result(DEPLOYS[params["arguments"]["service"]])


SECRET = b"only this server knows this"       # a demo key. A real one comes from the environment


def seal(service):
    """What the server needs to remember between the two requests, sent to the client and signed so that it cannot be changed."""
    body = base64.urlsafe_b64encode(json.dumps({"restart": service}).encode()).decode()
    return body + "." + hmac.new(SECRET, body.encode(), hashlib.sha256).hexdigest()


def restart_service(params, meta):
    wrong = wrong_service(params.get("arguments", {}))
    if wrong:
        return text_result(wrong, True)
    service = params["arguments"]["service"]
    if "requestState" in params and not hmac.compare_digest(str(params["requestState"]), seal(service)):
        raise ProtocolError(-32602, "requestState does not belong to this request")
    reply = params.get("inputResponses", {}).get("confirm") if "requestState" in params else None
    if reply is None:
        can_ask = meta[CAPABILITIES_KEY].get("elicitation")
        if can_ask != {} and "form" not in (can_ask or {}):       # an empty object means form mode
            raise ProtocolError(-32021, "This tool has to ask the user", {"requiredCapabilities": {"elicitation": {"form": {}}}})
        question = {"mode": "form", "message": f"Restart {service} now?",
                    "requestedSchema": {"type": "object", "properties": {"yes": {"type": "boolean"}}, "required": ["yes"]}}
        return {"resultType": "input_required", "requestState": seal(service),
                "inputRequests": {"confirm": {"method": "elicitation/create", "params": question}}}
    if reply.get("action") == "accept" and reply.get("content", {}).get("yes") is True:
        RESTARTED.append(service)
        return text_result(f"{service} restarted")
    return text_result(f"Not restarted: the user did not agree to restart {service}", True)


# ----- the server -----


class ProtocolError(Exception):
    def __init__(self, code, message, data=None):
        super().__init__(f"{code} {message}")
        self.code, self.message, self.data = code, message, data


def make_server(tools=((LAST_DEPLOY, last_deploy),), supported=(VERSION,)):
    """Returns handle(line) -> the answer as a line, or None. It keeps nothing between two calls."""
    supported, runs = list(supported), {definition["name"]: run for definition, run in tools}

    def answer(method, params, meta):
        if method == "server/discover":
            return {"supportedVersions": supported, "capabilities": {"tools": {}}, "ttlMs": 3600000, "cacheScope": "public"}
        if method == "tools/list":
            return {"tools": [definition for definition, _ in tools], "ttlMs": 300000, "cacheScope": "public"}
        if method == "tools/call":
            if not isinstance(params.get("name"), str) or not isinstance(params.get("arguments", {}), dict):
                raise ProtocolError(-32602, "tools/call needs a name, and arguments must be an object")
            if params["name"] not in runs:
                raise ProtocolError(-32602, f"Unknown tool: {params['name']}")
            return runs[params["name"]](params, meta)
        raise ProtocolError(-32601, f"Method not found: {method}")

    def handle(line):
        try:
            message = json.loads(line)
        except ValueError:
            return encode(error_message(LEFT_OUT, -32700, "Parse error"))
        if not isinstance(message, dict) or message.get("jsonrpc") != "2.0" or not isinstance(message.get("method"), str):
            id = message.get("id") if isinstance(message, dict) else None
            return encode(error_message(id if good_id(id) else LEFT_OUT, -32600, "Invalid Request"))
        if "id" not in message:
            return None                              # a notification: "The receiver MUST NOT send a response."
        id = message["id"]
        if not good_id(id):
            return encode(error_message(LEFT_OUT, -32600, "Invalid Request: the id must be a string or an integer"))
        params = message.get("params", {})
        meta = params.get("_meta") if isinstance(params, dict) else None
        if not isinstance(meta, dict) or not isinstance(meta.get(VERSION_KEY), str) or not isinstance(meta.get(CAPABILITIES_KEY), dict):
            return encode(error_message(id, -32602, f"Missing required _meta fields. This server supports {', '.join(supported)}", {"supported": supported}))
        if meta[VERSION_KEY] not in supported:
            return encode(error_message(id, -32022, "Unsupported protocol version", {"supported": supported, "requested": meta[VERSION_KEY]}))
        try:
            return encode(result_message(id, answer(message["method"], params, meta)))
        except ProtocolError as e:
            return encode(error_message(id, e.code, e.message, e.data))
    return handle


server = make_server()
asking_server = make_server(tools=((LAST_DEPLOY, last_deploy), (RESTART, restart_service)))

# ----- the wire: two queues of lines in place of the server's stdin and stdout -----


class Wire:
    def __init__(self, handle=server):
        self.stdin, self.stdout, self.log, self.handle = deque(), deque(), [], handle

    def send(self, line):
        """Put one line on the server's stdin and let the server work. A real server is another process and works by itself."""
        self.log.append("-> " + line.rstrip("\n"))
        self.stdin.append(line)
        while self.stdin:
            reply = self.handle(self.stdin.popleft())
            if reply is not None:
                self.stdout.extend(part + "\n" for part in reply.split("\n") if part)      # a stream of lines

    def read(self):
        """The next line from the server's stdout, or None when there is none."""
        if not self.stdout:
            return None
        self.log.append("<- " + self.stdout[0].rstrip("\n"))
        return self.stdout.popleft()


# ----- the rules, as a checklist: (does it hold, MUST or SHOULD, the rule, the sentence in the specification, the page) -----

BASIC, CACHING, SCHEMA = "basic", "server/utilities/caching", "schema"
CACHED = {"server/discover", "tools/list"}


def review(message, asked=None):
    """Check one message. For an answer, pass the request it answers as `asked`."""
    out = []

    def rule(holds, level, text, quote, page):
        out.append((bool(holds), level, text, quote, page))

    if not isinstance(message, dict):
        rule(False, "MUST", "one JSON object", "Each message is a single JSON-RPC request, notification, or response.", "basic/transports/stdio")
        return out
    rule(message.get("jsonrpc") == "2.0", "MUST", 'jsonrpc is "2.0"', "All messages between MCP clients and servers MUST follow the JSON-RPC 2.0 specification.", BASIC)
    if "method" in message:
        if "id" not in message:
            rule(True, "MUST", "no id: this is a notification, and nobody answers it", "Notifications MUST NOT include an ID.", BASIC)
            return out
        rule(good_id(message["id"]), "MUST", "the id is a string or an integer", "Requests MUST include a string or integer ID.", BASIC)
        params = message.get("params") if isinstance(message.get("params"), dict) else {}
        meta = params.get("_meta") if isinstance(params.get("_meta"), dict) else {}
        rule(isinstance(meta.get(VERSION_KEY), str) and isinstance(meta.get(CAPABILITIES_KEY), dict), "MUST", "_meta has the protocol version and the client's capabilities",
             "A request missing any required field is malformed; the server MUST reject it with JSON-RPC error code -32602 (Invalid params).", BASIC)
        rule(CLIENT_KEY in meta, "SHOULD", "_meta names the client", "Clients SHOULD include io.modelcontextprotocol/clientInfo on every request unless specifically configured not to do so.", BASIC)
        if message["method"] == "tools/call":
            rule(isinstance(params.get("name"), str), "MUST", "params has the tool's name", 'CallToolRequestParams: "required": ["_meta", "name"]', SCHEMA)
        return out
    known = isinstance(asked, dict) and good_id(asked.get("id"))
    if "error" in message:
        body = message["error"]
        rule(message.get("id") == asked["id"] if known else "id" not in message, "MUST", "the id of the request" if known else "no id: the request's id could not be read",
             "Error responses MUST include the same ID as the request they correspond to (except in error cases where the ID could not be read due to a malformed request).", BASIC)
        rule(isinstance(body.get("code"), int) and isinstance(body.get("message"), str), "MUST", "a whole-number code and a message", "Error responses MUST include an error field with a code and message.", BASIC)
        return out
    body = message.get("result") if isinstance(message.get("result"), dict) else {}
    rule(known and message.get("id") == asked["id"], "MUST", "the id of the request", "Result responses MUST include the same ID as the request they correspond to.", BASIC)
    rule("resultType" in body, "MUST", "resultType is there", "The result MUST include a resultType field to indicate the type of the result.", BASIC)
    if known and asked.get("method") in CACHED and body.get("resultType") == "complete":
        rule(isinstance(body.get("ttlMs"), int) and body.get("cacheScope") in ("public", "private"), "MUST", "ttlMs and cacheScope are there",
             'Servers MUST include caching hints on results with resultType: "complete" returned by the following operations', CACHING)
    if known and asked.get("method") == "tools/call" and body.get("resultType") == "complete":
        rule(isinstance(body.get("content"), list), "MUST", "content is a list", 'CallToolResult: "required": ["content", "resultType"]', SCHEMA)
    rule(SERVER_KEY in body.get("_meta", {}), "SHOULD", "_meta names the server", "Servers SHOULD include the following io.modelcontextprotocol/* field in every result's _meta", BASIC)
    return out


def checklist(message, asked=None):
    """Print the review of one message."""
    for holds, level, text, quote, page in review(message, asked):
        print("  ok    " if holds else "  BROKEN", f"{level:6} {text}")
