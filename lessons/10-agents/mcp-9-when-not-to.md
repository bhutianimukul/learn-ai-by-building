---
id: 10-agents/mcp-9-when-not-to
title: MCP 9: when not to use MCP
build: One capability, "who is on call?", offered in four ways. A function, a command, a skill and an MCP server, all around the same ten lines of code. Then two counts, tokens and moving parts, and a chooser that starts from the app that needs the answer.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["tool-calling-basics", "agent-loop", "context-window"]
widget: mcp-9-when-not-to
sources:
  - Claude Code docs, Extend Claude Code (features overview) | https://code.claude.com/docs/en/features-overview | opened 2026-12-26
  - Claude Code docs, MCP | https://code.claude.com/docs/en/mcp | opened 2026-12-26
  - Claude Code docs, Best practices | https://code.claude.com/docs/en/best-practices | opened 2026-12-26
  - Anthropic, Agent Skills overview | https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview | opened 2026-12-26
  - Anthropic, Code execution with MCP | https://www.anthropic.com/engineering/code-execution-with-mcp | 2025-11-04
  - Microsoft, Playwright CLI, README | https://github.com/microsoft/playwright-cli | opened 2026-12-26
  - MCP Python SDK, Tools | https://py.sdk.modelcontextprotocol.io/servers/tools/ | opened 2026-12-26
---

You can build an MCP server now. The harder skill is to leave it out. The same capability can be a plain function, a command or a [skill](#/l/10-agents/skills), and each of these is less to build and less to break. In this lesson you build all four around one function, count what each one costs, and write down the rule that chooses.

### What runs on this page

- **The capability is real code over made-up people**: a list of who is on call for three services.
- **Nothing starts a second process here.** The cells call the command's function directly, and the server is our MiniServer from [MCP 3](#/l/10-agents/mcp-3-a-real-server), not the official SDK. The lesson's script in the repository starts both as real processes.
- **No model runs.** We count what a model would have to read. Which way a model uses best is not measured.
- **Token counts are an estimate**: characters divided by 4.

## Predict

Your support bot has a tool `on_call(service, day)`. It is a function in your own code, and its definition goes to the model with every request. A colleague moves it into an MCP server, "because that is the standard now".

<predict-q id="p-same" kind="choice">

What happens to the tokens that the model reads for the definition of this tool?

- They go down, because the server holds the definition
- They go up, because of the protocol
- <span data-correct>They stay the same</span>

<div slot="reveal">

**They stay the same**: 65 tokens before, 65 after. The app asks the server for its tools and puts the same definition into the window. The model does not see the protocol. What changed is outside the window: a second process, a settings entry and a protocol version.

</div>
</predict-q>

## Play

Choose who needs the answer. Then move the sliders.

1. **A coding agent on a laptop**, one capability. Which way reads the fewest tokens, and which the most?
2. Move **Capabilities** slowly up from 1. When does the skill become cheaper than the server?
3. Keep 20 capabilities, and tick **by name only**. Who wins now?
4. **A chat app you bought.** What is left?

<four-ways id="ways"></four-ways>

Press one of the four names. The player follows one question along that way.

<flow-player flow="way-of-a-question" input-from="#ways" title="One question, along the way you chose"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="One function in the middle. Four doors lead to it: a function call, a command, a skill, an MCP server. The question is who stands in front of the door.">
  <path class="ink" d="M104 96 L196 95 L197 141 L105 142 Z"/>
  <text x="118" y="125" font-size="18">on_call()</text>
  <text x="14" y="40" font-size="18">call it</text>
  <path class="ink" d="M62 50 L100 88 M88 86 L102 90 L97 76"/>
  <text x="206" y="40" font-size="18">command</text>
  <path class="ink" d="M236 50 L202 88 M205 76 L200 90 L214 86"/>
  <text x="14" y="200" font-size="18">skill</text>
  <path class="ink" d="M54 184 L98 150 M85 152 L100 148 L94 162"/>
  <text x="226" y="200" font-size="18">MCP</text>
  <path class="ink" d="M238 184 L202 150 M206 162 L200 148 L215 152"/>
  <path class="ink hl" d="M12 236 Q140 244 262 235"/>
  <text x="14" y="230" font-size="18">who stands at the door?</text>
</svg>
</figure>

One function does the work. Around it you can put four different doors:

| Door | What the model reads | How the answer is fetched |
|---|---|---|
| **Function** in your app | The [[definition|tool-definition]] | Your code calls it |
| **Command** (a CLI) | One line of instructions, or `--help` | The model asks for a shell |
| **[[Skill|agent-skill]]** | One line, and a page of instructions when needed | As the page says, here with the command |
| **[[MCP server|mcp-server]]** | The definition | The app sends a message to another process |

The function is the same behind all of them. So the first question is not "Which is the best technology?". It is **"Who has to reach it?"**

MCP answers one problem very well: an app that is not yours has to use a system that is. You cannot add a function to somebody else's chat app. You can offer it a server, and every other app that speaks MCP can use the same one.

If you own both sides, that problem does not exist. It is like a public web API for a function that only one program calls. The comparison stops at the window: a web API costs its caller nothing until it is called, and a tool definition usually costs tokens in every request.

<predict-q id="p-know" kind="choice">

Your agent can already run `oncall`. But it calls the second engineer much too early, because nobody told it your ten-minute rule. What do you add?

- An MCP server for the same data
- <span data-correct>A skill</span>
- A better function

<div slot="reveal">

**A skill.** The agent can reach the data. It lacks know-how: when, in which order, and what not to do. Claude Code's documentation divides it in the same way: "MCP connects Claude to external services. Skills extend what Claude knows". Often you want one of each.

</div>
</predict-q>

## Code along

Four steps. Replace each `____` and press **Run**.

Already loaded: `on_call(service, day)`, which returns a name or raises `Refused` with a sentence for the model. `QUESTION` holds arguments for it: checkout, 26 December. `tokens(x)` is the estimate.

### Step 1: a function, and the same function behind a server

The first two doors need the same thing: a definition for the model, and a way to run the call. `definition(function)` builds the definition from the name, the docstring and the type hints, as in [MCP 3](#/l/10-agents/mcp-3-a-real-server).

<py-cell id="s1-two" title="Step 1 · your own tool, and an MCP tool" uses="mcp_messages,mcp_kit,oncall_ways">
<script type="text/x-python" data-part="starter">
import functools

# Door 1: your own app
table = {"on_call": on_call}

def run(name, arguments):
    try:
        return ____                                  # look the function up and call it
    except Refused as error:
        return f"Error: {error}"

print("function:", run("on_call", QUESTION))

# Door 4: a server
@functools.wraps(on_call)                            # same name, docstring and type hints
def tool(**arguments):
    try:
        return on_call(**arguments)
    except Refused as error:
        raise ____                                   # MiniServer turns this one into isError: true

server = MiniServer("On call")
server.tool()(tool)
client = MiniClient(server)
reply = client.ask("tools/call", {"name": "on_call", "arguments": QUESTION})
print("server:  ", reply["result"]["content"][0]["text"])

mine = [definition(on_call)]
theirs = client.ask("tools/list")["result"]["tools"]
print("tokens:  ", tokens(mine), "and", tokens(theirs), "| equal:", mine == theirs)
</script>
<script type="text/x-python" data-part="solution">
import functools

# Door 1: your own app
table = {"on_call": on_call}

def run(name, arguments):
    try:
        return table[name](**arguments)              # look the function up and call it
    except Refused as error:
        return f"Error: {error}"

print("function:", run("on_call", QUESTION))

# Door 4: a server
@functools.wraps(on_call)                            # same name, docstring and type hints
def tool(**arguments):
    try:
        return on_call(**arguments)
    except Refused as error:
        raise ToolError(str(error))                  # MiniServer turns this one into isError: true

server = MiniServer("On call")
server.tool()(tool)
client = MiniClient(server)
reply = client.ask("tools/call", {"name": "on_call", "arguments": QUESTION})
print("server:  ", reply["result"]["content"][0]["text"])

mine = [definition(on_call)]
theirs = client.ask("tools/list")["result"]["tools"]
print("tokens:  ", tokens(mine), "and", tokens(theirs), "| equal:", mine == theirs)
</script>
<script type="text/x-python" data-part="check">
assert run("on_call", {"service": "billing", "day": "2026-12-24"}) == on_call("billing", "2026-12-24"), "run should call the function from the table with the arguments it gets: table[name](**arguments)."
_bad = {"service": "chekout", "day": "2026-12-26"}
assert "checkout" in run("on_call", _bad), "For a wrong service, run should return the sentence of Refused, with the services that exist."
_r = client.ask("tools/call", {"name": "on_call", "arguments": _bad}).get("result", {})
assert _r.get("isError") is True, f"A refused call should come back with isError: true. Raise a ToolError. The server answered {_r}."
assert "Services: checkout, billing, search" in _r["content"][0]["text"], f"Give the sentence of the error to ToolError, with str(error), so that the model can repair its call. It read: {_r['content'][0]['text']!r}."
</script>
<div data-hint><code>table[name]</code> is the function. The arguments are a dictionary, so call it with <code>(**arguments)</code>.</div>
<div data-hint><code>ToolError(str(error))</code> keeps the sentence. Without it the model reads only that something failed.</div>
</py-cell>

Equal, and 65 tokens each. An official SDK may add fields to the definition, and an app may show it in its own form, so do not expect the same number everywhere. The point stays: for the model, an MCP tool is a tool.

### Step 2: a command

A command gets a list of words, `argv`. It answers in three places: the result on **stdout**, the reason for a failure on **stderr**, and an **exit code**, 0 for success. Scripts rely on these three, and so does a model that uses a shell.

<py-cell id="s2-cli" title="Step 2 · the program oncall" uses="mcp_messages,mcp_kit,oncall_ways">
<script type="text/x-python" data-part="starter">
import sys

def main(argv):
    if argv == ["--help"]:
        print(HELP)
        return 0
    if len(argv) != 2:
        print("oncall: expected SERVICE and DAY. See oncall --help", file=sys.stderr)
        return 2
    try:
        print(____)                                  # only the answer: another program may read it
        return 0
    except Refused as error:
        print(f"oncall: {error}", file=____)
        return ____

for line in ["checkout 2026-12-26", "chekout 2026-12-26", "checkout", "--help"]:
    print(f"$ oncall {line}")
    print("exit code", main(line.split()), "\n")
</script>
<script type="text/x-python" data-part="solution">
import sys

def main(argv):
    if argv == ["--help"]:
        print(HELP)
        return 0
    if len(argv) != 2:
        print("oncall: expected SERVICE and DAY. See oncall --help", file=sys.stderr)
        return 2
    try:
        print(on_call(*argv))                        # only the answer: another program may read it
        return 0
    except Refused as error:
        print(f"oncall: {error}", file=sys.stderr)
        return 2

for line in ["checkout 2026-12-26", "chekout 2026-12-26", "checkout", "--help"]:
    print(f"$ oncall {line}")
    print("exit code", main(line.split()), "\n")
</script>
<script type="text/x-python" data-part="check">
import contextlib, io
def _go(*argv):
    out, err = io.StringIO(), io.StringIO()
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        code = main(list(argv))
    return code, out.getvalue(), err.getvalue()
_c, _o, _e = _go("search", "2026-12-26")
assert _o.strip() == on_call("search", "2026-12-26"), f"stdout should hold the name and nothing else, so that a script can use it. Yours: {_o!r}."
assert _c == 0, f"The exit code of a success is 0. Yours is {_c}."
_c, _o, _e = _go("chekout", "2026-12-26")
assert _o == "", f"A failure should leave stdout empty. A script would take {_o!r} for the name of an engineer. Print the reason to sys.stderr."
assert "Services:" in _e, "stderr should hold the sentence of the error."
assert _c == 2, f"A wrong request should end with exit code 2, as the help text says. Yours is {_c}. With 0, a script goes on as if it had an answer."
</script>
<div data-hint><code>on_call(*argv)</code> passes the two words as the two arguments.</div>
<div data-hint>The reason goes to <code>sys.stderr</code>. The help text promises exit code 2 for a wrong request.</div>
</py-cell>

This door has a bonus: people, scripts and CI jobs can use it too. No model needed.

The skill comes almost free now. It is one line that is always in the window, and a page that says **how** to use `oncall`: do not guess a service, give no phone number, offer the next engineer after ten minutes. The one line does not name the command, so the model loads the page first, and only then runs `oncall`.

### Step 3: the bill

The window is sent again with every request. So a cost has three parts:

| Tokens | Always in the window | Once, at the first use | At every use |
|---|---|---|---|
| Function | 65 | 0 | 20 |
| Command | 21 | 0 | 30 |
| Skill, with the command | 29 | 136 | 30 |
| MCP server | 65 | 0 | 20 |

`COSTS` holds these numbers as `standing`, `first` and `each`, measured on the real texts. A use adds its tokens **after** the request in which it happens. `capabilities` is the number of tools, commands or skills like this one that are offered. Only one of them is used.

<py-cell id="s3-bill" title="Step 3 · tokens over a session" uses="mcp_messages,mcp_kit,oncall_ways">
<script type="text/x-python" data-part="starter">
def bill(cost, requests, uses, capabilities=1):
    """The first `uses` requests use the capability once each."""
    total = added = 0                                # added: what earlier uses left in the window
    for i in range(requests):
        total += ____                                # everything that this request sends
        if i == 0 and uses:
            added += ____
        if i < uses:
            added += ____
    return total

print("20 requests:      1 offered, 1 use   20 offered, 1 use   1 offered, 20 uses")
for way, cost in COSTS.items():
    print(f"{way:10}{bill(cost, 20, 1):20,}{bill(cost, 20, 1, 20):20,}{bill(cost, 20, 20):21,}")
</script>
<script type="text/x-python" data-part="solution">
def bill(cost, requests, uses, capabilities=1):
    """The first `uses` requests use the capability once each."""
    total = added = 0                                # added: what earlier uses left in the window
    for i in range(requests):
        total += cost["standing"] * capabilities + added      # everything that this request sends
        if i == 0 and uses:
            added += cost["first"]
        if i < uses:
            added += cost["each"]
    return total

print("20 requests:      1 offered, 1 use   20 offered, 1 use   1 offered, 20 uses")
for way, cost in COSTS.items():
    print(f"{way:10}{bill(cost, 20, 1):20,}{bill(cost, 20, 1, 20):20,}{bill(cost, 20, 20):21,}")
</script>
<script type="text/x-python" data-part="check">
_k = {"standing": 10, "first": 100, "each": 1}
assert bill(_k, 3, 0) == 30, f"Never used, three requests, 10 tokens standing: 30. Yours is {bill(_k, 3, 0)}."
assert bill(_k, 1, 1) == 10, f"The first request sends only what stands there. Its result is read by the NEXT request. Expected 10, yours is {bill(_k, 1, 1)}."
assert bill(_k, 3, 2) == 233, f"Three requests, two uses: 10, then 10 + 101, then 10 + 102. That is 233. Yours is {bill(_k, 3, 2)}. The part `first` is added once and then stays."
assert bill(_k, 3, 2, 5) == 353, f"With 5 capabilities offered, only `standing` is multiplied: 353. Yours is {bill(_k, 3, 2, 5)}."
</script>
<div data-hint>A request sends the standing part of every capability, plus everything that was added before: <code>cost["standing"] * capabilities + added</code>.</div>
<div data-hint>The other two gaps are <code>cost["first"]</code> and <code>cost["each"]</code>.</div>
</py-cell>

| 20 requests | 1 offered, 1 use | 20 offered, 1 use | 1 offered, 20 uses |
|---|---|---|---|
| Function | 1,680 | 26,380 | 5,100 |
| Command | 990 | 8,970 | 6,120 |
| Skill | 3,734 | 14,754 | 8,864 |
| MCP server | 1,680 | 26,380 | 5,100 |

No row wins everywhere. **Few capabilities, used often**: the tools are cheapest. **Many, used rarely**: the command and the skill.

Three limits of this table. The skill's page teaches more than the others do, so it is not the same product. The skill also needs one more request to load the page. And the command's row assumes an agent that **has** a shell. If you add a shell tool only for this, its definition costs 59 tokens per request, and the command's 990 become 2,170.

### Step 4: who can reach it?

Tokens come second. The first question is whether a door works at all. A host here is a place that needs the answer, described by what it has:

| Host | A model | Your code | A shell | Loads skills | Speaks MCP |
|---|---|---|---|---|---|
| Your own support bot | yes | yes | – | – | – |
| A coding agent on a laptop | yes | – | yes | yes | yes |
| A chat app you bought | yes | – | – | – | yes |
| A nightly script | – | yes | yes | – | – |

`PIECES` lists what **you** must add and keep working for each door: 2 for the function, 4 for the command, 4 for the skill, 6 for the server.

<py-cell id="s4-choose" title="Step 4 · the chooser" uses="mcp_messages,mcp_kit,oncall_ways">
<script type="text/x-python" data-part="starter">
def can(way, host):
    if way == "function":
        return host["own_code"]
    if way == "command":
        return host["shell"]
    if way == "skill":
        return ____                                  # our skill runs the command. A model must read it
    return host["mcp"]

def choose(host, know_how=False):
    order = sorted(PIECES, key=____)                 # fewest pieces first
    if know_how:                                     # the model also needs a page of instructions
        order = ["skill"] + order
    return next((way for way in order if ____), None)

for name, host in HOSTS.items():
    print(f"{name:28}{choose(host)!s:10}works: {', '.join(way for way in PIECES if can(way, host))}")
print("\nagent that needs know-how: ", choose(HOSTS["a coding agent on a laptop"], know_how=True))
for way, pieces in PIECES.items():
    print(f"\n{way}: {len(pieces)}\n   " + "\n   ".join(pieces))
</script>
<script type="text/x-python" data-part="solution">
def can(way, host):
    if way == "function":
        return host["own_code"]
    if way == "command":
        return host["shell"]
    if way == "skill":
        return host["model"] and host["skills"] and host["shell"]      # our skill runs the command. A model must read it
    return host["mcp"]

def choose(host, know_how=False):
    order = sorted(PIECES, key=lambda way: len(PIECES[way]))           # fewest pieces first
    if know_how:                                     # the model also needs a page of instructions
        order = ["skill"] + order
    return next((way for way in order if can(way, host)), None)

for name, host in HOSTS.items():
    print(f"{name:28}{choose(host)!s:10}works: {', '.join(way for way in PIECES if can(way, host))}")
print("\nagent that needs know-how: ", choose(HOSTS["a coding agent on a laptop"], know_how=True))
for way, pieces in PIECES.items():
    print(f"\n{way}: {len(pieces)}\n   " + "\n   ".join(pieces))
</script>
<script type="text/x-python" data-part="check">
_none = {"model": True, "own_code": False, "shell": False, "skills": False, "mcp": False}
assert not can("skill", {**_none, "skills": True}), "This app loads skills and has no shell, so the skill's first line, 'Run oncall', cannot be followed. Ask for host['shell'] too."
assert not can("skill", {**_none, "shell": True}), "This app has a shell and does not load skills. Ask for host['skills'] too."
assert not can("skill", {**_none, "model": False, "skills": True, "shell": True}), "Without a model, nobody reads the skill. Ask for host['model'] too."
_got = {name: choose(host) for name, host in HOSTS.items()}
assert _got["your own support bot"] == "function", f"In your own app a function has the fewest pieces. You chose {_got['your own support bot']}. Sort by len(PIECES[way])."
assert _got["a chat app you bought"] == "mcp", f"In a bought app only the server works. You chose {_got['a chat app you bought']}. Use can(way, host)."
assert _got["a coding agent on a laptop"] == "command" and _got["a nightly script"] == "function", f"Expected command for the coding agent and function for the script. Yours: {_got}."
assert choose(_none) is None, "When no door works, the answer is None."
</script>
<div data-hint>Three things are needed for our skill: <code>host["model"] and host["skills"] and host["shell"]</code>.</div>
<div data-hint>Sort with <code>lambda way: len(PIECES[way])</code>, and keep the ways for which <code>can(way, host)</code> is true.</div>
</py-cell>

The support bot and the script get the function. The coding agent gets the command, or the skill when it needs know-how. The bought app gets the server, because nothing else reaches it.

The list of pieces is ours, and you may count differently. The server's six are the function, the server around it, an installed copy or a hosted one, a second process, an entry in the settings of each app, and a protocol version that both sides speak. Not one of them makes the answer better.

<figure class="hand-note">
<svg viewBox="0 0 470 190" role="img" aria-label="Decision in three questions. My own code? A function. Has a shell? A command, plus a skill if it needs know-how. An app that is not mine? MCP.">
  <text x="14" y="34" font-size="20">my own code?</text>
  <path class="ink" d="M200 28 L250 28 M240 21 L252 28 L240 35"/>
  <text x="266" y="34" font-size="20">function</text>
  <text x="14" y="82" font-size="20">it has a shell?</text>
  <path class="ink" d="M200 76 L250 76 M240 69 L252 76 L240 83"/>
  <text x="266" y="82" font-size="20">command</text>
  <text x="266" y="106" font-size="16" class="soft">+ skill, if it needs know-how</text>
  <text x="14" y="152" font-size="20">not my app?</text>
  <path class="ink" d="M200 146 L250 146 M240 139 L252 146 L240 153"/>
  <text x="266" y="152" font-size="20">MCP</text>
  <path class="ink hl" d="M264 160 Q286 164 310 159"/>
  <text x="14" y="182" font-size="16" class="soft">in this order. stop at the first yes</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: "Skills are always cheaper."** That sentence is often said against MCP. Test it with a coding agent, 20 requests, and a capability that is used once.

<predict-q id="b1-p" kind="choice">

Only this **one** capability is offered. Which door puts the most tokens through the model?

- The MCP server
- The command
- <span data-correct>The skill</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · one capability, then more" uses="mcp_messages,mcp_kit,oncall_ways" needs="s3-bill">
<script type="text/x-python" data-part="starter">
print("offered   command     skill       mcp")
for offered in (1, 2, 3, 4, 10, 20):
    row = {way: bill(COSTS[way], 20, 1, offered) for way in ("command", "skill", "mcp")}
    print(f"{offered:7}" + "".join(f"{total:10,}" for total in row.values()), "  most:", max(row, key=row.get))
</script>
</py-cell>

<div slot="why">

**The skill**: 3,734 tokens, against 1,680 for the server and 990 for the command. Its page enters the window at the first use and is sent again 19 times. The server's definition is only half as long as that page.

From **4** capabilities on, it turns: 5,474 against 5,580. Now the server pays for four definitions in every request, and the skill for four short lines and one page. With 20 it is 14,754 against 26,380.

So the sentence needs its condition: skills are cheaper when many are offered and few are used. The turning point depends on your texts. A page of 1,000 tokens moves it far to the right.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the shell is gone.** Your coding agent runs well with the command and the skill. Then the security team closes the shell, for good reasons: whoever can run one command can run any. Skills still load. The server still runs.

<predict-q id="b2-p" kind="number" answer="1" accept="1|one">

The agent is a product you cannot change. How many of the four doors still work?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the same agent without a shell" uses="mcp_messages,mcp_kit,oncall_ways" needs="s4-choose">
<script type="text/x-python" data-part="starter">
agent = HOSTS["a coding agent on a laptop"]
for name, host in [("with a shell", agent), ("without one", {**agent, "shell": False})]:
    print(f"{name:14}", [way for way in PIECES if can(way, host)], "| for know-how:", choose(host, know_how=True))
</script>
</py-cell>

<div slot="why">

**One: the server.** The skill still loads. The model reads "Run `oncall SERVICE DAY`" and has nothing to run it with. The app reports no error, because loading a text worked. Whether the model says so or invents a name is not something this page can show.

This is the strongest reason for MCP that is not about other people's apps. A shell is one permission for everything. A tool is one permission for one action, and it can be allowed, logged and refused by name. [Permissions](#/l/10-agents/permissions) builds that. And if the skill should stay, let it name the MCP tool in place of the command.

</div>
</break-it>

## In real models

What we expect to last:

- **The capability comes first.** A clean function with clear errors fits behind every door, and you can add a door later.
- **Own code, own call.** A protocol pays off between two parties.
- **Reach and know-how are different needs.** Tools give the first, instructions the second.
- **Every offer costs something, even unused.** How much depends on how the app shows it, and that changes fast.

<right-now checked="2026-12-26">

**The token argument against MCP is weaker in one big app.** From the Claude Code documentation on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| | What loads at the start | Context cost, in their words |
|---|---|---|
| Skills | Descriptions | "Low (descriptions every request)" |
| MCP servers | "Tool names; full schemas on demand" | "Low until a tool is used" |

This is [[tool search|tool-search]], and it is on by default there. A server's owner or its user can switch it off for tools that are always needed (`alwaysLoad`). Other apps have other rules, so ask how **your** app shows MCP tools before you quote any table, ours included.

The same documentation still recommends a command where one exists: "If that system has a CLI, that's usually the easiest way in."

Sources: [Features overview](https://code.claude.com/docs/en/features-overview) · [MCP](https://code.claude.com/docs/en/mcp) · [Best practices](https://code.claude.com/docs/en/best-practices)

</right-now>

<wild-card id="playwright-cli-beside-mcp"></wild-card>

**What to do with this as an engineer**

1. Write the function, with errors that a model can act on. Test it without any door.
2. List who needs it. Take the door with the fewest pieces that reaches them.
3. Add a skill when the model has the means and uses them badly.
4. Build the server when an app you do not own needs it, or when one narrow action must replace a shell.

## Go deeper

### The server that waits

Exercise: put tool search into the bill. The app sends one search tool, and a list with the **names** of all waiting tools. When the model needs one, it searches, and the full definition enters the window once.

`SEARCH_TOOL` is the definition of the search tool, `SEARCH_REQUEST` is what the model writes to use it. Both are ours. A real app has other texts.

<py-cell id="d1-wait" title="Exercise · definitions on demand" uses="mcp_messages,mcp_kit,oncall_ways" needs="s3-bill">
<script type="text/x-python" data-part="starter">
def waiting(names, found):
    """The cost of ALL these tools together. found: the definition that the search returns."""
    return {"standing": ____,                        # the search tool, and the names, one per line
            "first": tokens(SEARCH_REQUEST) + ____,
            "each": COSTS["mcp"]["each"],
            "extra": ____}                           # requests more than before

print("offered   all definitions   waiting   command")
for offered in (1, 6, 7, 20, 100):
    late = waiting(["on_call"] * offered, [definition(on_call)])       # names of the same length, for a fair count
    print(f"{offered:7}{bill(COSTS['mcp'], 20, 1, offered):18,}{bill(late, 20, 1):10,}{bill(COSTS['command'], 20, 1, offered):10,}")
</script>
<script type="text/x-python" data-part="solution">
def waiting(names, found):
    """The cost of ALL these tools together. found: the definition that the search returns."""
    return {"standing": tokens(SEARCH_TOOL) + tokens("\n".join(names)),      # the search tool, and the names, one per line
            "first": tokens(SEARCH_REQUEST) + tokens(found),
            "each": COSTS["mcp"]["each"],
            "extra": 1}                              # requests more than before

print("offered   all definitions   waiting   command")
for offered in (1, 6, 7, 20, 100):
    late = waiting(["on_call"] * offered, [definition(on_call)])       # names of the same length, for a fair count
    print(f"{offered:7}{bill(COSTS['mcp'], 20, 1, offered):18,}{bill(late, 20, 1):10,}{bill(COSTS['command'], 20, 1, offered):10,}")
</script>
<script type="text/x-python" data-part="check">
_one = waiting(["on_call"], [definition(on_call)])
assert _one["standing"] == 58, f"One waiting tool: 56 tokens for SEARCH_TOOL and 2 for the name, 58. Yours is {_one['standing']}. Join the names with a line break and count the text, not the list."
_many = waiting(["on_call"] * 20, [definition(on_call)])
assert _many["standing"] == 96, f"Twenty names: 56 + 40 = 96. The search tool is there once, not twenty times. Yours is {_many['standing']}."
assert _one["first"] == 79, f"The first use adds the search request (14) and the definition it finds (65): 79. Yours is {_one['first']}."
assert _one["extra"] == 1, "The search is one more request before the real call."
</script>
<div data-hint>Two parts stand in every request: <code>tokens(SEARCH_TOOL)</code>, and the names as one text, <code>"\n".join(names)</code>.</div>
<div data-hint>The search returns the definition, so <code>first</code> also needs <code>tokens(found)</code>. One search is one extra request.</div>
</py-cell>

With 20 tools, waiting costs 3,801 tokens where sending all definitions costs 26,380. With one tool it is worse: 3,041 against 1,680. And from 7 capabilities on, the waiting server is even cheaper than our command, whose instructions stand in the window for each one. The command could copy the trick: one line that says "Run `help` to see the list".

So "MCP is expensive" is really "definitions that nobody uses are expensive". It is a property of the app that shows them.

### Find your own turning point

<py-cell id="d2-turn" title="Exercise · from how many on?" uses="mcp_messages,mcp_kit,oncall_ways" needs="s3-bill,d1-wait">
<script type="text/x-python" data-part="starter">
def turning_point(first, second, most=500):
    """The smallest number of capabilities where first(n) < second(n). None if there is none up to most."""
    return ____

def session(way, requests=20, uses=1):
    return lambda n: bill(COSTS[way], requests, uses, n)

def session_waiting(n):
    return bill(waiting(["on_call"] * n, [definition(on_call)]), 20, 1)

print("skill below server:          ", turning_point(session("skill"), session("mcp")))
print("same, 20 uses in 20 requests:", turning_point(session("skill", uses=20), session("mcp", uses=20)))
print("waiting server below command:", turning_point(session_waiting, session("command")))
print("skill below waiting server:  ", turning_point(session("skill"), session_waiting))
</script>
<script type="text/x-python" data-part="solution">
def turning_point(first, second, most=500):
    """The smallest number of capabilities where first(n) < second(n). None if there is none up to most."""
    return next((n for n in range(1, most + 1) if first(n) < second(n)), None)

def session(way, requests=20, uses=1):
    return lambda n: bill(COSTS[way], requests, uses, n)

def session_waiting(n):
    return bill(waiting(["on_call"] * n, [definition(on_call)]), 20, 1)

print("skill below server:          ", turning_point(session("skill"), session("mcp")))
print("same, 20 uses in 20 requests:", turning_point(session("skill", uses=20), session("mcp", uses=20)))
print("waiting server below command:", turning_point(session_waiting, session("command")))
print("skill below waiting server:  ", turning_point(session("skill"), session_waiting))
</script>
<script type="text/x-python" data-part="check">
assert turning_point(lambda n: 100 + n, lambda n: 10 * n) == 12, f"100 + n is below 10 * n from n = 12 on (at 11 it is 111 against 110). Yours: {turning_point(lambda n: 100 + n, lambda n: 10 * n)}."
assert turning_point(lambda n: 5, lambda n: 5) is None, "Equal is not cheaper. Use <, and return None when it never happens."
assert turning_point(lambda n: 1, lambda n: 2) == 1, "When the first is cheaper from the start, the answer is 1."
assert turning_point(lambda n: 30, lambda n: n, 30) is None and turning_point(lambda n: 29, lambda n: n, 30) == 30, "Try every n from 1 to most, and most is included."
</script>
<div data-hint>Go through <code>range(1, most + 1)</code> and take the first <code>n</code> where <code>first(n) &lt; second(n)</code>.</div>
<div data-hint><code>next((n for n in … if …), None)</code> gives the first match, or None.</div>
</py-cell>

4, 6, 7 and None. The last one means: with our texts, a skill never puts fewer tokens through the model than a waiting server, up to 500 capabilities. That is no reason to drop skills. You add one for what it teaches.

<figure class="hand-note">
<svg viewBox="0 0 470 176" role="img" aria-label="Tokens against number of capabilities offered. All definitions rises steeply. Command and skill rise slowly. Waiting definitions is nearly flat. Few offered: definitions are fine. Many offered: anything that waits.">
  <path class="ink" d="M40 12 L40 140 L300 140"/>
  <path class="ink no" d="M42 126 L190 18"/>
  <text x="198" y="28" font-size="17">all definitions</text>
  <path class="ink" d="M42 114 L296 60"/>
  <text x="304" y="64" font-size="17">skills</text>
  <path class="ink hl" d="M42 118 L296 108"/>
  <text x="304" y="114" font-size="17">MCP that waits</text>
  <text x="70" y="164" font-size="16" class="soft">how many are offered (sketch, one is used)</text>
</svg>
</figure>

### Trade-offs that no table shows

| | Function | Command | Skill | MCP server |
|---|---|---|---|---|
| Who else can use it | Your app only | People, scripts, agents with a shell | Agents that load skills | Every app that speaks MCP |
| What you permit | One action | The shell, unless a rule allows only this command | As the command | One action |
| Whose key is used | Your app's | The user's, on that machine | As the command | The server's, or one per user |
| Memory between calls | In your process | None, unless in a file | None | Possible, through an id in the arguments |
| How you update | Deploy the app | Update every machine | Copy the folder again | Deploy one hosted server, or update every machine |
| When it breaks | A stack trace | Exit code and stderr | Nothing visible | Several places to look, on two sides |

Keys decide more cases than tokens do. A hosted server can keep the key of a system away from every laptop. A command cannot: whoever runs it can use the key. [MCP 7](#/l/10-agents/mcp-7-security) shows what a server owes you in return.

Skills have borders as well. Anthropic's documentation says that custom skills "do not sync across surfaces", so each app needs its copy. On its API, skills run in a container with no network access. Our `oncall` would be fine there only while its data is in the file.

### The door that is a mix

A skill folder can hold the program itself. Then `scripts/oncall.py` travels with the instructions, and nothing is installed separately. The documentation says that "the script's code never loads into the context window": only the output does. For a small helper of one team this is often the best package. It fails where skills fail: no loader, or no shell.

Another mix keeps the servers and lets the model write code against them. Anthropic describes one case where loading definitions from files, as needed, went from 150,000 tokens to 2,000. The same article names the price: "a secure execution environment with appropriate sandboxing, resource limits, and monitoring". [Code as the action](#/l/10-agents/code-as-action) builds it.

### The server with the official SDK

**SDK, our code, written from the documentation of `mcp` 2.4.1, not run by us.** `rota` is a file with your function.

```python
from mcp.server import MCPServer
from mcp.server.mcpserver.exceptions import ToolError

from rota import Refused
from rota import on_call as look_up

mcp = MCPServer("On call")


@mcp.tool(structured_output=False)
def on_call(service: str, day: str) -> str:
    """Get the engineer who is on call for one service on one day. day is YYYY-MM-DD."""
    try:
        return look_up(service, day)
    except Refused as error:
        raise ToolError(str(error))


if __name__ == "__main__":
    mcp.run()
```

The file is short, and that misleads. Writing a server is not the expensive part. Installing, starting, updating and debugging it in each app is.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The agent never uses the command | No line in the instructions names it | Search the window for its name |
| `command not found`, only for some people | Not installed, or another PATH inside the app | Let the agent run `which oncall` |
| A script goes on with an empty name | The command failed with exit code 0 | Call it with a wrong service and look at the code |
| Two doors give different answers | Somebody copied the function into the server | Both must import it. Test them with the same calls |
| The skill loads and nothing happens | It names a tool that this app does not have | Read it with the app's list of tools next to you |

### In production

- **Count uses per door.** A server that one app calls is a function with extra steps. Move it in.
- **Test the function once, and each door thinly**: one good call, one refused call, one unknown argument.
- **Pin versions** of commands and servers. A skill that describes last month's options is wrong without any error.
- **Measure your own window.** Send one request with the tools and one without, and compare the input tokens that the provider reports.

### Harder exercises

1. Give the command a `--json` option for scripts. What should a failure print, and where?
2. Your support bot becomes a product, and customers want to connect their own calendars. Which door do **their** systems get, and who writes it?
3. Add a price per piece to `choose`: each piece costs 500 tokens per session. When does the server win?

### Interview questions

**When would you not build an MCP server?**
When I own the app and the function: a direct call has fewer parts and shows the model the same definition. When the agent has a shell and a command exists. And when the agent lacks know-how, not access: that is a skill.

**A colleague says MCP wastes tokens. What do you answer?**
It depends on the app. If it sends all definitions with every request, many unused tools are expensive. If it loads them on demand, the cost at rest is small. For one tool that is used often, the definition is the cheapest way of all. I would measure our app.

**You have an internal CLI. Now a chat app without a shell should use it. What do you do?**
Keep the function in one place and add a server around it, with only the actions this app needs. The CLI stays for people and scripts. Both import the same code and share the tests.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

You own the app and the function. What does an MCP server between them change for the model, and what for you?

<div slot="answer">

For the model nothing: the same definition, 65 tokens here. For you there are more pieces to keep working: a second process, a settings entry, a protocol version. A direct call has 2 pieces, the server 6.

</div>
</recall-q>
<recall-q id="r2">

When is a skill cheaper than tool definitions, and when is it dearer?

<div slot="answer">

Cheaper when many are offered and few are used, here from 4 on. Dearer for one capability, because the whole page enters the window at the first use and is sent again with every later request. If the app loads definitions on demand, the server was cheaper from the start.

</div>
</recall-q>
<recall-q id="r3">

Name the two good reasons for MCP from this lesson.

<div slot="answer">

An app that you do not own needs your system. Or the agent should get one narrow action, not a whole shell.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="claude-code-features-overview,playwright-cli-readme,anthropic-agent-skills-overview,anthropic-code-execution-mcp,mcp-python-sdk-docs"></res-list>
