---
id: 10-agents/the-framework-landscape
title: The framework landscape
build: A one-hour test for any agent framework. You put a recording model inside two of them, read what they send in your name, check what happens at the step limit, and turn real release dates into warnings.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["agent-loop", "system-prompt"]
widget: the-framework-landscape
sources:
  - Strands Agents, Agent loop | https://strandsagents.com/docs/user-guide/sdk/agents/agent-loop/ | opened 2026-12-26
  - Strands Agents, Python quickstart | https://strandsagents.com/docs/user-guide/sdk/quickstart/python/ | opened 2026-12-26
  - Strands Agents 1.71.0, source of decorator.py | https://github.com/strands-agents/harness-sdk/blob/python/v1.71.0/strands-py/src/strands/tools/decorator.py | opened 2026-12-26
  - Hugging Face, smolagents, guided tour | https://huggingface.co/docs/smolagents/guided_tour | opened 2026-12-26
  - Hugging Face, smolagents 1.26.2, source of agents.py | https://github.com/huggingface/smolagents/blob/v1.26.2/src/smolagents/agents.py | opened 2026-12-26
  - Hugging Face, smolagents 1.26.2, prompts of the ToolCallingAgent | https://github.com/huggingface/smolagents/blob/v1.26.2/src/smolagents/prompts/toolcalling_agent.yaml | opened 2026-12-26
  - Microsoft, AutoGen, README | https://github.com/microsoft/autogen | opened 2026-12-26
  - Microsoft, Semantic Kernel, README | https://github.com/microsoft/semantic-kernel | opened 2026-12-26
  - LlamaIndex, README | https://github.com/run-llama/llama_index | opened 2026-12-26
  - PyPI and npm, release data of 17 packages | https://pypi.org/ | read 2026-12-26
---

There are more agent frameworks than anybody can learn, and the list changes every month. So this lesson does not teach you the list. It teaches a test that takes about an hour and works on a framework nobody has heard of yet. An [[agent framework|agent-framework]] is any library that runs an agent's loop for you. You will test two, Strands Agents and smolagents, and then read a dated table of the rest.

### What runs on this page

- **No framework runs here.** Two stand-ins of ours copy what we read in the docs and source of Strands Agents 1.71.0 and smolagents 1.26.2. They are simplified, and we say where.
- **The model is a script of ours.** It never thinks. That is what you want in this test: the same replies every time, so every difference comes from the framework.
- **The release data is real.** We read it from PyPI and npm, where Python and JavaScript packages are published, on 26 December 2026.

## Predict

You use smolagents and its `ToolCallingAgent`. You write no system prompt. You ask one question of nine words.

<predict-q id="p-words" kind="choice">

About how many words of instructions does the framework's own [[system prompt|system-prompt]] template add to your question?

- 0. It would tell you if it added something
- About 60
- <span data-correct>About 600</span>

<div slot="reveal">

**About 600.** The template in version 1.26.2 has 598 words, or 3,778 characters, before your tools are filled in. For the `CodeAgent` it has 1,380 words.

That is not a trick, and it is not hidden: the file is in the repository. Many people find those words useful. But you did not write them, they go to the model with every request, and a new version can change them. If you have never looked, you do not know your own prompt.

</div>
</predict-q>

## Play

Below, the scripted model sits inside each stand-in and writes down every request it gets. Text in the accent colour was added by the framework. Three things to try:

1. With **Strands**, open each of the three requests. Whose words are they?
2. Switch to **smolagents** and look again.
3. Take the parcel service down. Compare the two error texts the model reads.

<framework-trial id="trial"></framework-trial>

The player shows the same run as a growing pile of messages.

<flow-player flow="framework-requests" input-from="#trial" title="What the model is sent"></flow-player>

## The idea

<catch-up id="agent-loop">

In this lesson: the order desk asks for the order, then for the parcel, then it answers. That is three requests to the model, in every framework.

</catch-up>

Frameworks differ in how much they decide. It helps to see them as a line from "you write everything" to "it arrives working".

<figure class="hand-note">
<svg viewBox="0 0 470 200" role="img" aria-label="A line from left to right: your own loop, a small library, a graph runtime, a full harness. To the left you write more. To the right the framework has decided more.">
  <path class="ink" d="M20 70 L446 70 M436 62 L448 70 L436 78"/>
  <path class="ink" d="M40 62 L40 78 M160 62 L160 78 M290 62 L290 78 M412 62 L412 78"/>
  <text x="14" y="50" font-size="17">your loop</text>
  <text x="112" y="50" font-size="17">small library</text>
  <text x="236" y="50" font-size="17">graph runtime</text>
  <text x="368" y="50" font-size="17">full harness</text>
  <text x="104" y="104" font-size="15" class="soft">smolagents,</text>
  <text x="104" y="122" font-size="15" class="soft">Strands SDK</text>
  <text x="246" y="104" font-size="15" class="soft">LangGraph</text>
  <text x="352" y="104" font-size="15" class="soft">Deep Agents,</text>
  <text x="352" y="122" font-size="15" class="soft">Claude Agent SDK</text>
  <text x="14" y="166" font-size="18">you write more</text>
  <text x="290" y="166" font-size="18">it decided more</text>
  <path class="ink hl" d="M288 174 Q350 181 414 173"/>
</svg>
</figure>

A **graph runtime** makes you draw the steps and the arrows between them, and then runs that drawing. A [[harness]] arrives with tools, memory and prompts already in it. The order on this line is our reading, not a vendor's.

Nowhere on the line is best. What matters is that you know what was decided for you. Four questions find most of it:

| Ask | How to find out |
|---|---|
| 1. What does it say in my name? | Record every request |
| 2. What happens when a tool fails, or steps run out? | Break it on purpose |
| 3. Will it still be here, and still work, in a year? | Release dates, and the README |
| 4. What does it cost me to leave? | Count the lines that name it |

The first two need one tool that you may know from testing: a [[fake model|fake-model]]. Strands and smolagents both document how to pass in a model class of your own. Hand them one that writes down what it is given.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 220" role="img" aria-label="Your code calls the framework. The framework calls your fake model, which writes down every request and answers from a script. The notebook shows what the framework said in your name.">
  <text x="14" y="32" font-size="19">your code</text>
  <path class="ink" d="M50 42 L50 64 M43 55 L50 66 L57 55"/>
  <text x="14" y="90" font-size="19">framework</text>
  <text x="124" y="90" font-size="16" class="soft">adds words?</text>
  <path class="ink" d="M50 100 L50 122 M43 113 L50 124 L57 113"/>
  <text x="14" y="148" font-size="19">fake model</text>
  <path class="ink" d="M112 142 L150 142 M141 135 L152 142 L141 149"/>
  <text x="160" y="148" font-size="19">notebook</text>
  <path class="ink hl" d="M158 156 Q200 162 246 155"/>
  <text x="14" y="194" font-size="16" class="soft">the notebook is the truth.</text>
</svg>
</figure>

<predict-q id="p-replies" kind="choice">

Why use a scripted model for this, and not a real one?

- A real model is not allowed inside a framework in tests
- <span data-correct>With fixed replies, every difference in the notebook comes from the framework</span>
- A scripted model shows whether the answers are good

<div slot="reveal">

**Every difference comes from the framework.** It is a controlled experiment: change one thing, hold the rest still. The price is that it says nothing about quality. How good the answers are is a second test, with a real model and [your own cases](#/l/8-building/first-eval).

</div>
</predict-q>

## Code along

Three steps. Replace each `____` and press **Run**.

### Step 1: a model that writes everything down

A model here is a function: it gets the messages and the names of the tools, and returns a reply. Wrap `scripted` so that each request is kept.

<py-cell id="s1-recorder" title="Step 1 · the recorder" uses="framework_trial">
<script type="text/x-python" data-part="starter">
import copy

class Recorder:
    def __init__(self, model):
        self.model, self.requests = model, []

    def __call__(self, messages, tools):
        # The framework keeps adding to this same list. Keep a copy of how it looks NOW.
        self.requests.append({"messages": ____, "tools": list(tools)})
        return ____                              # pass the request on, and hand back the reply

recorder = Recorder(scripted)
result = run_strands(QUESTION, recorder)
print(result.text)
for number, request in enumerate(recorder.requests, 1):
    print(number, [m["role"] for m in request["messages"]])
</script>
<script type="text/x-python" data-part="solution">
import copy

class Recorder:
    def __init__(self, model):
        self.model, self.requests = model, []

    def __call__(self, messages, tools):
        # The framework keeps adding to this same list. Keep a copy of how it looks NOW.
        self.requests.append({"messages": copy.deepcopy(messages), "tools": list(tools)})
        return self.model(messages, tools)

recorder = Recorder(scripted)
result = run_strands(QUESTION, recorder)
print(result.text)
for number, request in enumerate(recorder.requests, 1):
    print(number, [m["role"] for m in request["messages"]])
</script>
<script type="text/x-python" data-part="check">
_r = Recorder(scripted)
_out = run_strands(QUESTION, _r)
assert len(_r.requests) == 3, f"The order desk makes 3 requests. You recorded {len(_r.requests)}."
_n = [len(q["messages"]) for q in _r.requests]
assert _n != [6, 6, 6], "All three requests look the same, with 6 messages each. You kept the framework's own list, and it went on growing. Keep a copy: copy.deepcopy(messages)."
assert _n == [1, 3, 5], f"The requests should hold 1, 3 and 5 messages. Yours hold {_n}."
_m = [{"role": "user", "text": "before"}]
_q = Recorder(lambda messages, tools: {"role": "assistant", "text": "x"})
_q(_m, [])
_m[0]["text"] = "after"
assert _q.requests[0]["messages"][0]["text"] == "before", "A framework may also edit a message in place, and list(messages) copies only the outer list. Use copy.deepcopy(messages)."
</script>
<div data-hint>A list is shared, not copied, when you append it. <code>copy.deepcopy(messages)</code> copies the list and everything in it.</div>
<div data-hint>The second gap calls the wrapped model: <code>self.model(messages, tools)</code>.</div>
</py-cell>

### Step 2: whose words are these?

`MINE` is the set of every text we wrote: the question and what our tools returned. Anything else that is not the model's own reply was added by the framework.

<py-cell id="s2-added" title="Step 2 · find the added words" uses="framework_trial" needs="s1-recorder">
<script type="text/x-python" data-part="starter">
def added(requests, mine):
    """Every text in the requests that is neither ours nor the model's. Each one once, in order."""
    found = []
    for request in requests:
        for message in request["messages"]:
            if message["role"] == ____:              # the model said this itself
                continue
            text = message["text"]
            if text not in mine and ____:            # do not list it twice
                found.append(text)
    return found

for run in (run_strands, run_smol):
    for down in (False, True):
        FAULT["parcel"] = down
        recorder = Recorder(scripted)
        run(QUESTION, recorder)
        print(f"--- {run.__name__}, parcel service {'down' if down else 'up'}")
        for text in added(recorder.requests, MINE):
            print("   +", text.replace("\n", " / "))
FAULT["parcel"] = False
</script>
<script type="text/x-python" data-part="solution">
def added(requests, mine):
    """Every text in the requests that is neither ours nor the model's. Each one once, in order."""
    found = []
    for request in requests:
        for message in request["messages"]:
            if message["role"] == "assistant":
                continue
            text = message["text"]
            if text not in mine and text not in found:
                found.append(text)
    return found

for run in (run_strands, run_smol):
    for down in (False, True):
        FAULT["parcel"] = down
        recorder = Recorder(scripted)
        run(QUESTION, recorder)
        print(f"--- {run.__name__}, parcel service {'down' if down else 'up'}")
        for text in added(recorder.requests, MINE):
            print("   +", text.replace("\n", " / "))
FAULT["parcel"] = False
</script>
<script type="text/x-python" data-part="check">
FAULT["parcel"] = False
def _run(run):
    _r = Recorder(scripted)
    run(QUESTION, _r)
    return added(_r.requests, MINE)
assert _run(run_strands) == [], f"With every tool working, this stand-in adds nothing. Yours lists {_run(run_strands)}."
_s = _run(run_smol)
assert _s.count(SYSTEM) <= 1, f"The same text is listed {_s.count(SYSTEM)} times, because it goes out with every request. List it once: text not in found."
assert _s == [SYSTEM], f"With every tool working, the smolagents stand-in adds one text, its system prompt. Yours gives {_s}. Skip only the messages whose role is 'assistant'."
FAULT["parcel"] = True
_e = _run(run_smol)
FAULT["parcel"] = False
assert len(_e) == 2 and "Now let's retry" in _e[1], f"With the parcel service down there are two added texts: the system prompt and the error text. Yours gives {len(_e)}."
</script>
<div data-hint>The model's own messages have the role <code>"assistant"</code>. <code>KeyError: 'text'</code> means you skipped another role: a model message that asks for a tool has no text.</div>
<div data-hint>The second gap: <code>text not in found</code>.</div>
</py-cell>

With the parcel service down, each stand-in still sends three requests. Strands sends 1, 3 and 5 messages. smolagents sends 2, 4 and 6, because its system prompt goes first in each one.

Read the last lines of the output. When the tool failed, one framework passed on the error. The other added advice: "try a completely different approach". Both also passed on `db-7.internal`, the name of our server. The [lesson on three SDKs](#/l/10-agents/agent-sdks-compared) builds a tool that never leaks one.

### Step 3: warnings from release dates

`REGISTRY` holds 17 packages with real dates. Write three simple warnings. **quiet**: the latest version is more than 90 days old. **new major**: a new first number, such as 2.0, came out in the last 365 days, so code written against the old one may break. **0.x**: the project has not reached 1.0.

<py-cell id="s3-flags" title="Step 3 · read the registry" uses="framework_trial">
<script type="text/x-python" data-part="starter">
def days_since(day):
    return (TODAY - date.fromisoformat(day)).days       # TODAY is 26 December 2026

def flags(row):
    found = []
    if ____:                                            # the latest version is more than 90 days old
        found.append("quiet")
    # majors: {"1": "2025-05-20", "2": "2026-05-19"} = when each major version first came out
    if any(____ for major, day in row["majors"].items() if major != "0"):
        found.append("new major")
    if row["latest"].startswith("0."):
        found.append("0.x")
    return found

for row in REGISTRY:
    print(f"{row['name']:26}{row['latest']:>9}  {row['on']}  {', '.join(flags(row)) or '-'}")
</script>
<script type="text/x-python" data-part="solution">
def days_since(day):
    return (TODAY - date.fromisoformat(day)).days       # TODAY is 26 December 2026

def flags(row):
    found = []
    if days_since(row["on"]) > 90:
        found.append("quiet")
    # majors: {"1": "2025-05-20", "2": "2026-05-19"} = when each major version first came out
    if any(days_since(day) <= 365 for major, day in row["majors"].items() if major != "0"):
        found.append("new major")
    if row["latest"].startswith("0."):
        found.append("0.x")
    return found

for row in REGISTRY:
    print(f"{row['name']:26}{row['latest']:>9}  {row['on']}  {', '.join(flags(row)) or '-'}")
</script>
<script type="text/x-python" data-part="check">
_by = {r["name"]: r for r in REGISTRY}
assert "quiet" in flags(_by["AutoGen"]), f"AutoGen's latest version is from {_by['AutoGen']['on']}, more than 90 days before {TODAY}. The test is days_since(row['on']) > 90."
assert "quiet" not in flags(_by["LlamaIndex"]), "LlamaIndex released 43 days before 26 December, so it is not quiet."
assert "new major" in flags(_by["Google ADK"]), "Google ADK 2 came out on 2026-05-19, less than 365 days ago. The test is days_since(day) <= 365."
assert "new major" not in flags(_by["LangGraph"]), "LangGraph 1 came out on 2025-10-17, more than 365 days ago, so it is not a new major."
_edge = {"name": "x", "latest": "1.0.0", "on": "2026-09-27", "majors": {"1": "2025-12-26"}}
assert flags(_edge) == ["new major"], f"Exactly 90 days is not MORE than 90, and exactly 365 days is still in the last 365. For that edge case yours gives {flags(_edge)}."
</script>
<div data-hint>The first gap: <code>days_since(row["on"]) > 90</code>.</div>
<div data-hint>The second gap: <code>days_since(day) <= 365</code>.</div>
</py-cell>

Six of the 17 had a new major version in the last year. That is a normal price in this field, and it is a price: somebody has to do the upgrade.

## Break it

<break-it id="b1">

**Experiment 1: the steps run out.** The task needs three model calls. You allow two in each stand-in, and count the requests with your recorder.

<predict-q id="b1-p" kind="number" answer="3">

How many requests does the smolagents stand-in send, with a limit of 2 steps?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a limit of 2" uses="framework_trial" needs="s1-recorder">
<script type="text/x-python" data-part="starter">
recorder = Recorder(scripted)
result = run_strands(QUESTION, recorder, turns=2)
print("strands:   ", len(recorder.requests), "requests. text:", repr(result.text), " stop_reason:", result.stop_reason)

recorder = Recorder(scripted)
result = run_smol(QUESTION, recorder, max_steps=2)
print("smolagents:", len(recorder.requests), "requests. result:", repr(result))
print()
print("the last request:")
for message in recorder.requests[-1]["messages"]:
    print("  ", message["role"].ljust(10), message.get("text", message.get("calls")))
print()
print("asked for the full result:", run_smol(QUESTION, scripted, max_steps=2, return_full_result=True))
</script>
</py-cell>

<div slot="why">

**3.** When the steps run out, smolagents asks the model once more, with a new instruction. The words are the framework's own: "An agent tried to answer a user query but it got stuck and failed to do so. You are tasked with providing an answer instead."

Your code then gets a plain string. Here it says `Order 1042 has shipped.` It is true and it misses half the question, and it looks exactly like a finished answer. The status exists: with `return_full_result=True` the result carries `state='max_steps_error'`. By default you do not get it.

Strands does the opposite. It returns with `stop_reason` set to `limit_turns`, and leaves the rest to you. (Its empty text is our simplification.) Neither is wrong. A chat for fun may prefer an answer. A refund desk needs to know: it tests the state, and hands a `max_steps_error` case to a person. A higher limit does not replace that test, because a run can still reach it.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: trust the dates.** Three READMEs in our table tell new users that the project is over or that its makers now work mainly on something else: AutoGen, Semantic Kernel and LlamaIndex.

<predict-q id="b2-p" kind="number" answer="1">

How many of these three does your `quiet` warning catch?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · dates against words" uses="framework_trial" needs="s3-flags">
<script type="text/x-python" data-part="starter">
for row in REGISTRY:
    if row["name"] in README:
        print(f"{row['name']:16} last release {days_since(row['on']):3} days ago, "
              f"{row['releases_90']} in 90 days. quiet: {'quiet' in flags(row)}")
        print("   its README:", README[row["name"]])
</script>
</py-cell>

<div slot="why">

**1**, AutoGen. Its last release is 452 days old, and its README says "Project archived and no longer maintained".

Semantic Kernel released 18 days ago, 4 times in 90 days, and gets no warning at all. Its README opens with "Semantic Kernel is now Microsoft Agent Framework!" and points to a migration guide. LlamaIndex released 43 days ago. Its README says "our primary focus has shifted towards LlamaParse", which it calls its "enterprise platform" for documents.

Dates show activity. They do not show intention. Reading the top of the README takes one minute and caught all three. Do both, and do them again before each big upgrade.

</div>
</break-it>

## In real models

The same order desk in both frameworks. **We did not run this code.** We checked it against the docs and source on 26 December 2026. `orders` stands for your own database module.

**Strands Agents**

```python
from strands import Agent, tool
from strands.models.anthropic import AnthropicModel

@tool
def order_status(order_id: str) -> str:
    """Look up an order by its number."""
    return orders.status(order_id)

@tool
def parcel_eta(parcel_id: str) -> str:
    """Look up the delivery day of a parcel."""
    return orders.eta(parcel_id)

agent = Agent(model=AnthropicModel(model_id="claude-haiku-5-5", max_tokens=1024),
              system_prompt="Answer questions about orders. Use the tools.",
              tools=[order_status, parcel_eta])

result = agent("Where is order 1042?", limits={"turns": 6})
print(result.stop_reason, str(result))
```

**smolagents**

```python
from smolagents import LiteLLMModel, ToolCallingAgent, tool

@tool
def order_status(order_id: str) -> str:
    """Look up an order by its number.

    Args:
        order_id: The number of the order, for example 1042.
    """
    return orders.status(order_id)

@tool
def parcel_eta(parcel_id: str) -> str:
    """Look up the delivery day of a parcel.

    Args:
        parcel_id: The id of the parcel, for example P-77.
    """
    return orders.eta(parcel_id)

agent = ToolCallingAgent(tools=[order_status, parcel_eta],
                         model=LiteLLMModel(model_id="anthropic/claude-haiku-5-5"),
                         instructions="Answer questions about orders.",
                         max_steps=6, return_full_result=True)

result = agent.run("Where is order 1042?")
print(result.state, result.output)
```

Two details matter. Strands applies no limit unless you pass one, and its default model runs on Amazon Bedrock, so name yours. smolagents requires a description of every argument under `Args:`, and it is best known for its other class, the `CodeAgent`, which writes programs instead of tool calls. [Code as action](#/l/10-agents/code-as-action) builds that idea.

<right-now checked="2026-12-26">

**The field on 26 December 2026.** Versions and dates from PyPI and npm. The descriptions follow each project's README. We ran none of these frameworks, and we have no figures on how reliable or how popular each one is. "Releases" counts stable releases in the last 90 days. OpenAI's and Anthropic's SDKs and Pydantic AI are in [the lesson before](#/l/10-agents/agent-sdks-compared).

| Framework | What it says it is | Latest | Releases | Know this first |
|---|---|---|---|---|
| **Strands Agents** | SDK that "runs in your process with no hosted control plane". Python, TypeScript, Rust preview | 1.71.0, 23 Dec | 17 | No default limit |
| **smolagents** | "powerful agents in a few lines of code". Python | 1.26.2, 24 Dec | 2 | Answers even when steps run out |
| **LangGraph** | Low-level runtime for agents as graphs | 1.3.6, 22 Dec | 20 | [Its own lessons](#/l/10-agents/langgraph-state-nodes-edges) |
| **LangChain** | Building blocks and `create_agent`, on LangGraph | 1.7.1, 21 Dec | 15 | Points new users to Deep Agents |
| **Deep Agents** | "opinionated agent that runs out of the box", on LangGraph | 0.7.56, 23 Dec | 37 | Files, shell and sub-agents included |
| **Google ADK** | Code-first Python framework, "optimized for Gemini", model-agnostic | 2.17.1, 17 Dec | 12 | Version 2 is from May 2026 |
| **CrewAI** | Role-based "crews" of agents, plus event-driven flows. Python | 1.15.54, 19 Dec | 32 | Telemetry is on, without prompts, by its own account |
| **Agno** | Now "a proactive agent platform", with an SDK inside | 3.3.6, 23 Dec | 22 | Version 3 is from August 2026. One telemetry event per agent |
| **Microsoft Agent Framework** | "production-grade" agents and workflows, .NET and Python | 1.29.0, 18 Dec | 10 | Successor to AutoGen and Semantic Kernel |
| **Mastra** | Agents and workflows for TypeScript | 1.91.0, 18 Dec | 20 | Version 1 is from January 2026 |
| **Vercel AI SDK** | TypeScript package `ai` | 7.1.20, 23 Dec | 182 | Versions 6 and 7 came six months apart |
| **LlamaIndex** | Agents and retrieval over documents. Python | 0.14.26, 13 Nov | 1 | Makers' focus has moved to LlamaParse |
| **Semantic Kernel** | SDK in .NET, Python and Java | 1.48.0, 8 Dec | 4 | README names its successor |
| **AutoGen** | Multi-agent framework | 0.7.5, 30 Sep 2025 | 0 | Archived. No security fixes |

A high number of releases is not a grade. It can mean care or churn.

Sources: [Strands](https://github.com/strands-agents/harness-sdk) · [smolagents](https://github.com/huggingface/smolagents) · [LangChain](https://github.com/langchain-ai/langchain) · [Deep Agents](https://github.com/langchain-ai/deepagents) · [Google ADK](https://github.com/google/adk-python) · [CrewAI](https://github.com/crewAIInc/crewAI) · [Agno](https://github.com/agno-agi/agno) · [Agent Framework](https://github.com/microsoft/agent-framework) · [Mastra](https://github.com/mastra-ai/mastra) · [LlamaIndex](https://github.com/run-llama/llama_index) · [Semantic Kernel](https://github.com/microsoft/semantic-kernel) · [AutoGen](https://github.com/microsoft/autogen) · [npm: ai](https://www.npmjs.com/package/ai)

</right-now>

**The hour, minute by minute.** The times are our suggestion.

1. **5 minutes.** README, licence, last release, and what it says about telemetry. Stop here if it points somewhere else.
2. **15 minutes.** Your own smallest agent, two tools, with a recording model. Read every word it sends.
3. **15 minutes.** Break it: a tool that raises, a limit that is too low. Does your code find out?
4. **15 minutes.** The part you came for: resume after a crash, approval, streaming. Test that one thing.
5. **10 minutes.** Write down what leaving would cost, and what you would have to write without it.

## Go deeper

### Measure the exit

The [[exit cost|exit-cost]] of a framework is the work it takes to remove it. You can estimate it before you start, because it follows from one habit: how many of your files name the framework.

Below are two versions of the same small app, as text. In `SPREAD`, three files use Strands directly. In `SEAM`, one file does, and the others call that file. Count the files that import the framework.

<py-cell id="d1-exit" title="Exercise · who names the framework?" uses="framework_trial">
<script type="text/x-python" data-part="starter">
import ast

def files_that_import(app, package):
    hits = []
    for name, source in app.items():
        for node in ast.walk(ast.parse(source)):
            if isinstance(node, ast.Import):              # import strands, import strands.models
                modules = [alias.name for alias in node.names]
            elif isinstance(node, ast.ImportFrom):        # from strands import Agent
                modules = [node.module or ""]
            else:
                continue
            if any(____ for module in modules):           # the package itself, or a part of it
                hits.append(name)
                break
    return hits

print("spread:", files_that_import(SPREAD, "strands"))
print("seam:  ", files_that_import(SEAM, "strands"))
</script>
<script type="text/x-python" data-part="solution">
import ast

def files_that_import(app, package):
    hits = []
    for name, source in app.items():
        for node in ast.walk(ast.parse(source)):
            if isinstance(node, ast.Import):              # import strands, import strands.models
                modules = [alias.name for alias in node.names]
            elif isinstance(node, ast.ImportFrom):        # from strands import Agent
                modules = [node.module or ""]
            else:
                continue
            if any(module.split(".")[0] == package for module in modules):
                hits.append(name)
                break
    return hits

print("spread:", files_that_import(SPREAD, "strands"))
print("seam:  ", files_that_import(SEAM, "strands"))
</script>
<script type="text/x-python" data-part="check">
assert files_that_import(SPREAD, "strands") == ["chat.py", "tools.py", "email_job.py"], f"All three files of SPREAD import strands. Yours finds {files_that_import(SPREAD, 'strands')}."
assert files_that_import(SEAM, "strands") == ["desk.py"], f"In SEAM only desk.py imports strands. Yours finds {files_that_import(SEAM, 'strands')}."
_t = {"a.py": "from strands.models.anthropic import AnthropicModel\n", "b.py": "import strands_tools\n"}
_got = files_that_import(_t, "strands")
assert "a.py" in _got, "from strands.models.anthropic import … also uses the framework. Compare the part before the first dot."
assert _got == ["a.py"], "strands_tools is a different package. Compare the whole first part: module.split('.')[0] == package."
</script>
<div data-hint>For <code>strands.models.anthropic</code> the first part is <code>module.split(".")[0]</code>.</div>
</py-cell>

Three files against one. In a real service it is forty against one. Run this in your build and fail it when a second file appears. The seam has a cost: it can only offer what every candidate can do, so features such as time travel do not fit through it. If such a feature is why you came, accept the tie and write that down.

### The limit probe, for any framework

Turn experiment 1 into a test that you can keep. `probe_limit` gets a function that runs the framework with a limit of 2 and the model you pass it.

<py-cell id="d2-probe" title="Exercise · does the caller find out?" uses="framework_trial" needs="s1-recorder">
<script type="text/x-python" data-part="starter">
FINISHED = {"success", "end_turn"}           # words that mean: all is well

def probe_limit(run_with_limit_2):
    recorder = Recorder(scripted)
    outcome = run_with_limit_2(recorder)
    reason = getattr(outcome, "stop_reason", None) or getattr(outcome, "state", None)
    return {
        "extra_requests": ____,              # requests beyond the 2 that you allowed
        "caller_is_told": ____,              # there is a reason, and it does not mean "finished"
    }

print("strands:         ", probe_limit(lambda model: run_strands(QUESTION, model, turns=2)))
print("smolagents:      ", probe_limit(lambda model: run_smol(QUESTION, model, max_steps=2)))
print("smolagents, full:", probe_limit(lambda model: run_smol(QUESTION, model, max_steps=2, return_full_result=True)))
</script>
<script type="text/x-python" data-part="solution">
FINISHED = {"success", "end_turn"}           # words that mean: all is well

def probe_limit(run_with_limit_2):
    recorder = Recorder(scripted)
    outcome = run_with_limit_2(recorder)
    reason = getattr(outcome, "stop_reason", None) or getattr(outcome, "state", None)
    return {
        "extra_requests": len(recorder.requests) - 2,
        "caller_is_told": reason is not None and reason not in FINISHED,
    }

print("strands:         ", probe_limit(lambda model: run_strands(QUESTION, model, turns=2)))
print("smolagents:      ", probe_limit(lambda model: run_smol(QUESTION, model, max_steps=2)))
print("smolagents, full:", probe_limit(lambda model: run_smol(QUESTION, model, max_steps=2, return_full_result=True)))
</script>
<script type="text/x-python" data-part="check">
_a = probe_limit(lambda model: run_strands(QUESTION, model, turns=2))
assert _a == {"extra_requests": 0, "caller_is_told": True}, f"The Strands stand-in sends 2 requests and says limit_turns: 0 extra, told True. Yours gives {_a}."
_b = probe_limit(lambda model: run_smol(QUESTION, model, max_steps=2))
assert _b["extra_requests"] == 1, f"The smolagents stand-in sends 3 requests for a limit of 2, so 1 extra. Yours gives {_b['extra_requests']}."
assert _b["caller_is_told"] is False, f"A plain string carries no reason, so the caller is not told. Yours gives {_b['caller_is_told']!r}. Require that reason is not None."
_c = probe_limit(lambda model: SimpleNamespace(state="success"))
assert _c["caller_is_told"] is False, "A result that says 'success' does not tell the caller that a limit was reached. Test that reason is not in FINISHED."
</script>
<div data-hint>The recorder knows how many requests went out: <code>len(recorder.requests)</code>.</div>
<div data-hint>Two conditions: <code>reason is not None and reason not in FINISHED</code>.</div>
</py-cell>

Keep this probe in your test suite, and run it on every upgrade. Then a changed default is a red test and not a surprise. The [lesson on testing code that calls a model](#/l/8-building/testing-code-that-calls-a-model) has more such tests.

### When a framework earns its place

- **State that survives.** Pause for a day, resume on another machine, go back to an earlier step. Correct saving is harder than it looks, as [checkpoints and resuming](#/l/10-agents/checkpoints-and-resuming) shows.
- **Many model vendors.** Each has its own message format. A tested translation is worth a dependency. If this is all you need, a [gateway](#/l/12-production/a-model-gateway) may be enough.
- **A team.** Ten people who share one set of names and one manual lose less time than ten people with ten loops.

If none of these is true, count what you would write yourself. For two tools and one loop it is a page of code, and you have already written it.

Do not choose by stars, by the shortest demo, or by "multi-agent". A demo shows the happy path, and that is the part all frameworks get right.

### Common bugs, and how to find them

| Symptom | Likely cause | How to check |
|---|---|---|
| Behaviour changes after an upgrade, and your code did not | The framework's own prompt changed | Save the recorder's output as a file, and compare it after each upgrade |
| Every recorded request looks the same | The recorder kept the live list | Copy deeply, as in step 1 |
| More requests on the bill than steps in your log | An extra call at the limit, or calls for planning and summaries | Count in the model object, not in your loop |
| Half-answers with no error | The limit was reached and only the text was returned | Ask for the full result, and test the state |
| Two versions both look "latest" | Old majors still get fixes. Google ADK 1.40.0 came out one day after 2.17.1 | Read the version that the registry names, not the newest date |

### Harder exercises

1. Write `RECORDED`, a list of the texts each stand-in adds, and a test that fails when `added` returns anything new. What will you do when it fails after an upgrade?
2. Add a fourth warning, `busy`, for more than 30 releases in 90 days. Which rows get it? Say why you would not reject any of them for it.
3. Replace `scripted`: write a model that asks for a tool that does not exist. Extend both stand-ins with what you think they should do, then look up in the source what the real ones do.
4. Take a framework that is not in the table. Do the first 5 minutes of the hour, and write the row.

### Interview questions

**How would you evaluate an agent framework in an hour?**
README and release dates first, to see if it has a future. Then my smallest real agent with a fake model that records every request, to see what the framework adds. Then I break it: a tool that raises and a limit that is too low. Then the one feature I came for. Last, I write down what leaving would cost.

**What can a framework do to your prompt?**
Add to it. In smolagents 1.26.2 the default system prompt template of the tool-calling agent has 598 words. When steps run out it sends another instruction and asks for an answer. You find such things by recording requests, not by reading your own code.

**The project had a release last week. Is it safe to build on?**
That shows activity, not intention. Semantic Kernel had 4 stable releases in 90 days while its README named a successor. I read the README and look for a stated policy on breaking changes.

**How do you keep a framework replaceable?**
One module of ours names it, and everything else calls that module. A check in the build fails when a second file imports it. The price is that special features do not pass through, so I decide on purpose which of them are worth a tie.

**When would you use no framework?**
When the agent has a few tools, one model vendor and runs that finish in one go. The loop is about a page. I would reconsider when runs must survive a restart or wait for people.

## Summary note

<summary-note></summary-note>

<figure class="hand-note">
<svg viewBox="0 0 440 116" role="img" aria-label="A common mistake, crossed out: last release was recent, so it is alive. The right version: read the date and the README.">
  <text x="12" y="34" font-size="21">recent release = safe choice</text>
  <path class="ink no" d="M6 29 L282 22"/>
  <text x="12" y="76" font-size="21">read the date AND the README</text>
  <path class="ink hl" d="M10 84 Q150 91 300 83"/>
  <text x="12" y="106" font-size="16" class="soft">dates caught 1 of 3. the READMEs caught 3 of 3.</text>
</svg>
</figure>

## Recall

<recall-set>
<recall-q id="r1">

How do you find out what a framework says to the model in your name?

<div slot="answer">

Give it a fake model that answers from a script and keeps a deep copy of every request. Then list every text that is neither yours nor the model's.

</div>
</recall-q>
<recall-q id="r2">

A run hits its step limit. What do Strands Agents and smolagents do, by default?

<div slot="answer">

Strands returns with the stop reason `limit_turns`. smolagents makes one more model call, which asks for an answer anyway, and returns that text as a plain string. Its state `max_steps_error` appears only when you ask for the full result.

</div>
</recall-q>
<recall-q id="r3">

Why is a recent release not enough, and what do you read as well?

<div slot="answer">

A release shows activity, not intention. Semantic Kernel released 18 days before the table was made, and its README names a successor. Read the top of the README.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="strands-agent-loop,strands-python-quickstart,smolagents-guided-tour,smolagents-agents-source,microsoft-agent-framework-readme,deepagents-readme,google-adk-readme"></res-list>
