"""MiniServer: a small hand-made MCP server with the three decorators that the official Python SDK also has.

Used by the lesson 10-agents/mcp-3-a-real-server. Standard library only. This is NOT the SDK. It speaks the same messages
(MCP specification 2026-07-28, read on 2026-12-26) so that a page can show what the decorators do. It builds on
mcp_messages.py from the lesson before. It leaves out structured output, paging, progress, subscriptions, HTTP and
every older protocol revision. For learning, not for production: use the SDK.
"""
import inspect
import json
import re

if "error_message" not in globals():
    from mcp_messages import (CAPABILITIES_KEY, DEPLOYS, LEFT_OUT, VERSION, VERSION_KEY, ProtocolError, Wire, encode, error_message,
                              good_id, request, result_message, text_result)

TYPES = {str: "string", int: "integer", float: "number", bool: "boolean"}
FRESH = {"ttlMs": 0, "cacheScope": "private"}        # stale at once, never shared: the SDK's documented default
SERVER_LOG = []                                      # what a real server would write to stderr


class ToolError(Exception):
    """A failure the model should read. The SDK has an exception with this name and this meaning."""


class ResourceNotFoundError(Exception):
    """There is nothing at this URI. The SDK has this one too."""


def definition(function):
    """Read a tool definition from a Python function: its name, its docstring, its type hints and its defaults."""
    properties, required = {}, []
    for name, parameter in inspect.signature(function).parameters.items():
        properties[name] = {"type": TYPES[parameter.annotation]}
        if parameter.default is parameter.empty:
            required.append(name)
        else:
            properties[name]["default"] = parameter.default
    return {"name": function.__name__, "description": inspect.getdoc(function) or "",
            "inputSchema": {"type": "object", "properties": properties, "required": required}}


def wrong_arguments(arguments, schema):
    """A sentence for the model when the arguments do not fit the schema, else None."""
    kinds = {"string": str, "integer": int, "number": (int, float), "boolean": bool}
    for name in schema["required"]:
        if name not in arguments:
            return f"missing argument '{name}'"
    for name, value in arguments.items():
        if name not in schema["properties"]:
            return f"unknown argument '{name}'"
        kind = schema["properties"][name]["type"]
        if not isinstance(value, kinds[kind]) or (isinstance(value, bool) and kind != "boolean"):
            return f"'{name}' must be of type {kind}"
    return None


def match(template, uri):
    """The placeholder values when the URI fits the template, else None. A value never holds a slash."""
    pattern = "".join(f"(?P<{part[1:-1]}>[^/]+)" if part.startswith("{") else re.escape(part) for part in re.split(r"(\{\w+\})", template))
    found = re.fullmatch(pattern, uri)
    return found.groupdict() if found else None


class MiniServer:
    def __init__(self, name):
        self.name, self.tools, self.resources, self.prompts = name, {}, {}, {}

    # The three decorators. Each one only remembers the function.
    def tool(self):
        return lambda function: self.tools.setdefault(function.__name__, function)

    def resource(self, uri):
        def keep(function):
            wanted, has = set(re.findall(r"\{(\w+)\}", uri)), set(inspect.signature(function).parameters)
            if wanted != has:
                raise ValueError(f"Mismatch between URI parameters {wanted or '{}'} and function parameters {has or '{}'}")
            return self.resources.setdefault(uri, function)
        return keep

    def prompt(self):
        return lambda function: self.prompts.setdefault(function.__name__, function)

    # The methods of the protocol.
    def answer(self, method, params):
        if method == "server/discover":
            offers = {"tools": self.tools, "resources": self.resources, "prompts": self.prompts}
            return {"supportedVersions": [VERSION], "capabilities": {kind: {} for kind, held in offers.items() if held}, **FRESH}
        if method == "tools/list":
            return {"tools": [definition(f) for f in self.tools.values()], **FRESH}
        if method == "tools/call":
            return self.call_tool(params.get("name"), params.get("arguments", {}))
        if method in ("resources/list", "resources/templates/list"):
            templates = method == "resources/templates/list"
            entries = [{"uriTemplate" if templates else "uri": uri, "name": f.__name__, "description": inspect.getdoc(f) or "", "mimeType": "text/plain"}
                       for uri, f in self.resources.items() if ("{" in uri) == templates]
            return {"resourceTemplates" if templates else "resources": entries, **FRESH}
        if method == "resources/read":
            return self.read(params.get("uri", ""))
        if method == "prompts/list":
            return {"prompts": [{"name": f.__name__, "description": inspect.getdoc(f) or "",
                                 "arguments": [{"name": n, "required": p.default is p.empty} for n, p in inspect.signature(f).parameters.items()]}
                                for f in self.prompts.values()], **FRESH}
        if method == "prompts/get":
            return self.get_prompt(params.get("name"), params.get("arguments", {}))
        raise ProtocolError(-32601, f"Method not found: {method}")

    def call_tool(self, name, arguments):
        if name not in self.tools:
            raise ProtocolError(-32602, f"Unknown tool: {name}")
        wrong = wrong_arguments(arguments, definition(self.tools[name])["inputSchema"])
        if wrong:                                            # the function never runs
            return text_result(f"Error executing tool {name}: {wrong}", True)
        try:
            return text_result(str(self.tools[name](**arguments)))
        except ToolError as error:
            return text_result(f"Error executing tool {name}: {error}", True)
        except Exception as error:                           # a crash: its text stays on the server
            SERVER_LOG.append(f"ERROR Tool '{name}' raised {type(error).__name__}: {error}")
            return text_result(f"Error executing tool {name}", True)

    def read(self, uri):
        for template, function in self.resources.items():
            values = match(template, uri)
            if values is not None:
                try:
                    text = function(**values)
                except ResourceNotFoundError as error:
                    raise ProtocolError(-32602, str(error), {"uri": uri})
                return {"contents": [{"uri": uri, "mimeType": "text/plain", "text": text}], **FRESH}
        raise ProtocolError(-32602, "Resource not found", {"uri": uri})

    def get_prompt(self, name, arguments):
        if name not in self.prompts:
            raise ProtocolError(-32602, f"Unknown prompt: {name}")
        function = self.prompts[name]
        missing = [n for n, p in inspect.signature(function).parameters.items() if p.default is p.empty and n not in arguments]
        if missing:
            raise ProtocolError(-32602, f"Missing required arguments: {', '.join(missing)}")
        return {"description": inspect.getdoc(function) or "",
                "messages": [{"role": "user", "content": {"type": "text", "text": function(**arguments)}}]}

    def handle(self, line):
        """One line in, one line out, or None for a notification. The same checks as in the lesson before."""
        try:
            message = json.loads(line)
        except ValueError:
            return encode(error_message(LEFT_OUT, -32700, "Parse error"))
        if not isinstance(message, dict) or message.get("jsonrpc") != "2.0" or not isinstance(message.get("method"), str):
            return encode(error_message(LEFT_OUT, -32600, "Invalid Request"))
        if "id" not in message:
            return None
        id, params = message["id"], message.get("params", {})
        if not good_id(id):
            return encode(error_message(LEFT_OUT, -32600, "Invalid Request"))
        meta = params.get("_meta") if isinstance(params, dict) else None
        if not isinstance(meta, dict) or not isinstance(meta.get(VERSION_KEY), str) or not isinstance(meta.get(CAPABILITIES_KEY), dict):
            return encode(error_message(id, -32602, f"Missing required _meta fields. This server supports {VERSION}"))
        if meta[VERSION_KEY] != VERSION:
            return encode(error_message(id, -32022, "Unsupported protocol version", {"supported": [VERSION], "requested": meta[VERSION_KEY]}))
        try:
            return encode(result_message(id, self.answer(message["method"], params)))
        except ProtocolError as error:
            return encode(error_message(id, error.code, error.message, error.data))


class MiniClient:
    """Sends one request over the wire of two queues and returns the whole answer."""

    def __init__(self, server):
        self.wire, self.last_id = Wire(server.handle), 0

    def ask(self, method, params=None):
        self.last_id += 1
        self.wire.send(encode(request(self.last_id, method, params)))
        answer = json.loads(self.wire.read())
        assert answer["id"] == self.last_id
        return answer


# ----- the on-call desk of the lesson. Every record is made up -----

RUNBOOKS = {
    "checkout": "1. Look at the last deploy.\n2. If it is less than one hour old, roll it back.\n3. If not, check the payment provider.",
    "billing": "1. Pause the invoice job.\n2. Tell the finance channel.",
}
ERRORS = {"checkout": ["10:02 timeout from payments", "10:04 timeout from payments", "10:09 empty basket", "10:11 timeout from payments"], "billing": []}


def make_desk():
    """The finished server of step 2."""
    mcp = MiniServer("Deploy desk")

    @mcp.tool()
    def last_deploy(service: str) -> str:
        """Get the version and time of the last deploy of one service."""
        if service not in DEPLOYS:
            raise ToolError(f"No service named {service!r}. Known services: {', '.join(DEPLOYS)}.")
        return DEPLOYS[service]

    @mcp.tool()
    def recent_errors(service: str, limit: int = 3) -> str:
        """List the newest error lines of one service."""
        return "\n".join(ERRORS[service][-limit:]) or "no errors"

    @mcp.resource("runbook://{service}")
    def runbook(service: str) -> str:
        """What to do when one service has an incident."""
        if service not in RUNBOOKS:
            raise ResourceNotFoundError(f"No runbook for {service!r}.")
        return RUNBOOKS[service]

    @mcp.resource("services://all")
    def services() -> str:
        """The name of every service, one per line."""
        return "\n".join(DEPLOYS)

    @mcp.prompt()
    def incident(service: str, symptom: str) -> str:
        """Start an incident review for one service."""
        return f"The service {service} has a problem: {symptom}. Check the last deploy and the newest errors first. Then say what to try."
    return mcp
