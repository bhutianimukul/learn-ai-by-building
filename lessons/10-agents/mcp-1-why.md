---
id: 10-agents/mcp-1-why
title: MCP 1: why it exists
build: Three tools connected to two apps, twice. First by hand, with an adapter for every pair (six). Then through one protocol, with a server for each tool and a client for each app (five).
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["tool-calling-basics", "json-schema"]
widget: mcp-1-why
sources:
  - MCP specification 2026-07-28, overview | https://modelcontextprotocol.io/specification/2026-07-28 | 2026-07-28
  - MCP specification 2026-07-28, architecture | https://modelcontextprotocol.io/specification/2026-07-28/architecture | 2026-07-28
  - MCP specification 2026-07-28, tools | https://modelcontextprotocol.io/specification/2026-07-28/server/tools | 2026-07-28
  - MCP specification 2026-07-28, server features | https://modelcontextprotocol.io/specification/2026-07-28/server | 2026-07-28
  - MCP specification 2026-07-28, key changes | https://modelcontextprotocol.io/specification/2026-07-28/changelog | 2026-07-28
  - MCP documentation, What is the Model Context Protocol | https://modelcontextprotocol.io/docs/getting-started/intro | opened 2026-12-26
  - Anthropic, Introducing the Model Context Protocol | https://www.anthropic.com/news/model-context-protocol | 2024-11-25
  - Microsoft, Language Server Protocol, overview | https://microsoft.github.io/language-server-protocol/overviews/lsp/overview/ | opened 2026-12-26
---

In [Tool calling](#/l/8-building/tool-calling) the tools were your own functions, inside your own program. Now the tool belongs to another team, and several different AI apps want it. Somebody has to write the code in between. This lesson counts that code, builds it twice, and shows what the [[MCP|mcp]] (Model Context Protocol) changes about the count. It also shows what it does not change.

### What runs on this page

- **Three small tools, made by us.** One is a Python function, one behaves like a command-line program and one like a web API. They answer from a made-up record of three services.
- **Two small apps.** One speaks the message shape of Anthropic's API, the other the shape of OpenAI's. No model runs. The tool requests are written by us, in those shapes.
- **The protocol, shortened.** `tools/list` and `tools/call` are real MCP method names, and the fields you use are real fields. The envelope around them and several required fields are left out here. [The next lesson](#/l/10-agents/mcp-2-messages-by-hand) puts all of it back.

## Predict

Your company has three internal tools: runbooks, deploys and tickets. Two AI apps want all three. One is a support chat, the other a code editor. They belong to two teams and share no code. Each tool is called in its own way, and each app has its own message shape.

<predict-q id="p-count" kind="number" answer="6">

If every app connects to every tool directly, how many pieces of connecting code get written?

<div slot="reveal">

**6.** Two apps times three tools. Each piece knows two things: how one app speaks and how one tool is called.

Now suppose everybody agrees on one way to list tools and one way to call them. Each tool is wrapped once, and each app learns the agreed way once. That is 3 + 2 = **5**. Saving one piece out of six is not much. Whether it is worth it depends on the numbers, and on who writes the pieces. The box below lets you change the numbers.

</div>
</predict-q>

## Play

The lines are pieces of code that somebody writes. Three things to try:

1. Switch from **By hand** to **One protocol** and compare the two counts.
2. Set the number of apps to 1. Which way is cheaper now?
3. Press a button under **Change one tool**. How many pieces must be edited, each way?

Below the drawing is one real call. Follow the service name from the app to the tool and back.

<mcp-wiring id="wiring"></mcp-wiring>

The player builds the same drawing one step at a time, from your numbers. It stops to ask you three times.

<flow-player flow="mcp-wiring" input-from="#wiring" title="From every pair to one protocol"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 270" role="img" aria-label="By hand every app is joined to every tool: apps times tools. With a protocol every app and every tool is joined to the protocol once: apps plus tools.">
  <text x="14" y="28" font-size="20">by hand</text>
  <path class="ink" d="M40 52 L140 44 M40 52 L140 76 M40 52 L140 108 M40 98 L140 44 M40 98 L140 76 M40 98 L140 108"/>
  <circle class="ink" cx="34" cy="52" r="6"/><circle class="ink" cx="34" cy="98" r="6"/>
  <circle class="ink" cx="147" cy="44" r="6"/><circle class="ink" cx="147" cy="76" r="6"/><circle class="ink" cx="147" cy="108" r="6"/>
  <text x="172" y="82" font-size="22">2 × 3</text>
  <text x="14" y="158" font-size="20">one protocol</text>
  <path class="ink" d="M40 186 L88 206 M40 232 L88 206 M88 206 L140 176 M88 206 L140 206 M88 206 L140 238"/>
  <circle class="ink hl" cx="88" cy="206" r="9"/>
  <circle class="ink" cx="34" cy="186" r="6"/><circle class="ink" cx="34" cy="232" r="6"/>
  <circle class="ink" cx="147" cy="176" r="6"/><circle class="ink" cx="147" cy="206" r="6"/><circle class="ink" cx="147" cy="238" r="6"/>
  <text x="172" y="212" font-size="22">2 + 3</text>
</svg>
</figure>

<catch-up id="tool-calling-basics">

In this lesson: both apps already have a loop that receives a model's tool request and sends back a result. The question is only what stands between that loop and a tool somebody else wrote.

</catch-up>

You have solved this problem before. Without a shared format, every producer of data needs a converter for every consumer. With a shared format, each side converts once. The count goes from a product to a sum.

MCP is such a shared agreement for AI apps and tools. It names three roles:

| Role | What it is | In this lesson |
|---|---|---|
| **[[Host|mcp-host]]** | The AI application. It talks to the model and decides what is allowed | The chat, the editor |
| **[[Client|mcp-client]]** | The part inside the host that speaks the protocol to one server | One function per app |
| **[[Server|mcp-server]]** | A program that wraps a tool, or several, and speaks the protocol | One wrapper per tool |

A server does not know which app is calling. A client does not know which tool it will find: it asks. That question is the method `tools/list`. Using a tool is the method `tools/call`.

<predict-q id="p-one-app" kind="number" answer="4">

You have one app and the same three tools. How many pieces does the protocol way need?

<div slot="reveal">

**4**: three servers and one client. By hand it is 3. With one app the protocol costs you a piece. With two apps and two tools it is a tie, 4 against 4. The saving starts after that and then grows fast: ten tools and ten apps are 100 pieces by hand and 20 through a protocol.

</div>
</predict-q>

A fair objection: "I would put the shared part in a function, and both apps would call it." Yes. If both apps are yours and in the same language, do that, and you need no protocol. But look at what that function is: one agreed way to call a tool. MCP is the same idea between programs that cannot share a function, because different companies wrote them, in different languages, and they run in different processes.

<figure class="hand-note">
<svg viewBox="0 0 440 120" role="img" aria-label="Same team, same language: share a function. Different teams, languages or companies: share a protocol.">
  <text x="12" y="32" font-size="19">same team, same language</text>
  <path class="ink" d="M238 26 L276 26 M266 19 L278 26 L266 33"/>
  <text x="290" y="32" font-size="19">share a function</text>
  <text x="12" y="80" font-size="19">strangers</text>
  <path class="ink" d="M104 74 L276 74 M266 67 L278 74 L266 81"/>
  <text x="290" y="80" font-size="19">share a protocol</text>
  <path class="ink hl" d="M288 90 Q350 97 428 89"/>
</svg>
</figure>

## Code along

Four steps. Replace each `____` and press **Run**. The deploys tool behaves like a command-line program: `deploys_program(["last", "--service", "checkout"])` returns three things, `(exit_code, stdout, stderr)`. Exit code 0 means it worked.

### Step 1: one adapter by hand

The chat app receives a tool request in Anthropic's shape and must send back a result in the same style. Write what stands between.

<py-cell id="s1-chat" title="Step 1 · chat app to deploys tool" uses="mcp_wiring">
<script type="text/x-python" data-part="starter">
def my_chat_deploys(request):
    service = request["input"]["service"]
    code, out, err = deploys_program(____)            # the words of the command, as a list
    failed = ____                                     # when does a program say it failed?
    return {"type": "tool_result", "tool_use_id": request["id"],
            "content": err if failed else out, "is_error": failed}

for service in ("checkout", "nope"):
    request = ask("chat", "last_deploy", service)     # a test request, written by us
    print(request)
    print("  ->", my_chat_deploys(request))
</script>
<script type="text/x-python" data-part="solution">
def my_chat_deploys(request):
    service = request["input"]["service"]
    code, out, err = deploys_program(["last", "--service", service])   # the words of the command, as a list
    failed = code != 0                                # when does a program say it failed?
    return {"type": "tool_result", "tool_use_id": request["id"],
            "content": err if failed else out, "is_error": failed}

for service in ("checkout", "nope"):
    request = ask("chat", "last_deploy", service)     # a test request, written by us
    print(request)
    print("  ->", my_chat_deploys(request))
</script>
<script type="text/x-python" data-part="check">
_good = my_chat_deploys(ask("chat", "last_deploy", "checkout"))
assert "usage" not in str(_good["content"]), f"The program did not understand the command and answered {_good['content']!r}. It wants three words in a list: 'last', '--service' and the service."
assert _good["content"] != "", "The content is empty. An exit code of 0 means success, so failed should be code != 0. Yours is the other way round, and the empty stderr was returned."
assert _good["content"] == "v412, today 09:40", f"For checkout the content should be 'v412, today 09:40'. Yours is {_good['content']!r}. Use the variable `service`, not a fixed name."
assert _good["is_error"] is False, f"checkout exists, so is_error should be False. Yours is {_good['is_error']!r}. Make it True or False with a comparison: code != 0."
_other = my_chat_deploys(ask("chat", "last_deploy", "billing"))
assert _other["content"] == "v88, 3 days ago", f"For billing the content should be 'v88, 3 days ago'. Yours is {_other['content']!r}. Is the service name fixed in the command?"
_bad = my_chat_deploys(ask("chat", "last_deploy", "nope"))
assert _bad["is_error"] is True and _bad["content"] == "no service named nope", f"There is no service 'nope'. The program exits with code 1 and explains on stderr, so is_error should be True and the content that text. Yours is {_bad!r}."
</script>
<div data-hint>The command is <code>["last", "--service", service]</code>.</div>
<div data-hint>A program that worked exits with 0. So it failed when <code>code != 0</code>.</div>
</py-cell>

Your adapter knows two foreign things. One is the chat app's shape: `input`, `tool_use_id`, `is_error`. The other is how the deploys program is called: words, an exit code, stderr.

### Step 2: the same tool, the other app

The editor speaks OpenAI's shape. The arguments arrive as a string of JSON, the id is called `call_id`, and there is no error field, so the text has to say it.

<py-cell id="s2-editor" title="Step 2 · editor to deploys tool" uses="mcp_wiring">
<script type="text/x-python" data-part="starter">
import json

def my_editor_deploys(request):
    service = ____                                    # request["arguments"] is a string of JSON
    code, out, err = deploys_program(["last", "--service", service])
    text = out if code == 0 else ____                 # no error field here: the text must say "Error: ..."
    return {"type": "function_call_output", "call_id": request["call_id"], "output": text}

for service in ("checkout", "nope"):
    request = ask("editor", "last_deploy", service)
    print(request)
    print("  ->", my_editor_deploys(request))
print("adapters by hand:", sum(len(tools) for tools in BY_HAND.values()))
</script>
<script type="text/x-python" data-part="solution">
import json

def my_editor_deploys(request):
    service = json.loads(request["arguments"])["service"]     # request["arguments"] is a string of JSON
    code, out, err = deploys_program(["last", "--service", service])
    text = out if code == 0 else "Error: " + err      # no error field here: the text must say "Error: ..."
    return {"type": "function_call_output", "call_id": request["call_id"], "output": text}

for service in ("checkout", "nope"):
    request = ask("editor", "last_deploy", service)
    print(request)
    print("  ->", my_editor_deploys(request))
print("adapters by hand:", sum(len(tools) for tools in BY_HAND.values()))
</script>
<script type="text/x-python" data-part="check">
_good = my_editor_deploys(ask("editor", "last_deploy", "search"))
assert _good["output"] == "v230, yesterday 16:05", f"For search the output should be 'v230, yesterday 16:05'. Yours is {_good['output']!r}. Parse the string first, then take the field: json.loads(request['arguments'])['service']."
_bad = my_editor_deploys(ask("editor", "last_deploy", "nope"))
assert _bad["output"] != "", "The output for an unknown service is empty. The explanation is in err, not in out."
assert _bad["output"].startswith("Error"), f"The editor has no is_error field, so the text itself must say that it failed. Start it with 'Error: '. Yours is {_bad['output']!r}."
assert _bad["output"] == "Error: no service named nope", f"Expected 'Error: no service named nope'. Yours is {_bad['output']!r}. Put err after 'Error: '."
</script>
<div data-hint><code>json.loads(request["arguments"])</code> gives a dictionary. Then take <code>["service"]</code>. A <code>TypeError</code> about string indices means the string was not parsed.</div>
<div data-hint>For a failure: <code>"Error: " + err</code>.</div>
</py-cell>

The line that calls the program is the same line as in step 1. You wrote that knowledge twice. The runbook and ticket tools need two adapters each as well, which makes six.

### Step 3: wrap the tool once

Now the knowledge about the tool moves into a server. It answers two methods and never mentions an app.

<catch-up id="json-schema">

In this lesson: `ARGUMENTS` is the schema of all three tools: one required string called `service`.

</catch-up>

<py-cell id="s3-server" title="Step 3 · a server for the deploys tool" uses="mcp_wiring">
<script type="text/x-python" data-part="starter">
def my_server(method, params):
    if method == "tools/list":
        return {"tools": [{"name": "last_deploy",
                           "description": "Get the version and time of the last deploy of one service.",
                           "inputSchema": ____}]}             # what arguments does this tool take?
    if method == "tools/call":
        service = ____                                        # params is {"name": ..., "arguments": {...}}
        code, out, err = deploys_program(["last", "--service", service])
        return {"content": [{"type": "text", "text": out if code == 0 else err}], "isError": code != 0}
    raise ValueError(f"unknown method {method}")

print(my_server("tools/list", {}))
print(my_server("tools/call", {"name": "last_deploy", "arguments": {"service": "checkout"}}))
print(my_server("tools/call", {"name": "last_deploy", "arguments": {"service": "nope"}}))
</script>
<script type="text/x-python" data-part="solution">
def my_server(method, params):
    if method == "tools/list":
        return {"tools": [{"name": "last_deploy",
                           "description": "Get the version and time of the last deploy of one service.",
                           "inputSchema": ARGUMENTS}]}        # what arguments does this tool take?
    if method == "tools/call":
        service = params["arguments"]["service"]              # params is {"name": ..., "arguments": {...}}
        code, out, err = deploys_program(["last", "--service", service])
        return {"content": [{"type": "text", "text": out if code == 0 else err}], "isError": code != 0}
    raise ValueError(f"unknown method {method}")

print(my_server("tools/list", {}))
print(my_server("tools/call", {"name": "last_deploy", "arguments": {"service": "checkout"}}))
print(my_server("tools/call", {"name": "last_deploy", "arguments": {"service": "nope"}}))
</script>
<script type="text/x-python" data-part="check">
_schema = my_server("tools/list", {})["tools"][0]["inputSchema"]
assert isinstance(_schema, dict) and _schema.get("type") == "object", f"inputSchema must be a JSON Schema for an object. The variable ARGUMENTS holds it. Yours is {_schema!r}."
assert "service" in _schema.get("properties", {}), "The schema does not mention `service`, so no client could learn what to send. Use ARGUMENTS."
_r = my_server("tools/call", {"name": "last_deploy", "arguments": {"service": "billing"}})
assert _r["content"][0]["text"] == "v88, 3 days ago", f"For billing the text should be 'v88, 3 days ago'. Yours is {_r['content'][0]['text']!r}. The service is inside params['arguments']."
assert _r["isError"] is False, "billing exists, so isError should be False. Keep that line as it was."
assert my_server("tools/call", {"name": "last_deploy", "arguments": {"service": "nope"}})["isError"] is True, "An unknown service should give isError True. Keep that line as it was."
</script>
<div data-hint>The schema is ready: <code>ARGUMENTS</code>.</div>
<div data-hint><code>params["arguments"]</code> is already a dictionary. The service is <code>params["arguments"]["service"]</code>. A <code>KeyError: 'service'</code> means you skipped a level.</div>
</py-cell>

There is no `tool_use_id` here and no `call_id`. This server would work for an app that does not exist yet.

### Step 4: teach an app the protocol once

The last piece is the client in the chat app. It asks every server for its tools, remembers which server each one came from, and passes requests on. It must not contain the name of any tool.

<py-cell id="s4-client" title="Step 4 · one client, any server" uses="mcp_wiring">
<script type="text/x-python" data-part="starter">
def my_chat_client(servers):
    definitions, route = [], {}
    for server in servers:
        for tool in ____:                                     # ask this server for its tools
            definitions.append({"name": tool["name"], "description": tool["description"],
                                "input_schema": tool["inputSchema"]})     # the chat app's spelling
            route[tool["name"]] = server

    def run(request):
        server = ____                                         # who offers this tool?
        result = server("tools/call", {"name": request["name"], "arguments": request["input"]})
        return {"type": "tool_result", "tool_use_id": request["id"],
                "content": text_of(result), "is_error": result["isError"]}
    return definitions, run

servers = [runbook_server, deploys_server, tickets_server]
definitions, run = my_chat_client(servers)
print("the model is offered:", [d["name"] for d in definitions])

_, run_editor = connect_editor(servers)                       # the editor's client is given
for tool in ABOUT:
    for app, runner in (("chat", run), ("editor", run_editor)):
        print(f"{app:7}{tool:13}", answer_text(runner(ask(app, tool, "checkout"))))
print("pieces: 3 servers + 2 clients = 5")
</script>
<script type="text/x-python" data-part="solution">
def my_chat_client(servers):
    definitions, route = [], {}
    for server in servers:
        for tool in server("tools/list", {})["tools"]:        # ask this server for its tools
            definitions.append({"name": tool["name"], "description": tool["description"],
                                "input_schema": tool["inputSchema"]})     # the chat app's spelling
            route[tool["name"]] = server

    def run(request):
        server = route[request["name"]]                       # who offers this tool?
        result = server("tools/call", {"name": request["name"], "arguments": request["input"]})
        return {"type": "tool_result", "tool_use_id": request["id"],
                "content": text_of(result), "is_error": result["isError"]}
    return definitions, run

servers = [runbook_server, deploys_server, tickets_server]
definitions, run = my_chat_client(servers)
print("the model is offered:", [d["name"] for d in definitions])

_, run_editor = connect_editor(servers)                       # the editor's client is given
for tool in ABOUT:
    for app, runner in (("chat", run), ("editor", run_editor)):
        print(f"{app:7}{tool:13}", answer_text(runner(ask(app, tool, "checkout"))))
print("pieces: 3 servers + 2 clients = 5")
</script>
<script type="text/x-python" data-part="check">
_defs, _run = my_chat_client([runbook_server, deploys_server, tickets_server])
assert [d["name"] for d in _defs] == ["get_runbook", "last_deploy", "open_tickets"], f"The client should find three tools, one per server. Yours found {[d['name'] for d in _defs]}. Ask each server: server('tools/list', {{}})['tools']."
for _tool in ABOUT:
    for _service in ("checkout", "nope"):
        _want, _got = BY_HAND["chat"][_tool](ask("chat", _tool, _service)), _run(ask("chat", _tool, _service))
        assert _got == _want, f"For {_tool} and {_service!r} the hand-written adapter gives {_want}. Your client gives {_got}. Was the request sent to the server that offers this tool? Look it up: route[request['name']]."
ABOUT["restart_count"] = "Count the restarts of one service."
_defs, _run = my_chat_client([server_for("restart_count", lambda service: (f"{service}: 4 restarts", False))])
del ABOUT["restart_count"]
assert _run(ask("chat", "restart_count", "billing"))["content"] == "billing: 4 restarts", "A tool your client has never heard of should work too. Is a server or a tool name fixed in your code?"
</script>
<div data-hint>A server is a function here. Ask it with <code>server("tools/list", {})</code>. The tools are in the field <code>"tools"</code> of the answer.</div>
<div data-hint>The loop above filled <code>route</code>: tool name to server. So <code>route[request["name"]]</code>. <code>KeyError: 'get_runbook'</code> means the loop did not ask every server.</div>
</py-cell>

The check also connected a fourth tool that you had never seen. It worked, and you changed nothing. That is what the agreement gives you.

The editor's client, given in step 4, does the same job in its app's shape. It parses `arguments` before the call. It answers with the `function_call_output` of step 2, and puts `Error: ` in front of the text when `isError` is true.

## Break it

<break-it id="b1">

**Experiment 1: a tool changes.** The deploys team ships version 2 of their program. The option `--service` is now called `--name`. Nobody told the app teams.

<predict-q id="b1-p" kind="number" answer="2">

Both ways are in use, by hand and through the protocol. Look at the protocol way only. Before anyone fixes anything, how many of the two apps lose the deploys tool?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · one tool changes" uses="mcp_wiring">
<script type="text/x-python" data-part="starter">
def report(label, run_chat, run_editor):
    print(label)
    print("   chat:  ", answer_text(run_chat(ask("chat", "last_deploy", "checkout"))))
    print("   editor:", answer_text(run_editor(ask("editor", "last_deploy", "checkout"))))

use_deploys_version(2)                                   # --service is now --name

report("by hand", BY_HAND["chat"]["last_deploy"], BY_HAND["editor"]["last_deploy"])
report("protocol", connect_chat([deploys_server])[1], connect_editor([deploys_server])[1])

fixed = server_for("last_deploy", lambda service: use_deploys(service, flag="--name"))     # one edit
report("protocol, after ONE edit in the server", connect_chat([fixed])[1], connect_editor([fixed])[1])
</script>
</py-cell>

<div slot="why">

**2.** Both apps lose the tool, the protocol way as well. A protocol does not stop a tool from breaking.

What it changes is where the repair is. By hand, two teams must each notice, edit and release: `chat_deploys` and `editor_deploys`. Through the protocol there is one edit, in the server, made by the people who changed the program. Both apps work again and neither was touched.

The same fact has a darker side. One bad edit in a server now reaches every app at once, as with any shared service.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: two servers, one name.** The tickets team and the wiki team each publish a server. Both call their tool `search`. Your client from step 4 connects to both, tickets first. The model asks for `search` and wants tickets.

<predict-q id="b2-p" kind="choice">

What happens?

- The client raises an error
- The tickets server answers
- <span data-correct>The wiki server answers</span>
- Both answer

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a name used twice" uses="mcp_wiring">
<script type="text/x-python" data-part="starter">
servers = two_search_servers()                           # tickets first, then wiki
definitions, run = connect_chat(servers.values())        # the same code as your step 4

for d in definitions:
    print("offered to the model:", d["name"], "·", d["description"])
request = {"type": "tool_use", "id": "toolu_1", "name": "search", "input": {"query": "timeout"}}
print("answer:", run(request))
</script>
</py-cell>

<div slot="why">

**The wiki server.** The second `search` replaced the first in `route`. Nothing failed: `is_error` is `False`, and five wiki pages come back where tickets were wanted.

The specification expects this. It says a name is unique only inside one server, and that a client that joins several servers "**SHOULD** implement a disambiguation strategy such as prefixing tool names with a server identifier". So the protocol gives you the rule and your host has to do the work. You build it in Go deeper.

</div>
</break-it>

<figure class="hand-note">
<svg viewBox="0 0 440 128" role="img" aria-label="A common belief, crossed out: MCP makes the model better at using tools. The right version: MCP carries the definition, and the words in it are still yours.">
  <text x="12" y="34" font-size="20">MCP makes the model use tools better</text>
  <path class="ink no" d="M6 29 L372 21"/>
  <text x="12" y="84" font-size="20">MCP carries the definition.</text>
  <text x="12" y="112" font-size="20">the words in it are still yours.</text>
  <path class="ink hl" d="M10 120 Q140 127 286 119"/>
</svg>
</figure>

## In real models

What we expect to last:

- **A shared interface turns a product into a sum.** The language server protocol did it for code editors before MCP did it for AI apps.
- **The model never sees the protocol.** It sees tool definitions in its own vendor's shape, as before. The host translates.
- **The host stays in charge.** It decides which servers to connect, which tools to show the model and which calls need a person. The specification says hosts enforce "security policies and consent requirements".
- **A server sees little.** The specification's design principle: "Servers should not be able to read the whole conversation, nor 'see into' other servers". A server gets the arguments of a call, and not the chat around it. The conversation history stays in the host.

<right-now checked="2026-12-26">

**Where MCP is today.** Read on the pages below on 26 December 2026. <claim-tag kind="documented"></claim-tag>

- **The current specification is dated 2026-07-28.** Anthropic published the first version on 25 November 2024.
- **It changed shape in that version.** Older tutorials open a connection with an `initialize` message and then keep a session. The key changes of 2026-07-28 say: "Make MCP stateless: remove the `initialize`/`notifications/initialized` handshake." The count in this lesson is the same in every version. The messages in the next lesson are not.
- **Apps on the client side**, as listed by the MCP documentation: the assistants Claude and ChatGPT, and development tools such as Visual Studio Code, Cursor and MCPJam. It says "many others". We did not test any of them.
- **Servers can offer more than tools.** The specification has three kinds. Tools are "model-controlled", resources (data such as files) are "application-controlled", and prompts (ready templates, such as slash commands) are "user-controlled".

Sources: [MCP specification 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28) · [key changes](https://modelcontextprotocol.io/specification/2026-07-28/changelog) · [server features](https://modelcontextprotocol.io/specification/2026-07-28/server) · [What is MCP?](https://modelcontextprotocol.io/docs/getting-started/intro) · [Anthropic's announcement](https://www.anthropic.com/news/model-context-protocol)

</right-now>

Anthropic's announcement gives the reason in one sentence: "Every new data source requires its own custom implementation, making truly connected systems difficult to scale." It wanted to replace "fragmented integrations with a single protocol". <claim-tag kind="documented"></claim-tag> You have now built both sides of that sentence.

The specification names its model too. It takes "some inspiration from the Language Server Protocol". Before that protocol, support for a programming language "must be repeated for each development tool", as its overview puts it. An editor that speaks it can use any language server, just as your client could use any tool server.

**What to do with this as an engineer**

1. Count before you choose. How many apps, how many tools, and who owns each?
2. One app and your own tools: call your functions. You can wrap them later.
3. A tool that other teams' apps should use: write one server, and do not write clients.
4. An app that should reach other people's tools: write one client, and no adapters.
5. Give every server you connect the same review as a new dependency. It runs code, and its descriptions go into your model's prompt.

## Go deeper

### Where the saving starts

Let `t` be the number of tools and `a` the number of apps. By hand you write `t × a` pieces, through a protocol `t + a`. When is the protocol cheaper?

$$t + a < t \times a$$

Move everything to one side and add 1 to both sides: `1 < t × a − t − a + 1`. The right side is `(t − 1) × (a − 1)`. So the rule is:

$$(t - 1)(a - 1) > 1$$

Check it. With one app, `a − 1` is 0, so the protocol never wins. With two and two, 1 × 1 = 1, which is a tie. With three tools and two apps, 2 × 1 = 2, and it wins by one piece.

That formula counts pieces that somebody writes. You care about the pieces that *you* write, and that is a different sum.

<py-cell id="d1-yours" title="Exercise · count your own pieces" uses="mcp_wiring">
<script type="text/x-python" data-part="starter">
def yours_by_hand(my_apps, all_tools):
    """You own the apps. Every tool they use needs an adapter in each app."""
    return my_apps * all_tools

def yours_with_protocol(my_apps, all_tools, servers_that_exist):
    """You write one client per app, and a server only for a tool that has none yet."""
    return ____

for my_apps, tools, exist in [(1, 3, 0), (1, 3, 3), (2, 10, 7), (1, 1, 1)]:
    hand, protocol = yours_by_hand(my_apps, tools), yours_with_protocol(my_apps, tools, exist)
    print(f"{my_apps} app(s), {tools:2} tools, {exist} servers exist:  by hand {hand:2}   protocol {protocol:2}   saved {hand - protocol}")

def first_win(my_apps, tools):
    """The smallest number of existing servers at which the protocol is cheaper for you. None if it never is."""
    for exist in range(tools + 1):
        if ____:
            return exist
    return None

print("1 app, 3 tools: wins from", first_win(1, 3), "existing servers")
print("1 app, 1 tool:  wins from", first_win(1, 1))
</script>
<script type="text/x-python" data-part="solution">
def yours_by_hand(my_apps, all_tools):
    """You own the apps. Every tool they use needs an adapter in each app."""
    return my_apps * all_tools

def yours_with_protocol(my_apps, all_tools, servers_that_exist):
    """You write one client per app, and a server only for a tool that has none yet."""
    return my_apps + (all_tools - servers_that_exist)

for my_apps, tools, exist in [(1, 3, 0), (1, 3, 3), (2, 10, 7), (1, 1, 1)]:
    hand, protocol = yours_by_hand(my_apps, tools), yours_with_protocol(my_apps, tools, exist)
    print(f"{my_apps} app(s), {tools:2} tools, {exist} servers exist:  by hand {hand:2}   protocol {protocol:2}   saved {hand - protocol}")

def first_win(my_apps, tools):
    """The smallest number of existing servers at which the protocol is cheaper for you. None if it never is."""
    for exist in range(tools + 1):
        if yours_with_protocol(my_apps, tools, exist) < yours_by_hand(my_apps, tools):
            return exist
    return None

print("1 app, 3 tools: wins from", first_win(1, 3), "existing servers")
print("1 app, 1 tool:  wins from", first_win(1, 1))
</script>
<script type="text/x-python" data-part="check">
assert yours_with_protocol(1, 3, 0) == 4, f"One app, three tools and no servers yet: 1 client + 3 servers = 4. Yours is {yours_with_protocol(1, 3, 0)}."
assert yours_with_protocol(1, 3, 3) == 1, f"If all three servers exist, you write only your client: 1. Yours is {yours_with_protocol(1, 3, 3)}. Subtract the servers that exist."
assert yours_with_protocol(2, 10, 7) == 5, f"Two clients and three missing servers make 5. Yours is {yours_with_protocol(2, 10, 7)}. The servers are shared by your apps, so do not multiply them by the number of apps."
assert first_win(1, 3) == 2, f"With one app and three tools, by hand costs 3. With 2 existing servers the protocol costs 2. With 1 it costs 3, a tie. So the first win is at 2. Yours is {first_win(1, 3)}. Cheaper means strictly less."
assert first_win(1, 1) is None, f"One app and one tool cost 1 by hand and at least 1 through the protocol, so there is never a win. Yours is {first_win(1, 1)}."
</script>
<div data-hint>You write one client per app: <code>my_apps</code>. You write a server only for the tools that have none: <code>all_tools - servers_that_exist</code>.</div>
<div data-hint>The condition compares your two functions: <code>yours_with_protocol(my_apps, tools, exist) &lt; yours_by_hand(my_apps, tools)</code>.</div>
</py-cell>

This is why a public protocol grows. For one app and three tools, the protocol costs you a piece when nobody else uses it. Once two of the three servers already exist, it saves you one. Every server that a stranger publishes moves you further to the cheap side. It also means that code you did not write now runs in your product. [MCP 7](#/l/10-agents/mcp-7-security) is about that.

The unit is crude. A piece here is one adapter, one server or one client, as if they were the same size. They are not. In the next lesson a client that follows the full protocol turns out to be more work than one adapter from step 1. An SDK (a library that contains the client and server code) hides most of it, and [MCP 3](#/l/10-agents/mcp-3-a-real-server) uses one.

### Pieces of code are not connections

The picture has a trap in it. The protocol is not a hub that messages pass through. There is no central machine.

The specification says each client "communicates with exactly one server". A host that uses three servers creates three clients while it runs. So with two apps and three servers there are **six** client connections at run time, although only two pieces of client code were written. Your `my_chat_client` hides this: it loops over the servers, and each turn of the loop is one connection.

| What you count | 3 tools, 2 apps |
|---|---|
| Adapters to write, by hand | 6 |
| Pieces to write, one protocol | 5 |
| Connections at run time, one protocol | 6 |

So MCP reduces what people write and maintain. It does not reduce traffic, processes or things that can be down. Compared with calling a function in your own process, it adds a step that can be slow or fail.

### Joining servers without mixing names

Experiment 2 sent a question about tickets to the wiki. The fix is in the host: give each server a label that you choose, and put it in front of every tool name before the model sees it.

Do not use the server's own name for this. The specification says that name "is not guaranteed to be unique across servers and **SHOULD NOT** be relied upon for disambiguation".

Keep the order stable too. The list of tools is text in your prompt. If the order changes between requests, a prompt cache (the provider's saved work for a prompt that starts the same way) can no longer match. The specification asks servers to return tools "in a deterministic order" for the same reason.

<py-cell id="d2-prefix" title="Exercise · one table for many servers" uses="mcp_wiring">
<script type="text/x-python" data-part="starter">
def join(servers):
    """servers: {label: server}. Returns the definitions for the model and a route: full name -> (server, its own name)."""
    definitions, route = [], {}
    for label in ____:                                    # the same order, whatever order the servers came in
        for tool in servers[label]("tools/list", {})["tools"]:
            full = ____                                   # label, two underscores, the tool's own name
            definitions.append({"name": full, "description": tool["description"], "input_schema": tool["inputSchema"]})
            route[full] = (servers[label], tool["name"])
    return definitions, route

def call(route, request):
    server, name = route[request["name"]]
    result = server("tools/call", {"name": ____, "arguments": request["input"]})    # which name does the SERVER know?
    return {"type": "tool_result", "tool_use_id": request["id"], "content": text_of(result), "is_error": result["isError"]}

definitions, route = join(two_search_servers())
print([d["name"] for d in definitions])
for name in route:
    print(name, "->", call(route, {"type": "tool_use", "id": "toolu_1", "name": name, "input": {"query": "timeout"}})["content"])
</script>
<script type="text/x-python" data-part="solution">
def join(servers):
    """servers: {label: server}. Returns the definitions for the model and a route: full name -> (server, its own name)."""
    definitions, route = [], {}
    for label in sorted(servers):                         # the same order, whatever order the servers came in
        for tool in servers[label]("tools/list", {})["tools"]:
            full = f"{label}__{tool['name']}"             # label, two underscores, the tool's own name
            definitions.append({"name": full, "description": tool["description"], "input_schema": tool["inputSchema"]})
            route[full] = (servers[label], tool["name"])
    return definitions, route

def call(route, request):
    server, name = route[request["name"]]
    result = server("tools/call", {"name": name, "arguments": request["input"]})    # which name does the SERVER know?
    return {"type": "tool_result", "tool_use_id": request["id"], "content": text_of(result), "is_error": result["isError"]}

definitions, route = join(two_search_servers())
print([d["name"] for d in definitions])
for name in route:
    print(name, "->", call(route, {"type": "tool_use", "id": "toolu_1", "name": name, "input": {"query": "timeout"}})["content"])
</script>
<script type="text/x-python" data-part="check">
_s = two_search_servers()
_d, _r = join(_s)
assert len(_r) == 2, f"Two servers with one tool each should give two routes. Yours has {len(_r)}: {list(_r)}. If there is one, both tools still have the same full name. Put the label in front."
assert list(_r) == ["tickets__search", "wiki__search"], f"Expected tickets__search and wiki__search. Yours: {list(_r)}. The name is the label, two underscores, then tool['name']."
_d2, _ = join(dict(reversed(list(_s.items()))))
assert _d2 == _d, "When the servers arrive in the other order, your list of definitions changes. That can cost you the prompt cache. Loop over sorted(servers)."
_seen = []
def _spy(method, params):
    if method == "tools/call":
        _seen.append(params["name"])
    return _s["tickets"](method, params)
_, _r3 = join({"tickets": _spy})
_out = call(_r3, {"type": "tool_use", "id": "t9", "name": "tickets__search", "input": {"query": "x"}})
assert _seen == ["search"], f"The server was called with the name {_seen}. It only knows its own name, 'search'. The prefix is yours, so take it off before you call: use `name` from the route."
assert _out["tool_use_id"] == "t9" and _out["content"] == "2 tickets for 'x'", f"The tickets server should answer under id t9. Yours: {_out}"
</script>
<div data-hint><code>sorted(servers)</code> gives the labels in alphabetical order.</div>
<div data-hint>The full name is <code>f"{label}__{tool['name']}"</code>. The server never sees it. It gets <code>name</code>, the second value in the route.</div>
</py-cell>

Before you choose a separator or long labels, check your model vendor's page for the characters and the length it accepts in a tool name.

### What a protocol does not give you

- **Good descriptions.** The server's author wrote them, and your model reads them. [Tools 1](#/l/10-agents/tool-design-names-and-descriptions) shows how much depends on those words. A host can hide a tool or write its own description.
- **Fewer tokens.** Every definition you pass on is still sent to the model and billed. A server with thirty tools brings thirty definitions, unless your host filters them.
- **Trust.** The specification says descriptions of tool behaviour "should be considered untrusted, unless obtained from a trusted server". It also says that MCP "cannot enforce these security principles at the protocol level".
- **Agreement on meaning.** Two servers can both offer `search`, with different ideas of what a search returns. The protocol fixes the shape, not the sense.
- **Stability.** A server can rename a tool tomorrow. Your client will discover the new name, and your prompt or your tests may still use the old one.

### Where the comparisons stop

The MCP documentation says: "Think of MCP like a USB-C port for AI applications." That is right about the plug: one shape, many devices. It is wrong about what happens after plugging in. A keyboard does the same thing in every laptop. A tool server's effect depends on whether a model decides to use it, and that depends on the words in its description and on every other tool in the list.

The comparison with a language server stops at the same place. An editor calls "go to definition" because a person clicked. Here a model chooses, and it can choose wrongly.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The right tool name, an answer from the wrong system | Two servers offer the same name | Log the server's label with every call. Refuse duplicates when you connect |
| "Unknown tool" from a server that has the tool | Your prefix was sent to the server | Log the name on both sides of the client |
| Input costs jumped after connecting one server | It offers many tools and you pass on all of them | Count the definitions, and their tokens, per server |
| Prompt cache hits fell to nothing | The order of tools changes between requests | Compare the tool list of two requests as text |
| The app works in one host and not in another | A client was written against one server's habits | Test the client against a server you did not write |
| One release broke every app | The shared server changed | Pin the server's version, and keep a small test per tool |

### In production

- **Treat a server like a dependency.** Pin its version, read what it can do, and know who maintains it.
- **Show the model only what it needs.** Keep an allow list of tools per server. A new tool that appears in `tools/list` should not reach your model before somebody has looked at it.
- **Give each connection a time limit**, and decide what the host does when one server is down. The other servers' tools should still work.
- **Log at the client.** It is the one place that sees every call: label, tool, arguments, `isError`, time taken.
- **Keep your own tools as plain functions.** The server is a thin wrapper around them. Then the same function serves your tests, your own app and the server.

### Harder exercises

1. Add a third app to step 4. It wants a request `{"tool": …, "args": …}` and a plain string back. How many lines did you write, and how many would it have been by hand for three tools?
2. Give `join` an allow list: `join(servers, allowed={"tickets": ["search"]})`. What should happen to a label that is not in the dictionary? Decide whether the default is "all" or "none", and defend it.
3. Change one server so that it raises an exception in `tools/list`. Make `my_chat_client` survive it and offer the tools of the others. What do you tell the model, if anything?
4. Your company has 4 apps and 12 tools. Seven of the tools have public servers. Compute the pieces by hand and through the protocol, first for everybody together and then only for your company.
5. Take a tool your team owns. Write down how each app reaches it today. Is there already a shared interface under another name, such as an internal HTTP API? What would an MCP server add to it?

### Interview questions

**Explain why MCP exists to someone who has only used tool calling.**
Tool calling defines how a model asks its app for a tool. It says nothing about how the app reaches a tool that somebody else wrote. Without an agreement every app needs an adapter for every tool, `t × a` of them. MCP is that agreement: a server per tool, a client per app, `t + a`.

**Your team has one app and five internal tools. Should you use MCP?**
On the count alone, no: five adapters against five servers and a client. Reasons to do it anyway would be other teams' apps that want the same tools, public servers you want to use, or tools that must run in a separate process. Without one of those, call the functions.

**Host, client, server: which is which, and how many of each?**
The host is the AI app. It creates one client per server, and each client talks to exactly one server. Two hosts with three servers each means six client connections, from two pieces of client code.

**A tool's backend changed and every app broke, though you use MCP. What did MCP buy you?**
The place of the repair. The server is the only code that knows the backend, so there is one edit and one release. The outage itself was not prevented, and it reached everyone at once. A test per tool in the server's own pipeline is what prevents it.

**Two servers expose a tool with the same name. What happens, and what should happen?**
The specification makes names unique only within a server. A naive client keeps one and silently routes calls to it. The host should prefix each name with a label it chose, map back before calling, and keep the order stable.

**Does MCP make the model better at using tools?**
No. The model sees the same kind of definitions as before. The quality of names, descriptions and errors still decides the result, and now a stranger may have written them.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="20 by hand, 9 through a protocol">

Four apps want five tools. How many pieces by hand, how many through one protocol, and what is the rule for when the protocol is cheaper?

<div slot="answer">

By hand 4 × 5 = 20. Through a protocol 4 + 5 = 9: five servers and four clients. The protocol is cheaper when (tools − 1) × (apps − 1) is more than 1. With one app it never is, unless other people already wrote the servers.

</div>
</recall-q>
<recall-q id="r2">

Name the three roles in MCP and say what each one knows and does not know.

<div slot="answer">

The host is the AI app: it talks to the model and decides what is allowed. A client lives in the host and speaks the protocol to exactly one server. It knows the app's shape and no tool. A server wraps a tool: it knows how the tool is called and nothing about the app or the conversation.

</div>
</recall-q>
<recall-q id="r3">

A tool changes the way it is called. What does the protocol change about that, and what does it not?

<div slot="answer">

Every app that uses the tool still breaks. The repair is one edit in the server and not one in each app. The protocol also does not fix two servers using one tool name, poor descriptions, token costs or trust.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="mcp-spec-2026-07-28,mcp-architecture-2026-07-28,anthropic-introducing-mcp,lsp-overview"></res-list>
