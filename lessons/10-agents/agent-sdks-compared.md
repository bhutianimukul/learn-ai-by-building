---
id: 10-agents/agent-sdks-compared
title: One agent, three SDKs
build: One order-desk agent behind three SDKs. You write what an SDK's tool decorator does, the loop with each SDK's defaults, and one adapter that turns three kinds of ending into one result.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["agent-loop", "tool-calling-basics"]
widget: agent-sdks-compared
sources:
  - OpenAI, Agents SDK, Running agents | https://openai.github.io/openai-agents-python/running_agents/ | opened 2026-12-26
  - OpenAI, Agents SDK, Tools | https://openai.github.io/openai-agents-python/tools/ | opened 2026-12-26
  - OpenAI, Agents SDK, Release process | https://openai.github.io/openai-agents-python/release/ | opened 2026-12-26
  - OpenAI, Agents SDK 0.30.0, source of tool.py | https://github.com/openai/openai-agents-python/blob/v0.30.0/src/agents/tool.py | opened 2026-12-26
  - Anthropic, Agent SDK, Overview | https://code.claude.com/docs/en/agent-sdk/overview | opened 2026-12-26
  - Anthropic, Agent SDK, How the agent loop works | https://code.claude.com/docs/en/agent-sdk/agent-loop | opened 2026-12-26
  - Anthropic, Agent SDK, Give Claude custom tools | https://code.claude.com/docs/en/agent-sdk/custom-tools | opened 2026-12-26
  - Pydantic, Pydantic AI, Agents | https://pydantic.dev/docs/ai/core-concepts/agent/ | opened 2026-12-26
  - Pydantic, Pydantic AI, Advanced tool features | https://pydantic.dev/docs/ai/tools-toolsets/tools-advanced/ | opened 2026-12-26
  - OpenAI, Models | https://developers.openai.com/api/docs/models | opened 2026-12-26
  - Anthropic, claude-agent-sdk-python 0.2.205, source of query.py | https://github.com/anthropics/claude-agent-sdk-python/blob/v0.2.205/src/claude_agent_sdk/_internal/query.py | opened 2026-12-26
  - PyPI, release data of the three packages | https://pypi.org/project/openai-agents/ | read 2026-12-26
---

You have written the agent loop by hand. An [[agent SDK|agent-sdk]] is a library that runs that loop for you: you give it a model, instructions and tools, and it returns when the run is over. Three of them look almost the same in a demo. In this lesson you put one agent behind all three and look where the demo does not: at a tool that fails, and at a run that will not end.

### What runs on this page

- **No SDK runs here.** Nothing was installed and no key was used. Three stand-ins of ours run instead. Each is the same small loop, with the defaults that the SDK's own docs or source gave on 26 December 2026.
- **One thing is simplified.** At a bad ending, such as a limit, the real Claude Agent SDK's one-off `query()` hands you a result and then raises `ResultError`. Our `run_claude` stands for a small helper of yours that keeps the result and catches that error.
- **The model is a stand-in too**: a few rules of ours that ask for two tools and then repeat what the tools said. It shows what *reaches* a model. It cannot show what a real model would do next.
- **The real SDK code** is under "In real models". We checked it against the docs. We did not run it.

## Predict

The agent has a tool that asks a parcel service for the delivery day. The service is down, and the tool raises an ordinary Python error:

```python
TimeoutError("no answer from db-7.internal after 5 s")
```

You run this same agent in the OpenAI Agents SDK, the Claude Agent SDK and Pydantic AI. You change no error settings.

<predict-q id="p-host" kind="number" answer="1">

In how many of the three does the text `db-7.internal`, the name of one of your servers, reach the model?

<div slot="reveal">

**1**, the Claude Agent SDK. It passes the raw message of the error to the model, and the run goes on. The OpenAI Agents SDK sends a fixed sentence in its place, and the run goes on. Pydantic AI sends nothing: the error leaves the agent and lands in your code, and the run is over.

One line failed and three libraries did three different things. None of them is wrong. Each is a default, and you own the result.

</div>
</predict-q>

## Play

The box runs the same question through all three stand-ins at once. Three things to try:

1. With everything working, compare the three answers and the number of model calls.
2. Switch to **the parcel service is down**. Read "the model was told" in each column.
3. Set the limit to **2 model calls**. The task needs 3. See what your code receives in each column.

<sdk-bench id="bench"></sdk-bench>

The player shows one of the three, step by step. Pick which one in the box.

<flow-player flow="sdk-run" input-from="#bench" title="One run, inside the SDK"></flow-player>

## The idea

<catch-up id="agent-loop">

In this lesson: the model asks for `order_status`, then for `parcel_eta`, then it answers. That is three model calls. Every SDK here runs this same loop.

</catch-up>

An SDK is your loop, plus decisions that somebody else made. The loop is easy to compare, because it is the same one. The decisions are where they differ.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="An SDK is the loop you already wrote plus four decisions: where the loop runs, how a tool is described, when it stops, and who hears about a failed tool.">
  <text x="12" y="30" font-size="21">SDK = your loop</text>
  <text x="12" y="58" font-size="21">+ four decisions</text>
  <path class="ink hl" d="M10 66 Q90 73 176 65"/>
  <text x="22" y="100" font-size="18">1 where the loop runs</text>
  <text x="22" y="130" font-size="18">2 how a tool is described</text>
  <text x="22" y="160" font-size="18">3 when it stops, and how</text>
  <text x="22" y="190" font-size="18">4 who hears of a failure</text>
  <text x="12" y="230" font-size="16" class="soft">demos show none of these</text>
</svg>
</figure>

| Decision | OpenAI Agents SDK | Claude Agent SDK | Pydantic AI |
|---|---|---|---|
| Where the loop runs | In your Python process | In the Claude Code program, which the SDK starts for you | In your Python process |
| A tool's description | Read from the function | You write name, text and arguments | Read from the function |
| Default limit | 10 turns | none | 50 requests |
| At the limit | raises `MaxTurnsExceeded` | a result marked `error_max_turns`, then `query()` raises `ResultError` | raises `UsageLimitExceeded` |
| A tool raises | model gets a fixed sentence | model gets the raw message | the run ends, your code gets the error |

A "turn" and a "request" both mean one model call here. Both docs count the final answer as one too.

<predict-q id="p-limit" kind="choice">

Your order desk normally needs three model calls. You set the limit to 3 in each SDK. What happens to a normal question?

- It stops just before the answer, because the answer is not counted
- <span data-correct>It works in all three, with nothing to spare</span>
- It works only in Pydantic AI, which counts requests

<div slot="reveal">

**It works, with nothing to spare.** Two calls ask for tools and the third is the answer. Anthropic's docs say it directly: "Count each turn with tool calls, plus one for the final text-only response." If one tool has to be tried twice, a limit of 3 is too low.

</div>
</predict-q>

The table has one more consequence. Your own code must handle an exception in two columns, and in the third a result that says how the run ended. That is why you will write an [[adapter|result-adapter]]: one small function that hides the difference.

<figure class="hand-note">
<svg viewBox="0 0 460 176" role="img" aria-label="Three endings go into one adapter. MaxTurnsExceeded, a result with subtype error_max_turns, and UsageLimitExceeded all come out as status stopped.">
  <text x="12" y="34" font-size="17">raise MaxTurnsExceeded</text>
  <text x="12" y="84" font-size="17">result: error_max_turns</text>
  <text x="12" y="134" font-size="17">raise UsageLimitExceeded</text>
  <path class="ink" d="M206 28 Q240 40 262 72"/>
  <path class="ink" d="M206 78 L260 78"/>
  <path class="ink" d="M222 128 Q246 116 262 86"/>
  <text x="272" y="84" font-size="20">ask()</text>
  <path class="ink" d="M320 78 L352 78 M343 71 L354 78 L343 85"/>
  <text x="362" y="84" font-size="20">"stopped"</text>
  <path class="ink hl" d="M360 92 Q404 98 450 91"/>
  <text x="12" y="168" font-size="16" class="soft">the rest of your program knows one word, not three libraries</text>
</svg>
</figure>

## Code along

Three steps. Replace each `____` and press **Run**.

### Step 1: what the tool decorator does

In two of the SDKs you put `@tool` or `@agent.tool_plain` above a function, and the model can suddenly use it. No magic: the library reads the function's signature and writes the [[tool definition|tool-definition]] that you used to write by hand.

<py-cell id="s1-define" title="Step 1 · a definition from a signature" uses="sdk_desk">
<script type="text/x-python" data-part="starter">
import inspect, json

KINDS = {str: "string", int: "integer", float: "number", bool: "boolean"}

def tool_definition(function):
    parameters = inspect.signature(function).parameters
    return {
        "name": function.__name__,
        "description": ____,                     # the text the model reads. inspect.getdoc(...) finds it
        "input_schema": {
            "type": "object",
            "properties": {name: {"type": KINDS[p.annotation]} for name, p in parameters.items()},
            # a parameter with no default must be sent
            "required": [name for name, p in parameters.items() if ____],
        },
    }

print(json.dumps(tool_definition(parcel_eta), indent=1))
print(inspect.signature(find_orders))
print(json.dumps(tool_definition(find_orders), indent=1))
</script>
<script type="text/x-python" data-part="solution">
import inspect, json

KINDS = {str: "string", int: "integer", float: "number", bool: "boolean"}

def tool_definition(function):
    parameters = inspect.signature(function).parameters
    return {
        "name": function.__name__,
        "description": inspect.getdoc(function),
        "input_schema": {
            "type": "object",
            "properties": {name: {"type": KINDS[p.annotation]} for name, p in parameters.items()},
            # a parameter with no default must be sent
            "required": [name for name, p in parameters.items() if p.default is inspect.Parameter.empty],
        },
    }

print(json.dumps(tool_definition(parcel_eta), indent=1))
print(inspect.signature(find_orders))
print(json.dumps(tool_definition(find_orders), indent=1))
</script>
<script type="text/x-python" data-part="check">
_d = tool_definition(parcel_eta)
assert _d["description"] == "Look up the delivery day of a parcel.", f"The description should be the function's docstring: inspect.getdoc(function). Yours is {_d['description']!r}."
_r = tool_definition(find_orders)["input_schema"]["required"]
assert _r != ["limit"], "The test is the wrong way round. `limit` has a default of 5, so it may be left out. `customer` has none, so it is required."
assert _r == ["customer"], f"find_orders(customer, limit=5): only customer has no default. Yours requires {_r}. Test: p.default is inspect.Parameter.empty."
def _zero(a: int = 0, b: str = "") -> str:
    "x"
assert tool_definition(_zero)["input_schema"]["required"] == [], "A default of 0 or of an empty string is still a default. Compare with inspect.Parameter.empty, not with a false value."
</script>
<div data-hint><code>inspect.getdoc(function)</code> returns the text in the triple quotes.</div>
<div data-hint>A parameter without a default has <code>p.default is inspect.Parameter.empty</code>.</div>
</py-cell>

So with these SDKs your docstring is a prompt. Rename a parameter in a refactor, and you have changed what the model reads. The [lesson on tool names](#/l/10-agents/tool-design-names-and-descriptions) shows why that matters.

### Step 2: one loop, three sets of defaults

`sdk` is a small dictionary, for example `{"limit": 10, "at_limit": "raise", "tool_error": "hide"}`. Fill in the two places where the defaults act: the limit, and a tool that raises.

<py-cell id="s2-loop" title="Step 2 · the loop inside every SDK" uses="sdk_desk">
<script type="text/x-python" data-part="starter">
def tool_failed(sdk, error):
    """The text the model reads, or the error itself for the caller."""
    if sdk["tool_error"] == "hide":
        return HIDDEN                       # "An error occurred while running the tool."
    if sdk["tool_error"] == "show":
        return ____                         # the message of the error, as text
    ____                                    # neither: let the error leave the loop

def run_loop(model, question, sdk):
    messages, calls = [{"role": "user", "text": question}], 0
    while True:
        if sdk["limit"] is not None and ____:       # no model calls left
            raise LimitReached(f"stopped after {calls} model calls")
        reply = model(messages)
        calls += 1
        messages.append(reply)
        if not reply.get("calls"):
            return reply["text"]
        for call in reply["calls"]:
            try:
                text = FUNCTIONS[call["name"]](**call["input"])
            except Exception as error:
                text = tool_failed(sdk, error)
            messages.append({"role": "tool", "id": call["id"], "text": text})

for key, sdk in SDKS.items():
    print(key, "limit", sdk["limit"], "->", run_loop(stand_in, QUESTION, sdk))
</script>
<script type="text/x-python" data-part="solution">
def tool_failed(sdk, error):
    """The text the model reads, or the error itself for the caller."""
    if sdk["tool_error"] == "hide":
        return HIDDEN                       # "An error occurred while running the tool."
    if sdk["tool_error"] == "show":
        return str(error)
    raise error

def run_loop(model, question, sdk):
    messages, calls = [{"role": "user", "text": question}], 0
    while True:
        if sdk["limit"] is not None and calls >= sdk["limit"]:
            raise LimitReached(f"stopped after {calls} model calls")
        reply = model(messages)
        calls += 1
        messages.append(reply)
        if not reply.get("calls"):
            return reply["text"]
        for call in reply["calls"]:
            try:
                text = FUNCTIONS[call["name"]](**call["input"])
            except Exception as error:
                text = tool_failed(sdk, error)
            messages.append({"role": "tool", "id": call["id"], "text": text})

for key, sdk in SDKS.items():
    print(key, "limit", sdk["limit"], "->", run_loop(stand_in, QUESTION, sdk))
</script>
<script type="text/x-python" data-part="check">
_e = TimeoutError("no answer from db-7.internal after 5 s")
_t = tool_failed(SDKS["claude"], _e)
assert _t is not None, "tool_failed returned None for 'show'. Return the message: str(error)."
assert isinstance(_t, str), f"Return text, not the error object: str(error). Yours is a {type(_t).__name__}."
assert _t == str(_e), f"'show' passes on the raw message, here {str(_e)!r}. Yours is {_t!r}."
try:
    _x = tool_failed(SDKS["pydantic"], _e)
except TimeoutError:
    _x = "raised"
assert _x == "raised", f"With tool_error 'raise' the error must leave the loop: raise error. Yours returned {_x!r}, so the model would read it."
def _count(limit, model=never_done):
    n = [0]
    def m(messages):
        n[0] += 1
        if n[0] > 60:
            raise AssertionError(f"With a limit of {limit} the loop was still calling the model after 60 calls. Stop when calls >= sdk['limit'].")
        return model(messages)
    try:
        run_loop(m, QUESTION, {**SDKS["claude"], "limit": limit})
    except LimitReached:
        pass
    return n[0]
assert _count(4) == 4, f"With a limit of 4 the model may be called 4 times. Yours called it {_count(4)} times. Test before the call: calls >= sdk['limit']."
assert _count(3, stand_in) == 3, "The order desk needs 3 calls, so a limit of 3 must let it finish."
</script>
<div data-hint>The message of a Python error is <code>str(error)</code>. To let it leave, write <code>raise error</code>.</div>
<div data-hint>The test runs before the next model call, so it is <code>calls >= sdk["limit"]</code>.</div>
</py-cell>

All three print the same answer. A demo would stop here and call them equal.

### Step 3: one result, whichever SDK is behind it

The three front doors below return what the real libraries return: `.final_output`, `.output`, or a result with a `subtype`. Turn every ending into `{"status", "text"}`, where status is `answered`, `stopped` or `failed`.

<py-cell id="s3-adapter" title="Step 3 · the adapter" uses="sdk_desk">
<script type="text/x-python" data-part="starter">
def ask(name, question, limit="default"):
    try:
        if name == "openai":
            text = run_openai(question, max_turns=limit).final_output
        elif name == "pydantic":
            text = run_pydantic(question, request_limit=limit).output
        else:
            result = run_claude(question, max_turns=limit)
            if ____:                                    # it ran out of turns. The result says so
                return {"status": "stopped", "text": SORRY}
            if result.is_error:                         # any other bad ending
                return {"status": "failed", "text": SORRY}
            text = result.result
    except (____, ____):                                # the two limit errors, by name
        return {"status": "stopped", "text": SORRY}
    except Exception as error:
        LOG.append(f"{type(error).__name__}: {error}")  # details go to our log, not to the customer
        return {"status": "failed", "text": SORRY}
    return {"status": "answered", "text": text}

for name in SDKS:
    print(name.ljust(9), ask(name, QUESTION)["status"], "| with a limit of 2:", ask(name, QUESTION, limit=2)["status"])
</script>
<script type="text/x-python" data-part="solution">
def ask(name, question, limit="default"):
    try:
        if name == "openai":
            text = run_openai(question, max_turns=limit).final_output
        elif name == "pydantic":
            text = run_pydantic(question, request_limit=limit).output
        else:
            result = run_claude(question, max_turns=limit)
            if result.subtype == "error_max_turns":     # it ran out of turns. The result says so
                return {"status": "stopped", "text": SORRY}
            if result.is_error:                         # any other bad ending
                return {"status": "failed", "text": SORRY}
            text = result.result
    except (MaxTurnsExceeded, UsageLimitExceeded):      # the two limit errors, by name
        return {"status": "stopped", "text": SORRY}
    except Exception as error:
        LOG.append(f"{type(error).__name__}: {error}")  # details go to our log, not to the customer
        return {"status": "failed", "text": SORRY}
    return {"status": "answered", "text": text}

for name in SDKS:
    print(name.ljust(9), ask(name, QUESTION)["status"], "| with a limit of 2:", ask(name, QUESTION, limit=2)["status"])
</script>
<script type="text/x-python" data-part="check">
FAULT["parcel"] = False
for _n in SDKS:
    _r = ask(_n, QUESTION)
    assert _r["status"] == "answered", f"{_n}: a normal question should be 'answered'. Yours is {_r['status']!r}. The log says: {LOG[-1:]}."
    _r = ask(_n, QUESTION, limit=2)
    assert _r["status"] == "stopped", f"{_n}: the task needs 3 calls, so a limit of 2 should give 'stopped'. Yours is {_r['status']!r}. " + ("Look at result.subtype: it is 'error_max_turns'." if _n == "claude" else f"The error is {'MaxTurnsExceeded' if _n == 'openai' else 'UsageLimitExceeded'}. Name it in the first except.")
FAULT["parcel"] = True
_r = ask("pydantic", QUESTION)
FAULT["parcel"] = False
assert _r["status"] == "failed", f"A tool that raised is not a limit: the status should be 'failed'. Yours is {_r['status']!r}. Catch the two limit errors by name, not Exception, in the first except."
_keep = run_claude
run_claude = lambda q, max_turns=None: SimpleNamespace(subtype="success", is_error=True, result="rate limited")
_r = ask("claude", QUESTION)
run_claude = lambda q, max_turns=None: SimpleNamespace(subtype="error_during_execution", is_error=True, result=None)
_r2 = ask("claude", QUESTION)
run_claude = _keep
assert _r2["status"] == "failed", f"There are other error subtypes, such as 'error_during_execution'. That run did not reach a limit, so it is 'failed', and yours is {_r2['status']!r}. Compare the subtype with 'error_max_turns' exactly."
assert _r["status"] == "failed", f"Anthropic documents a result with subtype 'success' and is_error True, when an API request failed. That is 'failed', and yours is {_r['status']!r}. Keep the is_error test, and compare the subtype with 'error_max_turns' only."
</script>
<div data-hint>The Claude stand-in puts the reason in <code>result.subtype</code>. Print one with a limit of 2 to see it.</div>
<div data-hint>The names are <code>MaxTurnsExceeded</code> and <code>UsageLimitExceeded</code>.</div>
</py-cell>

This function is the most useful thing in the lesson. The rest of your program calls `ask` and knows three words. Replacing the SDK changes one file.

## Break it

<break-it id="b1">

**Experiment 1: swap the SDK, keep the code.** A service was written for the OpenAI Agents SDK. It catches `MaxTurnsExceeded` and apologises. Somebody moves it to the Claude Agent SDK and changes only the call, to a helper `run_claude` that returns the result and catches the error the SDK raises after it. Then a question runs into the limit.

<predict-q id="b1-p" kind="choice">

What does the customer see?

- The apology, as before
- A crash page
- <span data-correct>The word `None`</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the swap" uses="sdk_desk">
<script type="text/x-python" data-part="starter">
def old_service(question):                       # written for the OpenAI Agents SDK
    try:
        return f"Answer: {run_openai(question, max_turns=2).final_output}"
    except MaxTurnsExceeded:
        return SORRY

def swapped(question):                           # the same code, a new library
    try:
        return f"Answer: {run_claude(question, max_turns=2).result}"
    except MaxTurnsExceeded:
        return SORRY

print("before:", old_service(QUESTION))
print("after: ", swapped(QUESTION))
print("what came back:", run_claude(QUESTION, max_turns=2))
</script>
</py-cell>

<div slot="why">

**The word `None`.** The helper caught the SDK's error, so nothing reached the `except`. The result says `subtype='error_max_turns'` and has no text, and the service printed the missing text as an answer. No error, no log line, no alert. (Without that catch in the helper, `ResultError` would get past `except MaxTurnsExceeded`, and the customer would see a crash.)

This is what makes a swap risky. A changed function name fails loudly on the first run. A changed *ending* fails only on the day a run ends that way. So test the endings, not only the happy path: a tool that raises, a limit that is reached. Your adapter from step 3 passes both.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a model that never finishes.** This stand-in asks for the same parcel again and again. You set no limit anywhere. Our demo pulls the plug after 200 model calls.

<predict-q id="b2-p" kind="number" answer="2">

How many of the three stop by themselves before that?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · nobody set a limit" uses="sdk_desk">
<script type="text/x-python" data-part="starter">
for key, sdk in SDKS.items():
    try:
        text, stats = engine(never_done, QUESTION, sdk, FUNCTIONS)
        print(f"{sdk['name']:18} stopped after {stats['model_calls']:3} calls, about {stats['tokens_in']:,} input tokens")
    except DemoStop as stop:
        print(f"{sdk['name']:18} {stop}")

text, stats = engine(never_done, QUESTION, SDKS["claude"], FUNCTIONS, limit=200)
print(f"{'200 calls':18} would have sent about {stats['tokens_in']:,} input tokens")
</script>
</py-cell>

<div slot="why">

**2.** The OpenAI default stops it after 10 calls and Pydantic AI's after 50. The Claude Agent SDK documents "No limit" as its default, and advises: "Setting a budget is a good default for production agents."

Look at the tokens. 10 calls sent about 2,255 and 50 calls sent about 57,495. That is 5 times the calls and 25 times the tokens, because every call sends the whole conversation again. At 200 calls it is about 929,295. (Tokens are our estimate: characters of the JSON text, divided by 4. The totals ignore [prompt caching](#/l/12-production/prompt-and-semantic-caching), which makes repeated text cheaper.)

So never inherit a limit. Write your own number in every call, in every SDK, even when the default would do.

</div>
</break-it>

## In real models

Here is the order desk in each SDK. **We did not run this code.** We checked each name and option against the docs, or the source where the docs were silent, on 26 December 2026. `orders` stands for your own database module.

**OpenAI Agents SDK**

```python
import asyncio
from agents import Agent, Runner
from agents.decorators import tool

@tool
def order_status(order_id: str) -> str:
    """Look up an order by its number."""
    return orders.status(order_id)

@tool
def parcel_eta(parcel_id: str) -> str:
    """Look up the delivery day of a parcel."""
    return orders.eta(parcel_id)

agent = Agent(name="Order desk", model="gpt-6-luna",
              instructions="Answer questions about orders. Use the tools.",
              tools=[order_status, parcel_eta])

async def main():
    result = await Runner.run(agent, "Where is order 1042?", max_turns=6)
    print(result.final_output)

asyncio.run(main())
```

**Claude Agent SDK**

```python
import asyncio
from claude_agent_sdk import ClaudeAgentOptions, ResultMessage, create_sdk_mcp_server, query, tool

@tool("order_status", "Look up an order by its number.", {"order_id": str})
async def order_status(args):
    return {"content": [{"type": "text", "text": orders.status(args["order_id"])}]}

@tool("parcel_eta", "Look up the delivery day of a parcel.", {"parcel_id": str})
async def parcel_eta(args):
    return {"content": [{"type": "text", "text": orders.eta(args["parcel_id"])}]}

options = ClaudeAgentOptions(
    model="claude-haiku-5-5",
    system_prompt="Answer questions about orders. Use the tools.",
    mcp_servers={"desk": create_sdk_mcp_server(name="desk", version="1.0.0", tools=[order_status, parcel_eta])},
    tools=[],                 # take away the built-in tools: files, shell, web
    allowed_tools=["mcp__desk__order_status", "mcp__desk__parcel_eta"],
    setting_sources=[],       # do not load settings from this machine's files
    max_turns=6,
)

async def main():
    async for message in query(prompt="Where is order 1042?", options=options):
        if isinstance(message, ResultMessage):
            print(message.subtype, message.result)

asyncio.run(main())
```

If the run ends badly, this code prints the result and then stops with `ResultError`. In your adapter, keep the result and catch that error.

**Pydantic AI**

```python
from pydantic_ai import Agent, UsageLimits

agent = Agent("anthropic:claude-haiku-5-5",        # or "openai:gpt-6-luna"
              instructions="Answer questions about orders. Use the tools.")

@agent.tool_plain
def order_status(order_id: str) -> str:
    """Look up an order by its number."""
    return orders.status(order_id)

@agent.tool_plain
def parcel_eta(parcel_id: str) -> str:
    """Look up the delivery day of a parcel."""
    return orders.eta(parcel_id)

result = agent.run_sync("Where is order 1042?", usage_limits=UsageLimits(request_limit=6))
print(result.output)
```

The middle one is longer for a reason. Anthropic describes its SDK as "Claude Code as a library". It starts with tools that read files and run commands, and for an order desk three of those options exist to take that away. For an agent that fixes code, the same built-in tools are what you came for.

<right-now checked="2026-12-26">

**The three packages today.** Versions, dates and sizes from PyPI, read on 26 December 2026.

| | OpenAI Agents SDK | Claude Agent SDK | Pydantic AI |
|---|---|---|---|
| Package | `openai-agents` | `claude-agent-sdk` | `pydantic-ai` |
| Latest | 0.30.0, 24 Dec 2026 | 0.2.205, 24 Dec 2026 | 2.84.0, 23 Dec 2026 |
| Stable releases in 90 days | 10 | 45 | 38 |
| Its promise about breaking changes | Can come with each new `Y` in `0.Y.Z` | We found none stated on the pages we read | None on purpose in a minor release. The next major is promised no sooner than 3 months after V2.0, which came out on 23 June 2026 |
| Models | OpenAI by default, others through providers | Claude | Many vendors, by a string such as `openai:…` |
| Also in TypeScript | yes | yes | no: "How Python does AI" |
| Worth knowing | With no name, it uses `gpt-5.6-luna`. Our code names a newer one, `gpt-6-luna`, so name yours | Each wheel (the file pip installs) is 151 to 161 MB, because it contains the Claude Code program | The default limit is 50 requests |

Sources: [OpenAI: running agents](https://openai.github.io/openai-agents-python/running_agents/) · [OpenAI: release process](https://openai.github.io/openai-agents-python/release/) · [Anthropic: Agent SDK overview](https://code.claude.com/docs/en/agent-sdk/overview) · [Pydantic AI: version policy](https://pydantic.dev/docs/ai/project/version-policy/) · [PyPI: openai-agents](https://pypi.org/project/openai-agents/), [claude-agent-sdk](https://pypi.org/project/claude-agent-sdk/), [pydantic-ai](https://pypi.org/project/pydantic-ai/)

</right-now>

**What to do with this as an engineer**

1. Choose by where the loop should run and what the agent must touch, not by the shortest demo.
2. Write your own limit, your own model name and your own error text. A default can change under you. Keep the package version fixed too, and read the changelog before you upgrade.
3. Put the SDK behind one function, and test its endings: answered, stopped, failed.

For an agent as a graph with saved state, see [LangGraph 1](#/l/10-agents/langgraph-state-nodes-edges). For the rest of the field, and how to judge a new one, see [the framework landscape](#/l/10-agents/the-framework-landscape).

## Go deeper

### Three answers to "who should hear about it?"

Each default protects somebody. Hiding the text protects your secrets: the source of OpenAI's function says "without exposing the exception to the model". The model then cannot tell a wrong number from a dead server. Showing the message helps the model recover, and carries host names, SQL or customer data with it. Raising keeps a bug from being papered over, and one slow service ends the whole run.

You can have the good part of each. Let the *tool* decide, before the SDK sees an error. Errors you expect become sentences you wrote. Anything else goes to your log, and the model reads something harmless.

<py-cell id="d1-guard" title="Exercise · a tool that never raises" uses="sdk_desk">
<script type="text/x-python" data-part="starter">
import functools

def guarded(function, known):
    """known maps an error type to the sentence the model may read."""
    ____                                              # keep the name, docstring and signature of `function`
    def safe(*args, **kwargs):
        try:
            return function(*args, **kwargs)
        except Exception as error:
            LOG.append(f"{type(error).__name__}: {error}")      # the details, for us
            for kind, sentence in known.items():
                if ____:                              # is this error of that kind?
                    return sentence
            return "The tool failed. Do not try it again."
    return safe

KNOWN = {TimeoutError: "The parcel service is down. Say that the delivery day is unknown for now."}
safe_functions = {**FUNCTIONS, "parcel_eta": guarded(parcel_eta, KNOWN)}

FAULT["parcel"] = True
for name in SDKS:
    print(name.ljust(9), ask(name, QUESTION, functions=safe_functions))
FAULT["parcel"] = False
print("log:", LOG[-1])
print("still called:", safe_functions["parcel_eta"].__name__)
</script>
<script type="text/x-python" data-part="solution">
import functools

def guarded(function, known):
    """known maps an error type to the sentence the model may read."""
    @functools.wraps(function)
    def safe(*args, **kwargs):
        try:
            return function(*args, **kwargs)
        except Exception as error:
            LOG.append(f"{type(error).__name__}: {error}")      # the details, for us
            for kind, sentence in known.items():
                if isinstance(error, kind):
                    return sentence
            return "The tool failed. Do not try it again."
    return safe

KNOWN = {TimeoutError: "The parcel service is down. Say that the delivery day is unknown for now."}
safe_functions = {**FUNCTIONS, "parcel_eta": guarded(parcel_eta, KNOWN)}

FAULT["parcel"] = True
for name in SDKS:
    print(name.ljust(9), ask(name, QUESTION, functions=safe_functions))
FAULT["parcel"] = False
print("log:", LOG[-1])
print("still called:", safe_functions["parcel_eta"].__name__)
</script>
<script type="text/x-python" data-part="check">
def _boom(n: int) -> str:
    "Boom."
    raise ConnectionRefusedError("secret-host refused")
_g = guarded(_boom, {OSError: "It is down."})
assert _g(1) == "It is down.", f"ConnectionRefusedError is a kind of OSError, so the sentence for OSError applies. Yours gave {_g(1)!r}. Use isinstance(error, kind), which knows about parent classes."
_u = guarded(_boom, {KeyError: "No such order."})(1)
assert "secret-host" not in _u and _u != "No such order.", f"An error you did not list must not reach the model in its own words, or get somebody else's sentence. Yours gave {_u!r}."
assert _g.__name__ == "_boom" and _g.__doc__ == "Boom.", f"The SDK reads the function to describe it, and now it sees the name {_g.__name__!r} and the docstring {_g.__doc__!r}. Put @functools.wraps(function) above safe."
</script>
<div data-hint>The first gap is a decorator line: <code>@functools.wraps(function)</code>.</div>
<div data-hint>The second gap: <code>isinstance(error, kind)</code>.</div>
</py-cell>

Now all three behave the same, because the tool never raises. (Our stand-in repeats your sentence word for word. A real model would read it as advice.) Without `functools.wraps` the model would be offered a tool called `safe` with no description, a bug you can only see by printing the definition. A cost to know: your [traces](#/l/10-agents/tracing-an-agent) now show a successful tool call, so record the failure yourself.

### A retry budget, counted per tool

Pydantic AI has a fourth ending. A tool may raise `ModelRetry("Use the parcel number, not the order number.")`. The model reads that sentence and tries again. The library allows a number of retries per tool, 1 by default. When the tool asks once more than that, the run ends with `ToolRetriesExceeded`.

<py-cell id="d2-budget" title="Exercise · when does the budget run out?">
<script type="text/x-python" data-part="starter">
def run_with_retries(outcomes, retries=1):
    """outcomes: what the tool does on each call, 'ok' or 'retry'. Returns (ending, tool calls made)."""
    asked_again = 0
    for n, outcome in enumerate(outcomes, 1):
        if outcome == "ok":
            return "ok", n
        asked_again += 1
        if ____:                              # it asked for more retries than the budget allows
            return "ToolRetriesExceeded", n
    return "still running", len(outcomes)

for retries in (0, 1, 2):
    print(retries, run_with_retries(["retry", "retry", "ok"], retries))
</script>
<script type="text/x-python" data-part="solution">
def run_with_retries(outcomes, retries=1):
    """outcomes: what the tool does on each call, 'ok' or 'retry'. Returns (ending, tool calls made)."""
    asked_again = 0
    for n, outcome in enumerate(outcomes, 1):
        if outcome == "ok":
            return "ok", n
        asked_again += 1
        if asked_again > retries:
            return "ToolRetriesExceeded", n
    return "still running", len(outcomes)

for retries in (0, 1, 2):
    print(retries, run_with_retries(["retry", "retry", "ok"], retries))
</script>
<script type="text/x-python" data-part="check">
assert run_with_retries(["retry", "ok"], 1) == ("ok", 2), f"A budget of 1 allows one retry, so a tool that works the second time is fine. Yours gave {run_with_retries(['retry', 'ok'], 1)}. Use > and not >=."
assert run_with_retries(["retry", "retry", "ok"], 1) == ("ToolRetriesExceeded", 2), f"With a budget of 1, the second request to retry ends the run, after 2 tool calls. Yours gave {run_with_retries(['retry', 'retry', 'ok'], 1)}."
assert run_with_retries(["retry", "ok"], 0) == ("ToolRetriesExceeded", 1), "A budget of 0 means the first request to retry ends the run."
</script>
<div data-hint>One retry means two calls. Compare <code>asked_again</code> with <code>retries</code>, using <code>></code>.</div>
</py-cell>

With the default of 1, a tool that fails twice and would work the third time ends the run after 2 calls. A budget of 2 lets it finish. This budget and the request limit are two different fuses, and either can end a run.

### What you give up in each

- **A second process.** The Claude Agent SDK starts a program and talks to it. Your container needs room for it, and your debugger stops at its door. In return you get a tested harness: permissions, [hooks](#/l/10-agents/hooks), sessions, and shortening of long conversations.
- **A vendor's centre of gravity.** The OpenAI SDK can use other vendors' models, and its defaults and hosted tools are built for OpenAI's. The Claude SDK runs Claude. If you must be able to change vendor, count that as a requirement on day one.
- **Your own loop.** The one you wrote in [The loop](#/l/10-agents/the-loop) has no defaults that you do not know. For one agent with three tools it is a fair choice.

### Common bugs, and how to find them

| Symptom | Likely cause | How to check |
|---|---|---|
| The model never uses a tool | The docstring is missing, or a wrapper hid it | Print the tool definition the SDK built |
| Tool calls are refused in the Claude SDK | The tool is not in `allowed_tools`. Its name there is `mcp__<server>__<tool>` | Compare the names letter by letter |
| Answers say "an error occurred" and nothing else | OpenAI's default error text reached the user | Look for that exact sentence in your logs, then guard the tool |
| A run works on your laptop and differs on the server | Settings were loaded from local files | Pass `setting_sources=[]` |
| Costs jump after an upgrade | A default changed: the model, or a limit | Name both in code, and read the changelog before you upgrade |

### Harder exercises

1. Add a fourth status to `ask`, `refused`, for a request your own code blocks before the run. What should the customer read?
2. `ask` hides the number of model calls. Return it, with the tokens, for each SDK. Which of them gives no number when a run raises?
3. Write three tests that every future SDK must pass: a tool that raises, a limit of 2, a normal question. Run them on all three front doors.
4. A tool sends an email and then times out. `guarded` tells the model "The tool failed". What may happen next, and which [lesson](#/l/8-building/tool-calling) has the fix?

### Interview questions

**We have one agent. Which SDK should we use?**
I would ask what it touches first. Files and shell commands: the Claude Agent SDK brings those tools and their permissions. Our own API, on OpenAI's models: the OpenAI Agents SDK. A need to change model vendor, and typed Python: Pydantic AI. With three tools and one loop, writing the loop is fair too. Then I would put it behind one function, so the choice can be changed.

**What do you test before you swap agent SDKs?**
The endings. A tool that raises, a limit that is reached, a failed API request. The happy path looks the same in all of them. A limit is only an exception in one SDK and comes with a result object in another, so a swap can turn "stopped" into an empty answer without any error.

**A customer saw an internal host name in a reply. How did it get there?**
A tool raised, and the raw message went to the model as the tool's result. The model repeated it. I would turn expected errors into sentences inside the tool, log the rest, and check what each SDK sends by default.

**Why not trust the default limit?**
It differs: 10, none and 50 in the three I compared. It can change in a release. And cost grows faster than calls, because each call sends the whole conversation: in our small example, 5 times the calls was 25 times the tokens.

## Summary note

<summary-note></summary-note>

<figure class="hand-note">
<svg viewBox="0 0 440 120" role="img" aria-label="A common mistake, crossed out: the demo works, so the SDKs are the same. The right version: compare the endings, answered, stopped and failed.">
  <text x="12" y="34" font-size="21">same demo = same SDK</text>
  <path class="ink no" d="M6 29 L232 22"/>
  <text x="12" y="76" font-size="21">compare the endings:</text>
  <text x="12" y="106" font-size="21">answered, stopped, failed</text>
  <path class="ink hl" d="M10 113 Q120 119 246 112"/>
</svg>
</figure>

## Recall

<recall-set>
<recall-q id="r1">

A tool raises an ordinary error. What does the model read in the OpenAI Agents SDK, the Claude Agent SDK and Pydantic AI, by default?

<div slot="answer">

OpenAI: a fixed sentence, "An error occurred while running the tool." Claude: the raw message of the error. Pydantic AI: nothing. The error leaves the run and reaches your code.

</div>
</recall-q>
<recall-q id="r2">

What are the three default limits, and how does each SDK tell you that a limit was reached?

<div slot="answer">

10 turns, and `MaxTurnsExceeded` is raised. No limit, and with one set the result has the subtype `error_max_turns` (`query()` raises `ResultError` after it). 50 requests, and `UsageLimitExceeded` is raised.

</div>
</recall-q>
<recall-q id="r3">

Where should the decision about a failed tool live, and why not in the SDK's settings?

<div slot="answer">

In the tool. Turn expected errors into sentences you wrote, log everything else, and never raise. Then every SDK behaves the same and no raw message reaches the model.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="openai-agents-sdk-running,openai-agents-sdk-tools,anthropic-agent-sdk-overview,anthropic-agent-sdk-loop,anthropic-agent-sdk-custom-tools,pydantic-ai-agents,pydantic-ai-tools-advanced"></res-list>
