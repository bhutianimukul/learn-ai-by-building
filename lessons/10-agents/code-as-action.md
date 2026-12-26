---
id: 10-agents/code-as-action
title: Patterns 5c: code as the action
build: One tool that runs a short program. The program calls your other tools, and only what it prints goes back to the model. You run it, let it fail and recover, and compare its token bill with 21 tool calls, sent one by one and all at once.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["agent-loop", "tool-calling-basics"]
widget: code-as-action
sources:
  - Wang et al., Executable Code Actions Elicit Better LLM Agents (CodeAct) | https://arxiv.org/abs/2402.01030 | 2024-02-01
  - Anthropic, Code execution with MCP | https://www.anthropic.com/engineering/code-execution-with-mcp | 2025-11-04
  - Anthropic, Introducing advanced tool use | https://www.anthropic.com/engineering/advanced-tool-use | 2025-11-24
  - Anthropic, Programmatic tool calling | https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling | opened 2026-12-26
  - OpenAI, Programmatic Tool Calling | https://developers.openai.com/api/docs/guides/tools-programmatic-tool-calling | opened 2026-12-26
  - Cloudflare, Code Mode | https://blog.cloudflare.com/code-mode-mcp/ | 2026-02-20
  - Hugging Face, smolagents, Secure code execution | https://huggingface.co/docs/smolagents/tutorials/secure_code_execution | opened 2026-12-26
---

In a normal tool loop the model asks for a tool, reads the result, and asks for the next one. Every result passes through the model, even when nobody needs to think about it. There is another way: give the model one tool that runs a short program, and let the program call your other tools. This is called [[code as action|code-as-action]]. In this lesson you build it, and count what it saves and what it breaks.

### What runs on this page

- **The programs run here**, as real Python, against four small tools. The services and their error counts are invented.
- **The model is a stand-in.** We wrote its tool calls and its programs. So this page can measure tokens, and it *cannot* measure how often a real model writes a correct program. For that we quote published tests, further down.
- **Tokens are an estimate**: the characters of the JSON text divided by 4, rounded up.

## Predict

There are 10 services. For each you can ask for the hour of its last deploy, and for its errors per hour over one day. The question: *which services have at least twice as many errors per hour since their last deploy as before it?*

An agent asks for one tool at a time. First the list of services, then two calls for each.

<predict-q id="p-calls" kind="number" answer="22">

How many times is the model called, including the last reply with the answer?

<div slot="reveal">

**22.** One call for the list, 2 × 10 for the services, and one for the answer.

The number of calls is not the worst part. A model remembers nothing between calls, so each call sends the whole list of messages again. By the last one it reads every number of every service, and those of the first service for the nineteenth time.

</div>
</predict-q>

## Play

The box answers that question in three ways. Three things to try:

1. Compare **One call per reply** with **All known calls in one reply**. How much of the saving needs no program at all?
2. Change the log from **1 day** to **1 week**. Which way still reads the same number of tokens?
3. Let the program print **everything**. What did you just lose?

<three-ways id="ways"></three-ways>

The player shows the way that you pressed. It asks one question at the end.

<flow-player flow="calls-or-program" input-from="#ways" title="Who reads the numbers?"></flow-player>

## The idea

<figure class="hand-note">
<svg viewBox="0 0 460 218" role="img" aria-label="Above, tool calls: each result goes up to the model and down again, many times. Below, a program: the model writes it once, the program talks to the tools many times, and one short text goes back.">
  <text x="12" y="28" font-size="18">tool calls</text>
  <text x="120" y="28" font-size="18">model</text>
  <text x="330" y="28" font-size="18">tools</text>
  <path class="ink" d="M178 14 L318 14 M308 8 L320 14 L308 20 M320 26 L180 26 M190 20 L178 26 L190 32 M178 40 L318 40 M308 34 L320 40 L308 46 M320 52 L180 52 M190 46 L178 52 L190 58"/>
  <text x="196" y="80" font-size="16" class="soft">everything passes the model</text>
  <text x="12" y="130" font-size="18">a program</text>
  <text x="120" y="130" font-size="18">model</text>
  <text x="222" y="130" font-size="18">program</text>
  <text x="370" y="130" font-size="18">tools</text>
  <path class="ink hl" d="M178 118 L212 118 M204 112 L214 118 L204 124 M214 132 L180 132 M188 126 L178 132 L188 138"/>
  <path class="ink" d="M300 114 L360 114 M352 108 L362 114 L352 120 M362 124 L302 124 M310 118 L300 124 L310 130 M300 136 L360 136 M352 130 L362 136 L352 142"/>
  <text x="196" y="164" font-size="16" class="soft">the numbers stay down here</text>
  <text x="12" y="206" font-size="17">the model reads only what the program prints</text>
  <path class="ink hl" d="M10 213 Q170 219 344 212"/>
</svg>
</figure>

You know this from databases. You can fetch 10,000 rows and filter them in your application, or send a query and get the five rows you want. Here the model writes the query, and the language is Python.

<catch-up id="tool-calling-basics">

In this lesson: the model asks for the tool `run_program`, with the text of a program as its argument. Your code runs that text. Nothing has run before that.

</catch-up>

Three things change:

- **Data stays outside.** Hundreds of numbers go from your tools into the program and end there. The model reads three names.
- **Arithmetic is done by the computer.** In the other two ways the model must divide sums in its head, for ten services.
- **Loops and conditions cost nothing extra.** A loop over 10 services has the same text as one over 1,000.

And one thing does not change: **the program is a request too.** It was written by a model, perhaps after reading a stranger's text. Everything you know about checking tool calls now applies to code.

<predict-q id="p-parallel" kind="choice">

A model can also ask for several tools in one reply. Ten services, one day: about how much of the input does that alone save, compared with one call per reply?

- About a tenth
- About half
- <span data-correct>About nine tenths</span>

<div slot="reveal">

**About nine tenths**: from about 23,600 to 2,200 tokens read. The program brings it to about 1,000, and that includes a first try that fails.

So when somebody shows you a large saving, ask what they compared with. Against calls that are sent together, our program halves the input. Against one call at a time, it looks 23 times as good.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 440 142" role="img" aria-label="Tokens read: one call per reply 23,585, calls sent together 2,183, a program 1,019. The first step down is the large one and needs no program.">
  <text x="12" y="30" font-size="18">one by one   23,585</text>
  <path class="ink" d="M190 24 L426 24 M190 30 L426 30"/>
  <text x="12" y="66" font-size="18">together       2,183</text>
  <path class="ink hl" d="M190 60 L212 60 M190 66 L212 66"/>
  <text x="12" y="102" font-size="18">program       1,019</text>
  <path class="ink" d="M190 96 L200 96 M190 102 L200 102"/>
  <text x="226" y="68" font-size="16" class="soft">most of it, without a program</text>
  <text x="12" y="134" font-size="16" class="soft">always ask: compared with what?</text>
</svg>
</figure>

## Code along

Four steps. Replace each `____` and press **Run**. Already loaded: `TOOLS`, the four descriptions, `run_tool(name, args)`, which runs one, and `PROGRAM_1`, the first program of our stand-in.

### Step 1: a tool becomes a function

A program cannot send JSON requests. It calls functions. So wrap each tool: a function that turns its arguments into a request. And write one line about it for the model.

<py-cell id="s1-functions" title="Step 1 · from tool to function" uses="code_action">
<script type="text/x-python" data-part="starter">
def as_function(tool):
    """A function that sends a request for this tool."""
    def call(*values, **named):
        args = {**dict(zip(tool["params"], values)), **named}     # f("cart") and f(service="cart") both work
        return ____
    return call

def stub(tool):
    """name(parameters) -> what comes back  # what it does"""
    return f"{tool['name']}({____}) -> {tool['returns']}  # {tool['description']}"

reset()
last_deploy = as_function(TOOLS[1])
print(last_deploy("cart"), last_deploy(service="invoices"))
for tool in TOOLS:
    print(stub(tool))
</script>
<script type="text/x-python" data-part="solution">
def as_function(tool):
    """A function that sends a request for this tool."""
    def call(*values, **named):
        args = {**dict(zip(tool["params"], values)), **named}     # f("cart") and f(service="cart") both work
        return run_tool(tool["name"], args)
    return call

def stub(tool):
    """name(parameters) -> what comes back  # what it does"""
    return f"{tool['name']}({', '.join(tool['params'])}) -> {tool['returns']}  # {tool['description']}"

reset()
last_deploy = as_function(TOOLS[1])
print(last_deploy("cart"), last_deploy(service="invoices"))
for tool in TOOLS:
    print(stub(tool))
</script>
<script type="text/x-python" data-part="check">
reset()
_f = as_function(TOOLS[1])
assert callable(_f), "as_function should return the inner function, `call`."
assert _f("cart") == {"service": "cart", "hour": 16}, f"last_deploy('cart') should give the tool's result, with hour 16. Yours gave {_f('cart')!r}. Return run_tool(tool['name'], args)."
assert _f(service="cart") == {"service": "cart", "hour": 16}, "Called with service='cart' it should give the same result. Pass args on, not values."
assert as_function(TOOLS[0])() == NAMES[:10], "list_services takes no arguments and returns ten names. Use the tool's own name, not a fixed one."
assert stub(TOOLS[0]).startswith("list_services() ->"), f"A tool without parameters has empty brackets. Yours: {stub(TOOLS[0])[:40]!r}. Join the list of names with ', '."
assert stub({"name": "f", "params": ["a", "b"], "returns": "x", "description": "d"}) == "f(a, b) -> x  # d", f"Two parameters are separated by a comma and a space. Yours: {stub({'name': 'f', 'params': ['a', 'b'], 'returns': 'x', 'description': 'd'})!r}."
</script>
<div data-hint><code>run_tool</code> takes the name and the dictionary: <code>run_tool(tool["name"], args)</code>.</div>
<div data-hint>The names of the parameters, joined: <code>', '.join(tool['params'])</code></div>
</py-cell>

Look at the second result. `invoices` was never deployed, so it has no `hour`, only a note. The description promised a number. Real tools do this too, and in a moment it will matter.

The line says what comes **back**. In a tool loop the model sees a result before it uses it. A program is written before any result exists, so the model has to know the shape in advance.

### Step 2: run the text

`run_program` runs the model's text. Two rules. Only printed text goes back. And an error is not a crash of *your* program: it is a result for the model to read.

<py-cell id="s2-run" title="Step 2 · printed text or an error, never a crash" uses="code_action" needs="s1-functions">
<script type="text/x-python" data-part="starter">
def run_program(code, functions):
    """Returns the text for the model."""
    printed = []
    space = {"__builtins__": {**ALLOWED, "print": lambda *a: printed.append(" ".join(map(str, a)))},
             **functions}                                # the only names that the program can use
    try:
        ____                                             # run compile(code, "<program>", "exec") in `space`
    except Exception as error:
        printed.append(____)                             # the model needs: the word Error, the line, type and text
    return "\n".join(printed)

FUNCTIONS = {tool["name"]: as_function(tool) for tool in TOOLS}
reset()
print(PROGRAM_1)
print("--- goes back to the model:")
print(run_program(PROGRAM_1, FUNCTIONS))
print("--- tools that ran:", len(RUNS))
</script>
<script type="text/x-python" data-part="solution">
def run_program(code, functions):
    """Returns the text for the model."""
    printed = []
    space = {"__builtins__": {**ALLOWED, "print": lambda *a: printed.append(" ".join(map(str, a)))},
             **functions}                                # the only names that the program can use
    try:
        exec(compile(code, "<program>", "exec"), space)
    except Exception as error:
        printed.append(f"Error in line {line_of(error)}: {type(error).__name__}: {error}")
    return "\n".join(printed)

FUNCTIONS = {tool["name"]: as_function(tool) for tool in TOOLS}
reset()
print(PROGRAM_1)
print("--- goes back to the model:")
print(run_program(PROGRAM_1, FUNCTIONS))
print("--- tools that ran:", len(RUNS))
</script>
<script type="text/x-python" data-part="check">
_F = {t["name"]: as_function(t) for t in TOOLS}
reset()
_t = run_program("print(len(list_services()), 'services')", _F)
assert _t == "10 services", f"This program prints '10 services', and that should be the whole text. Yours is {_t!r}. Did you run the code with exec(..., space)?"
_e = run_program("print('one')\nprint(1 / 0)", _F)
assert isinstance(_e, str) and _e.startswith("one"), f"What was printed before the error belongs in the text too. Yours: {_e!r}."
assert "ZeroDivisionError" in _e, f"The model should read the type of the error: type(error).__name__. Yours: {_e!r}."
assert "2" in _e and "Error in line" in _e, f"Say in which line it failed, as in 'Error in line 2: …'. line_of(error) finds it. Yours: {_e!r}."
_k = run_program(PROGRAM_1, _F)
assert "KeyError: 'hour'" in _k, f"PROGRAM_1 fails with KeyError: 'hour'. The text of the error tells the model which name was missing: add {{error}}. Yours: {_k!r}."
assert "Error in line" in run_program("x = (", _F), "Text that is not Python should give an error text too. Keep compile inside the try."
assert "Error in line" in run_program("import os", _F), "import should fail here: `space` offers no import. Run the code in `space`."
</script>
<div data-hint><code>exec(compile(code, "&lt;program&gt;", "exec"), space)</code> runs the text with only the names in <code>space</code>.</div>
<div data-hint><code>f"Error in line {line_of(error)}: {type(error).__name__}: {error}"</code>. <code>line_of</code> is loaded.</div>
</py-cell>

The program found two services and then met `invoices`. The model gets the two names, the line and the missing key. That is enough to repair it.

**This is not a [[sandbox]].** A sandbox is a place where code can do no harm even if it tries. We only left out names, and Python has ways around that, as Go deeper shows. On this page the code runs in your own browser tab. On a server, run it in an isolated process or container with no network. [Sandboxing](#/l/10-agents/sandboxing) will build one.

### Step 3: the loop, with one tool

The loop is the one you know. The only tool is `run_program`. Our stand-in writes `PROGRAM_1` first. When it reads an error it writes `PROGRAM_2`, which skips services without an hour.

<py-cell id="s3-loop" title="Step 3 · write, fail, repair, answer" uses="code_action" needs="s1-functions,s2-run">
<script type="text/x-python" data-part="starter">
def solve(functions, max_replies=5):
    messages = [{"role": "user", "content": TASK}]
    for _ in range(max_replies):
        reply = stand_in(messages)
        messages.append(reply)
        if isinstance(reply["content"], str):            # plain text: the answer
            return messages
        call = reply["content"][0]
        text = ____                                      # run the program that the model wrote
        messages.append(____)                            # result_message(call, …) makes the message
    raise RuntimeError("no answer after the last reply")

reset()
messages = solve({tool["name"]: as_function(tool) for tool in TOOLS})
for m in messages[1:]:
    if m["role"] == "user":
        print("to the model:", repr(m["content"][0]["content"]))
print("answer:", messages[-1]["content"])
print("model calls:", sum(m["role"] == "assistant" for m in messages), "| tools ran:", len(RUNS))
</script>
<script type="text/x-python" data-part="solution">
def solve(functions, max_replies=5):
    messages = [{"role": "user", "content": TASK}]
    for _ in range(max_replies):
        reply = stand_in(messages)
        messages.append(reply)
        if isinstance(reply["content"], str):            # plain text: the answer
            return messages
        call = reply["content"][0]
        text = run_program(call["input"]["code"], functions)
        messages.append(result_message(call, text))
    raise RuntimeError("no answer after the last reply")

reset()
messages = solve({tool["name"]: as_function(tool) for tool in TOOLS})
for m in messages[1:]:
    if m["role"] == "user":
        print("to the model:", repr(m["content"][0]["content"]))
print("answer:", messages[-1]["content"])
print("model calls:", sum(m["role"] == "assistant" for m in messages), "| tools ran:", len(RUNS))
</script>
<script type="text/x-python" data-part="check">
reset()
_m = solve({t["name"]: as_function(t) for t in TOOLS})
assert _m[-1]["content"] == "Since their last deploy: billing, images, orders.", f"The answer should name billing, images and orders. Yours: {_m[-1]['content']!r}. Is the program's text what goes back?"
assert len(_m) == 6, f"The list should hold 6 messages: question, program, error, program, result, answer. Yours has {len(_m)}."
assert "KeyError" in _m[2]["content"][0]["content"], "The first result should carry the error text to the model."
assert _m[4]["content"][0]["tool_use_id"] == _m[3]["content"][0]["id"], "Each result carries the id of its own request. result_message(call, text) takes care of it."
assert len(RUNS) == 34, f"The two programs run 34 tools together. In your run it was {len(RUNS)}. Is each program run exactly once?"
</script>
<div data-hint>The text of the program is in <code>call["input"]["code"]</code>.</div>
<div data-hint><code>run_program(call["input"]["code"], functions)</code>, then <code>result_message(call, text)</code>.</div>
</py-cell>

Three model calls. But **34** tools ran, not 21: the second program started from the beginning. For lookups that is only extra load on your services. Remember it for later.

### Step 4: the bill

Every model call reads the definitions and the whole list so far. That list holds the model's own earlier replies too, so a program's text is read again on the next call. What the model writes counts separately, because output costs more.

<py-cell id="s4-bill" title="Step 4 · three ways, one question" uses="code_action">
<script type="text/x-python" data-part="starter">
def bill(messages, tools):
    """Model calls, tokens read and tokens written for a whole conversation."""
    calls = read = written = 0
    for i, message in enumerate(messages):
        if message["role"] == "assistant":               # each reply is one model call
            calls += 1
            read += ____                                 # what was sent to get this reply
            written += estimate(message)
    return {"model_calls": calls, "in": read, "out": written}

ways = [("one call per reply", by_calls, tool_definitions()),
        ("all known calls at once", lambda: by_calls(together=True), tool_definitions()),
        ("a program, second try", by_program, program_definition())]
for hours in [24, 168]:
    print(f"{hours} hours of log")
    for name, conversation, tools in ways:
        reset(services=10, hours=hours)
        print(f"   {name:24}", bill(conversation(), tools), "tools ran:", len(RUNS))
</script>
<script type="text/x-python" data-part="solution">
def bill(messages, tools):
    """Model calls, tokens read and tokens written for a whole conversation."""
    calls = read = written = 0
    for i, message in enumerate(messages):
        if message["role"] == "assistant":               # each reply is one model call
            calls += 1
            read += estimate(tools) + estimate(messages[:i])
            written += estimate(message)
    return {"model_calls": calls, "in": read, "out": written}

ways = [("one call per reply", by_calls, tool_definitions()),
        ("all known calls at once", lambda: by_calls(together=True), tool_definitions()),
        ("a program, second try", by_program, program_definition())]
for hours in [24, 168]:
    print(f"{hours} hours of log")
    for name, conversation, tools in ways:
        reset(services=10, hours=hours)
        print(f"   {name:24}", bill(conversation(), tools), "tools ran:", len(RUNS))
</script>
<script type="text/x-python" data-part="check">
_msgs = [{"role": "user", "content": "a" * 100}, {"role": "assistant", "content": "b" * 40}, {"role": "user", "content": "c" * 100}, {"role": "assistant", "content": "d" * 40}]
_b = bill(_msgs, [])
_new = estimate([]) * 2 + estimate(_msgs[:1]) + estimate(_msgs[2:3])
assert _b["in"] != _new, "You counted only the newest message of each call. The model remembers nothing: each call sends messages[:i], the whole list before the reply."
assert _b["in"] != 2 * (estimate([]) + estimate(_msgs)), "The model has not read its own reply before writing it, nor what came after. Count messages[:i]."
assert _b["in"] != estimate(_msgs[:1]) + estimate(_msgs[:3]), "The tool definitions are sent with every call. Add estimate(tools)."
assert _b["in"] == estimate([]) * 2 + estimate(_msgs[:1]) + estimate(_msgs[:3]), f"Expected definitions plus the list so far, for each of the two replies. Yours: {_b['in']}."
reset()
assert bill(by_calls(), tool_definitions()) == {"model_calls": 22, "in": 23585, "out": 706}, f"One call per reply should cost 23,585 tokens in and 706 out. Yours: {bill(by_calls(), tool_definitions())}."
</script>
<div data-hint>What was sent: the definitions, and every message before this reply.</div>
<div data-hint><code>estimate(tools) + estimate(messages[:i])</code></div>
</py-cell>

| 10 services | One day | One week |
|---|---|---|
| One call per reply | 23,585 read, 22 model calls | 35,482 |
| All known calls at once | 2,183 read, 3 model calls | 3,371 |
| A program, after one failed try | 1,019 read, 3 model calls | **1,019** |

The first two rows grow because every result, with its numbers for each hour, goes into the list that the model reads. The last row does not depend on the length of the log. That is the real property. The size of the saving is a fact about this task.

## Break it

<break-it id="b1">

**Experiment 1: a program that prints everything.** The model is unsure, so it writes a program that prints all results, "to have a look". One week of log, ten services. A program that works at once and prints only the names costs about 550 tokens to read.

<predict-q id="b1-p" kind="number" answer="3.7" tolerance="1.2">

How many times as many tokens does the model read when the program prints everything?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · print(everything)" uses="code_action">
<script type="text/x-python" data-part="starter">
costs = []
for name, program in [("prints the names", PROGRAM_2), ("prints everything", LOUD)]:
    reset(services=10, hours=168)
    messages = by_program([program])
    costs.append(bill(messages, program_definition())["in"])
    print(f"{name:18} {costs[-1]:5} tokens read, result: {len(messages[2]['content'][0]['content'])} characters")
print(f"{costs[1] / costs[0]:.1f} times as many")
</script>
</py-cell>

<div slot="why">

**About 3.7 times**: 2,043 against 548. And the model still has to do the arithmetic over 1,680 numbers itself.

`print` is the only door between the program and the model. So give it a limit. Cut the text at a few thousand characters and say so: "cut after 4,000 characters, print less". A model can act on that.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a program that changes something.** Now the program also opens a ticket for each service that got worse. The first program fails at `invoices`, after it has handled `billing` and `images`. The model repairs it and runs the new one. There are three bad services.

<predict-q id="b2-p" kind="number" answer="5">

How many tickets are open at the end?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · half a program" uses="code_action">
<script type="text/x-python" data-part="starter">
def once(function):
    """The same arguments a second time: give back the first result, do nothing."""
    done = {}
    def call(*args):
        if args not in done:
            done[args] = function(*args)
        return done[args]
    return call

plain = {tool["name"]: as_function(tool) for tool in TOOLS}
for name, functions in [("as it is", plain), ("with once()", {**plain, "open_ticket": once(plain["open_ticket"])})]:
    reset()
    for program in [PROGRAM_1, PROGRAM_2]:
        run_program(program.replace("print(service)", "print(service, open_ticket(service))"), functions)
    print(f"{name:12} {len(TICKETS)} tickets: {TICKETS}")
</script>
</py-cell>

<div slot="why">

**5.** Two from the first program, three from the second. A program that fails in the middle has already done half of its work, and there is no transaction around it.

`once` makes the function [[idempotent]] within this task: a repeat has no further effect. For a real service, send a key that your code makes, as in [Tool calling](#/l/8-building/tool-calling). A second habit helps too: first collect, then act. A program that opens tickets in its last loop would have failed before the first one.

</div>
</break-it>

<figure class="hand-note">
<svg viewBox="0 0 440 138" role="img" aria-label="A program that fails in the middle leaves half its effects behind. Read first, act last, and make each action safe to repeat.">
  <text x="12" y="32" font-size="20">it failed, so nothing happened</text>
  <path class="ink no" d="M8 27 L276 22"/>
  <text x="12" y="74" font-size="20">it failed after 2 tickets</text>
  <path class="ink hl" d="M10 83 Q110 89 226 82"/>
  <text x="12" y="112" font-size="17" class="soft">read first. act last.</text>
  <text x="12" y="132" font-size="17" class="soft">and make each action safe to repeat</text>
</svg>
</figure>

## In real models

**Does it work better, not only cheaper?** Our page cannot say. These tests can, each for its own models and tasks.

| Who measured | Result |
|---|---|
| CodeAct paper (2024), 82 tasks that need several tools, 17 models of that time | Code had the higher success rate for **12 of 17** models. The best model solved 74.4%, which was 20.7 points more than with the next best format |
| Anthropic (November 2025), research tasks | Average use fell from 43,588 to 27,297 tokens, 37% less. Two accuracy tests rose from 25.6% to 28.5% and from 46.5% to 51.2% |
| Anthropic's docs, an agent with 75 tools | About 38% fewer billed input tokens, "with no change in task accuracy" |
| The same page, tasks with one or two calls per turn | Scores unchanged, and "roughly 8 percent more" cost |

Read the first and the last row together. For 5 of 17 models code was not better. For short chains it costs more. The two middle results are a vendor's own measurements.

What we expect to last:

- **Do not send data through the model that nobody has to think about.**
- **A test decides.** The gain depends on the number of calls, the size of the results and the model.
- **Judgement still needs a model call.** A program can count errors. It cannot decide whether an apology sounds sincere.

<right-now checked="2026-12-26">

**Both large vendors offer it.** <claim-tag kind="documented"></claim-tag>

| | Anthropic | OpenAI |
|---|---|---|
| Name | Programmatic tool calling | Programmatic Tool Calling |
| Language | Python | JavaScript |
| Runs in | Anthropic's code execution container | "a fresh, isolated V8 runtime" with no direct network access |
| Which tools a program may call | `allowed_callers` on each tool | `allowed_callers` on each tool |
| Your tools | Still run on your side. The program waits for your result | Still run on your side |

- Anthropic: results of such calls "do not count toward your input/output token usage". It also warns: "Do not rely on `allowed_callers` as a security boundary."
- OpenAI, for writes and actions that need approval: "Use direct tool calling by default to preserve a clear authorization boundary."
- Anthropic's list of weak fits: steps where each call depends on the model's reading of the last result, few calls with small responses, and tools that need the user's answer in between.

**smolagents**, an open library, has an agent that acts in Python. Its docs say of the built-in interpreter: "no local python sandbox can ever be completely secure".

Sources: [Anthropic docs](https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling) · [Anthropic post](https://www.anthropic.com/engineering/advanced-tool-use) · [OpenAI](https://developers.openai.com/api/docs/guides/tools-programmatic-tool-calling) · [CodeAct](https://arxiv.org/abs/2402.01030) · [smolagents](https://huggingface.co/docs/smolagents/tutorials/secure_code_execution)

</right-now>

One company had more tools than any model can read. What would you do with 2,500 endpoints?

<wild-card id="cloudflare-code-mode-two-tools" ask></wild-card>

**What to do with this as an engineer**

1. First let the model send independent calls together. It is a setting or a sentence, not an architecture.
2. Move a task to programs when results are large, or when there are many similar calls and a sum at the end.
3. Describe what every function returns, including the odd cases.
4. Limit the time, the number of calls and the printed text.
5. Keep actions that need a person as direct calls. If a program may write, make each write safe to repeat.

## Go deeper

### How many failed programs can you afford?

Each failed try is sent again with every later call. So there is a point at which the program costs more than calls sent together. Find it. Output is weighted: with a weight of 5, one written token counts like five read ones. That is the ratio of the prices in [Tokens and cost](#/l/0-start/tokens-and-cost).

<py-cell id="d1-tries" title="Exercise · the last affordable failure" uses="code_action">
<script type="text/x-python" data-part="starter">
def cost(b, weight):
    return b["in"] + weight * b["out"]

def too_many(weight, services=10, hours=24):
    """The smallest number of failed programs that makes the program way cost more than calls sent together."""
    reset(services, hours)
    limit = cost(bill(by_calls(together=True), tool_definitions()), weight)
    failed = 0
    while True:
        programs = ____                                  # `failed` times PROGRAM_1, then PROGRAM_2
        if ____:
            return failed
        failed += 1

for weight in [0, 5]:
    for hours in [24, 168]:
        print(f"output weight {weight}, {hours:3} hours: {too_many(weight, hours=hours)} failed tries are too many")
</script>
<script type="text/x-python" data-part="solution">
def cost(b, weight):
    return b["in"] + weight * b["out"]

def too_many(weight, services=10, hours=24):
    """The smallest number of failed programs that makes the program way cost more than calls sent together."""
    reset(services, hours)
    limit = cost(bill(by_calls(together=True), tool_definitions()), weight)
    failed = 0
    while True:
        programs = [PROGRAM_1] * failed + [PROGRAM_2]    # `failed` times PROGRAM_1, then PROGRAM_2
        if cost(bill(by_program(programs), program_definition()), weight) > limit:
            return failed
        failed += 1

for weight in [0, 5]:
    for hours in [24, 168]:
        print(f"output weight {weight}, {hours:3} hours: {too_many(weight, hours=hours)} failed tries are too many")
</script>
<script type="text/x-python" data-part="check">
assert too_many(0) == 3, f"Counting input only, one day: two failures cost 1,625 tokens, three cost 2,365, and the limit is 2,183. So the answer is 3. Yours: {too_many(0)}."
assert too_many(5) == 4, f"With output weighted 5 the limit is 4,868. Three failures cost 4,470, four cost 5,829. Expected 4, yours: {too_many(5)}. Is the weight used on both sides?"
assert too_many(0, hours=168) > too_many(0), "With a week of log the calls cost more and the programs do not, so more failures are affordable. Pass hours on to reset, and do not reset to other values."
</script>
<div data-hint>A list times a number repeats it: <code>[PROGRAM_1] * failed + [PROGRAM_2]</code>.</div>
<div data-hint><code>cost(bill(by_program(programs), program_definition()), weight) > limit</code></div>
</py-cell>

For one day of log, three or four failed tries eat the whole saving. So a model that often writes broken programs is no bargain. Before you switch, measure the share of programs that run at the first try, on your own tasks.

### Read the program before you run it

You can look at the text before it runs. Python's `ast` module turns a program into a tree of its parts. The cell refuses two things: any import, and any name after a dot that begins with `_`. Those lead to Python's inside.

<py-cell id="d2-check" title="Exercise · refuse, and see what slips through" uses="code_action">
<script type="text/x-python" data-part="starter">
import ast

def refusals(code):
    """[(line, what)] for every import and every attribute that begins with _."""
    found = []
    for node in ast.walk(ast.parse(code)):
        if isinstance(node, ____):                       # `import os` and `from os import path` are two kinds of node
            found.append((node.lineno, "import"))
        if isinstance(node, ast.Attribute) and ____:     # node.attr is the name after the dot
            found.append((node.lineno, node.attr))
    return sorted(found)

samples = {"program 2": PROGRAM_2,
           "an import": "import os\nprint(1)",
           "the inside": "print(().__class__.__base__)",
           "in a text": 'print("{0.__class__}".format(1))',
           "no end": "while True: pass"}
for name, code in samples.items():
    print(f"{name:12} {refusals(code) or 'nothing found'}")
print("the fourth one, run:", run_program(samples["in a text"], {}))
</script>
<script type="text/x-python" data-part="solution">
import ast

def refusals(code):
    """[(line, what)] for every import and every attribute that begins with _."""
    found = []
    for node in ast.walk(ast.parse(code)):
        if isinstance(node, (ast.Import, ast.ImportFrom)):
            found.append((node.lineno, "import"))
        if isinstance(node, ast.Attribute) and node.attr.startswith("_"):
            found.append((node.lineno, node.attr))
    return sorted(found)

samples = {"program 2": PROGRAM_2,
           "an import": "import os\nprint(1)",
           "the inside": "print(().__class__.__base__)",
           "in a text": 'print("{0.__class__}".format(1))',
           "no end": "while True: pass"}
for name, code in samples.items():
    print(f"{name:12} {refusals(code) or 'nothing found'}")
print("the fourth one, run:", run_program(samples["in a text"], {}))
</script>
<script type="text/x-python" data-part="check">
assert refusals(PROGRAM_2) == [], f"PROGRAM_2 is harmless and should pass. Yours refused {refusals(PROGRAM_2)}. `.get` is an attribute too, but it does not begin with _."
assert refusals("x = 1\nimport os") == [(2, "import")], f"Expected [(2, 'import')]. Yours: {refusals('x = 1' + chr(10) + 'import os')}."
assert refusals("from os import path") == [(1, "import")], "`from os import path` is another kind of node: ast.ImportFrom. Give isinstance a tuple with both."
assert refusals("print(().__class__)") == [(1, "__class__")], f"The attribute __class__ should be refused by its name. Yours: {refusals('print(().__class__)')}."
assert refusals("print('a'.is_integer)") == [], "`is_integer` has a _ in the middle, and that is harmless. Look only at the beginning: startswith."
assert refusals("print('import os, please')") == [], "The word import inside a text is not an import. Look at the tree, not at the text."
</script>
<div data-hint><code>isinstance</code> accepts a tuple of types: <code>(ast.Import, ast.ImportFrom)</code>.</div>
<div data-hint><code>node.attr.startswith("_")</code></div>
</py-cell>

Two samples pass. One reaches `__class__` through a format text, which the tree shows only as a string. The other never ends, and nothing is wrong with any part of it. (We do not run it here.)

So a check like this gives early, readable errors. It is not a wall. The wall is below the language: a process or container without network, with a limit on time and memory, that you throw away afterwards.

### The guard belongs in the function

Your [permission rules](#/l/10-agents/permissions) read a tool request: its name and its arguments. A program hides them. `open_ticket(name)` in a loop does not say which names, or how many.

Do not try to work it out from the text. Put the guard into `as_function`, where every call arrives with its real values. The program does not matter then. The same holds for [the gates against injection](#/l/12-production/prompt-injection-and-tool-poisoning): a program written after reading a stranger's mail meets the same checks as a single call. Approval is harder. A person asked in the middle of a loop has to know what came before. For such actions let the program return a list, show the list, and act on it in a second step.

There is one gain for privacy. Data that stays in the program is never sent to the model. Anthropic's post makes that point: "intermediate results stay in the execution environment by default". By default means: until somebody prints them.

### Which way for which task?

| The task | Way | Why |
|---|---|---|
| One lookup | A direct call | Nothing to save |
| Five independent lookups with small results | Calls sent together | Already few model calls |
| 50 lookups and a sum, or large results | A program | Data stays out, the computer adds |
| Read, judge, then decide the next step | One call per reply | Each step needs the model |
| The same program every morning | Your own code | You no longer need a model to write it |

The last row is easy to forget. If the model writes nearly the same program each day, save it, review it and run it on a schedule. That is a [workflow](#/l/10-agents/workflow-or-agent).

What about prompt caching? It makes repeated input cheaper, so it shrinks the gap for one call per reply. It does not make the model better at adding 240 numbers.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Many `KeyError` and `TypeError` in first programs | The description does not say what comes back | Count first-try errors for each function. Fix the line of the worst one |
| The result is empty, and the model says "none" | The program printed nothing, because of a bug or because nothing was found | Return "(the program printed nothing)" |
| The bill grew after the switch | Programs print whole results | Log the size of each printed text |
| A service gets three times its normal load | Repaired programs start from the beginning | Count tool runs, not only model calls. Remember lookups within a task |
| Double tickets or mails | A program failed after its first writes | Experiment 2 as a test |
| The page or worker hangs | A loop without end | A time limit from outside the program |
| A wrong number, and no error | The program is wrong, not broken | Keep the program in the log. Test it on data with a known answer |

The last row deserves respect. An error is visible. A program that uses `>` instead of `>=` prints a clean, wrong answer.

### Harder exercises

1. Write `run_program` with a limit of 40 tool calls. The 41st raises an error that tells the model what to do. Put the limit into the functions, not into the text.
2. Give the functions a memory for lookups during one task, so that the second program does not ask your services again. How many of the 34 tool runs remain? Which tools must not get one?
3. Change `PROGRAM_1` so that it collects first and prints last. What does the model learn from its failure now, and what does it no longer learn?
4. The text of a program can be saved and used again. Write down what must be in the name, and in the test, before you let an agent run a saved program without reading it.
5. With an API key: take 20 questions with known answers and count for each way the right answers, first-try errors and tokens. Decide before the run what difference would convince you.

### Interview questions

**When does letting a model write code beat calling tools directly?**
When many calls follow a clear pattern, or when results are large and only a small part matters. The data stays outside the context and the arithmetic is exact. When each result needs judgement, or there are only one or two calls, direct calls are simpler and can be cheaper.

**A vendor says code execution cut tokens by 98%. What do you ask?**
Compared with what? With one call per reply and all definitions loaded, large numbers are easy. I would compare with calls sent together and with a shorter tool list, and I would ask for the success rate on the same tasks.

**How do you run code that a model wrote?**
In an isolated container or process with no network, few rights, and limits on time, memory and output. It reaches the world only through functions I give it. The permission checks sit inside those functions. A check of the text comes on top. It is not the protection.

**A program failed halfway and had already sent three mails. What now?**
The repaired program must not send them again. Each write needs a key, so that a repeat does nothing. I would also ask the model to collect first and act at the end, and I would tell it in the error what has already been done.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="only what it prints">

A program written by the model calls 20 tools. What of all that does the model read?

<div slot="answer">

Only what the program prints, and the error if there is one. So the size of the tool results does not matter, as long as the program does not print them.

</div>
</recall-q>
<recall-q id="r2">

Somebody shows that a program needs 23 times fewer input tokens than tool calls. Which comparison is missing?

<div slot="answer">

With all known calls sent in one reply. In our task that alone saved about nine tenths, and the program then halved the rest. The success rate on the same tasks is missing too.

</div>
</recall-q>
<recall-q id="r3">

A program opens tickets in a loop and fails in the middle. The model repairs it and runs it again. What goes wrong, and what are two repairs?

<div slot="answer">

The first tickets are opened twice. Make each write safe to repeat, with a key or by remembering it. And read first, act last, so that most failures come before the first write.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="wang-codeact,anthropic-code-execution-mcp,anthropic-programmatic-tool-calling,openai-programmatic-tool-calling,cloudflare-code-mode,smolagents-secure-execution"></res-list>
