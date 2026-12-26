---
id: 10-agents/mcp-4-inspect-and-connect
title: MCP 4: Inspector, Claude Code and Codex
build: A test that names the first broken step between your start command and the model, and the configuration that connects one server to Claude Code and to Codex without writing a secret down.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["json-schema", "tool-calling-basics"]
widget: mcp-4-inspect-and-connect
sources:
  - MCP Inspector | https://modelcontextprotocol.io/docs/2026-07-28/tools/inspector | opened 2026-12-26
  - MCP Inspector, CLI client | https://modelcontextprotocol.io/docs/2026-07-28/tools/inspector/cli | opened 2026-12-26
  - MCP Inspector, Protocol eras | https://modelcontextprotocol.io/docs/2026-07-28/tools/inspector/protocol-eras | opened 2026-12-26
  - Claude Code, Connect Claude Code to tools via MCP | https://code.claude.com/docs/en/mcp | opened 2026-12-26
  - OpenAI, Codex, Model Context Protocol | https://learn.chatgpt.com/docs/extend/mcp?surface=cli | opened 2026-12-26
  - MCP Python SDK, Connect to a real host | https://py.sdk.modelcontextprotocol.io/get-started/real-host/ | opened 2026-12-26
---

In [MCP 3](#/l/10-agents/mcp-3-a-real-server) you wrote a server. Now an agent should use it, and the agent says "I don't have that tool". Is the server broken, the configuration, or the model? In this lesson you learn to test the server with no model at all, and then to hand it to two coding agents.

### What runs on this page

- **A toy computer: runs in the cells.** It has a shell, a coding agent and a deploy desk server. It starts no process. The server is the MiniServer of MCP 3, so the messages are real [[MCP|mcp]] messages.
- **Commands for your computer: shown, not run.** They are copied from the official documentation, or combined from it, and each block says which. We ran none of them.
- **No model runs.** Deploys, tokens and folders are made up.

## Predict

You wrote `server.py` and you test it in its own folder with `python3 server.py`. It starts and waits, as it should. You register exactly that command in your coding agent. You open the agent in another project, and it says that the server failed.

<predict-q id="p-why" kind="choice">

What is the most likely reason?

- The model does not understand the tool's description
- <span data-correct>The agent runs the command from another folder, and there is no `server.py` there</span>
- The agent speaks another version of the protocol

<div slot="reveal">

**Another folder.** The agent starts your program from its own working directory. The SDK's documentation calls a relative path "the single most common failure". The model has seen nothing yet: it cannot misunderstand a server that never started.

</div>
</predict-q>

## Play

Start the same server in different ways. The five lines at the bottom are a ladder: each step needs the one above it.

1. Send it as it is. Then change **who starts it** to the coding agent. Which step breaks?
2. Give the full path. Something else breaks. Read the message and repair it.
3. With everything repaired, choose the file `noisy.py`, and after that the tool `last_deploys` with an s. How far does each one climb?

<mcp-bench id="bench"></mcp-bench>

The player climbs the ladder with your last run. It stops once to ask you something.

<flow-player flow="mcp-ladder" input-from="#bench" title="From a start command to the model"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="A ladder with five steps from bottom to top: start, connect, list, call, model. The first four can be tested without a model.">
  <path class="ink" d="M40 236 L40 26 M130 236 L130 26"/>
  <path class="ink" d="M40 212 L130 212 M40 168 L130 168 M40 124 L130 124 M40 80 L130 80"/>
  <path class="ink hl" d="M40 38 L130 38"/>
  <text x="146" y="218" font-size="19">1 start</text>
  <text x="146" y="174" font-size="19">2 connect</text>
  <text x="146" y="130" font-size="19">3 list</text>
  <text x="146" y="86" font-size="19">4 call</text>
  <text x="146" y="44" font-size="19">5 the model</text>
  <text x="146" y="240" font-size="14" class="soft">1 to 4: no model needed</text>
</svg>
</figure>

A local [[MCP server|mcp-server]] is a program that somebody else starts. Your agent runs a **start command**, writes to the program's standard input and reads its standard output. So "connect a server" means one thing: put the start command, and what it needs, into the agent's settings.

Between that command and a useful answer there are five steps:

1. **Start.** The program is found and stays alive.
2. **Connect.** The first line it writes is a protocol message.
3. **List.** The tool is in `tools/list`.
4. **Call.** `tools/call` gives a result that is not an error.
5. **Model.** The model picks the tool, with the right arguments.

It is like a service that does not answer: you check DNS, the port, the health check and one request by hand before you blame the caller. The comparison stops at step 5. A caller in code asks for what you wrote. A model decides.

This is the order in which you **test**. When a real question comes, the model picks the tool first, and only then is `tools/call` sent.

The **[[MCP Inspector|mcp-inspector]]** is the official tool for steps 1 to 4. You play the client: list, call, look at the raw messages. It has a page in the browser, a terminal screen, and a command line for scripts.

**From the documentation, not run by us.** `node path/to/server/index.js` stands for any start command:

```bash
# a page in the browser
npx @modelcontextprotocol/inspector node path/to/server/index.js

# the command line: one request, then exit
npx @modelcontextprotocol/inspector --cli node path/to/server/index.js --method tools/list
```

<predict-q id="p-green" kind="choice">

In the Inspector, every tool answers correctly. What do you know now?

- The agent will use the server correctly
- <span data-correct>The server works when it is started from your shell. The agent may start it differently</span>
- Nothing, because no model was involved

<div slot="reveal">

**It works from your shell.** Your shell has your folder and your variables. The agent has its own. Steps 1 to 4 must be right again in the agent, and step 5 has not been tested at all.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 470 178" role="img" aria-label="The same start command in two places. Your shell runs it in the desk folder with the token set. The agent runs it in the shop folder without the token. So give the full path and name the token.">
  <text x="12" y="28" font-size="18">python3 server.py</text>
  <path class="ink" d="M160 22 L206 22 M194 14 L208 22 L194 30"/>
  <text x="220" y="28" font-size="16" class="soft">same words, two places</text>
  <text x="12" y="74" font-size="18">your shell</text>
  <text x="140" y="74" font-size="17">in /work/desk, token set</text>
  <text x="380" y="74" font-size="18">works</text>
  <text x="12" y="110" font-size="18">the agent</text>
  <text x="140" y="110" font-size="17">in /work/shop, no token</text>
  <text x="380" y="110" font-size="18">dies</text>
  <path class="ink no" d="M10 116 L92 104"/>
  <text x="12" y="158" font-size="19">so: full path, and name what it needs</text>
  <path class="ink hl" d="M10 166 Q160 174 318 165"/>
</svg>
</figure>

## Code along

Three steps. Each cell has gaps marked `____`. Already loaded: the toy computer. `start(entry, place)` runs a start command and returns a session. `SHELL` and `AGENT` are the two places. In our toy, the agent passes on only the variable `PATH`, unless the entry names another one. That rule is ours. Claude Code's MCP page does not say which of your variables it passes by itself, so name each one that your server needs.

### Step 1: a test that a script can read

A person sees that an answer is an error. A build server sees only an [[exit code|exit-code]]: 0 means good, everything else stops the build. The Inspector's command line reports each kind of failure with a number and a name. Three kinds matter here:

| What happened | Exit code | Name |
|---|---|---|
| The server ended before it answered | 14 | `server_exited` |
| The whole request was refused: the answer has `error` | 5 | `server_error` |
| The tool ran and failed: `isError` is true | 5 | `tool_is_error` |

<py-cell id="s1-verdict" title="Step 1 · from an answer to an exit code" uses="mcp_messages,mcp_kit,mcp_connect">
<script type="text/x-python" data-part="starter">
def verdict(answer):
    if answer is None:                              # no answer at all
        return 14, "server_exited"
    if ____:                                        # the request was refused
        return 5, "server_error"
    if ____:                                        # tools/list has no isError field
        return 5, "tool_is_error"
    return 0, "ok"

session = start({"command": "python3", "args": ["server.py"]}, SHELL)
for method, params in [("tools/list", {}),
                       ("tools/call", {"name": "last_deploy", "arguments": {"service": "checkout"}}),
                       ("tools/call", {"name": "last_deploy", "arguments": {"service": "nope"}}),
                       ("tools/call", {"name": "last_deploys", "arguments": {"service": "checkout"}})]:
    print(verdict(session.ask(method, params)), method, params)
</script>
<script type="text/x-python" data-part="solution">
def verdict(answer):
    if answer is None:                              # no answer at all
        return 14, "server_exited"
    if "error" in answer:                           # the request was refused
        return 5, "server_error"
    if answer["result"].get("isError"):             # tools/list has no isError field
        return 5, "tool_is_error"
    return 0, "ok"

session = start({"command": "python3", "args": ["server.py"]}, SHELL)
for method, params in [("tools/list", {}),
                       ("tools/call", {"name": "last_deploy", "arguments": {"service": "checkout"}}),
                       ("tools/call", {"name": "last_deploy", "arguments": {"service": "nope"}}),
                       ("tools/call", {"name": "last_deploys", "arguments": {"service": "checkout"}})]:
    print(verdict(session.ask(method, params)), method, params)
</script>
<script type="text/x-python" data-part="check">
_s = start({"command": "python3", "args": ["server.py"]}, SHELL)
_call = lambda name, service: _s.ask("tools/call", {"name": name, "arguments": {"service": service}})
try:
    _list = verdict(_s.ask("tools/list"))
except KeyError as e:
    raise AssertionError(f"KeyError {e}: the answer of tools/list has no isError. Use answer['result'].get('isError'), which gives None when the field is missing.")
assert _list == (0, "ok"), f"tools/list worked, so it should be (0, 'ok'). You returned {_list}."
assert verdict(_call("last_deploy", "checkout")) == (0, "ok"), "This call worked: isError is there and it is False. Look at the value of isError, not only whether the field exists."
assert verdict(_call("last_deploy", "nope")) == (5, "tool_is_error"), f"The tool said that it failed: isError is true. You returned {verdict(_call('last_deploy', 'nope'))}. A build that sees 0 here goes green over a broken tool."
try:
    _refused = verdict(_call("last_deploys", "checkout"))
except KeyError:
    raise AssertionError("A refused request has no 'result' at all. Test for \"error\" in answer first.")
assert _refused == (5, "server_error"), f"There is no tool last_deploys, so the answer has an 'error' field. You returned {_refused}."
</script>
<div data-hint>The answer is a dictionary with either <code>"result"</code> or <code>"error"</code>: <code>"error" in answer</code>.</div>
<div data-hint><code>answer["result"].get("isError")</code> is <code>True</code>, <code>False</code> or, when the field is missing, <code>None</code>. <code>KeyError: 'isError'</code> means that you wrote square brackets, and <code>KeyError: 'result'</code> that you did not catch the refused request first.</div>
</py-cell>

Two different failures share the number 5, so the name matters. The real tool writes it to standard error as one line of JSON. For an unknown tool the documentation gives the name `tool_not_found`. Our short version does not make that difference.

### Step 2: one start command, two agents

Claude Code reads JSON. Codex reads [[TOML|toml]], another format for settings. The content is the same: a command, its arguments, and which variables to pass. The token must **not** be written into the file, because a team shares it through git. Both formats can name a variable instead:

- Claude Code: `"env": {"DESK_TOKEN": "${DESK_TOKEN}"}`. The text `${…}` is replaced by the value when the server starts.
- Codex: `env_vars = ["DESK_TOKEN"]`. A list of names to forward.

<py-cell id="s2-config" title="Step 2 · write both entries" uses="mcp_messages,mcp_kit,mcp_connect">
<script type="text/x-python" data-part="starter">
import json, posixpath, tomllib

LAUNCH = {"command": "python3", "file": "server.py", "folder": "/work/desk", "secrets": ["DESK_TOKEN"]}

def full_path(launch):
    return ____                                          # posixpath.join puts a folder and a file together

def claude_entry(launch):
    return {"command": launch["command"], "args": [full_path(launch)],
            "env": {name: ____ for name in launch["secrets"]}}          # "${NAME}", not the value

def codex_table(name, launch):
    return "\n".join([f"[mcp_servers.{name}]",
                      f"command = {json.dumps(launch['command'])}",
                      f"args = {json.dumps([full_path(launch)])}",
                      f"env_vars = {json.dumps(____)}"])                # the names only

print(json.dumps({"mcpServers": {"desk": claude_entry(LAUNCH)}}, indent=2))
print()
print(codex_table("desk", LAUNCH))
</script>
<script type="text/x-python" data-part="solution">
import json, posixpath, tomllib

LAUNCH = {"command": "python3", "file": "server.py", "folder": "/work/desk", "secrets": ["DESK_TOKEN"]}

def full_path(launch):
    return posixpath.join(launch["folder"], launch["file"])

def claude_entry(launch):
    return {"command": launch["command"], "args": [full_path(launch)],
            "env": {name: "${" + name + "}" for name in launch["secrets"]}}

def codex_table(name, launch):
    return "\n".join([f"[mcp_servers.{name}]",
                      f"command = {json.dumps(launch['command'])}",
                      f"args = {json.dumps([full_path(launch)])}",
                      f"env_vars = {json.dumps(launch['secrets'])}"])

print(json.dumps({"mcpServers": {"desk": claude_entry(LAUNCH)}}, indent=2))
print()
print(codex_table("desk", LAUNCH))
</script>
<script type="text/x-python" data-part="check">
_claude, _text = claude_entry(LAUNCH), codex_table("desk", LAUNCH)
assert RIGHT_TOKEN not in json.dumps(_claude) + _text, "The token itself is in the file. Everybody who can read the repository can now use it. Write its name."
_codex = tomllib.loads(_text)["mcp_servers"]["desk"]
for _who, _entry in (("Claude Code", _claude), ("Codex", _codex)):
    try:
        _session = start(_entry, AGENT)
    except Died as e:
        raise AssertionError(f"The {_who} entry does not start from the agent's folder: {e}. A path must be complete: folder and file. The variable must be named.")
    _r = _session.ask("tools/call", {"name": "last_deploy", "arguments": {"service": "checkout"}})["result"]
    assert not _r["isError"], f"The {_who} entry starts, and the call fails: {_r['content'][0]['text']} The server got the text {_entry.get('env')} as its token. Claude Code wants a dollar sign AND braces: ${{DESK_TOKEN}}."
_two = {**LAUNCH, "secrets": ["DESK_TOKEN", "REGION"]}
assert claude_entry(_two)["env"] == {"DESK_TOKEN": "${DESK_TOKEN}", "REGION": "${REGION}"}, "With two variables, each one needs its own reference. Build it from name."
assert tomllib.loads(codex_table("desk", _two))["mcp_servers"]["desk"]["env_vars"] == ["DESK_TOKEN", "REGION"], "env_vars should hold all names: launch['secrets']."
</script>
<div data-hint><code>posixpath.join(launch["folder"], launch["file"])</code> gives <code>/work/desk/server.py</code>.</div>
<div data-hint>In an f-string braces have a meaning, so put the text together by hand: <code>"${" + name + "}"</code>. The last gap is <code>launch["secrets"]</code>.</div>
</py-cell>

Both entries start in the toy agent, from the wrong folder, with the right token. On your computer you can let a command write the entry.

**Claude Code and Codex, combined from their documentation and the SDK's start command, not run by us:**

```bash
claude mcp add desk -- uv run --with "mcp[cli]" mcp run /absolute/path/to/server.py
codex  mcp add desk -- uv run --with "mcp[cli]" mcp run /absolute/path/to/server.py
```

Everything after `--` is your start command. Then check: `claude mcp get desk` or `codex mcp list` in the shell, and `/mcp` inside either agent. Claude Code's `Added …` line only means that the entry was written. It says nothing about the server.

### Step 3: name the first broken step

Now the tool that you will really use. It climbs the ladder and stops at the first step that breaks. A `Died` error means that the process ended. A `Garbled` error means that the first line was not a message.

<py-cell id="s3-climb" title="Step 3 · climb until something breaks" uses="mcp_messages,mcp_kit,mcp_connect">
<script type="text/x-python" data-part="starter">
def climb(entry, place, name, arguments):
    try:
        session = start(entry, place)
        session.ask("server/discover")
    except Died as error:
        return ____, str(error)                                   # which step?
    except Garbled as error:
        return ____, str(error)
    offered = [tool["name"] for tool in session.ask("tools/list")["result"]["tools"]]
    if ____:
        return "list", f"{name} is not in {offered}"
    answer = session.ask("tools/call", {"name": name, "arguments": arguments})
    if ____:                                                      # verdict(answer) gives (code, name)
        return "call", answer["result"]["content"][0]["text"]
    return "model", "the server works. Look at what the model reads"

good = {"command": "python3", "args": ["/work/desk/server.py"], "env": {"DESK_TOKEN": "${DESK_TOKEN}"}}
checkout = {"service": "checkout"}
for label, entry, name in [("relative path", {**good, "args": ["server.py"]}, "last_deploy"),
                           ("no token", {**good, "env": {}}, "last_deploy"),
                           ("a greeting", {**good, "args": ["/work/desk/noisy.py"]}, "last_deploy"),
                           ("wrong name", good, "last_deploys"),
                           ("wrong token", {**good, "env": {"DESK_TOKEN": "${DESK_TOKN}"}}, "last_deploy"),
                           ("all good", good, "last_deploy")]:
    print(f"{label:14}", climb(entry, AGENT, name, checkout))
</script>
<script type="text/x-python" data-part="solution">
def climb(entry, place, name, arguments):
    try:
        session = start(entry, place)
        session.ask("server/discover")
    except Died as error:
        return "start", str(error)
    except Garbled as error:
        return "connect", str(error)
    offered = [tool["name"] for tool in session.ask("tools/list")["result"]["tools"]]
    if name not in offered:
        return "list", f"{name} is not in {offered}"
    answer = session.ask("tools/call", {"name": name, "arguments": arguments})
    if verdict(answer)[0] != 0:                                   # verdict(answer) gives (code, name)
        return "call", answer["result"]["content"][0]["text"]
    return "model", "the server works. Look at what the model reads"

good = {"command": "python3", "args": ["/work/desk/server.py"], "env": {"DESK_TOKEN": "${DESK_TOKEN}"}}
checkout = {"service": "checkout"}
for label, entry, name in [("relative path", {**good, "args": ["server.py"]}, "last_deploy"),
                           ("no token", {**good, "env": {}}, "last_deploy"),
                           ("a greeting", {**good, "args": ["/work/desk/noisy.py"]}, "last_deploy"),
                           ("wrong name", good, "last_deploys"),
                           ("wrong token", {**good, "env": {"DESK_TOKEN": "${DESK_TOKN}"}}, "last_deploy"),
                           ("all good", good, "last_deploy")]:
    print(f"{label:14}", climb(entry, AGENT, name, checkout))
</script>
<script type="text/x-python" data-part="check">
_good = {"command": "python3", "args": ["/work/desk/server.py"], "env": {"DESK_TOKEN": "${DESK_TOKEN}"}}
_a = {"service": "checkout"}
def _rung(entry, name="last_deploy", arguments=_a):
    try:
        return climb(entry, AGENT, name, arguments)[0]
    except (KeyError, TypeError) as e:
        raise AssertionError(f"climb stopped with {type(e).__name__}: {e}. A tool that is not in the list must be caught before the call, and verdict returns a pair: compare verdict(answer)[0].")
assert _rung({**_good, "args": ["server.py"]}) == "start", f"The process ended at once, so the first step, 'start', is broken. You said {_rung({**_good, 'args': ['server.py']})!r}."
assert _rung({**_good, "args": ["/work/desk/noisy.py"]}) == "connect", "noisy.py is alive and its first line is not a message. That is the step 'connect'."
assert _rung(_good, "last_deploys") == "list", "last_deploys is not offered: name not in offered."
assert _rung(_good, arguments={"service": "nope"}) == "call", "The tool answered with isError true. A pair is always true in Python, so take the first part and compare it: verdict(answer)[0] != 0."
assert _rung(_good) == "model", f"Everything works here, so only the model is left. You said {_rung(_good)!r}. Is your last test the wrong way round?"
</script>
<div data-hint><code>Died</code> belongs to <code>"start"</code>, <code>Garbled</code> to <code>"connect"</code>.</div>
<div data-hint>The other two are <code>name not in offered</code> and <code>verdict(answer)[0] != 0</code>. <code>KeyError: 'result'</code> means that a tool which is not in the list was called all the same.</div>
</py-cell>

Look at "wrong token". `${DESK_TOKN}` has a typing mistake, so there is no value for it. The entry still loads, and the server gets the text `${DESK_TOKN}` itself as its token. It starts, it lists its tools, and it fails only at the first call. Claude Code's documentation describes the same behaviour: a missing variable gives a warning in `claude mcp list`, and the text is used as it is.

## Break it

<break-it id="b1">

**Experiment 1: the repair that changes nothing.** Last month you added `desk` in one project, for yourself only, and forgot the token. Today you add a complete entry with the same name for all your projects. In Claude Code these are two **scopes**: *local* (this project, only you) and *user* (all your projects).

<predict-q id="b1-p" kind="choice">

You open the agent in that project. What happens?

- It works: the newer entry wins
- It works: the token is taken from the new entry and the rest from the old one
- <span data-correct>The server dies: only the old entry is used</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · one name, two entries" uses="mcp_messages,mcp_kit,mcp_connect">
<script type="text/x-python" data-part="starter">
old = {"command": "python3", "args": ["/work/desk/server.py"]}
new = {"command": "python3", "args": ["/work/desk/server.py"], "env": {"DESK_TOKEN": "${DESK_TOKEN}"}}

# pick() copies the documented order: local, then project, then user. The first one wins as a whole.
for label, local in [("both entries", {"desk": old}), ("old one removed", {})]:
    scope, entry = pick("desk", local=local, project={}, user={"desk": new})
    print(f"{label:16} uses {scope:5} ->", climb(entry, AGENT, "last_deploy", {"service": "checkout"}))
</script>
</py-cell>

<div slot="why">

**It dies with `DESK_TOKEN is not set`.** Claude Code's order is local, project, user. The documentation adds: "The entire server entry from that source is used; fields are not merged across scopes."

This is the settings file that shadows another one, as you know it from `git config` or a shell profile. There, single values are usually merged. Here they are not. `claude mcp get desk` shows what is used, and `claude mcp list` warns when one name has different endpoints in several scopes. Remove the old one with `claude mcp remove desk --scope local`.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a healthy server that the Inspector cannot open.** Our MiniServer speaks only the newest protocol revision, 2026-07-28. That revision removed the opening handshake, `initialize`. The Inspector has a setting with three values: `legacy` sends the old handshake, `modern` uses only the new way, `auto` tries the new way first and then the old one.

<predict-q id="b2-p" kind="number" answer="2" accept="2|two">

With how many of the three settings does our server connect?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · three ways to say hello" uses="mcp_messages,mcp_kit,mcp_connect">
<script type="text/x-python" data-part="starter">
entry = {"command": "python3", "args": ["/work/desk/server.py"], "env": {"DESK_TOKEN": "${DESK_TOKEN}"}}
for era in ("legacy", "auto", "modern"):
    print(f"{era:7}", open_with(start(entry, AGENT), era))
</script>
</py-cell>

<div slot="why">

**2.** `auto` and `modern` connect. `legacy` fails, with `Missing required _meta fields`, because an old greeting does not carry what every new request must carry.

The trap: **`legacy` is the Inspector's default**, on purpose. Its documentation says that a debugging tool "must not auto-probe", because the extra request would appear in the messages you came to read. So a server that speaks only the new revision looks dead in a fresh Inspector. Add `--protocol-era modern`.

A server made with the Python SDK answers both ways, so there you see no failure. You see something quieter: with the default setting you are testing the old way, and a new agent may use the other one. Test the way your agent will take.

</div>
</break-it>

## In real models

What we expect to last:

- **A local server is a start command.** Its folder and its variables belong to whoever starts it.
- **Climb from below.** Start, connect, list, call. Only then look at the model.
- **A configuration names a secret and never holds it.**

<right-now checked="2026-12-26">

**The tools today.** Read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| | Claude Code | Codex |
|---|---|---|
| File | `.mcp.json` in the project (shared), `~/.claude.json` (yours) | `~/.codex/config.toml`, or `.codex/config.toml` in a trusted project |
| Add from the shell | `claude mcp add` | `codex mcp add` |
| Time to start | 30 seconds (`MCP_TIMEOUT`) | 10 seconds (`startup_timeout_sec`) |
| Time for one call | About 28 hours, and 30 minutes of silence for a local server | 60 seconds (`tool_timeout_sec`) |
| Offer fewer tools | Permission rules | `enabled_tools`, `disabled_tools` |
| Text that is cut | Server instructions after 4,096 characters. Tool descriptions after 16,384, or 4,096 when they are loaded at the start | Advice: make the first 512 characters of the instructions complete in themselves |

**MCP Inspector** 2.20.0, published 18 December 2026. It needs Node.js 22.23.4, 24.22.1 or 26.12.1, or newer in the same line.

Sources: [Claude Code](https://code.claude.com/docs/en/mcp) · [Codex](https://learn.chatgpt.com/docs/extend/mcp?surface=cli) · [Inspector](https://modelcontextprotocol.io/docs/2026-07-28/tools/inspector) · [npm](https://www.npmjs.com/package/@modelcontextprotocol/inspector)

</right-now>

The two time limits differ a lot. A tool that needs two minutes works in Claude Code and is stopped by Codex, with the default settings of both. In Codex, set `tool_timeout_sec` in that server's table to more seconds than your longest call takes.

**What to do with this as an engineer**

1. Run the start command by hand first. A healthy stdio server prints nothing and waits.
2. Then the Inspector: list, one good call, one call that must fail.
3. Then the agent. Ask for something that needs the tool, and look at which tool was called and with what.
4. Put step 2 into your build, with the command line and its exit codes.

## Go deeper

### Test it in your build

**From the Inspector's documentation, not run by us.** It fails the build when the server cannot be reached or does not offer the tool `get_weather`:

```bash
set -euo pipefail

mcp-inspector --cli --config ./ci-servers.json --server my-server \
  --stored-auth-only --method tools/list --format json \
  | jq -e '.result.tools | map(.name) | index("get_weather")' > /dev/null
```

`--format json` prints one JSON object and nothing else. `--stored-auth-only` never opens a browser: without a stored login the run fails at once with code 3. `mcp-inspector` is the installed command. Without an installation, write `npx @modelcontextprotocol/inspector` in its place, and pin the version, so that a new release cannot change your build overnight.

| Code | Meaning | Whose problem |
|---|---|---|
| 1 | The command line was wrong | The test |
| 3 | Login needed or refused | The credentials |
| 4 | Server not reachable | The network or the deployment |
| 5 | The server said no | The server, or the arguments |
| 14 | The local server never came up | The start command |

This split is worth more than one red cross. A job can repeat after a 4, and it must not repeat after a 5.

<figure class="hand-note">
<svg viewBox="0 0 470 126" role="img" aria-label="Exit code 4, nobody answered: try again. Exit code 5, the server said no: stop and read.">
  <text x="12" y="34" font-size="19">4  nobody answered</text>
  <path class="ink" d="M196 28 L240 28 M229 21 L242 28 L229 35"/>
  <text x="256" y="34" font-size="19">try again</text>
  <text x="12" y="78" font-size="19">5  the server said no</text>
  <path class="ink" d="M196 72 L240 72 M229 65 L242 72 L229 79"/>
  <text x="256" y="78" font-size="19">stop, and read why</text>
  <path class="ink hl" d="M254 86 Q330 94 414 85"/>
  <text x="12" y="116" font-size="15" class="soft">asking again does not change a no</text>
</svg>
</figure>

The [in-memory tests of MCP 3](#/l/10-agents/mcp-3-a-real-server) are faster and check your functions. They skip the start command, so they cannot see steps 1 and 2. Keep both.

### Text on the command line, types in the schema

`--tool-arg count=1` is text. Should the server get `1` or `"1"`? The Inspector asks the tool's schema. This matters: a postcode `01234` that becomes a number loses its first digit, and version `1.10` becomes `1.1`. Build the documented rule.

- A key that the schema calls a `string` keeps the text.
- A key with another type is read as JSON. If it does not parse, that is an error which names the key.
- A key that the schema does not know is read as JSON if possible, and else stays text.

<py-cell id="d1-typed" title="Exercise · key=value, with the right type" uses="mcp_messages,mcp_kit,mcp_connect">
<script type="text/x-python" data-part="starter">
import json

def typed(schema, text):
    key, value = text.split(____)                         # only the FIRST = separates: a value may hold one too
    known = schema["properties"].get(key)
    if ____:                                              # the schema says string
        return key, value
    try:
        return key, json.loads(value)
    except ValueError:
        if known:
            raise ValueError(f"{key} must be of type {known['type']}")
        return ____                                       # unknown key, not JSON

schema = {"properties": {"zip": {"type": "string"}, "count": {"type": "integer"}, "options": {"type": "object"}}}
for text in ["zip=01234", "count=1", 'options={"format": "json"}', "note=hello", "extra=7"]:
    print(f"{text:28}", typed(schema, text))
</script>
<script type="text/x-python" data-part="solution">
import json

def typed(schema, text):
    key, value = text.split("=", 1)                       # only the FIRST = separates: a value may hold one too
    known = schema["properties"].get(key)
    if known and known["type"] == "string":               # the schema says string
        return key, value
    try:
        return key, json.loads(value)
    except ValueError:
        if known:
            raise ValueError(f"{key} must be of type {known['type']}")
        return key, value                                 # unknown key, not JSON

schema = {"properties": {"zip": {"type": "string"}, "count": {"type": "integer"}, "options": {"type": "object"}}}
for text in ["zip=01234", "count=1", 'options={"format": "json"}', "note=hello", "extra=7"]:
    print(f"{text:28}", typed(schema, text))
</script>
<script type="text/x-python" data-part="check">
_schema = {"properties": {"zip": {"type": "string"}, "count": {"type": "integer"}}}
assert typed(_schema, "zip=10001") == ("zip", "10001"), f"The schema calls zip a string, so it stays text. You returned {typed(_schema, 'zip=10001')}."
assert typed(_schema, "count=1") == ("count", 1), f"count is an integer: 1, not '1'. You returned {typed(_schema, 'count=1')}."
try:
    _eq = typed(_schema, "zip=a=b")
except ValueError:
    raise AssertionError("'zip=a=b' has two equal signs. Split once: text.split('=', 1).")
assert _eq == ("zip", "a=b"), f"The value of zip=a=b is 'a=b'. You returned {_eq}."
assert typed(_schema, "note=hello") == ("note", "hello"), "An unknown key that is not JSON stays text: return key, value."
assert typed(_schema, "extra=7") == ("extra", 7), "An unknown key that parses as JSON is sent as JSON, so extra=7 is the number 7."
try:
    typed(_schema, "count=many")
    raise AssertionError("count=many is not an integer. This must be an error that names the key.")
except ValueError as e:
    assert "count" in str(e), "The error should name the key."
</script>
<div data-hint><code>text.split("=", 1)</code> cuts at the first equal sign only.</div>
<div data-hint>An unknown key gives <code>None</code>, so test <code>known and known["type"] == "string"</code>. The last gap is <code>key, value</code>.</div>
</py-cell>

An agent never uses this path: a model writes JSON arguments directly. So a mistake here is a mistake in your test, not in the server.

### Did the interface change?

A renamed argument breaks clients that you cannot see, as experiment 2 in MCP 3 showed. Save the answer of `tools/list` in your repository and compare every build with it. Not every difference is a break. Decide which ones stop the build.

<py-cell id="d2-diff" title="Exercise · breaking, or worth a look?" uses="mcp_messages,mcp_kit,mcp_connect">
<script type="text/x-python" data-part="starter">
def changes(old, new):
    """old, new: {tool name: definition}. Returns [(breaks a client?, sentence)]."""
    found = []
    for name, before in old.items():
        if name not in new:
            found.append((True, f"{name} is gone"))
            continue
        a, b = before["inputSchema"], new[name]["inputSchema"]
        for argument in a["properties"]:
            if ____:                                         # an argument that callers may send no longer exists
                found.append((True, f"{name}: {argument} is gone"))
        for argument in ____:                                # a caller from last month does not send this one
            if argument not in a["required"]:
                found.append((True, f"{name}: {argument} is now required"))
        if before["description"] != new[name]["description"]:
            found.append((____, f"{name}: new description"))  # no call breaks. The model may choose differently
    return found

def v1(service: str) -> str:
    """Get the last deploy."""
def v2(svc: str, limit: int = 1) -> str:
    """Get the newest deploys of a service."""
old, new = {"last_deploy": definition(v1)}, {"last_deploy": definition(v2)}
for breaks, sentence in changes(old, new):
    print("STOP " if breaks else "look ", sentence)
</script>
<script type="text/x-python" data-part="solution">
def changes(old, new):
    """old, new: {tool name: definition}. Returns [(breaks a client?, sentence)]."""
    found = []
    for name, before in old.items():
        if name not in new:
            found.append((True, f"{name} is gone"))
            continue
        a, b = before["inputSchema"], new[name]["inputSchema"]
        for argument in a["properties"]:
            if argument not in b["properties"]:              # an argument that callers may send no longer exists
                found.append((True, f"{name}: {argument} is gone"))
        for argument in b["required"]:                       # a caller from last month does not send this one
            if argument not in a["required"]:
                found.append((True, f"{name}: {argument} is now required"))
        if before["description"] != new[name]["description"]:
            found.append((False, f"{name}: new description"))  # no call breaks. The model may choose differently
    return found

def v1(service: str) -> str:
    """Get the last deploy."""
def v2(svc: str, limit: int = 1) -> str:
    """Get the newest deploys of a service."""
old, new = {"last_deploy": definition(v1)}, {"last_deploy": definition(v2)}
for breaks, sentence in changes(old, new):
    print("STOP " if breaks else "look ", sentence)
</script>
<script type="text/x-python" data-part="check">
def _a(service: str) -> str:
    """One."""
def _b(service: str, limit: int = 3) -> str:
    """One."""
def _c(service: str, limit: int) -> str:
    """One."""
def _d(service: str) -> str:
    """Two."""
_t = lambda f: {"t": definition(f)}
assert changes(_t(_a), _t(_a)) == [], "Nothing changed, so there is nothing to report."
assert changes(_t(_a), _t(_b)) == [], f"A new argument with a default value breaks nobody. You reported {changes(_t(_a), _t(_b))}. Go through b['required'], not through all of b['properties']."
assert changes(_t(_b), _t(_a)) == [(True, "t: limit is gone")], f"A caller may send limit, and now it is refused. Look for arguments of a that are not in b['properties']. You reported {changes(_t(_b), _t(_a))}."
assert changes(_t(_b), _t(_c)) == [(True, "t: limit is now required")], f"limit was optional and is now required. A caller that leaves it out fails. You reported {changes(_t(_b), _t(_c))}."
assert changes(_t(_c), _t(_b)) == [], f"limit was required and may now be left out. It still exists, so nobody breaks. You reported {changes(_t(_c), _t(_b))}. Look in b['properties'], which holds every argument."
assert changes(_t(_a), _t(_d)) == [(False, "t: new description")], "A new description breaks no call. Report it with False, so that a person looks at it."
</script>
<div data-hint>The first gap is <code>argument not in b["properties"]</code>.</div>
<div data-hint>The second is <code>b["required"]</code>, and the last one is <code>False</code>.</div>
</py-cell>

The rename gives two stops and one "look": `service is gone`, `svc is now required`, `new description`. The third line is the interesting one. No test of steps 1 to 4 can fail on a new description. A model can. Run your [tool-choice questions](#/l/10-agents/tool-design-names-and-descriptions) again when that line appears.

### A file in a repository that starts programs

`.mcp.json` is shared through git, and it contains commands. Whoever can change it can start a program on your colleague's computer. So Claude Code asks before it uses a server from that file, and shows `Pending approval` until you answer. Codex reads `.codex/config.toml` only in projects that you marked as trusted.

There is one gap that you should know: in runs without a person (`claude -p`), Claude Code cannot ask, and the documentation says that it "loads project-scoped servers without asking". For a build job that runs on code from strangers, the documentation names three ways to keep a server out: `disabledMcpjsonServers`, leaving out project settings with `--setting-sources`, or `--strict-mcp-config`, which loads only the servers you pass with `--mcp-config`.

Review a change to this file like a change to a build script. [MCP 7](#/l/10-agents/mcp-7-security) shows what a bad server can do once it runs.

A full path is different on each computer, so it does not belong in a shared file. The documentation has two ways out: `${VAR}` inside `args`, with a default such as `${DESK_HOME:-.}`, or a published package, whose start command needs no path at all.

### When step 5 is the broken one

The server passes steps 1 to 4 and the agent still does not use it. Check in this order:

1. **Is it offered?** In Claude Code, `/mcp` shows the number of tools of each server.
2. **Does the model see the definition?** Claude Code has *tool search* on by default: at the start the model gets only tool names and server instructions, and it loads a definition when it needs it. So the instructions and names must say what the server is for. [MCP 9](#/l/10-agents/mcp-9-when-not-to) counts the tokens of each way to offer a tool.
3. **Is the text cut?** Put the important words first. The limits are in the table above.
4. **Is another tool nearer?** An agent can also run shell commands. If `git log` answers the question, it may never need your tool.
5. **Then change the description**, and measure with a set of questions, not with one try.

### Trade-offs

| Choice | You get | You pay |
|---|---|---|
| Local scope | Private and quick to try | Hides a shared entry with the same name |
| Project file | The team has the same tools | A command from the repository runs on each computer |
| User scope | Everywhere available | Every project offers these tools, also where they make no sense |
| Many servers | Many abilities | More names to choose from, more programs to keep alive |
| Inspector in the build | Finds start and interface errors | Needs Node.js there, and does not test the model |

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Works in the shell, fails in the agent | A relative path, or a variable that only your shell has | Run the command from another folder |
| `uv: command not found` in the agent only | The agent's `PATH` is shorter | Use the full path that `which uv` prints |
| The connection breaks at the first message | Something printed to standard output before the server served | Run the command by hand. It must print nothing |
| A healthy server fails in the Inspector | A new-only server and the default `legacy` | `--protocol-era modern` |
| You changed the entry and nothing changed | Another scope wins, or the agent still has the old settings | `claude mcp get desk`, then restart the agent |
| An entry with a `url` is skipped | No `type` in Claude Code's JSON | Add `"type": "http"` |
| The flag of your server is refused | The `--` before the start command is missing | Put it back |
| Listed and never used | Step 5: names, instructions, description | Ask for the tool by name once |

### Harder exercises

1. Add the step "model" to `climb` with a real model: five questions, and which tool each one should call. What do you print when two of five are wrong?
2. Let `verdict` tell `tool_not_found` from `server_error`. What in the answer can you use, and what is fragile about it?
3. Write `from_claude(entry)`, which turns a Claude Code entry into a Codex table. What do you do with `"env": {"MODE": "test"}`, which is a plain value and no secret?
4. On your own computer: connect the desk of MCP 3 to one agent, then break it in each of the ways of step 3. Write down what the agent shows. Which message does not name the real cause?
5. A server needs 20 seconds to start, because it loads an index. What happens in each agent with the default settings, and which of the two repairs is better: a longer limit, or a server that loads the index at the first call?

### Interview questions

**A colleague says: "The agent ignores my MCP server." How do you start?**
From below, without the model. Does the start command run from another folder with a clean environment? Is the first line a message? Is the tool in the list? Does one call work? Only then names, descriptions and tool choice.

**What does the Inspector prove, and what does it not?**
That the server starts from where you are, and lists and answers. It does not prove that the agent starts it in the same way, and it says nothing about whether a model picks the right tool.

**How do you give a local server its API key?**
Through its environment, by name: `${NAME}` in Claude Code's entry, `env_vars` in Codex. Never as a value in a shared file. A misspelled name can go unnoticed until the first call, so test one call.

**What does an exit code add to a test that prints the error?**
A script can act on it. "Not reachable" may be tried again. "The tool failed" may not.

**Why is a project file for MCP servers a security topic?**
It holds commands that run on the reader's computer. It needs approval by a person, and review. In runs without a person nobody is asked, so there you list the allowed servers yourself.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="start, connect, list, call, model">

Name the five steps between a start command and a useful answer. Which of them can you test without a model?

<div slot="answer">

Start, connect, list, call, model. The first four need no model. Stop at the first one that breaks.

</div>
</recall-q>
<recall-q id="r2">

A server works in your shell and dies in the agent. Which two things do you check first?

<div slot="answer">

The folder and the variables. The agent starts the command from its own folder, so use a full path. It may not pass your variables, so name the ones that the server needs.

</div>
</recall-q>
<recall-q id="r3">

You added a corrected entry for all projects, and one project still uses the broken one. Why?

<div slot="answer">

An entry with the same name in the local scope wins, as a whole. Nothing is merged. Remove the old one.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="mcp-inspector-docs,mcp-inspector-cli,claude-code-mcp,codex-mcp,mcp-python-sdk-real-host"></res-list>
