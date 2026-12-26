"""One small MCP server in two protocol eras, for moving it from revision 2025-06-18 to revision 2026-07-28.

Used by the lesson 10-agents/mcp-8-old-against-new. Standard library only. The old messages are from the specification of
2025-06-18 (basic/lifecycle), the new ones from 2026-07-28 (basic/versioning, changelog), all read on 2026-12-26. "A door" is
our word for the part that speaks the protocol. Both servers are ours, small and made for learning. The incidents are made up.
"""
import json
import re

if "error_message" not in globals():
    from mcp_messages import CAPABILITIES_KEY, SERVER_KEY, VERSION_KEY, ProtocolError, encode, error_message, request, text_result

OLD, NEW = "2025-06-18", "2026-07-28"
SERVER = {"name": "incident-notes", "version": "1.0.0"}
CACHED_METHODS = {"server/discover", "tools/list"}               # their new results carry cache hints


def tool(name, description, *arguments):
    return {"name": name, "description": description, "inputSchema": {
        "type": "object", "properties": {a: {"type": "string"} for a in arguments}, "required": list(arguments)}}


# ----- the tools, twice -----


def session_tools():
    """The old way: the notes live in the connection. A new list for each connection."""
    notes = []

    def add_note(arguments):
        notes.append(arguments["text"])
        return text_result(f"{len(notes)} notes")

    def read_notes(arguments):
        return text_result(" / ".join(notes) or "no notes")
    return [(tool("add_note", "Add a note to the incident.", "text"), add_note), (tool("read_notes", "Read all notes."), read_notes)]


DATABASE = {}                                                    # stands for a database that all copies share


def open_incident(arguments):
    number = f"inc_{len(DATABASE) + 1}"                          # a demo. Use a long random id in production
    DATABASE[number] = []
    return text_result(json.dumps({"incident_id": number}))


def add_note(arguments):
    notes = DATABASE.get(arguments.get("incident_id"))
    if notes is None:
        return text_result("Unknown incident_id. Call open_incident first and pass on its incident_id.", True)
    notes.append(arguments["text"])
    return text_result(f"{len(notes)} notes")


def read_notes(arguments):
    notes = DATABASE.get(arguments.get("incident_id"))
    if notes is None:
        return text_result("Unknown incident_id. Call open_incident first and pass on its incident_id.", True)
    return text_result(" / ".join(notes) or "no notes")


OPEN = tool("open_incident", "Start a new incident. Returns the incident_id that the other tools need.")
ADD = tool("add_note", "Add a note to one incident.", "incident_id", "text")
READ = tool("read_notes", "Read all notes of one incident.", "incident_id")
TOOLS = [(OPEN, open_incident), (ADD, add_note), (READ, read_notes)]


def answer(method, params, tools):
    """The part that does not care about the era."""
    if method == "tools/list":
        return {"tools": [definition for definition, _ in tools]}
    if method == "tools/call":
        for definition, run in tools:
            if definition["name"] == params.get("name"):
                return run(params.get("arguments", {}))
        raise ProtocolError(-32602, f"Unknown tool: {params.get('name')}")
    raise ProtocolError(-32601, f"Method not found: {method}")


# ----- the old door: say hello first -----


class OldDoor:
    """One connection of a 2025-06-18 server. It remembers whether the client has said hello."""

    def __init__(self, tools, version=OLD):
        self.tools, self.version, self.ready = tools, version, False

    def handle(self, line):
        message = json.loads(line)
        method = message["method"]
        if "id" not in message:
            self.ready = self.ready or method == "notifications/initialized"
            return None
        id = message["id"]
        if method == "initialize":
            fields = {"protocolVersion": self.version, "capabilities": {"tools": {}}, "serverInfo": SERVER}
        elif method == "ping":
            fields = {}
        elif not self.ready:
            return encode(error_message(id, -32600, "Not initialized"))        # the code is this server's own choice
        else:
            try:
                fields = answer(method, message.get("params", {}), self.tools)
            except ProtocolError as problem:
                return encode(error_message(id, problem.code, problem.message))
        return encode({"jsonrpc": "2.0", "id": id, "result": fields})


def hello(version=OLD):
    """The two messages that open an old connection."""
    return [encode({"jsonrpc": "2.0", "id": 0, "method": "initialize", "params": {
        "protocolVersion": version, "capabilities": {}, "clientInfo": {"name": "old-client", "version": "1.0.0"}}}),
        encode({"jsonrpc": "2.0", "method": "notifications/initialized"})]


def old_request(id, method, params=None):
    return encode({"jsonrpc": "2.0", "id": id, "method": method, "params": params or {}})


def connect_old(tools, version=OLD):
    """A fresh connection to a fresh copy of the server, after the hello."""
    door = OldDoor(tools, version)
    for line in hello(version):
        door.handle(line)
    return door


def said(line):
    """The text of a tool result, or the error."""
    message = json.loads(line)
    return f"error {message['error']['code']}: {message['error']['message']}" if "error" in message else message["result"]["content"][0]["text"]


# ----- the new door, and both together -----


def modern(message, tools, speaks=(NEW,)):
    """Answer one request of 2026-07-28. Nothing is remembered."""
    id, meta = message["id"], message["params"]["_meta"]
    if not isinstance(meta.get(CAPABILITIES_KEY), dict):
        return error_message(id, -32602, "Missing required _meta field: clientCapabilities")
    if meta[VERSION_KEY] not in speaks:
        return error_message(id, -32022, "Unsupported protocol version", {"supported": list(speaks), "requested": meta[VERSION_KEY]})
    try:
        if message["method"] == "server/discover":
            fields = {"supportedVersions": list(speaks), "capabilities": {"tools": {}}}
        else:
            fields = answer(message["method"], message["params"], tools)
    except ProtocolError as problem:
        return error_message(id, problem.code, problem.message)
    fields = {"resultType": "complete", **fields}
    if message["method"] in CACHED_METHODS:
        fields |= {"ttlMs": 60000, "cacheScope": "public"}
    return {"jsonrpc": "2.0", "id": id, "result": {**fields, "_meta": {SERVER_KEY: SERVER}}}


def version_of(message):
    return ((message.get("params") or {}).get("_meta") or {}).get(VERSION_KEY)


def new_only(tools):
    """A server that speaks only 2026-07-28."""
    def handle(line):
        message = json.loads(line)
        if "id" not in message:
            return None
        if version_of(message) is None:
            return encode(error_message(message["id"], -32602, f"Missing _meta. This server speaks {NEW}", {"supported": [NEW]}))
        return encode(modern(message, tools))
    return handle


def two_doors(tools):
    """One connection to a server that speaks both."""
    old = OldDoor(tools)

    def handle(line):
        message = json.loads(line)
        if version_of(message) is None:
            return old.handle(line)
        return encode(modern(message, tools)) if "id" in message else None
    return handle


# ----- who can talk to whom -----

SERVERS = {"old": lambda: OldDoor(TOOLS).handle, "new": lambda: new_only(TOOLS), "both": lambda: two_doors(TOOLS)}
MODERN_CODES = {-32020, -32021, -32022}                          # errors that only a 2026-07-28 server sends


def open_connection(handle):
    """A client that speaks both. Returns the era of the server."""
    line = handle(encode(request(1, "server/discover")))
    reply = json.loads(line) if line else {}
    if "result" in reply or reply.get("error", {}).get("code") in MODERN_CODES:
        return "new"
    for opening in hello():
        handle(opening)
    return "old"


def meet(client, server):
    """Let a client list the tools of a server. Returns (does it work, the messages that the client sent)."""
    handle, sent = SERVERS[server](), []

    def send(line):
        sent.append(json.loads(line)["method"])
        return handle(line)
    era = open_connection(send) if client == "both" else client
    if client == "old":
        first = json.loads(send(hello()[0]))
        if "error" in first:
            return False, sent
        send(hello()[1])
    line = send(encode(request(2, "tools/list")) if era == "new" else old_request(2, "tools/list"))
    return "result" in json.loads(line), sent


# ----- signs in a text -----

OLD_SIGNS = {r"[\"`']initialize[\"`']|\.initialize\(": "the initialize handshake", r"notifications/initialized": "notifications/initialized",
             r"(?i)mcp-session-id": "the header Mcp-Session-Id", r"(?i)last-event-id": "resuming with Last-Event-ID",
             r"logging/setLevel": "logging/setLevel", r"resources/(un)?subscribe": "resources/subscribe",
             r"mcp\.server\.fastmcp": "the import mcp.server.fastmcp (Python SDK 1)"}
NEW_SIGNS = {r"server/discover": "server/discover", r"io\.modelcontextprotocol/(protocolVersion|client|server)": "_meta with the protocol's own keys",
             r"\bresultType\b": "resultType", r"\binput_required\b": "input_required", r"subscriptions/listen": "subscriptions/listen",
             r"\bttlMs\b": "ttlMs", r"\bMCPServer\b": "MCPServer (Python SDK 2)"}


def signs(text, patterns):
    return [name for pattern, name in patterns.items() if re.search(pattern, text)]


SAMPLES = {
    "specification of 2025-06-18, lifecycle page": 'After successful initialization, the client MUST send an `initialized` notification to indicate it is ready to begin normal operations: { "jsonrpc": "2.0", "method": "notifications/initialized" }',
    "specification of 2026-07-28, versioning page": "Servers MUST implement server/discover. Clients MAY call it before sending any other requests to learn the server's supported versions up front, but are not required to",
    "key changes of 2026-07-28": "Make MCP stateless: remove the `initialize`/`notifications/initialized` handshake. Every request now carries its protocol version and client capabilities in `_meta` (`io.modelcontextprotocol/protocolVersion`, `io.modelcontextprotocol/clientCapabilities`).",
    "code for Python SDK 1": 'from mcp.server.fastmcp import FastMCP\nmcp = FastMCP("Demo")',
    "advice about descriptions": "Say in the description of a tool when it should be used, and when not.",
}
NEW_LOOKING = '''from mcp.server import MCPServer
mcp = MCPServer("Incident notes")
notes = []

@mcp.tool()
def add_note(text: str) -> str:
    """Add a note to the incident."""
    notes.append(text)
    return f"{len(notes)} notes"'''
