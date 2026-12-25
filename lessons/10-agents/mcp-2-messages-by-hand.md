---
id: 10-agents/mcp-2-messages-by-hand
title: MCP 2: the messages by hand
build: A tiny MCP server and client in plain Python that exchange real JSON-RPC, one message per line. The server checks every request on its own, answers three methods, and keeps a failed tool apart from a broken message.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["tool-calling-basics", "json-schema", "stateless-api"]
widget: mcp-2-messages-by-hand
sources:
  - MCP specification 2026-07-28, base protocol | https://modelcontextprotocol.io/specification/2026-07-28/basic | 2026-07-28
  - MCP specification 2026-07-28, versioning and compatibility | https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning | 2026-07-28
  - MCP specification 2026-07-28, stdio | https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/stdio | 2026-07-28
  - MCP specification 2026-07-28, Streamable HTTP | https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http | 2026-07-28
  - MCP specification 2026-07-28, discovery | https://modelcontextprotocol.io/specification/2026-07-28/server/discover | 2026-07-28
  - MCP specification 2026-07-28, tools | https://modelcontextprotocol.io/specification/2026-07-28/server/tools | 2026-07-28
  - MCP specification 2026-07-28, multi round-trip requests | https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr | 2026-07-28
  - MCP specification 2026-07-28, elicitation | https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation | 2026-07-28
  - MCP specification 2026-07-28, caching | https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/caching | 2026-07-28
  - MCP specification 2026-07-28, key changes | https://modelcontextprotocol.io/specification/2026-07-28/changelog | 2026-07-28
  - MCP JSON Schema, 2026-07-28 | https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/schema/2026-07-28/schema.json | opened 2026-12-26
  - JSON-RPC 2.0 specification | https://www.jsonrpc.org/specification | opened 2026-12-26
---

[MCP 1](#/l/10-agents/mcp-1-why) counted the pieces: one server per tool, one client per app. It passed shortened messages between them. Here you write the real ones. You build both sides in plain Python, without a library, so that later, when an SDK hides them, you can still read what is on the wire.

**Most tutorials you will find are older than these messages.** The specification changed in July 2026 and the opening handshake is gone. Every message here follows the revision of **2026-07-28**.

### What runs on this page

- **The server and the client are real code**, and they exchange real MCP messages. A web page cannot start a second process, so two queues of lines take the place of the server's input and output. The script at the end of the lesson uses two real processes.
- **Every message is checked against the specification.** The checklist in Play names each rule and quotes its sentence. We also checked this server's messages against the schema file that the specification publishes.
- **No model runs.** The tool answers from a made-up record. We did not test this server with the official SDK.

## Predict

A client starts a fresh MCP server. It wants to use one tool whose name and arguments it already knows.

<predict-q id="p-first" kind="number" answer="1">

How many messages must the client send, in total, to get the tool's result?

<div slot="reveal">

**1.** The very first message may be the tool call itself.

If you said 3, you know the older protocol. There, a client sent `initialize`, waited, sent `notifications/initialized`, and only then its request. The 2026-07-28 revision says: "There is no negotiation handshake. Every request carries its protocol version, and the server accepts or rejects each request independently."

</div>
</predict-q>

## Play

You are the client. The box holds a real request. Press **Send** and read what the server answers. Then break it:

1. Send **Call a tool** and read the checklist under each message.
2. Change `"checkout"` to a service that does not exist, and send. Then send **Unknown tool**. Both failed. What is different about the two answers?
3. Send **Old client**. That is how a client from 2025 says hello.

<mcp-wire id="wire"></mcp-wire>

The player follows the message you sent last, from the client to the server and back. It stops to ask you a question or two.

<flow-player flow="mcp-exchange" input-from="#wire" title="One message, there and back"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 260" role="img" aria-label="A request has four parts: jsonrpc 2.0, an id, a method, and params. Inside params sits _meta with the protocol version and the client's capabilities. The answer has the same id and either a result or an error.">
  <text x="14" y="28" font-size="19">request</text>
  <text x="28" y="56" font-size="17">id</text>
  <text x="28" y="80" font-size="17">method</text>
  <text x="28" y="104" font-size="17">params</text>
  <text x="48" y="128" font-size="17">_meta: version, abilities</text>
  <path class="ink hl" d="M46 135 Q140 142 246 134"/>
  <text x="14" y="176" font-size="19">answer</text>
  <text x="28" y="204" font-size="17">id, the same one</text>
  <text x="28" y="230" font-size="17">result   OR   error</text>
  <path class="ink" d="M20 44 L14 44 L14 108 L20 108 M20 192 L14 192 L14 234 L20 234"/>
</svg>
</figure>

MCP messages use [[JSON-RPC|json-rpc]] 2.0, a small format for calling a function in another program. There are three kinds:

| Kind | It has | Who answers |
|---|---|---|
| Request | `id`, `method`, `params` | The other side, once, with the same `id` |
| Response | the same `id`, and `result` or `error` | Nobody |
| Notification | `method`, and no `id` | Nobody |

JSON-RPC says nothing about AI. MCP adds the methods, such as `tools/list`, and the fields inside `params` and `result`.

The important field is `_meta`. Every request must carry two things there: the **protocol version** it speaks, and the **client's capabilities**, which means the optional things this client can do. Most of ours are empty: `{}`.

<catch-up id="stateless-api">

In this lesson: a model's API forgets you between calls, so you send the whole conversation again. An MCP server does the same thing with who you are and what you speak. You send it every time.

</catch-up>

Why repeat it? Because then a server needs no memory of you. The specification: "all the information needed to process a request is contained in the request itself". Any copy of the server can answer any request. A server that crashed can be started again, and the next message works. The price is size: in our tool call, 201 of 326 bytes are `_meta`.

<predict-q id="p-kind" kind="choice">

The tool runs and reports "no service named nope". Which kind of answer should the server send?

- An `error`, because something went wrong
- <span data-correct>A `result` that says `isError: true`</span>
- A notification

<div slot="reveal">

**A result.** The message was fine and the tool was reached. The tool's bad news belongs to the model, which can read it and try another name. An `error` means that the message itself could not be served: broken JSON, an unknown method, a tool that does not exist. That one is for the program.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 440 130" role="img" aria-label="error is for the program: the message was wrong. result with isError true is for the model: the tool tried and failed.">
  <text x="12" y="34" font-size="20">error</text>
  <text x="180" y="34" font-size="18">the message was wrong</text>
  <text x="180" y="56" font-size="16" class="soft">for the program</text>
  <text x="12" y="98" font-size="20">isError: true</text>
  <path class="ink hl" d="M10 106 Q70 112 134 105"/>
  <text x="180" y="98" font-size="18">the tool tried and failed</text>
  <text x="180" y="120" font-size="16" class="soft">for the model, which can try again</text>
</svg>
</figure>

## Code along

Four steps: write a request, check a request, answer it, and read the answer.

### Step 1: write a request

One message is one line. The transport here is [[stdio|stdio-transport]]: the client writes lines to the server's standard input and reads lines from its standard output. A line break ends a message, so there must be none inside.

<py-cell id="s1-request" title="Step 1 · one request, one line" uses="mcp_messages">
<script type="text/x-python" data-part="starter">
import json

def my_request(id, method, params):
    meta = {
        "io.modelcontextprotocol/protocolVersion": ____,             # the revision this lesson follows, as text
        "io.modelcontextprotocol/clientCapabilities": {},            # this client can do nothing extra
        "io.modelcontextprotocol/clientInfo": {"name": "my-client", "version": "1.0.0"},
    }
    return {"jsonrpc": "2.0", "id": id, "method": method, "params": {**params, "_meta": ____}}

def my_encode(message):
    return ____                                                      # JSON on one line, then "\n"

message = my_request(1, "tools/call", {"name": "last_deploy", "arguments": {"service": "checkout"}})
print(json.dumps(message, indent=2))                                 # for your eyes only
checklist(message)
print("the server says:", server(my_encode(message)).strip())
</script>
<script type="text/x-python" data-part="solution">
import json

def my_request(id, method, params):
    meta = {
        "io.modelcontextprotocol/protocolVersion": "2026-07-28",     # the revision this lesson follows, as text
        "io.modelcontextprotocol/clientCapabilities": {},            # this client can do nothing extra
        "io.modelcontextprotocol/clientInfo": {"name": "my-client", "version": "1.0.0"},
    }
    return {"jsonrpc": "2.0", "id": id, "method": method, "params": {**params, "_meta": meta}}

def my_encode(message):
    return json.dumps(message) + "\n"                                # JSON on one line, then "\n"

message = my_request(1, "tools/call", {"name": "last_deploy", "arguments": {"service": "checkout"}})
print(json.dumps(message, indent=2))                                 # for your eyes only
checklist(message)
print("the server says:", server(my_encode(message)).strip())
</script>
<script type="text/x-python" data-part="check">
_m = my_request(7, "tools/list", {})
_meta = _m["params"]["_meta"]
assert isinstance(_meta, dict), f"_meta should be the dictionary `meta` from above. Yours is {_meta!r}."
assert _meta.get("io.modelcontextprotocol/protocolVersion") == "2026-07-28", f"The version should be the text '2026-07-28'. Yours is {_meta.get('io.modelcontextprotocol/protocolVersion')!r}."
_line = my_encode(my_request(8, "tools/call", {"name": "last_deploy", "arguments": {"service": "two\nlines"}}))
assert isinstance(_line, str), f"A message travels as text. my_encode returned a {type(_line).__name__}. Use json.dumps(message)."
assert _line.endswith("\n"), "The line has no line break at its end, so the server would wait for the rest of the message. Add + \"\\n\"."
assert _line.count("\n") == 1, f"Your message holds {_line.count(chr(10))} line breaks. Exactly one is allowed, at the end. indent=2 adds more: leave it out."
_r = json.loads(server(my_encode(_m)))
assert "result" in _r and _r["id"] == 7, f"The server refused your request: {_r}"
</script>
<div data-hint>The version is a date written as text: <code>"2026-07-28"</code>. The second gap is the variable <code>meta</code>.</div>
<div data-hint><code>json.dumps(message) + "\n"</code>. A line break inside a string becomes the two characters <code>\n</code>, so it does no harm.</div>
</py-cell>

That is a complete MCP request, and it was the first thing this server ever heard from you.

### Step 2: check a request

A server may not trust that the client did step 1 well. It has two reasons to refuse at the door. A required `_meta` field is missing: error `-32602`. Or the version is one that this server does not speak: error `-32022`, together with a list of the versions it does speak.

<py-cell id="s2-door" title="Step 2 · the two checks at the door" uses="mcp_messages">
<script type="text/x-python" data-part="starter">
import json
SUPPORTED = ["2026-07-28"]

def check(message):
    """None when the request may pass. Otherwise (code, text, data)."""
    meta = message.get("params", {}).get("_meta", {})
    if ____:                                      # VERSION_KEY or CAPABILITIES_KEY is missing
        return -32602, "Missing required _meta fields", {"supported": SUPPORTED}
    if ____:                                      # we do not speak this version
        return -32022, "Unsupported protocol version", {"supported": SUPPORTED, "requested": meta[VERSION_KEY]}
    return None

print(VERSION_KEY, "|", CAPABILITIES_KEY)
print("good:         ", check(request(1, "tools/list")))
print("no _meta:     ", check({"jsonrpc": "2.0", "id": 2, "method": "tools/list"}))
print("other version:", check(request(3, "tools/list", version="1900-01-01")))
</script>
<script type="text/x-python" data-part="solution">
import json
SUPPORTED = ["2026-07-28"]

def check(message):
    """None when the request may pass. Otherwise (code, text, data)."""
    meta = message.get("params", {}).get("_meta", {})
    if VERSION_KEY not in meta or CAPABILITIES_KEY not in meta:      # one of the two is missing
        return -32602, "Missing required _meta fields", {"supported": SUPPORTED}
    if meta[VERSION_KEY] not in SUPPORTED:        # we do not speak this version
        return -32022, "Unsupported protocol version", {"supported": SUPPORTED, "requested": meta[VERSION_KEY]}
    return None

print(VERSION_KEY, "|", CAPABILITIES_KEY)
print("good:         ", check(request(1, "tools/list")))
print("no _meta:     ", check({"jsonrpc": "2.0", "id": 2, "method": "tools/list"}))
print("other version:", check(request(3, "tools/list", version="1900-01-01")))
</script>
<script type="text/x-python" data-part="check">
_ok = check(request(1, "tools/list"))
assert _ok is None, f"A correct request was refused: {_ok}. Its capabilities are an empty object, {{}}. Empty is allowed, missing is not. Test with `not in meta`, not with `not meta.get(...)`."
_none = check({"jsonrpc": "2.0", "id": 2, "method": "tools/list"})
assert _none and _none[0] == -32602, f"A request without _meta must be refused with -32602. Yours gave {_none}."
_half = request(4, "tools/list"); del _half["params"]["_meta"][CAPABILITIES_KEY]
assert check(_half) and check(_half)[0] == -32602, f"This request has a version and no capabilities. Both are required, so refuse it with -32602. Yours gave {check(_half)}. Join the two tests with `or`."
_half = request(5, "tools/list"); del _half["params"]["_meta"][VERSION_KEY]
try:
    _got = check(_half)
except KeyError:
    raise AssertionError("This request has capabilities and no version, and your function raised KeyError. The first test must look for both keys, joined with `or`.")
assert _got and _got[0] == -32602, f"This request has capabilities and no version. Refuse it with -32602. Yours gave {_got}."
_old = check(request(3, "tools/list", version="1900-01-01"))
assert _old and _old[0] == -32022, f"Version 1900-01-01 is not in SUPPORTED, so refuse it with -32022. Yours gave {_old}."
</script>
<div data-hint>A key is missing when <code>KEY not in meta</code>. There are two keys, and one missing key is enough: join the tests with <code>or</code>.</div>
<div data-hint>The version the client asks for is <code>meta[VERSION_KEY]</code>. Is it <code>not in SUPPORTED</code>?</div>
</py-cell>

Notice what the function does not use: anything from an earlier request. The specification says a server "**MUST NOT** rely on prior requests over the same connection". The list of versions in the error lets the client choose one and try again.

### Step 3: answer

Past the door, the method decides. `tools/list` returns definitions. `tools/call` runs a tool. Here you decide between the two kinds of failure.

The helper `error_message(id, code, text)` is given. It builds a response that holds an `error`. The made-up record, `DEPLOYS`, knows three services: `checkout`, `billing` and `search`.

<catch-up id="tool-calling-basics">

In this lesson: the client is the code that runs a model's tool request. It passes the request on as `tools/call`, and the server runs the function.

</catch-up>

<py-cell id="s3-answer" title="Step 3 · result or error" uses="mcp_messages">
<script type="text/x-python" data-part="starter">
import json

def my_result(id, fields):
    return {"jsonrpc": "2.0", "id": id, "result": {"resultType": ____, **fields}}    # the work is finished

def answer(message):
    id, method, params = message["id"], message["method"], message["params"]
    if method == "tools/list":
        return my_result(id, {"tools": [LAST_DEPLOY], "ttlMs": 300000, "cacheScope": "public"})
    if method == "tools/call":
        if params["name"] != "last_deploy":                       # no such tool: the message is wrong
            return error_message(id, -32602, f"Unknown tool: {params['name']}")
        service = params["arguments"].get("service")
        if service not in DEPLOYS:                                # the tool was reached, and it failed
            text = {"type": "text", "text": f"no service named {service}. Known services: {', '.join(DEPLOYS)}"}
            return ____
        return my_result(id, {"content": [{"type": "text", "text": DEPLOYS[service]}], "isError": False})
    return error_message(id, -32601, f"Method not found: {method}")

for params in ({"name": "last_deploy", "arguments": {"service": "checkout"}},
               {"name": "last_deploy", "arguments": {"service": "nope"}},
               {"name": "delete_all", "arguments": {}}):
    asked = request(1, "tools/call", params)
    print(json.dumps(answer(asked)))
    checklist(answer(asked), asked)
</script>
<script type="text/x-python" data-part="solution">
import json

def my_result(id, fields):
    return {"jsonrpc": "2.0", "id": id, "result": {"resultType": "complete", **fields}}    # the work is finished

def answer(message):
    id, method, params = message["id"], message["method"], message["params"]
    if method == "tools/list":
        return my_result(id, {"tools": [LAST_DEPLOY], "ttlMs": 300000, "cacheScope": "public"})
    if method == "tools/call":
        if params["name"] != "last_deploy":                       # no such tool: the message is wrong
            return error_message(id, -32602, f"Unknown tool: {params['name']}")
        service = params["arguments"].get("service")
        if service not in DEPLOYS:                                # the tool was reached, and it failed
            text = {"type": "text", "text": f"no service named {service}. Known services: {', '.join(DEPLOYS)}"}
            return my_result(id, {"content": [text], "isError": True})
        return my_result(id, {"content": [{"type": "text", "text": DEPLOYS[service]}], "isError": False})
    return error_message(id, -32601, f"Method not found: {method}")

for params in ({"name": "last_deploy", "arguments": {"service": "checkout"}},
               {"name": "last_deploy", "arguments": {"service": "nope"}},
               {"name": "delete_all", "arguments": {}}):
    asked = request(1, "tools/call", params)
    print(json.dumps(answer(asked)))
    checklist(answer(asked), asked)
</script>
<script type="text/x-python" data-part="check">
_a = answer(request(5, "tools/call", {"name": "last_deploy", "arguments": {"service": "search"}}))
assert _a["result"]["resultType"] == "complete", f"resultType should be 'complete': the work is done and this is the final content. Yours is {_a['result']['resultType']!r}."
_b = answer(request(6, "tools/call", {"name": "last_deploy", "arguments": {"service": "nope"}}))
assert isinstance(_b, dict) and "error" not in _b, f"You sent an error. The message was fine and the tool was reached, so this is a result with isError True. The model should read it and can try another name. Yours: {_b}"
assert "result" in _b, f"Return a whole response, made with my_result(id, ...). Yours is {_b!r}."
assert _b["result"].get("isError") is True, f"The tool failed, so isError must be True. Yours is {_b['result'].get('isError')!r}. Without it, the app would show the failure as an answer."
assert isinstance(_b["result"].get("content"), list), "content must be a list of blocks, here with one: [text]."
assert "checkout" in _b["result"]["content"][0]["text"], "Send the text that names the known services: it is what helps the model."
assert _b["id"] == 6, f"The answer must carry the request's id, 6. Yours carries {_b['id']!r}."
</script>
<div data-hint>The specification has two values for <code>resultType</code>. A finished one is <code>"complete"</code>.</div>
<div data-hint>The failed tool is still a result: <code>my_result(id, {"content": [text], "isError": True})</code>.</div>
</py-cell>

The checklist marks one rule as `BROKEN`: "_meta names the server". It is a SHOULD and not a MUST, so the answer is still valid. The supplied server adds it.

`ttlMs` and `cacheScope` in the list are new too. They tell the client how long it may keep the list, here five minutes, and that the list is the same for everybody.

### Step 4: read the answer

The client sends a line and reads a line. Then it must ask two questions. Is this the answer to *my* request? And is it a result or an error?

<py-cell id="s4-client" title="Step 4 · the client" uses="mcp_messages">
<script type="text/x-python" data-part="starter">
import json

def ask(wire, id, method, params=None):
    wire.send(encode(request(id, method, params)))
    reply = json.loads(wire.read())
    if ____:                                             # this answers some other request
        raise ValueError(f"asked with id {id}, got an answer for {reply.get('id')}")
    if ____:                                             # the message could not be served
        raise ProtocolError(reply["error"]["code"], reply["error"]["message"])
    return reply["result"]

wire = Wire(server)                                      # the supplied server, behind two queues
about = ask(wire, 1, "server/discover")
print("it speaks:", about["supportedVersions"], "  it offers:", list(about["capabilities"]))
tools = ask(wire, 2, "tools/list")["tools"]
print("its tools:", [t["name"] for t in tools])
for id, service in ((3, "checkout"), (4, "nope")):
    result = ask(wire, id, "tools/call", {"name": tools[0]["name"], "arguments": {"service": service}})
    print("isError:", result["isError"], "|", result["content"][0]["text"])
try:
    ask(wire, 5, "tools/call", {"name": "delete_all", "arguments": {}})
except ProtocolError as e:
    print("protocol error:", e)
</script>
<script type="text/x-python" data-part="solution">
import json

def ask(wire, id, method, params=None):
    wire.send(encode(request(id, method, params)))
    reply = json.loads(wire.read())
    if reply.get("id") != id:                            # this answers some other request
        raise ValueError(f"asked with id {id}, got an answer for {reply.get('id')}")
    if "error" in reply:                                 # the message could not be served
        raise ProtocolError(reply["error"]["code"], reply["error"]["message"])
    return reply["result"]

wire = Wire(server)                                      # the supplied server, behind two queues
about = ask(wire, 1, "server/discover")
print("it speaks:", about["supportedVersions"], "  it offers:", list(about["capabilities"]))
tools = ask(wire, 2, "tools/list")["tools"]
print("its tools:", [t["name"] for t in tools])
for id, service in ((3, "checkout"), (4, "nope")):
    result = ask(wire, id, "tools/call", {"name": tools[0]["name"], "arguments": {"service": service}})
    print("isError:", result["isError"], "|", result["content"][0]["text"])
try:
    ask(wire, 5, "tools/call", {"name": "delete_all", "arguments": {}})
except ProtocolError as e:
    print("protocol error:", e)
</script>
<script type="text/x-python" data-part="check">
def _try(handle, id, method, params=None):
    try:
        return "returned", ask(Wire(handle), id, method, params)
    except Exception as e:
        return type(e).__name__, str(e)
_k, _v = _try(server, 11, "tools/list")
assert _k == "returned" and _v["tools"][0]["name"] == "last_deploy", f"A correct answer was not returned. ask() gave: {_k} {_v}"
_k, _v = _try(lambda line: encode({"jsonrpc": "2.0", "id": 99, "result": {"resultType": "complete"}}), 12, "tools/list")
assert _k == "ValueError", f"The client asked with id 12 and the answer carried id 99, and your client accepted it. Compare: reply.get('id') != id."
_k, _v = _try(server, 13, "no/such/method")
assert _k == "ProtocolError", f"An answer with an `error` should raise ProtocolError. Yours: {_k} {_v}. Test for the key: 'error' in reply."
_k, _v = _try(server, 14, "tools/call", {"name": "last_deploy", "arguments": {"service": "nope"}})
assert _k == "returned" and _v["isError"] is True, f"A failed tool is a result, and the model should read it. Do not raise for isError. Yours: {_k} {_v}"
</script>
<div data-hint>The first test compares <code>reply.get("id")</code> with <code>id</code>.</div>
<div data-hint>A response has either a <code>result</code> or an <code>error</code>. So: <code>"error" in reply</code>.</div>
</py-cell>

You have a client and a server that speak the current protocol. `server/discover` and `tools/list` were for the client's comfort. It could have gone straight to the call.

## Break it

<break-it id="b1">

**Experiment 1: a print in the server.** Somebody adds `print("looking up a deploy...")` to the server to see what it is doing. In Python, `print` writes to standard output.

<predict-q id="b1-p" kind="choice">

The client sends one request and reads one line. What happens?

- It works. The client skips lines that are not JSON
- The server sends an `error`
- <span data-correct>The client crashes while reading, although the tool gave the right answer</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · one print too many" uses="mcp_messages">
<script type="text/x-python" data-part="starter">
import json

def chatty_server(line):
    return "looking up a deploy...\n" + server(line)          # print() goes to stdout, the same stream

wire = Wire(chatty_server)
wire.send(encode(request(1, "tools/call", {"name": "last_deploy", "arguments": {"service": "checkout"}})))
line = wire.read()
print("the client reads:", repr(line))
try:
    json.loads(line)
except ValueError as e:
    print("the client fails:", type(e).__name__, "-", e)
print("still waiting in the queue:", json.loads(wire.read())["result"]["content"][0]["text"])
</script>
</py-cell>

<div slot="why">

**The client fails on a line that was never a message.** The right answer was one line behind it.

Standard output is the wire. The specification: "The server **MUST NOT** write anything to its `stdout` that is not a valid MCP message." Logs go to the other stream: "The server **MAY** write UTF-8 strings to `stderr` for any logging purposes". In Python: `print(..., file=sys.stderr)`.

It gets worse if a client skips the bad line without thinking. Then everything works, until the day a log line happens to be valid JSON. Remember that libraries print too.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a client from last year.** A client built for the 2025-11-25 revision connects to your server. It says hello the old way, with `initialize`.

<predict-q id="b2-p" kind="choice">

What does the old client get back?

- Silence. The server does not know the method
- A result, because servers must accept older clients
- <span data-correct>An error that names the version this server speaks</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · an old hello" uses="mcp_messages">
<script type="text/x-python" data-part="starter">
import json

hello = {"jsonrpc": "2.0", "id": 1, "method": "initialize",
         "params": {"protocolVersion": "2025-11-25", "capabilities": {}, "clientInfo": {"name": "old-client", "version": "1.0"}}}
print("answer:", server(encode(hello)).strip())

ready = {"jsonrpc": "2.0", "method": "notifications/initialized"}      # no id: a notification
print("answer to the notification:", server(encode(ready)))
</script>
</py-cell>

<div slot="why">

**Error `-32602`.** The old client put its version directly in `params`. This server looks in `_meta`, finds nothing, and refuses. The notification has no `id`, so it gets no answer at all, right or wrong.

An old client cannot repair this: it has no newer way to try. So the text of the error may be all that its user ever sees. That is why the specification says a server that speaks only modern versions "**SHOULD** name the protocol versions it supports in any error it returns to an `initialize` request". Ours does.

A server can choose to speak both. The specification calls that dual-era. [MCP 8](#/l/10-agents/mcp-8-old-against-new) moves an old server to the new protocol.

</div>
</break-it>

## In real models

What we expect to last:

- **Requests, answers, and an id that ties them.** You met the same idea in [Tool calling](#/l/8-building/tool-calling), one level up.
- **Two kinds of failure, for two readers.** The program reads protocol errors. The model reads failed tools. The specification says clients "**SHOULD** provide tool execution errors to language models to enable self-correction".
- **A message that explains itself needs no session.** Any copy of the server can take the next request.
- **The model sees none of this.** Your client turns the content of the result into the model vendor's tool result.

<right-now checked="2026-12-26">

**Is this tutorial old?** Everything in the left column was normal before 2026-07-28. Read on the specification's pages on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| You see this | Since 2026-07-28 |
|---|---|
| `initialize`, then `notifications/initialized` | Removed. The version and capabilities travel in `_meta` of every request |
| A session, or the header `Mcp-Session-Id` | Removed. State is named by an explicit value that the client passes as an argument |
| No way to ask what a server speaks before connecting | `server/discover`. Servers must implement it, and calling it is optional |
| The server sends a request to the client | Not allowed. It answers `resultType: "input_required"`, and the client sends the request again with the answers |
| Results without `resultType` | Required. A client treats a missing one, from an older server, as `"complete"` |
| `tools/list` results without cache fields | `ttlMs` and `cacheScope` are required there and on `server/discover` |
| `ping`, `logging/setLevel` | Removed |
| Roots, Sampling and Logging in a new design | Deprecated. They still work, and new code should not add them |

**Old and new do not mix by themselves.** The specification's table says a client that speaks only the new way fails with a server that speaks only the old way, and the reverse. It works when at least one of the two is dual-era.

Sources: [key changes](https://modelcontextprotocol.io/specification/2026-07-28/changelog) · [versioning and compatibility](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning) · [base protocol](https://modelcontextprotocol.io/specification/2026-07-28/basic) · [caching](https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/caching)

</right-now>

**What to do with this as an engineer**

1. Look at the date of any MCP tutorial, and then for `initialize`. If it opens with that, it describes the older protocol.
2. Do not ship this lesson's server. Use an SDK, which [MCP 3](#/l/10-agents/mcp-3-a-real-server) does. Use what you built here to read its logs.
3. When a server does not work, look at the lines first. Most questions are answered by one request and its reply.
4. In a stdio server, send every log to stderr, including those of your libraries.
5. Keep the two failures apart in your code and in your alerts. A rise in protocol errors is a bug in a client or a version problem. A rise in `isError` is about a tool or a model.

## Go deeper

### Where each rule is written

The specification uses MUST for what everybody has to do and SHOULD for strong advice. These are the rules your four cells follow. Unless a page is named, the sentence is on the base protocol page.

| In your code | The sentence |
|---|---|
| `"jsonrpc": "2.0"` | "All messages between MCP clients and servers **MUST** follow the JSON-RPC 2.0 specification." |
| The `id` | "Requests **MUST** include a string or integer ID." "Unlike base JSON-RPC, the ID **MUST NOT** be `null`." |
| A new `id` each time | It "**MUST NOT** match the ID of any other request the sender has issued and not yet received a response for" |
| `_meta` | "A request missing any required field is malformed; the server **MUST** reject it with JSON-RPC error code `-32602`" |
| `resultType` | "The `result` **MUST** include a `resultType` field" |
| One line | Messages "are delimited by newlines, and **MUST NOT** contain embedded newlines" (stdio page) |
| The version error | If the server does not implement the version, it "**MUST** respond with an `UnsupportedProtocolVersionError`" (versioning page) |
| `ttlMs`, `cacheScope` | "Servers MUST include caching hints on results with `resultType: "complete"`" for `tools/list` and `server/discover` (caching page) |

One difference from plain JSON-RPC is easy to miss. When a request's id cannot be read, JSON-RPC sends back `"id": null`. In MCP's schema an id is a string or an integer, and the error's `id` is optional. So our server leaves the field out.

### The error codes

| Code | Meaning | Our server sends it when |
|---|---|---|
| `-32700` | Parse error | The line is not JSON |
| `-32600` | Invalid request | It is JSON, and not a request: a list, or no `method` |
| `-32601` | Method not found | `resources/list`, because this server has none |
| `-32602` | Invalid params | `_meta` is incomplete, or the tool does not exist |
| `-32021` | The client lacks a needed capability | A tool must ask the user, and the client did not say it can |
| `-32022` | Unsupported protocol version | The version is not in its list |

The first four come from JSON-RPC. The last two are MCP's own, from a range that is reserved for the specification. There is a third, `-32020`, for HTTP headers that do not match the body. If you need a code of your own, choose one outside `-32768` to `-32000`.

A wrong argument is a debatable case. Is it an invalid parameter, `-32602`, or a failed tool? The tools page answers: "Input validation errors (e.g., date in wrong format, value out of range)" are tool execution errors. So a service name of `5` gives `isError: true` with a sentence the model can use. Try it in Play.

### A server that can be switched off

"No memory" sounds like a small property. This cell shows what it buys. The old-style server is our own sketch of the earlier idea: say hello first, then you are known. It is not a real 2025 server.

<py-cell id="d0-restart" title="Run · restart both servers between two requests" uses="mcp_messages">
<script type="text/x-python" data-part="starter">
import json

def start_old_style():
    known = {"client": False}                        # this lives in the process, and dies with it
    def handle(line):
        message = json.loads(line)
        if message["method"] == "initialize":
            known["client"] = True
            return encode(result_message(message["id"], {}))
        if not known["client"]:
            return encode(error_message(message["id"], -32600, "say hello first"))
        return encode(result_message(message["id"], {"content": [{"type": "text", "text": "v412, today 09:40"}]}))
    return handle

call = {"name": "last_deploy", "arguments": {"service": "checkout"}}
def show(label, line):
    reply = json.loads(line)
    print(label, reply["error"]["message"] if "error" in reply else reply["result"]["content"][0]["text"])

old = start_old_style()
old(encode({"jsonrpc": "2.0", "id": 1, "method": "initialize"}))
show("old style, first call:   ", old(encode(request(2, "tools/call", call))))
old = start_old_style()                              # the process crashed and was started again
show("old style, after restart:", old(encode(request(3, "tools/call", call))))

new = make_server()
show("stateless, first call:   ", new(encode(request(2, "tools/call", call))))
new = make_server()
show("stateless, after restart:", new(encode(request(3, "tools/call", call))))
</script>
</py-cell>

The same holds for ten copies behind a load balancer. With the old style, a client's second request must reach the copy that heard its hello. Without a session, any copy will do.

State does not disappear. It gets a name. The tools page gives the example of a shopping cart: a tool `create_basket` returns `{"basket_id": "bsk_a1b2c3"}`, and later calls pass that id as an ordinary argument. The model carries it. The page warns that such a handle "is a name, not a capability": check on every call that this caller may use that basket.

### Choosing a version

A client may speak several versions. It sends its favourite. If the server refuses with `-32022`, the error lists what the server speaks, and the client "**SHOULD** select a mutually supported version from the `supported` list and retry the request". Versions are dates written year first, so comparing them as text puts the newest last.

The version `2099-01-01` below is made up, to have one that this server does not know.

<py-cell id="d1-version" title="Exercise · retry with a version both speak" uses="mcp_messages">
<script type="text/x-python" data-part="starter">
import json

def ask_any_version(handle, method, params, speaks, first_id=1):
    """speaks: the versions this client knows. Returns (version used, result)."""
    version = ____                                                 # start with the newest one we know
    reply = json.loads(handle(encode(request(first_id, method, params, version=version))))
    if reply.get("error", {}).get("code") == -32022:
        shared = ____                                              # versions that both sides know
        if not shared:
            raise ValueError(f"no shared version: we speak {speaks}, it speaks {reply['error']['data']['supported']}")
        version = max(shared)
        reply = json.loads(handle(encode(request(____, method, params, version=version))))      # a new request
    if "error" in reply:
        raise ProtocolError(reply["error"]["code"], reply["error"]["message"])
    return version, reply["result"]

print(ask_any_version(server, "tools/list", {}, ["2026-07-28", "2099-01-01"])[0])
print(ask_any_version(make_server(supported=("2026-07-28", "2099-01-01")), "tools/list", {}, ["2026-07-28", "2099-01-01"])[0])
try:
    ask_any_version(server, "tools/list", {}, ["2099-01-01"])
except ValueError as e:
    print("gave up:", e)
</script>
<script type="text/x-python" data-part="solution">
import json

def ask_any_version(handle, method, params, speaks, first_id=1):
    """speaks: the versions this client knows. Returns (version used, result)."""
    version = max(speaks)                                          # start with the newest one we know
    reply = json.loads(handle(encode(request(first_id, method, params, version=version))))
    if reply.get("error", {}).get("code") == -32022:
        shared = [v for v in reply["error"]["data"]["supported"] if v in speaks]      # versions that both sides know
        if not shared:
            raise ValueError(f"no shared version: we speak {speaks}, it speaks {reply['error']['data']['supported']}")
        version = max(shared)
        reply = json.loads(handle(encode(request(first_id + 1, method, params, version=version))))      # a new request
    if "error" in reply:
        raise ProtocolError(reply["error"]["code"], reply["error"]["message"])
    return version, reply["result"]

print(ask_any_version(server, "tools/list", {}, ["2026-07-28", "2099-01-01"])[0])
print(ask_any_version(make_server(supported=("2026-07-28", "2099-01-01")), "tools/list", {}, ["2026-07-28", "2099-01-01"])[0])
try:
    ask_any_version(server, "tools/list", {}, ["2099-01-01"])
except ValueError as e:
    print("gave up:", e)
</script>
<script type="text/x-python" data-part="check">
_seen = []
def _spy(supported):
    _h = make_server(supported=supported)
    def handle(line):
        _m = json.loads(line)
        _seen.append((_m["id"], _m["params"]["_meta"][VERSION_KEY]))
        assert len(_seen) < 5, "Your client keeps asking. One retry is enough."
        return _h(line)
    return handle
_v, _r = ask_any_version(_spy(("2025-01-01", "2026-07-28")), "tools/list", {}, ["2099-01-01", "2026-07-28"])
assert _seen[0][1] == "2099-01-01", f"The first try should use the newest version the client knows, 2099-01-01. Yours used {_seen[0][1]}. Take max(speaks), not the last or the first in the list."
assert _v == "2026-07-28", f"Both sides speak 2026-07-28 and nothing newer. Yours chose {_v}."
assert _seen[1][0] != _seen[0][0], f"Both requests carry the id {_seen[0][0]}. A retry is a new request, so give it a new id: first_id + 1."
_seen.clear()
try:
    ask_any_version(_spy(("2025-01-01",)), "tools/list", {}, ["2099-01-01", "2026-07-28"])
    raise AssertionError("There is no shared version here, so the function should raise ValueError.")
except ValueError as _e:
    assert "no shared version" in str(_e)
except ProtocolError:
    raise AssertionError("The client tried a version that is not shared. `shared` must hold only versions that are in both lists.")
_seen.clear()
assert ask_any_version(_spy(("2026-07-28",)), "tools/list", {}, ["2026-07-28"])[0] == "2026-07-28" and len(_seen) == 1, "When the first version is accepted, do not ask twice."
</script>
<div data-hint>The dates sort correctly as text, so the newest is <code>max(speaks)</code>.</div>
<div data-hint>The server's list is <code>reply["error"]["data"]["supported"]</code>. Keep each version <code>v</code> that is also <code>in speaks</code>.</div>
<div data-hint>The retry is a new request. Use <code>first_id + 1</code>.</div>
</py-cell>

A client that must also reach old servers starts with a probe: `server/discover`. A modern server answers it, with a result or with a modern error such as `-32022`. Any other error, or silence, means an old server, and the client falls back to `initialize`. The stdio page warns that this fallback "**MUST NOT** be keyed to one specific error code", because old servers answer unknown requests in many ways.

### When the server needs an answer from the user

Some tools cannot finish alone. `restart_service` must ask a person first. In the older protocol, the server sent the client a request in the middle of the call. That needs an open connection and a server that waits. Now the call simply ends with a question, and the client asks again with the answer. The specification calls it a **multi round-trip request**.

1. The client calls the tool. In `_meta` it says it can show a question: `"elicitation": {"form": {}}`. Elicitation is the protocol's word for asking the user.
2. The server answers with `resultType: "input_required"`. The questions are in `inputRequests`, each under a name and each shaped as a request. Ours has the method `elicitation/create`: the server no longer sends it on its own, it travels inside the answer. `requestState` is a note from the server to itself.
3. The client asks its user. Then it sends the same call again under a **new id**, with `inputResponses` and the unchanged `requestState`.

<py-cell id="d2-ask" title="Exercise · a call that comes back with a question" uses="mcp_messages">
<script type="text/x-python" data-part="starter">
import json

CAN_ASK = {"elicitation": {"form": {}}}

def call_tool(handle, params, ask_user, max_rounds=3):
    """ask_user(question text) -> True or False. Returns the final result."""
    extra = {}
    for id in range(1, max_rounds + 1):                            # a new id for every round
        reply = json.loads(handle(encode(request(id, "tools/call", {**params, **extra}, capabilities=CAN_ASK))))
        if "error" in reply:
            raise ProtocolError(reply["error"]["code"], reply["error"]["message"])
        result = reply["result"]
        if ____:                                                   # finished: no question left
            return result
        answers = {}
        for name, question in result["inputRequests"].items():
            yes = ask_user(question["params"]["message"])
            answers[name] = {"action": "accept", "content": {"yes": yes}}
        extra = {"inputResponses": ____, "requestState": ____}     # goes with the same params in the next round
    raise RuntimeError("the server kept asking")

for says in (True, False):
    done = call_tool(asking_server, {"name": "restart_service", "arguments": {"service": "search"}}, lambda text: print("USER SEES:", text) or says)
    print("  isError:", done["isError"], "|", done["content"][0]["text"])
print("really restarted:", RESTARTED)
</script>
<script type="text/x-python" data-part="solution">
import json

CAN_ASK = {"elicitation": {"form": {}}}

def call_tool(handle, params, ask_user, max_rounds=3):
    """ask_user(question text) -> True or False. Returns the final result."""
    extra = {}
    for id in range(1, max_rounds + 1):                            # a new id for every round
        reply = json.loads(handle(encode(request(id, "tools/call", {**params, **extra}, capabilities=CAN_ASK))))
        if "error" in reply:
            raise ProtocolError(reply["error"]["code"], reply["error"]["message"])
        result = reply["result"]
        if result["resultType"] == "complete":                     # finished: no question left
            return result
        answers = {}
        for name, question in result["inputRequests"].items():
            yes = ask_user(question["params"]["message"])
            answers[name] = {"action": "accept", "content": {"yes": yes}}
        extra = {"inputResponses": answers, "requestState": result["requestState"]}     # goes with the same params in the next round
    raise RuntimeError("the server kept asking")

for says in (True, False):
    done = call_tool(asking_server, {"name": "restart_service", "arguments": {"service": "search"}}, lambda text: print("USER SEES:", text) or says)
    print("  isError:", done["isError"], "|", done["content"][0]["text"])
print("really restarted:", RESTARTED)
</script>
<script type="text/x-python" data-part="check">
_call = {"name": "restart_service", "arguments": {"service": "billing"}}
RESTARTED.clear()
_asked = []
def _yes(text):
    _asked.append(text)
    return True
try:
    _r = call_tool(asking_server, _call, _yes)
except ProtocolError as _e:
    raise AssertionError(f"The server refused the second round: {_e}. requestState must go back exactly as it came: result['requestState'].")
except RuntimeError:
    raise AssertionError("The server asked again and again. It did not find your answer. inputResponses should be the dictionary `answers`, under the same names as the questions, and requestState must go with it.")
assert _r.get("resultType") == "complete", f"You returned the question to the caller as if it were the answer: {_r}. Return only when resultType is 'complete'."
assert _asked == ["Restart billing now?"], f"The user should see one question. Yours saw {_asked}."
assert RESTARTED == ["billing"], f"The user agreed, so billing should be restarted once. Restarted: {RESTARTED}."
_r = call_tool(asking_server, _call, lambda text: False)
assert RESTARTED == ["billing"] and _r["isError"] is True, "The user said no, and the service was restarted all the same. Pass the user's answer on."
_r = call_tool(asking_server, {"name": "last_deploy", "arguments": {"service": "billing"}}, _yes)
assert _r["content"][0]["text"] == "v88, 3 days ago" and len(_asked) == 1, "A tool that has no question should return at once."
RESTARTED.clear()
</script>
<div data-hint>A finished result says so: <code>result["resultType"] == "complete"</code>.</div>
<div data-hint><code>answers</code> is ready. The server's note is <code>result["requestState"]</code>. Do not look inside it and do not change it.</div>
</py-cell>

Why the note? The server keeps nothing between the two rounds, so it sends itself a reminder through the client. That also means the client could forge it. The specification says servers "**MUST** treat `requestState` as an attacker-controlled input". Ours signs it with a key that only the server knows, and compares. If you send the approval for `search` with a call for `billing`, it refuses with `-32602`. The script shows that. A production server would also bind it to the user and give it a short life.

Two limits. A user can say no, or close the window: the real answers for `action` are `accept`, `decline` and `cancel`, and our client only ever accepts and sends the yes or no inside. And a server cannot assume that a person really looked. It only knows what the client sent.

### The same message over HTTP

A server on another machine uses the **Streamable HTTP** transport. The body is the message you wrote. Some of its fields are repeated as headers, so that a proxy can route or count without reading the body:

```http
POST /mcp HTTP/1.1
Content-Type: application/json
Accept: application/json, text/event-stream
MCP-Protocol-Version: 2026-07-28
Mcp-Method: tools/call
Mcp-Name: last_deploy

{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": { … }}
```

Every message is its own POST. The version header must match the version in `_meta`. If it does not, the server must refuse with status 400 and the error `HeaderMismatch`. Addresses, logins and streaming answers belong to [MCP 5](#/l/10-agents/mcp-5-remote).

### What this server leaves out

- **Resources and prompts**, the other two things a server can offer. [MCP 3](#/l/10-agents/mcp-3-a-real-server) adds them.
- **Pages.** A long `tools/list` comes with `nextCursor`, and the client sends it back as `cursor`. Our client would miss everything after the first page.
- **Cancelling and progress.** A client cancels on stdio with the notification `notifications/cancelled`. Our server does one thing at a time, so it would read that too late.
- **News.** A client that wants to hear about changes opens one long request, `subscriptions/listen`, and notifications arrive as its answer.
- **Many requests at once.** Answers may come back in another order than the questions. Our client reads one line and compares the id. A real one keeps a table from id to the waiting caller.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| `JSONDecodeError` in the client, with a sentence in it | Something in the server wrote to stdout | Run the server alone, send one line, and look at everything it prints |
| The client waits forever | The server did not flush its output, or the line has no line break | Flush after every message. Add a time limit on the client |
| `-32602` on every request | `_meta` is missing, or it sits beside `params` and not inside | Print the line you send. Compare it with step 1 |
| `-32602` or `-32601` on the first message only | An old client says `initialize`, or a new client meets an old server | Look for `initialize` in the log. Find out which side is old |
| `-32602` with empty capabilities | The server tests `if not capabilities`, and `{}` counts as false in Python | Test for the key, as in step 2 |
| The app shows "no service named…" as a normal answer | The client ignores `isError` | Send a call that must fail, and see what the model gets |
| The model never recovers from a wrong argument | The server sends a protocol error, and the client raises | Return `isError: true` with a sentence that helps |
| Works with one user, mixes up two | The server remembers something per process | Search for variables that change outside a request |

### In production

- **Log the lines at the client**, both directions, with the time and the server's label. Remove secrets first. Arguments can hold private data.
- **Set a time limit for every request.** The tools page lists it for clients: "Implement timeouts for tool calls".
- **Do not trust names in `_meta`.** `clientInfo` and `serverInfo` are "self-reported by the sender and are not verified". Use them for logs and never for permission.
- **Restart a stdio server that dies**, and send the lost requests again only when they are safe to repeat. The protocol lets you retry. It does not make `restart_service` harmless the second time.
- **Pin the version in a test.** Keep one recorded line per method and compare after every SDK update.

### Harder exercises

1. Add a tool `list_services` with no arguments to the server. Which `inputSchema` does the tools page recommend for a tool without parameters?
2. Give the server 25 tools and return 10 at a time, with `nextCursor`. Change `ask` so that `tools/list` collects every page. What does your server answer to a cursor it does not know?
3. Write `Wire` so that the server answers two requests in the wrong order. Build a client with a table from id to answer. When may it forget an entry?
4. Keep the tool list for `ttlMs` milliseconds and do not ask again until then. The caching page counts a result as fresh while `now < t_received + ttlMs`. Which clock do you use, and why does it matter if the computer's time is corrected?
5. Make the server dual-era for one method: it accepts `initialize`, and after that serves `tools/call` without `_meta`. What must it remember now, and for how long?
6. `review` checks the rules for one message at a time. Write down one rule from the table above that it cannot check that way, and how you would check it.

### Interview questions

**An MCP client connects to a server and wants to call a tool. What goes over the wire?**
One request: `jsonrpc`, an `id`, the method `tools/call`, and `params` with the tool's name, its arguments and `_meta`, which holds the protocol version and the client's capabilities. One response with the same id. Discovery and `tools/list` are useful before it and not required. Until 2025-11-25 there was an `initialize` handshake first.

**Why was the handshake removed, and what does it cost?**
With a handshake the server has to remember what was agreed, so later requests must reach the same process. Without it every request is complete, and any copy can answer. The cost is repetition: about 200 bytes per request in our example.

**When do you return `isError: true`, and when a JSON-RPC error?**
A JSON-RPC error means the message could not be served: malformed, unknown method, unknown tool, unsupported version. `isError` means the tool was reached and failed, bad argument values included. The first is for the program. The second is for the model, which may correct itself.

**A stdio server works in your terminal and fails in the app. Where do you look?**
At standard output. A banner, a log line or a library's warning on stdout breaks the stream of messages. In a terminal a person ignores it. Then check that every message is flushed and is one line.

**How does a tool ask the user something in a protocol without sessions?**
It ends the call with `input_required`, its questions, and an opaque state. The client asks the user and repeats the call with the answers under a new id. The state passes through the client, so the server signs it and checks it.

**How do you find out whether a server is old or new?**
On stdio, send `server/discover`. A result, or a known modern error such as `-32022`, means new. Anything else, or no answer in reasonable time, means old, and you fall back to `initialize` if you support it.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

What must every MCP request carry in `_meta` since 2026-07-28, and what did that replace?

<div slot="answer">

The protocol version and the client's capabilities, even when they are empty. The client's name should be there too. It replaced the `initialize` handshake and the session: the server needs no memory of earlier requests.

</div>
</recall-q>
<recall-q id="r2">

A tool does not exist. A tool exists and says "no such service". Which answer does each get, and who reads it?

<div slot="answer">

A tool that does not exist: a JSON-RPC `error` with code `-32602`, for the program. A tool that ran and failed: a `result` with `isError: true` and a helpful text, for the model.

</div>
</recall-q>
<recall-q id="r3">

A stdio server works until somebody adds a `print`. Why, and where should the log go?

<div slot="answer">

Standard output is the wire. Every line on it must be one MCP message, so the client fails to parse the log line. Logs go to standard error.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="mcp-spec-2026-07-28,mcp-changelog-2026-07-28,mcp-tools-2026-07-28,mcp-stdio-2026-07-28,json-rpc-2-spec"></res-list>
