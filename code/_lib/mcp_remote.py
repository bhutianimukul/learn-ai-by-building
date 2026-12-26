"""A toy MCP server behind HTTP: the headers, the sign-in and the copies. No socket is opened.

Used by the lesson 10-agents/mcp-5-remote. Standard library only. An HTTP request is a dictionary with method, headers and
body, and an answer is a dictionary with status, headers and body. Header names, status codes and error codes are from the
MCP specification, revision 2026-07-28 (transports/streamable-http and authorization), read on 2026-12-26. The tokens are
looked up in a table. A real server checks a signature or asks the authorization server. For learning, not for production.
"""
import base64
import hashlib
import hmac
import json
import re

if "make_server" not in globals():
    from mcp_messages import (ARGUMENTS, DEPLOYS, LAST_DEPLOY, LEFT_OUT, VERSION, VERSION_KEY, encode, error_message, last_deploy,
                              make_server, request, text_result, wrong_service)

URL = "https://desk.example/mcp"
METADATA_URL = "https://desk.example/.well-known/oauth-protected-resource/mcp"
LOGIN = "https://login.example"
NAMED = {"tools/call": "name", "prompts/get": "name", "resources/read": "uri"}      # methods that also need Mcp-Name

# ----- the desk: one tool that reads and one that acts. Every record is made up -----

RESTARTED = []


def restart_service(params, meta):
    wrong = wrong_service(params.get("arguments", {}))
    if wrong:
        return text_result(wrong, True)
    RESTARTED.append(params["arguments"]["service"])
    return text_result(f"{params['arguments']['service']} restarted")


RESTART = {"name": "restart_service", "description": "Restart one service.", "inputSchema": ARGUMENTS}
desk = make_server(tools=((LAST_DEPLOY, last_deploy), (RESTART, restart_service)))

# ----- step 1: from a message to a POST -----


def post(message, token=None):
    """The HTTP request for one message. The headers repeat three facts of the body."""
    params = message["params"]
    headers = {"Content-Type": "application/json", "Accept": "application/json, text/event-stream",
               "MCP-Protocol-Version": params["_meta"][VERSION_KEY], "Mcp-Method": message["method"]}
    if message["method"] in NAMED:
        headers["Mcp-Name"] = params[NAMED[message["method"]]]
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return {"method": "POST", "headers": headers, "body": json.dumps(message)}


# ----- step 2: the server compares headers and body -----


def low(headers):
    """Header names do not care about upper and lower case."""
    return {name.lower(): value for name, value in headers.items()}


def mismatch(headers, message):
    """A sentence when a header is missing or differs from the body, else None. headers has lower-case names."""
    params = message["params"]
    wanted = {"mcp-protocol-version": params["_meta"][VERSION_KEY], "mcp-method": message["method"]}
    if message["method"] in NAMED:
        wanted["mcp-name"] = params.get(NAMED[message["method"]])
    for name, value in wanted.items():
        if headers.get(name) != value:
            return f"Header mismatch: {name} is {headers.get(name)!r} and the body says {value!r}"
    return None


# ----- the tokens and the front door -----

NOW = 1000
TOKENS = {"ana": {"aud": URL, "scope": "deploys:read", "exp": 2000},
          "boss": {"aud": URL, "scope": "deploys:read deploys:restart", "exp": 2000},
          "old": {"aud": URL, "scope": "deploys:read", "exp": 900},
          "mail": {"aud": "https://mail.example/mcp", "scope": "deploys:read", "exp": 2000}}
NEEDS = {"restart_service": "deploys:restart"}           # every other request needs deploys:read
ORIGINS = {"https://app.example"}                         # web pages that may call this server


def answer(status, body=None, **headers):
    return {"status": status, "headers": {name.replace("_", "-"): value for name, value in headers.items()}, "body": body}


def challenge(status, error, scope):
    """401 or 403, with the pointer that a client follows to sign in."""
    first = f'error="{error}", ' if error else ""
    return answer(status, WWW_Authenticate=f'Bearer {first}scope="{scope}", resource_metadata="{METADATA_URL}"')


def front_door(http, compare=mismatch):
    """Every check in order, then the desk. compare=None leaves out the comparison of step 2."""
    headers = low(http["headers"])
    if "origin" in headers and headers["origin"] not in ORIGINS:
        return answer(403, "Origin not allowed")
    if http["method"] != "POST":
        return answer(405, "Only POST")
    sent = headers.get("authorization", "")
    token = TOKENS.get(sent.removeprefix("Bearer "))
    if not sent:
        return challenge(401, None, "deploys:read")
    if token is None or token["aud"] != URL or token["exp"] <= NOW:
        return challenge(401, "invalid_token", "deploys:read")
    try:
        message = json.loads(http["body"])
        params = message["params"]
        params["_meta"][VERSION_KEY], message["method"], message["id"]
    except (ValueError, KeyError, TypeError):
        return answer(400, error_message(LEFT_OUT, -32600, "Invalid Request"))
    wrong = compare(headers, message) if compare else None
    if wrong:
        return answer(400, error_message(message["id"], -32020, wrong))
    needed = NEEDS.get(params.get("name"), "deploys:read") if message["method"] == "tools/call" else "deploys:read"
    if needed not in token["scope"].split():
        return challenge(403, "insufficient_scope", needed)
    body = json.loads(desk(encode(message)))
    code = body.get("error", {}).get("code")
    return answer({-32601: 404, -32020: 400, -32021: 400, -32022: 400}.get(code, 200), body, Content_Type="application/json")


# ----- step 3: a client that was refused finds its way in -----


class Web:
    """The two other addresses a client visits. A person, a browser and the one-time code are left out."""

    def __init__(self, resource=URL):
        self.pages = {METADATA_URL: {"resource": resource, "authorization_servers": [LOGIN], "scopes_supported": ["deploys:read"]}}
        self.visited = []

    def get(self, url):
        self.visited.append(url)
        return self.pages[url]

    def log_in(self, server, resource, scope):
        """What the authorization server gives after the person agreed: a token for ONE resource and these scopes."""
        self.visited.append(server)
        assert server == LOGIN, f"{server} is not an authorization server"
        name = f"new-{len(TOKENS)}"
        TOKENS[name] = {"aud": resource, "scope": scope, "exp": NOW + 600}
        return name


def field(header, name):
    """The quoted value of one field in a WWW-Authenticate header, or None."""
    found = re.search(rf'\b{name}="([^"]*)"', header)
    return found[1] if found else None


def sign_in(refusal, url, web):
    """Follow the pointers of a 401 and return a token."""
    header = refusal["headers"]["WWW-Authenticate"]
    metadata = web.get(field(header, "resource_metadata"))
    if metadata["resource"] != url:
        raise ValueError(f"this page describes {metadata['resource']}, not {url}")
    return web.log_in(metadata["authorization_servers"][0], url, field(header, "scope"))


# ----- experiment 2: several copies, and a question to the user between two requests -----


class Copy:
    """One running copy of the server. It asks before it restarts, and signs what it has to remember."""

    def __init__(self, key):
        self.key = key

    def seal(self, service):
        return service + "." + hmac.new(self.key, service.encode(), hashlib.sha256).hexdigest()

    def ask(self, service):
        return self.seal(service)                        # requestState: the client keeps it and sends it back

    def finish(self, service, state):
        return hmac.compare_digest(state, self.seal(service))


# ----- go deeper: names that do not fit into a header, and the two shapes of an answer -----


def header_value(text):
    """Plain when it is safe in a header, else =?base64?…?="""
    safe = all(0x20 <= ord(c) <= 0x7E or c == "\t" for c in text) and text == text.strip()
    if safe and not (text.startswith("=?base64?") and text.endswith("?=")):
        return text
    return f"=?base64?{base64.b64encode(text.encode()).decode()}?="


def read_answer(content_type, text, id):
    """The response with this id, from plain JSON or from an event stream. Returns (response, notifications)."""
    if content_type.split(";")[0].strip() == "application/json":
        return json.loads(text), []
    notes = []
    for block in text.replace("\r\n", "\n").split("\n\n"):
        data = "\n".join(line[5:].removeprefix(" ") for line in block.split("\n") if line.startswith("data:"))
        if not data:
            continue                                     # a comment line such as ":" keeps the connection open
        message = json.loads(data)
        if message.get("id") == id:
            return message, notes
        notes.append(message)
    raise ConnectionError("the stream ended without the response")


STREAM = """: keep-alive

data: {"jsonrpc": "2.0", "method": "notifications/progress", "params": {"progressToken": "a", "progress": 1, "total": 2}}

data: {"jsonrpc": "2.0", "method": "notifications/progress", "params": {"progressToken": "a", "progress": 2, "total": 2}}

data: {"jsonrpc": "2.0", "id": 7, "result": {"resultType": "complete", "content": [{"type": "text", "text": "v412"}], "isError": false}}

"""
