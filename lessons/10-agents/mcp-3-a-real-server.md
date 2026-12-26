---
id: 10-agents/mcp-3-a-real-server
title: MCP 3: a real server with the SDK
build: A server with a tool, a resource and a prompt, in the style of the official Python SDK. You write the part that turns a function into a tool definition, register all three kinds, and decide which errors the model may read.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["json-schema", "tool-calling-basics", "python-classes-dunder"]
widget: mcp-3-a-real-server
sources:
  - MCP Python SDK, First steps (v2.4.1) | https://py.sdk.modelcontextprotocol.io/get-started/first-steps/ | opened 2026-12-26
  - MCP Python SDK, Tools | https://py.sdk.modelcontextprotocol.io/servers/tools/ | opened 2026-12-26
  - MCP Python SDK, Resources | https://py.sdk.modelcontextprotocol.io/servers/resources/ | opened 2026-12-26
  - MCP Python SDK, Prompts | https://py.sdk.modelcontextprotocol.io/servers/prompts/ | opened 2026-12-26
  - MCP Python SDK, Handling errors | https://py.sdk.modelcontextprotocol.io/servers/handling-errors/ | opened 2026-12-26
  - MCP Python SDK, Running your server | https://py.sdk.modelcontextprotocol.io/run/ | opened 2026-12-26
  - MCP Python SDK, Testing | https://py.sdk.modelcontextprotocol.io/get-started/testing/ | opened 2026-12-26
  - MCP Python SDK, release 2.4.1 | https://github.com/modelcontextprotocol/python-sdk/releases/tag/v2.4.1 | 2026-12-21
  - MCP specification 2026-07-28, resources | https://modelcontextprotocol.io/specification/2026-07-28/server/resources | 2026-07-28
  - MCP specification 2026-07-28, prompts | https://modelcontextprotocol.io/specification/2026-07-28/server/prompts | 2026-07-28
---

In [MCP 2](#/l/10-agents/mcp-2-messages-by-hand) you wrote every message yourself. Nobody should ship that. The official Python [[SDK|sdk]] writes the messages for you, and you write three kinds of plain function. In this lesson you learn what those functions are, what the SDK reads from them, and the two mistakes it cannot stop.

### What runs on this page

Two kinds of code appear here. Keep them apart.

- **SDK code: shown, not run.** Every block marked "SDK" is for the official package `mcp`, version 2.4.1. Most are copied from its documentation. We did not install the package, so we have not run them.
- **Our MiniServer: runs in the cells.** It is a small hand-made server in plain Python. It has decorators with the same names as the SDK's, and it answers with the messages of MCP 2. We checked its answers against the schema file of the specification. It is not the SDK, and where we know of a difference, the page says so.
- **No model runs.** You play the model, the app and the user. The deploys, errors and runbooks are made up.

## Predict

Your team's on-call assistant is a chat app. When somebody opens an incident for `checkout`, the app should always put the checkout runbook into the conversation, whether or not the model thinks of asking for it.

<predict-q id="p-kind" kind="choice">

A server can offer a tool, a resource or a prompt. Which one is the runbook?

- A tool: the model needs it
- <span data-correct>A resource: the app decides to load it</span>
- A prompt: it is text for the model

<div slot="reveal">

**A resource.** All three end as text that the model reads, so "the model needs it" does not separate them. The question is **who decides**. A tool runs because the model asked for it, and a model may forget to ask. A resource is loaded because the app chose to. A prompt is sent because the user picked it.

</div>
</predict-q>

## Play

The server is running, with two tools, two resources and one prompt. You choose who you are.

1. **Tool.** You are the model. Ask for the last deploy of `checkout`, then of `nope`. Who can act on the second answer?
2. **Tool.** Choose `recent_errors` for the service `search`. The function crashes. How much of the crash do you see in the answer?
3. **Resource**, then **Prompt.** Look at where the text goes.

<mcp-desk id="desk"></mcp-desk>

The player follows the request you sent last. It stops once to ask you something.

<flow-player flow="mcp-three-doors" input-from="#desk" title="One request, from the decision to the text"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 220" role="img" aria-label="Three kinds of thing a server offers, by who decides: the model decides on a tool, the app decides on a resource, the user decides on a prompt.">
  <text x="14" y="30" font-size="20">who decides?</text>
  <path class="ink hl" d="M12 38 Q70 44 128 37"/>
  <text x="14" y="82" font-size="18">the model</text>
  <path class="ink" d="M104 76 L142 76 M132 69 L144 76 L132 83"/>
  <text x="156" y="82" font-size="20">tool</text>
  <text x="14" y="132" font-size="18">the app</text>
  <path class="ink" d="M104 126 L142 126 M132 119 L144 126 L132 133"/>
  <text x="156" y="132" font-size="20">resource</text>
  <text x="14" y="182" font-size="18">the user</text>
  <path class="ink" d="M104 176 L142 176 M132 169 L144 176 L132 183"/>
  <text x="156" y="182" font-size="20">prompt</text>
  <text x="14" y="212" font-size="15" class="soft">the function looks the same in all three</text>
</svg>
</figure>

An [[MCP server|mcp-server]] offers three kinds of thing. Compare them with a web API you know.

| Kind | Who decides | What you write | Like |
|---|---|---|---|
| Tool | The model | A function that does something | `POST` |
| [[Resource|mcp-resource]] | The app | A function that returns the content of an address, such as `runbook://checkout` | `GET` |
| [[Prompt|mcp-prompt]] | The user | A function that returns a message | A saved query with a form |

The comparison with `GET` and `POST` is the SDK documentation's own. It stops at the prompt: HTTP has nothing like it.

This is a complete server, copied from the SDK's "First steps" page. Read it before you go on.

**SDK, from the documentation, not run here:**

```python
from mcp.server import MCPServer

mcp = MCPServer("Demo")


@mcp.tool()
def add(a: int, b: int) -> int:
    """Add two numbers."""
    return a + b


@mcp.resource("greeting://{name}")
def greeting(name: str) -> str:
    """Greet someone by name."""
    return f"Hello, {name}!"


@mcp.prompt()
def summarize(text: str) -> str:
    """Summarize a piece of text in one sentence."""
    return f"Summarize the following text in one sentence:\n\n{text}"
```

There is no JSON, no schema and no message. A line that starts with `@` is a [[decorator]]: it hands the function below it to the server, and the server remembers it. The rest is read from the function itself:

- its **name** becomes the tool's name
- its **docstring**, the text in triple quotes, becomes the description
- its **type hints**, such as `a: int`, become the schema

<catch-up id="json-schema">

In this lesson: `service: str` becomes `{"service": {"type": "string"}}`. An argument without a default value is required.

</catch-up>

<predict-q id="p-required" kind="number" answer="1" accept="1|one">

`def recent_errors(service: str, limit: int = 3) -> str:` becomes a tool. How many of its arguments are required?

<div slot="reveal">

**1.** Only `service`. `limit` has a default value, so a caller may leave it out and gets 3, as in any Python call.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="A Python function is the source of the tool definition: function name to tool name, docstring to description, type hints to schema. Renaming the function renames the tool for every client.">
  <text x="12" y="30" font-size="17">def last_deploy(service: str)</text>
  <text x="12" y="56" font-size="17">   """Get the version…"""</text>
  <path class="ink" d="M236 38 L286 38 M274 30 L288 38 L274 46"/>
  <text x="300" y="24" font-size="17">name</text>
  <text x="300" y="48" font-size="17">description</text>
  <text x="300" y="72" font-size="17">inputSchema</text>
  <path class="ink hl" d="M10 66 Q110 74 224 65"/>
  <text x="12" y="112" font-size="18">so this is not only code.</text>
  <text x="12" y="138" font-size="18">it is your public API, and it is prompt text.</text>
  <text x="12" y="162" font-size="15" class="soft">rename it, and every client sees a new tool</text>
</svg>
</figure>

## Code along

Three steps. Each cell has gaps marked `____`. Everything runs on our MiniServer.

Already loaded: `DEPLOYS` and `RUNBOOKS`, two small dictionaries with made-up records. `MiniClient(server).ask(method, params)` sends one real message and returns the answer.

### Step 1: from a function to a tool definition

This is the part of the SDK that looks like magic. Python can inspect a function: `inspect.signature` lists its parameters, with their type hints and default values. `TYPES` maps a Python type to its JSON Schema name: `str` to `string`, `int` to `integer`, `float` to `number` and `bool` to `boolean`.

<py-cell id="s1-define" title="Step 1 · read the function" uses="mcp_messages,mcp_kit">
<script type="text/x-python" data-part="starter">
import inspect, json

def definition(function):
    properties, required = {}, []
    for name, parameter in inspect.signature(function).parameters.items():
        properties[name] = {"type": ____}                    # look up parameter.annotation in TYPES
        if ____:                                             # no default value was given
            required.append(name)
        else:
            properties[name]["default"] = parameter.default
    return {"name": function.__name__,
            "description": ____,                             # inspect.getdoc reads a docstring
            "inputSchema": {"type": "object", "properties": properties, "required": required}}

# This function is from the SDK's documentation.
def search_books(query: str, limit: int = 10) -> str:
    """Search the catalog by title or author."""
    return f"Found 3 books matching {query!r} (showing up to {limit})."

print(json.dumps(definition(search_books), indent=2))
</script>
<script type="text/x-python" data-part="solution">
import inspect, json

def definition(function):
    properties, required = {}, []
    for name, parameter in inspect.signature(function).parameters.items():
        properties[name] = {"type": TYPES[parameter.annotation]}    # look up parameter.annotation in TYPES
        if parameter.default is parameter.empty:             # no default value was given
            required.append(name)
        else:
            properties[name]["default"] = parameter.default
    return {"name": function.__name__,
            "description": inspect.getdoc(function) or "",   # inspect.getdoc reads a docstring
            "inputSchema": {"type": "object", "properties": properties, "required": required}}

# This function is from the SDK's documentation.
def search_books(query: str, limit: int = 10) -> str:
    """Search the catalog by title or author."""
    return f"Found 3 books matching {query!r} (showing up to {limit})."

print(json.dumps(definition(search_books), indent=2))
</script>
<script type="text/x-python" data-part="check">
_documented = {"type": "object", "properties": {"query": {"type": "string"}, "limit": {"default": 10, "type": "integer"}}, "required": ["query"]}
_got = definition(search_books)
_types = {k: v.get("type") for k, v in _got["inputSchema"]["properties"].items()}
assert _types == {"query": "string", "limit": "integer"}, f"The types should be string and integer, from TYPES[parameter.annotation]. Yours are {_types}."
assert _got["inputSchema"]["required"] == ["query"], f"Only query has no default, so required should be ['query']. Yours is {_got['inputSchema']['required']}. The test is: parameter.default is parameter.empty."
assert _got["inputSchema"] == _documented, f"The schema should be equal to the one that the SDK's documentation prints for this function: {_documented}. Yours is {_got['inputSchema']}."
assert _got["description"] == "Search the catalog by title or author.", f"The description is the docstring: inspect.getdoc(function). Yours is {_got['description']!r}."
def _zero(count: int = 0, loud: bool = False) -> str:
    """Two defaults that count as false."""
assert definition(_zero)["inputSchema"]["required"] == [], "0 and False are default values too. Do not test `not parameter.default`. Test whether a default is there: parameter.default is parameter.empty."
</script>
<div data-hint><code>parameter.annotation</code> is the type itself, such as <code>str</code>. So the first gap is <code>TYPES[parameter.annotation]</code>.</div>
<div data-hint>Python marks "no default" with a special value: <code>parameter.default is parameter.empty</code>. An error about <code>not JSON serializable</code> means that this special value landed in the schema, so your test is wrong for some argument. The description is <code>inspect.getdoc(function)</code>.</div>
</py-cell>

Your schema is equal to the one that the SDK's documentation prints for the same function. The SDK's version does more: it uses the library Pydantic, so it also knows limits, lists and nested objects.

### Step 2: one server, three kinds

Register each function as the right kind. The functions are finished. Only the decorators are missing.

- The model may ask for the last deploy.
- The app may load a runbook, at an address of the form `runbook://` plus the service. The part that changes stands in braces, `{service}`, and has the same name as the function's parameter.
- The user may start an incident review. The text that the function returns becomes one message with the role `user`.

<py-cell id="s2-server" title="Step 2 · tool, resource, prompt" uses="mcp_messages,mcp_kit">
<script type="text/x-python" data-part="starter">
mcp = MiniServer("Deploy desk")                 # ours. With the SDK: MCPServer("Deploy desk")

____
def last_deploy(service: str) -> str:
    """Get the version and time of the last deploy of one service."""
    return DEPLOYS[service]

____
def runbook(service: str) -> str:
    """What to do when one service has an incident."""
    return RUNBOOKS[service]

____
def incident(service: str, symptom: str) -> str:
    """Start an incident review for one service."""
    return f"The service {service} has a problem: {symptom}. Check the last deploy first."

client = MiniClient(mcp)
print("offers:  ", list(client.ask("server/discover")["result"]["capabilities"]))
print("tool:    ", client.ask("tools/call", {"name": "last_deploy", "arguments": {"service": "billing"}})["result"]["content"])
print("resource:", client.ask("resources/read", {"uri": "runbook://billing"})["result"]["contents"])
print("prompt:  ", client.ask("prompts/get", {"name": "incident", "arguments": {"service": "billing", "symptom": "no invoices"}})["result"]["messages"])
</script>
<script type="text/x-python" data-part="solution">
mcp = MiniServer("Deploy desk")                 # ours. With the SDK: MCPServer("Deploy desk")

@mcp.tool()
def last_deploy(service: str) -> str:
    """Get the version and time of the last deploy of one service."""
    return DEPLOYS[service]

@mcp.resource("runbook://{service}")
def runbook(service: str) -> str:
    """What to do when one service has an incident."""
    return RUNBOOKS[service]

@mcp.prompt()
def incident(service: str, symptom: str) -> str:
    """Start an incident review for one service."""
    return f"The service {service} has a problem: {symptom}. Check the last deploy first."

client = MiniClient(mcp)
print("offers:  ", list(client.ask("server/discover")["result"]["capabilities"]))
print("tool:    ", client.ask("tools/call", {"name": "last_deploy", "arguments": {"service": "billing"}})["result"]["content"])
print("resource:", client.ask("resources/read", {"uri": "runbook://billing"})["result"]["contents"])
print("prompt:  ", client.ask("prompts/get", {"name": "incident", "arguments": {"service": "billing", "symptom": "no invoices"}})["result"]["messages"])
</script>
<script type="text/x-python" data-part="check">
assert "runbook" not in mcp.tools, "runbook is registered as a tool, so it is loaded only when the model asks. The app should decide here: @mcp.resource(\"runbook://{service}\")."
assert "incident" not in mcp.tools, "incident is registered as a tool. The user picks it from a menu, so it is a prompt: @mcp.prompt()."
assert list(mcp.tools) == ["last_deploy"], f"last_deploy is the one tool: @mcp.tool(). Your tools are {list(mcp.tools)}."
assert list(mcp.prompts) == ["incident"], f"incident is the one prompt: @mcp.prompt(). Your prompts are {list(mcp.prompts)}."
assert list(mcp.resources) == ["runbook://{service}"], f"The runbook's address should be runbook://{{service}}, with the braces. Yours is {list(mcp.resources)}. An address without braces serves one document only."
_c = MiniClient(mcp)
_t = _c.ask("resources/templates/list")["result"]["resourceTemplates"]
assert _t and _t[0]["uriTemplate"] == "runbook://{service}", "The template should show up in resources/templates/list."
assert _c.ask("resources/read", {"uri": "runbook://checkout"})["result"]["contents"][0]["text"] == RUNBOOKS["checkout"], "Reading runbook://checkout should return the checkout runbook. Leave the functions as they were."
</script>
<div data-hint>A decorator goes on the line above <code>def</code>, with brackets at the end: <code>@mcp.tool()</code>. <code>takes 1 positional argument but 2 were given</code> means that the brackets are missing.</div>
<div data-hint>The other two are <code>@mcp.resource("runbook://{service}")</code> and <code>@mcp.prompt()</code>. <code>ValueError: Mismatch</code> means that the name in braces is not the name of the parameter. <code>KeyError: 'result'</code> means that the server answered with an error, because a function is registered as the wrong kind.</div>
</py-cell>

Three plain functions, and a client that knows the protocol can now use all of them. The functions do not know that MCP exists, so you can test them like any other function.

### Step 3: which error may leave the server?

A tool can fail in two ways, and they need different treatment.

- **A failure you expected**, such as an unknown service. The model should read the reason, because it can try another name.
- **A crash**, such as a lost database connection. Its text may hold host names or a password. The model learns only that the call failed. Your log gets the rest.

The SDK separates them by the type of exception. You raise `ToolError` for the first. A crash is any exception that you did not raise on purpose. (The SDK has one more, `MCPError`, which rejects the whole request, so the model reads nothing.) Build the rule for the first two.

<py-cell id="s3-errors" title="Step 3 · for the model, or for the log" uses="mcp_messages,mcp_kit">
<script type="text/x-python" data-part="starter">
def run_tool(function, arguments, log):
    name = function.__name__
    try:
        return text_result(str(function(**arguments)))
    except ToolError as error:                      # expected: the model may read why
        return text_result(____, True)
    except Exception as error:                      # a crash: the reason goes to the log only
        log.append(____)
        return text_result(____, True)

def last_deploy(service: str) -> str:
    if service not in DEPLOYS:
        raise ToolError(f"No service named {service!r}. Known services: {', '.join(DEPLOYS)}.")
    return DEPLOYS[service]

def count_orders(service: str) -> str:
    raise ConnectionError("cannot reach db-7.internal as user desk, password hunter2")       # made up

log = []
for function, service in [(last_deploy, "checkout"), (last_deploy, "nope"), (count_orders, "checkout")]:
    print(run_tool(function, {"service": service}, log))
print("log:", log)
</script>
<script type="text/x-python" data-part="solution">
def run_tool(function, arguments, log):
    name = function.__name__
    try:
        return text_result(str(function(**arguments)))
    except ToolError as error:                      # expected: the model may read why
        return text_result(f"Error executing tool {name}: {error}", True)
    except Exception as error:                      # a crash: the reason goes to the log only
        log.append(f"ERROR Tool '{name}' raised {type(error).__name__}: {error}")
        return text_result(f"Error executing tool {name}", True)

def last_deploy(service: str) -> str:
    if service not in DEPLOYS:
        raise ToolError(f"No service named {service!r}. Known services: {', '.join(DEPLOYS)}.")
    return DEPLOYS[service]

def count_orders(service: str) -> str:
    raise ConnectionError("cannot reach db-7.internal as user desk, password hunter2")       # made up

log = []
for function, service in [(last_deploy, "checkout"), (last_deploy, "nope"), (count_orders, "checkout")]:
    print(run_tool(function, {"service": service}, log))
print("log:", log)
</script>
<script type="text/x-python" data-part="check">
_log = []
_told = run_tool(last_deploy, {"service": "nope"}, _log)
_text = _told["content"][0]["text"]
assert isinstance(_text, str), "The first argument of text_result is text. Put the exception into an f-string: f'Error executing tool {name}: {error}'."
assert "Known services" in _text, f"After a ToolError the model should read your message, so that it can try another name. It reads {_text!r}. Add {{error}} to the text."
assert _log == [], f"An expected failure is not a crash, so it does not belong in the crash log. The log holds {_log}."
_crash = run_tool(count_orders, {"service": "checkout"}, _log)
_text = _crash["content"][0]["text"]
assert isinstance(_text, str) and "hunter2" not in _text and "db-7" not in _text, f"The answer leaks the crash to the client: {_text!r}. Say only which tool failed: f'Error executing tool {{name}}'."
assert "count_orders" in _text, f"Say which tool failed. The model reads {_text!r}."
assert _crash["isError"] is True, "Keep True as the second argument: a crash is a failed call."
assert len(_log) == 1 and "db-7" in str(_log[0]), f"The reason must be in the log, or nobody can repair it. The log holds {_log}. Append a text with {{error}} in it."
assert run_tool(last_deploy, {"service": "billing"}, _log)["isError"] is False, "A call that works is not an error. Keep the first return as it was."
</script>
<div data-hint>For a <code>ToolError</code>: <code>f"Error executing tool {name}: {error}"</code>. This is the wording that the SDK's documentation shows.</div>
<div data-hint>For a crash, the log gets a text with <code>{error}</code> in it, and the model gets <code>f"Error executing tool {name}"</code> with nothing after it.</div>
</py-cell>

<figure class="hand-note">
<svg viewBox="0 0 470 200" role="img" aria-label="Three ways out of a tool. Return a value: the flag is false and the model reads the value. Raise ToolError: the flag is true and the model reads the reason. Any other exception: the flag is true, the model reads only that the tool failed, and the log gets the reason.">
  <text x="12" y="28" font-size="15" class="soft">in your function</text>
  <text x="190" y="28" font-size="15" class="soft">isError</text>
  <text x="270" y="28" font-size="15" class="soft">who reads the reason</text>
  <text x="12" y="66" font-size="19">return value</text>
  <text x="190" y="66" font-size="19">false</text>
  <text x="270" y="66" font-size="18">no reason: it worked</text>
  <text x="12" y="110" font-size="19">raise ToolError</text>
  <text x="190" y="110" font-size="19">true</text>
  <text x="270" y="110" font-size="18">the model</text>
  <path class="ink hl" d="M10 119 Q80 126 142 118"/>
  <text x="12" y="154" font-size="19">any other crash</text>
  <text x="190" y="154" font-size="19">true</text>
  <text x="270" y="154" font-size="18">your log, nobody else</text>
  <text x="12" y="190" font-size="17">return "Error: …"</text>
  <path class="ink no" d="M8 185 L146 179"/>
  <text x="190" y="190" font-size="16">false. a lie.</text>
</svg>
</figure>

Same shape of answer, two audiences. For a failure that you raise on purpose, the SDK's documentation gives a question: "**could a smarter model have avoided this?**" Yes means `ToolError`: a better service name would have. No means `MCPError`. A crash, such as a lost connection, is the third case: you did not raise it, and the SDK hides its text from the model.

## Break it

<break-it id="b1">

**Experiment 1: return the error instead of raising it.** A colleague finds exceptions ugly. In their version, the tool returns the sentence `No service named 'nope'. …` as its normal value.

<predict-q id="b1-p" kind="choice">

The text for the model is almost the same. What does `isError` say in the colleague's version?

- `true`, because the text says that something went wrong
- <span data-correct>`false`: for the server the call worked</span>
- The field is missing

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · return against raise" uses="mcp_messages,mcp_kit">
<script type="text/x-python" data-part="starter">
mcp = MiniServer("Two styles")

@mcp.tool()
def returns_it(service: str) -> str:
    """The colleague's version."""
    return DEPLOYS.get(service, f"No service named {service!r}.")

@mcp.tool()
def raises_it(service: str) -> str:
    """The version from step 3."""
    if service not in DEPLOYS:
        raise ToolError(f"No service named {service!r}.")
    return DEPLOYS[service]

client = MiniClient(mcp)
for name in ("returns_it", "raises_it"):
    result = client.ask("tools/call", {"name": name, "arguments": {"service": "nope"}})["result"]
    print(f"{name:11} isError = {result['isError']!s:6} {result['content'][0]['text']}")
</script>
</py-cell>

<div slot="why">

**`false`.** The function returned a string, and a returned string is a success. The server cannot know that the sentence means failure.

A model that reads the sentence may still understand it. Everything that looks at the flag is wrong: the app shows a green tick, and your failure rate stays at zero while every call fails. The SDK's documentation is strict about it: "Never `return` an error message from a tool."

It is the mistake of a web API that answers `200 OK` with `{"error": …}` in the body.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a harmless clean-up.** Somebody renames the parameter `service` to `svc` in all three functions, and changes the address to `runbook://{svc}`. The code is consistent and the server starts. Then a client that was written last month sends the three requests it always sends.

<predict-q id="b2-p" kind="number" answer="1" accept="1|one">

How many of the three old requests still work?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the same requests, after the clean-up" uses="mcp_messages,mcp_kit">
<script type="text/x-python" data-part="starter">
mcp = MiniServer("Deploy desk, cleaned up")

@mcp.tool()
def last_deploy(svc: str) -> str:
    """Get the version and time of the last deploy of one service."""
    return DEPLOYS[svc]

@mcp.resource("runbook://{svc}")
def runbook(svc: str) -> str:
    """What to do when one service has an incident."""
    return RUNBOOKS[svc]

@mcp.prompt()
def incident(svc: str, symptom: str) -> str:
    """Start an incident review for one service."""
    return f"The service {svc} has a problem: {symptom}."

old_requests = [("tools/call", {"name": "last_deploy", "arguments": {"service": "checkout"}}),
                ("resources/read", {"uri": "runbook://checkout"}),
                ("prompts/get", {"name": "incident", "arguments": {"service": "checkout", "symptom": "slow"}})]
client = MiniClient(mcp)
for method, params in old_requests:
    answer = client.ask(method, params)
    if "error" in answer:
        print(f"{method:15} error {answer['error']['code']}: {answer['error']['message']}")
    else:
        result = answer["result"]
        print(f"{method:15} isError={result.get('isError', '-')}: {(result.get('content') or result.get('contents'))[0]['text'][:60]!r}")
</script>
</py-cell>

<div slot="why">

**1.** Only the resource works. Its client sends an address, and `runbook://checkout` has no parameter name in it. In this cell, the tool request comes back as a result with `isError=True` (`missing argument 'svc'`), and the prompt request as a protocol error, `-32602` (`Missing required arguments: svc`).

For the tool and the prompt, the parameter name is part of the interface. In a normal Python program a rename is safe when all callers are in the same repository. Here the callers are programs you cannot see, and saved requests.

A model that reads the new tool list will write `svc`. So a live chat may recover, while a script, a saved test or a client with a cached list does not. Treat names, parameter names and docstrings like a public API. Keep one recorded `tools/list` answer in your tests, and look at every difference.

</div>
</break-it>

## In real models

What we expect to last:

- **Who decides** separates the three kinds. The specification calls resources "application-driven" and prompts "user-controlled".
- **The function is the interface.** Its name, docstring and types are public, and they are text for a model. [Tool names and descriptions](#/l/10-agents/tool-design-names-and-descriptions) shows how much the words matter.
- **Two audiences for errors.** The model gets what it can act on. The log gets the rest.

Not every app supports all three kinds in the same way. The specification says that "the protocol itself does not mandate any specific user interaction model". If something must work everywhere, check what your app does with resources and prompts before you depend on them.

<right-now checked="2026-12-26">

**The SDK today.** Read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| | |
|---|---|
| Specification | The current revision is **2026-07-28** |
| Python package | **`mcp` 2.4.1**, released 21 December 2026. It needs Python 3.11 or newer |
| Install | `uv add "mcp[cli]"` or `pip install "mcp[cli]"` |
| Protocol | The 2026-07-28 revision, and earlier ones from the same server |

**Is this tutorial old?** Version 2 renamed the main class. Many examples on the web use version 1.

| Version 1 | Version 2 |
|---|---|
| `from mcp.server.fastmcp import FastMCP` | `from mcp.server import MCPServer` |
| `mcp = FastMCP("Demo")` | `mcp = MCPServer("Demo")` |
| Fails on version 2 with `No module named 'mcp.server.fastmcp'` | |

To run old code unchanged, the documentation says to install `"mcp<2"`.

Sources: [release 2.4.1](https://github.com/modelcontextprotocol/python-sdk/releases/tag/v2.4.1) · [installation](https://py.sdk.modelcontextprotocol.io/get-started/installation/) · [troubleshooting](https://py.sdk.modelcontextprotocol.io/troubleshooting/) · [specification versions](https://modelcontextprotocol.io/specification/versioning)

</right-now>

**What to do with this as an engineer**

1. Use the SDK. Pin its major version, so that an update cannot rename things under you.
2. For each thing you expose, ask who decides. Do not make everything a tool only because tools are familiar.
3. Raise `ToolError` with a sentence that says what to try. Let everything else crash into your log.
4. Never print in a stdio server. Use Python's `logging`, which writes to standard error by default.
5. Review a change to a name or a docstring like a change to a public API.

## Go deeper

### The whole server, for the SDK

This is the deploy desk from step 2, with the errors from step 3, written for the official SDK. **SDK, our code, written from the documentation, not run by us.** Compare it with your cell: the class, the imports and the last two lines are what differs.

```python
from mcp.server import MCPServer
from mcp.server.mcpserver.exceptions import ResourceNotFoundError, ToolError

mcp = MCPServer("Deploy desk")

DEPLOYS = {"checkout": "v412, today 09:40", "billing": "v88, 3 days ago"}
RUNBOOKS = {"checkout": "1. Look at the last deploy. ..."}


@mcp.tool()
def last_deploy(service: str) -> str:
    """Get the version and time of the last deploy of one service."""
    if service not in DEPLOYS:
        raise ToolError(f"No service named {service!r}. Known services: {', '.join(DEPLOYS)}.")
    return DEPLOYS[service]


@mcp.resource("runbook://{service}")
def runbook(service: str) -> str:
    """What to do when one service has an incident."""
    if service not in RUNBOOKS:
        raise ResourceNotFoundError(f"No runbook for {service!r}.")
    return RUNBOOKS[service]


@mcp.prompt()
def incident(service: str, symptom: str) -> str:
    """Start an incident review for one service."""
    return f"The service {service} has a problem: {symptom}. Check the last deploy first."


if __name__ == "__main__":
    mcp.run()
```

`mcp.run()` without arguments uses [[stdio|stdio-transport]]: the app starts this file as a second process and talks to it through standard input and output. If you start it yourself, the documentation says what you will see: "Nothing prints, and it doesn't return. It is waiting on stdin for a host to speak first."

The guard `if __name__ == "__main__":` matters. The SDK's own tools and your tests **import** this file. Without the guard, the import would start a server and never come back.

To try it with a real app or with the MCP Inspector, go on to [MCP 4](#/l/10-agents/mcp-4-inspect-and-connect).

### What a client asks first

A client that knows nothing about a server can learn everything with five requests. This cell runs them against the finished desk from Play.

<py-cell id="d0-tour" title="Five questions to a new server" uses="mcp_messages,mcp_kit">
<script type="text/x-python" data-part="starter">
client = MiniClient(make_desk())
print("server/discover          ", list(client.ask("server/discover")["result"]["capabilities"]))
for method, key, label in [("tools/list", "tools", "name"), ("resources/list", "resources", "uri"),
                           ("resources/templates/list", "resourceTemplates", "uriTemplate"), ("prompts/list", "prompts", "name")]:
    print(f"{method:25}", [item[label] for item in client.ask(method)["result"][key]])
</script>
</py-cell>

An address with braces is a [[resource template|resource-template]], and it is **not** in `resources/list`. The server cannot list `runbook://…` for every service, because it knows only the pattern. If your resource "is missing" in an app, look under templates first.

None of the five requests ran one of your functions. The SDK's documentation says the same of `resources/list`: the function is called only when the address is read. So listing a resource loads nothing. Tools have a cost here that resources do not: an app usually shows **every tool definition to the model**, and they cost tokens on each request.

### Match an address to a template

How does the server know that `runbook://checkout` belongs to `runbook://{service}`? It turns the template into a pattern. Two details matter. A value must not contain a slash, or one template swallows the addresses of another. And the whole address must fit, not only its beginning.

<py-cell id="d1-match" title="Exercise · from template to values" uses="mcp_messages,mcp_kit">
<script type="text/x-python" data-part="starter">
import re

def match(template, uri):
    """{"service": "checkout"} when the address fits, else None."""
    pattern = ""
    for part in re.split(r"(\{\w+\})", template):
        if part.startswith("{"):
            pattern += f"(?P<{part[1:-1]}>" + ____ + ")"      # a named group: one or more characters that are not a slash
        else:
            pattern += re.escape(part)                       # fixed text: a dot is a dot
    found = ____(pattern, uri)                               # the WHOLE address must fit
    return found.groupdict() if found else None

for uri in ["runbook://checkout", "runbook://checkout/old", "runbook://", "config://app"]:
    print(f"{uri:26}", match("runbook://{service}", uri))
print(match("users://{user_id}/profile", "users://42/profile"))
</script>
<script type="text/x-python" data-part="solution">
import re

def match(template, uri):
    """{"service": "checkout"} when the address fits, else None."""
    pattern = ""
    for part in re.split(r"(\{\w+\})", template):
        if part.startswith("{"):
            pattern += f"(?P<{part[1:-1]}>" + "[^/]+" + ")"   # a named group: one or more characters that are not a slash
        else:
            pattern += re.escape(part)                       # fixed text: a dot is a dot
    found = re.fullmatch(pattern, uri)                       # the WHOLE address must fit
    return found.groupdict() if found else None

for uri in ["runbook://checkout", "runbook://checkout/old", "runbook://", "config://app"]:
    print(f"{uri:26}", match("runbook://{service}", uri))
print(match("users://{user_id}/profile", "users://42/profile"))
</script>
<script type="text/x-python" data-part="check">
assert match("runbook://{service}", "runbook://checkout") == {"service": "checkout"}, f"runbook://checkout should give service = checkout. Yours gave {match('runbook://{service}', 'runbook://checkout')}."
assert match("users://{user_id}/profile", "users://42/profile/secret") is None, "users://42/profile/secret starts like the template and goes on. The whole address must fit: re.fullmatch, not re.match."
assert match("runbook://{service}", "runbook://a/b") is None, f"A value must not hold a slash, and runbook://a/b gave {match('runbook://{service}', 'runbook://a/b')}. Use [^/]+ and not .+ for the group."
assert match("runbook://{service}", "runbook://") is None, "An empty value should not fit. Use + (one or more), not * (none or more)."
assert match("services://all", "services://all") == {}, "An address without braces fits itself and has no values: an empty dictionary, which is not None."
</script>
<div data-hint>"One or more characters that are not a slash" is <code>"[^/]+"</code>.</div>
<div data-hint><code>re.match</code> looks at the beginning only. <code>re.fullmatch</code> wants the whole text to fit.</div>
</py-cell>

Now try `match("runbook://{service}", "runbook://..")`. It fits, with the value `..`. If your function opened a file named after the value, a caller could walk out of your folder. The SDK refuses such values by default, before your function runs. Its [page on URI templates](https://py.sdk.modelcontextprotocol.io/servers/uri-templates/) calls this a first filter, and tells you to use `safe_join` (from `mcp.shared.path_security`) when you open files. It checks that the path stays inside your folder. Our MiniServer does not check. A resource is read by the app, and the address may still come from somebody you do not know. [MCP 7](#/l/10-agents/mcp-7-security) goes further.

### Richer types

Step 1 knows four types. A fixed list of choices is worth more than a sentence in the docstring, because the server can refuse everything else. In Python that is `Literal["low", "high"]`, and in JSON Schema it is `enum`. Lists have a type for their items. `typing.get_origin` and `typing.get_args` take such a type apart.

<py-cell id="d2-types" title="Exercise · choices and lists" uses="mcp_messages,mcp_kit">
<script type="text/x-python" data-part="starter">
from typing import Literal, get_args, get_origin

def schema_of(kind):
    if get_origin(kind) is Literal:                      # Literal["low", "high"]
        return {"type": "string", "enum": ____}          # the allowed values, as a list
    if get_origin(kind) is list:                         # list[str]
        [item] = get_args(kind)
        return {"type": "array", "items": ____}          # the schema of ONE item. It may be a Literal or a list again
    return {"type": TYPES[kind]}

for kind in (int, Literal["low", "high"], list[str], list[Literal["checkout", "billing"]]):
    print(schema_of(kind))
</script>
<script type="text/x-python" data-part="solution">
from typing import Literal, get_args, get_origin

def schema_of(kind):
    if get_origin(kind) is Literal:                      # Literal["low", "high"]
        return {"type": "string", "enum": list(get_args(kind))}
    if get_origin(kind) is list:                         # list[str]
        [item] = get_args(kind)
        return {"type": "array", "items": schema_of(item)}
    return {"type": TYPES[kind]}

for kind in (int, Literal["low", "high"], list[str], list[Literal["checkout", "billing"]]):
    print(schema_of(kind))
</script>
<script type="text/x-python" data-part="check">
assert schema_of(Literal["low", "high"]) == {"type": "string", "enum": ["low", "high"]}, f"The enum is the list of allowed values: list(get_args(kind)). Yours is {schema_of(Literal['low', 'high'])}."
assert schema_of(list[str]) == {"type": "array", "items": {"type": "string"}}, f"The items of list[str] are strings, so items is {{'type': 'string'}}. Yours is {schema_of(list[str])}."
try:
    _deep = schema_of(list[list[Literal["a", "b"]]])
except KeyError as e:
    raise AssertionError(f"KeyError: {e}. For a list of lists, TYPES has no entry. Let the function call itself for the item: schema_of(item).")
assert _deep == {"type": "array", "items": {"type": "array", "items": {"type": "string", "enum": ["a", "b"]}}}, f"A list of lists of choices came out as {_deep}. Let the function call itself for the item: schema_of(item)."
</script>
<div data-hint><code>get_args(Literal["low", "high"])</code> is <code>("low", "high")</code>. JSON wants a list: <code>list(get_args(kind))</code>.</div>
<div data-hint>An item is a type like any other, so the function can call itself: <code>schema_of(item)</code>.</div>
</py-cell>

The SDK gets this from Pydantic, with descriptions and limits for each argument. Its documentation shows `Field(ge=1, le=50)` on a number. A call with `limit=999` is then refused **before your function runs**, with a sentence that the model can read and act on. A limit in the schema is checked by code. A limit in the docstring is a wish.

### What the SDK does that ours does not

| | MiniServer | SDK 2.4.1, from its documentation |
|---|---|---|
| Unknown tool | A protocol error, `-32602`, as on the specification's page about tools | A result with `is_error=True` and the text `Unknown tool: …` |
| What the tool returns | Text only | Text for the model, and typed data for the app (`structured_content`), from the return type |
| Capabilities | Only the kinds you registered | Always all three |
| Older clients | An error that names the version | Served, with the old handshake |
| Slow tools | One request at a time | `async def` is awaited, and a plain `def` runs in a thread |
| Print by mistake | Breaks the wire, as in MCP 2 | Flushed output is sent to standard error while serving. An unflushed `print` may still reach the wire when the process ends |
| Cache fields | `ttlMs: 0`, `private` | The same default. You can set better ones |

The first row is a real difference that you may meet. A client should handle both: look for `error`, and then look at `isError`. In Python the SDK spells it `is_error`. On the wire it is `isError`.

### Test it without a process

You do not need an app or a second process for a test. The SDK's `Client` also takes the server object itself.

**SDK, shortened from the documentation, not run here:** It tests the `add` server from "The idea", saved as `server.py`.

```python
import pytest
from mcp import Client

from server import mcp


@pytest.mark.anyio
async def test_call_add_tool():
    async with Client(mcp, raise_exceptions=True) as client:
        result = await client.call_tool("add", {"a": 1, "b": 2})
        assert result.content[0].text == "3"
```

The documentation compares this with FastAPI's `TestClient`. It is the same idea as `MiniClient` on this page: real messages, no process. Three tests are worth writing for every server:

1. **The interface.** Compare `tools/list` with a recorded copy. Experiment 2 is the reason.
2. **One expected failure per tool**, with `is_error` checked and not only the text. Experiment 1 is the reason.
3. **One crash**, to see that its text does not reach the client. Step 3 is the reason.

These tests say nothing about whether a model picks the right tool. That needs a set of questions and a real model, as in [the first eval](#/l/8-building/first-eval).

### Tool, resource or prompt? Three hard cases

| You want to offer | Choose | Why |
|---|---|---|
| Search over your runbooks | A tool | The model has to write the query |
| One runbook that the user points at | A resource | The app or the user chose it. There is nothing to decide for the model |
| "Write our weekly report" | A prompt | A person starts it, and the wording is yours |

If the app you target ignores resources, a read-only tool such as `get_runbook` is the usual way out. You pay for it: the model must now remember to ask, and the definition costs tokens on every request. <claim-tag kind="inferred"></claim-tag>

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| `No module named 'mcp.server.fastmcp'` | Code for version 1, with version 2 installed | Change the import, or install `"mcp<2"` |
| `TypeError` about the decorator | `@mcp.tool` without brackets | Add `()` |
| `Mismatch between URI parameters …` when the server starts | The name in braces is not the parameter's name | Rename one of them. It is good that this fails early |
| The app shows no tools | The server crashed at the start, or the tools are on a second server object | Run the file yourself and read standard error |
| A resource is missing | It has braces, so it is a template | Look in `resources/templates/list` |
| The model says only that the tool failed | Your function raised an ordinary exception | Read the server's log. If the model could repair it, raise `ToolError` |
| The failure rate is zero and users complain | Errors are returned, not raised | Send a call that must fail and look at `isError` |
| `unexpected keyword argument 'port'` | A transport option was given to `MCPServer(...)` | Give it to `run()` |

### In production

- **Pin the version**, for example `mcp>=2.4,<3`. The rename between versions 1 and 2 broke unpinned installs of old code.
- **Give the server its secrets when it starts.** For Claude Desktop, the documentation warns that your shell's environment is not there. Pass what the server needs in the app's configuration.
- **Set limits inside the tool.** A tool that returns ten thousand lines fills the model's context. [Tool inputs and errors](#/l/10-agents/tool-design-inputs-and-errors) covers paging and size.
- **Remember what stdio trusts.** The server runs on the user's computer with the user's rights. A server you install is a program you run.
- **Log each call** with the tool's name, the time it took and `isError`. Watch crashes and expected failures as two numbers. The first is your bug. The second may be a bad description.

### Harder exercises

1. Put `schema_of` into `definition` from step 1. Then add a check to the server that refuses a value outside an `enum`, with a sentence that lists the choices.
2. Add a `description` per argument. Choose a way to write it in Python, for example `Annotated[str, "One service, such as checkout"]`, and read it with `get_args`.
3. Write the interface test: save the answer of `tools/list` as text, rename one parameter, and print the difference in one line that a reviewer understands.
4. Let two parameters live next to each other for one release: the old `service` and the new `svc`. What do you put into the description, and when can you remove the old one?
5. Give the MiniServer a rule that extracted values may not be `..` and may not hold an encoded slash, `%2F`. Which layer should do that, the matcher or the function?
6. On a computer where you may install packages: run the SDK version of the desk with the in-memory `Client` and compare its answers with this page's. Write down every difference that the table above does not name.

### Interview questions

**A server can offer tools, resources and prompts. How do you choose?**
By who decides. The model decides on a tool, the app on a resource, the user on a prompt. Search is a tool because the model writes the query. A known document is a resource. A fixed task that people start is a prompt.

**What does the SDK read from a Python function?**
The name, the docstring and the signature. They become the tool's name, its description and its input schema. Parameters with a default are optional. So a rename changes the public interface, and a docstring is a prompt.

**When do you raise a `ToolError`, and what happens with any other exception?**
`ToolError` is for a failure that the model could repair or explain. Its message goes to the model in a result with the error flag. Any other exception, apart from the SDK's `MCPError`, is a crash: the model reads only that the tool failed, and the log gets the details, because the text may describe your internals.

**Why is returning an error message a bug?**
The flag says success. The app, the metrics and the tests look at the flag. The model may even take the sentence for an answer.

**How do you test an MCP server in CI?**
In memory, with a client connected to the server object. A recorded tool list for the interface, one expected failure per tool, one crash. Then, separately and with a real model, a set of questions that checks tool choice.

**You find a tutorial that uses `FastMCP` from the `mcp` package. What do you do?**
It is for version 1 of the SDK. In version 2 the class is `MCPServer`. Translate it with the migration guide, or pin `mcp<2` for a short time. Also check which protocol revision the text describes.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="the model, the app, the user">

A server offers tools, resources and prompts. Who decides on each?

<div slot="answer">

The model decides to call a tool. The app decides to load a resource. The user picks a prompt.

</div>
</recall-q>
<recall-q id="r2">

What does the server read from your Python function, and why is renaming a parameter dangerous?

<div slot="answer">

The name, the docstring, and the parameters with their types and defaults. They are the tool's public definition. Clients and saved requests use the old parameter name, and their calls fail after the rename.

</div>
</recall-q>
<recall-q id="r3">

A tool cannot find what the model asked for. Another tool loses its database. What does the model read in each case, and what goes to the log?

<div slot="answer">

The first raises `ToolError`: the model reads the reason and what to try. The second is a crash: the model reads only that the tool failed, and the log gets the details. Both results have the error flag. Neither tool returns the error as a normal value.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="mcp-python-sdk-docs,mcp-python-sdk-errors,mcp-resources-2026-07-28,mcp-prompts-2026-07-28,mcp-spec-2026-07-28"></res-list>
