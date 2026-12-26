---
id: 10-agents/langgraph-state-nodes-edges
title: LangGraph 1: state, nodes, edges
build: The refund agent as a graph. First the merge and the runner in a few lines of your own, then the agent with LangGraph's names, then a path that ends the run without a model call.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["agent-loop", "tool-calling-basics"]
widget: langgraph-state-nodes-edges
sources:
  - LangChain, LangGraph Graph API overview | https://docs.langchain.com/oss/python/langgraph/graph-api | opened 2026-12-26
  - LangChain, LangGraph quickstart | https://docs.langchain.com/oss/python/langgraph/quickstart | opened 2026-12-26
  - LangChain, Build sequences, branches, and loops | https://docs.langchain.com/oss/python/langgraph/graph-api-control-flow | opened 2026-12-26
  - LangChain, Define and update state | https://docs.langchain.com/oss/python/langgraph/graph-api-state | opened 2026-12-26
  - LangChain, LangGraph overview | https://docs.langchain.com/oss/python/langgraph/overview | opened 2026-12-26
  - LangGraph 1.3.6, source of graph/state.py | https://github.com/langchain-ai/langgraph/blob/1.3.6/libs/langgraph/langgraph/graph/state.py | opened 2026-12-26
  - PyPI, langgraph | https://pypi.org/project/langgraph/ | 2026-12-22
---

You have written [the agent loop](#/l/10-agents/the-loop) by hand. LangGraph is a library that asks you to write the same agent as a graph: functions, arrows between them, and one shared record that they all read and update. In this lesson you build the small engine under that idea, then put the agent on it. After that, a LangGraph program is something you can read line by line.

### What runs on this page

- **LangGraph itself does not run here.** It needs a compiled package, `ormsgpack`, that the Python in this page does not have. A stand-in of ours, `small_graph`, runs instead. It has LangGraph's names and does the same steps for the part you use. The real code stands beside it under "In real models", checked against the docs and not run.
- **The model is a stand-in too**: a few rules that we wrote. It asks for the order, then for the refund, then writes a closing sentence. No model runs.
- **The shop is real code.** The tools change its records, so refunds can be counted.

## Predict

An agent's shared record holds a list called `messages`, with 3 messages in it. A step calls the model and returns its update:

```python
return {"messages": [reply]}
```

Nobody has told the library how to combine an old list with a new one.

<predict-q id="p-merge" kind="number" answer="1" tolerance="0">

How many messages are in the list after this step?

<div slot="reveal">

**1.** LangGraph's docs: "With no reducer, updates overwrite the previous value." The three old messages are gone, and nothing raised an error. One word in the declaration changes that. You write it in Step 1.

</div>
</predict-q>

## Play

The box runs the refund agent as a graph. Every row is one step. Three things to try:

1. Click the rows from top to bottom. Which part of the record grows, and which stays?
2. Set **messages** to **replace**. Where does the run break, and what was the model sent?
3. Go back to **append** and set **The ending** to **code**. What does the graph save?

<graph-lab id="gl"></graph-lab>

The player walks through your run, one step at a time.

<flow-player flow="graph-run" input-from="#gl" title="One run through the graph"></flow-player>

## The idea

<catch-up id="agent-loop">

In this lesson: the model is called three times. It asks for `get_order`, then for `refund_order`, then it answers.

</catch-up>

Three words carry the library.

| Word | What it is | In the refund agent |
|---|---|---|
| **State** | One dictionary that every step reads | `messages`, `model_calls`, `rule` |
| **[[Node|graph-node]]** | A function: state in, a *partial* update out | `model`, `tools` |
| **[[Edge|graph-edge]]** | What runs next: always the same node, or a function that looks at the state and picks | after `tools` always `model`; after `model` it depends |

The `while` loop has not gone away. It is the arrow from `tools` back to `model`, and the `if` that ended it is the function on the other arrow.

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="The refund agent as a graph: START leads to model. From model a choice leads to tools or to END. From tools an arrow leads back to model.">
  <text x="10" y="70" font-size="18">START</text>
  <path class="ink" d="M68 64 L104 64 M95 57 L106 64 L95 71"/>
  <path class="ink" d="M112 42 L200 42 L200 86 L112 86 Z"/>
  <text x="132" y="70" font-size="20">model</text>
  <path class="ink" d="M204 56 L282 56 M273 49 L284 56 L273 63"/>
  <text x="206" y="44" font-size="15" class="soft">a request?</text>
  <path class="ink" d="M290 42 L374 42 L374 86 L290 86 Z"/>
  <text x="310" y="70" font-size="20">tools</text>
  <path class="ink hl" d="M330 92 C320 132 180 132 160 94 M154 104 L159 92 L170 99"/>
  <text x="196" y="146" font-size="16" class="soft">always back: the loop</text>
  <path class="ink" d="M130 92 L130 150 M123 141 L130 152 L137 141"/>
  <text x="112" y="176" font-size="18">END</text>
  <text x="48" y="124" font-size="15" class="soft">plain text?</text>
</svg>
</figure>

A node never changes the state itself. It returns what is new, and the library merges it. How a key is merged is part of its declaration. A **[[reducer|graph-reducer]]** is a function of two values, the old one and the update, that returns the new one:

```python
class State(TypedDict):
    messages: Annotated[list, operator.add]      # old + new: the list grows
    rule: str                                    # no reducer: the update replaces
```

<figure class="hand-note">
<svg viewBox="0 0 460 142" role="img" aria-label="The old list a, b, c and the update d. With the reducer plus the new list is a, b, c, d. Without a reducer it is only d.">
  <text x="8" y="30" font-size="18">old: [a, b, c]     update: [d]</text>
  <text x="8" y="72" font-size="18">reducer +</text>
  <path class="ink hl" d="M110 66 L146 66 M137 59 L148 66 L137 73"/>
  <text x="160" y="72" font-size="18">[a, b, c, d]</text>
  <text x="8" y="106" font-size="18">none</text>
  <path class="ink" d="M110 100 L146 100 M137 93 L148 100 L137 107"/>
  <text x="160" y="106" font-size="18">[d]</text>
  <text x="206" y="106" font-size="16" class="soft">and nobody tells you</text>
  <text x="8" y="134" font-size="16" class="soft">so a node returns [d], never the whole list</text>
</svg>
</figure>

`Annotated` is plain Python. It attaches a note to a type, and here the note is the reducer. `operator.add` is `+` as a function.

The runner works in rounds, called **[[super-steps|super-step]]**. In each one it runs the nodes whose turn it is, merges their updates, then follows the edges. When no node is left, the run ends.

<predict-q id="p-steps" kind="number" answer="5" tolerance="0">

The model asks for two tools, one per reply, then answers. How many super-steps does the run take?

<div slot="reveal">

**5**: model, tools, model, tools, model. START and END are names for the entry and the exit. None of your code runs there.

</div>
</predict-q>

You know this shape from a state machine or a build pipeline. The comparison stops at the arrows. In a pipeline they are fixed. Here one of them is decided by text that a model wrote a moment ago.

## Code along

Four steps. Replace each `____` and press **Run**.

### Step 1: merge an update into the state

This is the rule from Predict, as code.

<py-cell id="s1-merge" title="Step 1 · one update, merged">
<script type="text/x-python" data-part="starter">
import operator

def merge(state, update, reducers):
    new = dict(state)                                  # the old state stays as it was
    for key, value in update.items():
        if key in reducers:
            new[key] = ____                            # the reducer gets the old value, then the update
        else:
            new[key] = ____
    return new

state = {"messages": ["hello"], "model_calls": 1, "rule": "full"}
update = {"messages": ["hi, how can I help?"], "model_calls": 1}
print(merge(state, update, {"messages": operator.add, "model_calls": operator.add}))
print(merge(state, update, {}))
</script>
<script type="text/x-python" data-part="solution">
import operator

def merge(state, update, reducers):
    new = dict(state)                                  # the old state stays as it was
    for key, value in update.items():
        if key in reducers:
            new[key] = reducers[key](state[key], value)
        else:
            new[key] = value
    return new

state = {"messages": ["hello"], "model_calls": 1, "rule": "full"}
update = {"messages": ["hi, how can I help?"], "model_calls": 1}
print(merge(state, update, {"messages": operator.add, "model_calls": operator.add}))
print(merge(state, update, {}))
</script>
<script type="text/x-python" data-part="check">
_old = {"messages": ["a"], "rule": "full"}
_got = merge(_old, {"messages": ["b"]}, {"messages": operator.add})
assert _got["messages"] != ["b", "a"], "The order is reversed. A reducer gets the OLD value first: reducers[key](state[key], value)."
assert _got["messages"] == ["a", "b"], f"With operator.add the list should grow to ['a', 'b']. Yours is {_got['messages']!r}. Call the reducer: reducers[key](state[key], value)."
assert _got["rule"] == "full", "A key that the update does not mention must keep its value."
assert merge(_old, {"messages": ["b"]}, {})["messages"] == ["b"], "Without a reducer the update replaces the old value: new[key] = value."
assert _old["messages"] == ["a"], "The old state was changed. Build a new value, do not append to the old list."
assert merge({"n": 2}, {"n": 5}, {"n": max})["n"] == 5 and merge({"n": 7}, {"n": 5}, {"n": max})["n"] == 7, "Use the reducer that was passed in. This check used max, not operator.add."
</script>
<div data-hint>The reducer for this key is <code>reducers[key]</code>. It is a function of two values.</div>
<div data-hint><code>reducers[key](state[key], value)</code>, and in the other case just <code>value</code>.</div>
</py-cell>

Any function of two values will do as a reducer: `max` keeps the largest.

### Step 2: the runner

A node reads the state and returns an update. An edge is a name, or a function that returns one. This toy graph doubles a number until it passes 100.

<py-cell id="s2-run" title="Step 2 · run a graph" needs="s1-merge">
<script type="text/x-python" data-part="starter">
END = "__end__"

def run(nodes, edges, start, state, reducers, limit=20):
    here, path = start, []
    while here != END:
        if len(path) == limit:
            raise RecursionError(f"{limit} super-steps and no end")
        state = merge(state, ____, reducers)              # run the node that is `here`
        path.append(here)
        edge = edges[here]
        here = ____ if callable(edge) else edge           # a function decides from the NEW state
    return state, path

nodes = {"double": lambda s: {"n": s["n"] * 2}, "report": lambda s: {"text": f"stopped at {s['n']}"}}
edges = {"double": lambda s: "double" if s["n"] < 100 else "report", "report": END}
print(run(nodes, edges, "double", {"n": 3}, {}))
</script>
<script type="text/x-python" data-part="solution">
END = "__end__"

def run(nodes, edges, start, state, reducers, limit=20):
    here, path = start, []
    while here != END:
        if len(path) == limit:
            raise RecursionError(f"{limit} super-steps and no end")
        state = merge(state, nodes[here](state), reducers)
        path.append(here)
        edge = edges[here]
        here = edge(state) if callable(edge) else edge
    return state, path

nodes = {"double": lambda s: {"n": s["n"] * 2}, "report": lambda s: {"text": f"stopped at {s['n']}"}}
edges = {"double": lambda s: "double" if s["n"] < 100 else "report", "report": END}
print(run(nodes, edges, "double", {"n": 3}, {}))
</script>
<script type="text/x-python" data-part="check">
_s, _p = run(nodes, edges, "double", {"n": 3}, {})
assert _s == {"n": 192, "text": "stopped at 192"}, f"3 doubled until it passes 100 is 192, and `report` then writes a text. Your state is {_s}."
assert _p == ["double"] * 6 + ["report"], f"The path should be double six times, then report. Yours is {_p}."
try:
    run({"a": lambda s: {}}, {"a": "a"}, "a", {}, {}, limit=5)
    raise AssertionError("A graph without a way out must stop at the limit.")
except RecursionError:
    pass
</script>
<div data-hint>A node is a function in the dictionary <code>nodes</code>. Call it with the state: <code>nodes[here](state)</code>.</div>
<div data-hint>The edge function gets the state too: <code>edge(state)</code>.</div>
</py-cell>

That is the core of the engine. `small_graph` adds several nodes per super-step, a check of the arrows, and LangGraph's names.

### Step 3: the agent as a graph

Now the refund agent. `ask_model(messages)` is the stand-in model and returns one message. When it wants a tool, the message has a `request`. `run_tool` runs one in the shop. The customer's message, `ASK`, is "The floor lamp from order A-1042 arrived broken. Please refund it."

<py-cell id="s3-agent" title="Step 3 · model, tools, and the arrow back" uses="small_graph,graph_shop">
<script type="text/x-python" data-part="starter">
class State(TypedDict):
    messages: Annotated[list, operator.add]
    model_calls: Annotated[int, operator.add]

def model(state):
    reply = ask_model(state["messages"])
    return {"messages": ____, "model_calls": ____}       # only what is NEW: both keys have a reducer

def tools(state):
    return {"messages": [run_tool(state["messages"][-1]["request"])]}

def route(state):
    return "tools" if ____ else END                      # does the last message ask for a tool?

g = StateGraph(State)
g.add_node("model", model)
g.add_node("tools", tools)
g.add_edge(START, "model")
g.add_conditional_edges("model", route, ["tools", END])
g.add_edge("tools", ____)
agent = g.compile()

reset()                                                  # a fresh shop
final = agent.invoke({"messages": [user(ASK)]})
for m in final["messages"]:
    print(short(m))
print("model calls:", final["model_calls"], "  super-steps:", len(agent.log), "  refunds:", paid_out())
</script>
<script type="text/x-python" data-part="solution">
class State(TypedDict):
    messages: Annotated[list, operator.add]
    model_calls: Annotated[int, operator.add]

def model(state):
    reply = ask_model(state["messages"])
    return {"messages": [reply], "model_calls": 1}

def tools(state):
    return {"messages": [run_tool(state["messages"][-1]["request"])]}

def route(state):
    return "tools" if state["messages"][-1].get("request") else END

g = StateGraph(State)
g.add_node("model", model)
g.add_node("tools", tools)
g.add_edge(START, "model")
g.add_conditional_edges("model", route, ["tools", END])
g.add_edge("tools", "model")
agent = g.compile()

reset()                                                  # a fresh shop
final = agent.invoke({"messages": [user(ASK)]})
for m in final["messages"]:
    print(short(m))
print("model calls:", final["model_calls"], "  super-steps:", len(agent.log), "  refunds:", paid_out())
</script>
<script type="text/x-python" data-part="check">
reset()
_u = model({"messages": [user(ASK)], "model_calls": 4})
assert isinstance(_u["messages"], list), "The reducer adds two lists, so the update must be a list too: [reply]."
assert len(_u["messages"]) == 1, f"Return only the new message. You returned {len(_u['messages'])}. The reducer adds them to the old list, so old ones would be there twice."
assert _u["model_calls"] == 1, f"model_calls has the reducer +, so return 1, what to add. You returned {_u['model_calls']}, and it would be added to the old count."
assert route({"messages": [{"role": "assistant", "content": "Done."}]}) == END, "A last message without a request is the answer. route must return END. A message is a dictionary: .get('request') is None when there is none."
reset()
_f = agent.invoke({"messages": [user(ASK)]})
assert _f["messages"][-1]["content"].startswith("Done"), f"The run ended before the model wrote its answer. The last message is {_f['messages'][-1]}. After tools comes model."
assert (_f["model_calls"], len(agent.log), paid_out()) == (3, 5, [60]), f"Expected 3 model calls, 5 super-steps and one refund of 60. Got {(_f['model_calls'], len(agent.log), paid_out())}."
</script>
<div data-hint>The update is the difference: a list with one message, and the number 1.</div>
<div data-hint>The test is <code>state["messages"][-1].get("request")</code>. The tools' results go back to <code>"model"</code>.</div>
</py-cell>

Six messages, 3 model calls, 5 super-steps, one refund of 60 euros. It is the agent you wrote as a loop. Nothing about the model changed.

### Step 4: a path without the model

So what does the graph buy? You can give one situation its own arrow. After a refund that worked, the closing sentence is always the same, so code can write it. If anything else happened, the model goes on.

<py-cell id="s4-receipt" title="Step 4 · code writes the ending" uses="small_graph,graph_shop">
<script type="text/x-python" data-part="starter">
def receipt(state):
    return {"messages": [{"role": "assistant", "content": f"Done: {state['messages'][-1]['content']}."}]}

def after_tools(state):
    last = state["messages"][-1]                       # a tool result: it has a name and a content
    return "receipt" if ____ else "model"              # a refund, AND it worked: "refunded 60 euros on ..."

g = StateGraph(State)                                  # State, model, tools, route: as in Step 3
g.add_node("model", model)
g.add_node("tools", tools)
g.add_node("receipt", receipt)
g.add_edge(START, "model")
g.add_conditional_edges("model", route, ["tools", END])
g.add_conditional_edges("tools", after_tools, ["receipt", "model"])      # in place of the fixed edge
g.add_edge("receipt", END)
agent = g.compile()

reset()
final = agent.invoke({"messages": [user(ASK)]})
print([step["nodes"][0] for step in agent.log])
print(final["messages"][-1]["content"], "  model calls:", final["model_calls"])
</script>
<script type="text/x-python" data-part="solution">
def receipt(state):
    return {"messages": [{"role": "assistant", "content": f"Done: {state['messages'][-1]['content']}."}]}

def after_tools(state):
    last = state["messages"][-1]                       # a tool result: it has a name and a content
    return "receipt" if last["name"] == "refund_order" and last["content"].startswith("refunded") else "model"

g = StateGraph(State)                                  # State, model, tools, route: as in Step 3
g.add_node("model", model)
g.add_node("tools", tools)
g.add_node("receipt", receipt)
g.add_edge(START, "model")
g.add_conditional_edges("model", route, ["tools", END])
g.add_conditional_edges("tools", after_tools, ["receipt", "model"])      # in place of the fixed edge
g.add_edge("receipt", END)
agent = g.compile()

reset()
final = agent.invoke({"messages": [user(ASK)]})
print([step["nodes"][0] for step in agent.log])
print(final["messages"][-1]["content"], "  model calls:", final["model_calls"])
</script>
<script type="text/x-python" data-part="check">
def _to(name, content):
    return after_tools({"messages": [{"role": "tool", "id": "r", "name": name, "content": content}]})
assert _to("get_order", '{"paid": 60}') == "model", "After get_order nothing is refunded yet. That must go back to the model."
assert _to("refund_order", "Error: amount must be from 1 to 60, got 600") == "model", "This refund FAILED, and your route sends it to the receipt. The customer would read 'Done: Error...'. Test the content too: last['content'].startswith('refunded')."
assert _to("refund_order", "refunded 60 euros on A-1042") == "receipt", "A refund that worked should go to the receipt."
reset()
_f = agent.invoke({"messages": [user(ASK)]})
assert (_f["model_calls"], len(agent.log), paid_out()) == (2, 5, [60]), f"Expected 2 model calls, 5 super-steps and one refund. Got {(_f['model_calls'], len(agent.log), paid_out())}."
</script>
<div data-hint>Two things must hold: the tool was <code>refund_order</code>, and its text begins with <code>refunded</code>.</div>
<div data-hint><code>last["name"] == "refund_order" and last["content"].startswith("refunded")</code></div>
</py-cell>

Still 5 super-steps, and 2 model calls where there were 3. The rule is visible in the graph, and you can test `after_tools` without a model. An `if` in your own loop would do the same. The graph makes it a named arrow that can be drawn, saved and stepped through.

## Break it

<break-it id="b1">

**Experiment 1: forget the reducer.** The same agent, but `messages` is declared as a plain `list`.

<predict-q id="b1-p" kind="number" answer="1" tolerance="0">

The model is called a second time, after `get_order` has run. How many messages is it sent?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · messages without a reducer" uses="small_graph,graph_shop">
<script type="text/x-python" data-part="starter">
class Forgetful(TypedDict):
    messages: list                                    # no reducer
    model_calls: Annotated[int, operator.add]

reset()
agent = build_agent(schema=Forgetful)                 # the graph of Step 3, with this state
try:
    agent.invoke({"messages": [user(ASK)]})
except ValueError as error:
    print("the API answers:", error)
print("messages sent on each model call:", CALLS)
</script>
</py-cell>

<div slot="why">

**One**: the tool's result. The request it answers has been overwritten, and so has the customer's message. Our stand-in refuses such a list, as [real APIs do](#/l/10-agents/the-loop).

You were lucky that it broke. With a key that no API checks, such as a list of notes or of errors, the old entries would simply be missing.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: two nodes in one super-step.** Two edges leave START, so `order` and `policy` run in the same super-step. Each returns one fact under the same key, `facts`, which has no reducer.

<predict-q id="b2-p" kind="choice">

What is in `facts` afterwards?

- The order, because its node ran first
- The policy, because its node ran last
- Both
- <span data-correct>Nothing. The run stops with an error</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · two writers, one key" uses="small_graph,graph_shop">
<script type="text/x-python" data-part="starter">
def try_with(schema):
    g = StateGraph(schema)
    g.add_node("order", lambda s: {"facts": ["paid 60 euros"]})
    g.add_node("policy", lambda s: {"facts": ["30 days"]})
    g.add_edge(START, "order")
    g.add_edge(START, "policy")
    try:
        print(g.compile().invoke({}))
    except InvalidUpdateError as error:
        print("InvalidUpdateError:", error)

class Plain(TypedDict):
    facts: list

class Added(TypedDict):
    facts: Annotated[list, operator.add]

try_with(Plain)
try_with(Added)
</script>
</py-cell>

<div slot="why">

**An error.** Both nodes read the same state and finish in the same round, so there is no "last" write to keep. LangGraph refuses with this message: "Can receive only one value per step."

With a reducer both facts are there. In which order? Ours goes by the nodes' names. LangGraph's docs promise nothing: updates from a parallel super-step "may not be ordered consistently". If the order matters, put something to sort by into each entry.

So a reducer answers the question that a lock or a merge answers elsewhere: what happens when two writers meet?

</div>
</break-it>

## In real models

What should last, whatever the library is called: a step returns what changed, a rule per key says how it is merged, and the route is a function of the state. You can test all three without a model.

<right-now checked="2026-12-26">

**The same agent in LangGraph.** Version 1.3.6, released on 22 December 2026. We checked this code against the docs. **We have not run it.** <claim-tag kind="documented"></claim-tag>

```python
# pip install -U langgraph
import operator
from typing import Annotated
from typing_extensions import TypedDict
from langgraph.graph import END, START, StateGraph

class State(TypedDict):
    messages: Annotated[list, operator.add]
    model_calls: Annotated[int, operator.add]

# model, tools and route: your functions from Step 3

g = StateGraph(State)
g.add_node("model", model)
g.add_node("tools", tools)
g.add_edge(START, "model")
g.add_conditional_edges("model", route, ["tools", END])
g.add_edge("tools", "model")
agent = g.compile()
agent.invoke({"messages": [{"role": "user", "content": "..."}]}, {"recursion_limit": 20})
```

| In the docs | What it means for you |
|---|---|
| "LangGraph does not require LangChain" | A node may call any API. The examples use LangChain's message objects, so their route tests `last_message.tool_calls` |
| `MessagesState`, `add_messages` | A ready-made state with a `messages` key. Its reducer appends, and replaces a message that has the same id |
| Default limit: 10,007 super-steps since version 1.1.4 | Far too many for an agent. Set `recursion_limit` on every run |
| "For each node, use either static edges or dynamic routing … not both" | With both, both paths can run |
| "use Deep Agents or LangChain agents" for a ready-made loop | LangGraph is the layer below: "when you need explicit control over state and control flow" |

Sources: [Graph API](https://docs.langchain.com/oss/python/langgraph/graph-api) · [Quickstart](https://docs.langchain.com/oss/python/langgraph/quickstart) · [Overview](https://docs.langchain.com/oss/python/langgraph/overview) · [Release](https://pypi.org/project/langgraph/)

</right-now>

**What to do with this as an engineer**

1. List the keys of your state and write a merge rule beside each. Every key that two nodes write, or that grows, needs a reducer.
2. Return only what is new. Never change the state in place.
3. Keep routes as small pure functions, and test them on hand-written states.
4. Set the step limit yourself.
5. Do not add a graph to a loop with one `if`. Add it when you need its checkpoints, its pauses or its parallel steps. A single model call, such as one that summarises an email, has no loop and no route: it needs no graph.

## Go deeper

### What the default limit costs

One lap of the agent, model and tools, is 2 super-steps. An agent that never stops asking would therefore make about 5,000 model calls before the default limit of 10,007 stops it. [Stopping safely](#/l/10-agents/stopping-safely) has better brakes: limits on money, on time and on repeated requests. The recursion limit is the last fuse behind them. Set it low on each run: the call under "In real models" passes 20, and the refund agent needs 5 super-steps. It ends the run with an error, `GraphRecursionError`, so without a checkpoint the work is gone.

### What compile checks, and what it does not

`compile()` checks that something leaves START, and that every edge begins and ends at a node that exists. The docs add: "It does not flag a node that no edge reaches", because such a node can still be started at run time. A forgotten arrow is therefore silent. Write the missing test. `edges` maps each node to the nodes it may go to.

<py-cell id="d1-reach" title="Exercise · find the node that never runs">
<script type="text/x-python" data-part="starter">
START, END = "__start__", "__end__"

def never_reached(nodes, edges):
    """The names that no path from START leads to, sorted."""
    seen, todo = set(), [START]
    while todo:
        name = todo.pop()
        if name in seen:
            continue                                   # a graph may have loops
        seen.add(name)
        todo += ____                                   # where can we go from here? END has no entry in edges
    return sorted(____)

edges = {START: ["model"], "model": ["tools", END], "tools": ["model"], "receipt": [END]}
print(never_reached({"model", "tools", "receipt"}, edges))
</script>
<script type="text/x-python" data-part="solution">
START, END = "__start__", "__end__"

def never_reached(nodes, edges):
    """The names that no path from START leads to, sorted."""
    seen, todo = set(), [START]
    while todo:
        name = todo.pop()
        if name in seen:
            continue                                   # a graph may have loops
        seen.add(name)
        todo += edges.get(name, [])
    return sorted(set(nodes) - seen)

edges = {START: ["model"], "model": ["tools", END], "tools": ["model"], "receipt": [END]}
print(never_reached({"model", "tools", "receipt"}, edges))
</script>
<script type="text/x-python" data-part="check">
assert never_reached({"model", "tools", "receipt"}, edges) == ["receipt"], f"Only receipt has no arrow into it. You returned {never_reached({'model', 'tools', 'receipt'}, edges)}. It has an arrow OUT, which does not help."
assert never_reached({"a", "b", "c"}, {START: ["a"], "a": [END], "b": ["c"], "c": ["b"]}) == ["b", "c"], "b and c point at each other, and nothing leads to them from START. Follow the paths from START. Counting incoming arrows is not enough."
assert never_reached({"a"}, {START: ["a"], "a": ["a", END]}) == [], "Here everything is reached."
</script>
<div data-hint>From <code>name</code> you can go to <code>edges.get(name, [])</code>.</div>
<div data-hint>What is left over is <code>set(nodes) - seen</code>.</div>
</py-cell>

There is a second silent mistake. A node that returns a key which is not in the state, say `mesages`, gets no error. In the source of version 1.3.6 such keys are filtered out before the merge. Compare the keys of each node's update with the state's in a unit test. A type checker finds only some of these.

### Branches of different length

When two branches meet again, it matters how you write the arrows. Here `order` takes one super-step, and `policy` needs a second one, `shorten`. Then `answer` should run once, with everything.

<py-cell id="d2-join" title="Exercise · wait for both" uses="small_graph,graph_shop">
<script type="text/x-python" data-part="starter">
class Facts(TypedDict):
    facts: Annotated[list, operator.add]
    answers: Annotated[list, operator.add]

def build(connect):
    g = StateGraph(Facts)
    g.add_node("order", lambda s: {"facts": ["paid 60"]})
    g.add_node("policy", lambda s: {})
    g.add_node("shorten", lambda s: {"facts": ["30 days"]})
    g.add_node("answer", lambda s: {"answers": [" and ".join(s["facts"])]})
    g.add_edge(START, "order")
    g.add_edge(START, "policy")
    g.add_edge("policy", "shorten")
    connect(g)
    return g.compile()

def two_edges(g):
    g.add_edge("order", "answer")
    g.add_edge("shorten", "answer")

def one_edge(g):
    ____                       # ONE edge that starts at a list of nodes

print("two edges:", build(two_edges).invoke({})["answers"])
print("one edge: ", build(one_edge).invoke({})["answers"])
</script>
<script type="text/x-python" data-part="solution">
class Facts(TypedDict):
    facts: Annotated[list, operator.add]
    answers: Annotated[list, operator.add]

def build(connect):
    g = StateGraph(Facts)
    g.add_node("order", lambda s: {"facts": ["paid 60"]})
    g.add_node("policy", lambda s: {})
    g.add_node("shorten", lambda s: {"facts": ["30 days"]})
    g.add_node("answer", lambda s: {"answers": [" and ".join(s["facts"])]})
    g.add_edge(START, "order")
    g.add_edge(START, "policy")
    g.add_edge("policy", "shorten")
    connect(g)
    return g.compile()

def two_edges(g):
    g.add_edge("order", "answer")
    g.add_edge("shorten", "answer")

def one_edge(g):
    g.add_edge(["order", "shorten"], "answer")

print("two edges:", build(two_edges).invoke({})["answers"])
print("one edge: ", build(one_edge).invoke({})["answers"])
</script>
<script type="text/x-python" data-part="check">
_a = build(one_edge).invoke({})["answers"]
assert len(_a) != 2, f"answer still ran twice: {_a}. Two add_edge calls are two separate triggers. Pass a list as the start: g.add_edge(['order', 'shorten'], 'answer')."
assert _a == ["paid 60 and 30 days"], f"answer should run once, with both facts. You got {_a}. The edge must wait for order AND for shorten, the last node of the longer branch."
</script>
<div data-hint><code>add_edge</code> accepts a list of start nodes. It then waits for all of them.</div>
<div data-hint><code>g.add_edge(["order", "shorten"], "answer")</code></div>
</py-cell>

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="Super-steps for the two forms. Two separate edges: order and policy, then answer and shorten, then answer again. One edge from a list: order and policy, then shorten, then answer once.">
  <text x="8" y="26" font-size="16" class="soft">super-step</text>
  <text x="130" y="26" font-size="16" class="soft">1</text>
  <text x="258" y="26" font-size="16" class="soft">2</text>
  <text x="386" y="26" font-size="16" class="soft">3</text>
  <text x="8" y="64" font-size="17">two edges</text>
  <text x="104" y="64" font-size="17">order, policy</text>
  <text x="220" y="64" font-size="17">answer, shorten</text>
  <text x="372" y="64" font-size="17">answer</text>
  <path class="ink no" d="M218 72 L272 69"/>
  <text x="8" y="106" font-size="17">one list</text>
  <text x="104" y="106" font-size="17">order, policy</text>
  <text x="246" y="106" font-size="17">shorten</text>
  <text x="372" y="106" font-size="17">answer</text>
  <path class="ink hl" d="M370 114 Q396 118 424 113"/>
  <text x="104" y="140" font-size="16" class="soft">the first answer knew half the facts</text>
</svg>
</figure>

With two edges `answer` runs twice, first with one fact and then with both. If it called a model, you would pay for an answer built on half the facts. The docs describe both forms, and a trap in the second: if a listed node never runs, because a route went elsewhere, the waiting node "never runs and no error is raised". For branches that may be skipped they keep the separate edges and put `defer=True` on the waiting node.

### Clearing a key that has a reducer

With `operator.add`, returning `[]` changes nothing: old plus empty is old. So an error list that should be empty after a retry keeps its errors. LangGraph has a wrapper, `Overwrite([])`, that goes past the reducer. Two nodes may not both use it on one key in the same super-step.

### Loop or graph?

| | Your own loop | A graph |
|---|---|---|
| One agent, a few tools | A few dozen lines, all yours | The same, plus a library to learn and upgrade |
| Fixed steps mixed with model steps | `if` after `if` | Each case is an arrow with a name |
| Steps side by side | You write the waiting and the merging | Super-steps and reducers |
| Save, resume, pause for a person | [You build it](#/l/10-agents/checkpoints-and-resuming) | One argument to `compile`: [the next lesson](#/l/10-agents/langgraph-checkpoints) |
| Debugging | Your own stack trace | One more layer in it |

[The pattern lessons](#/l/10-agents/pattern-chaining-and-routing) draw chains, routes and parallel calls. Each of them is a graph of this kind, and most are short enough without a library.

### Common bugs, and how to find them

| Symptom | Usual cause | Check |
|---|---|---|
| The model forgets everything after a tool call | `messages` has no reducer | Print the length of the list after each step |
| Every message is there twice | A node returned the whole list to a key that appends | The update must hold only what is new |
| "Can receive only one value per step" | Two nodes of one super-step wrote a key without a reducer | Add a reducer, or give each node its own key |
| A node runs although the route went elsewhere | A fixed edge was left beside the conditional one | One kind of edge per node |
| A node's update has no effect | A misspelt key | Compare its keys with the state's |
| A value is different after a node that did not return it | The node changed a list in place | Return an update, treat the state as read-only |

### Harder exercises

1. Step 4 left out the fixed edge from `tools` to `model`. Add it back, keep the conditional one, and run. Which nodes share a super-step now, and how many model calls do you count?
2. Write a reducer `add_by_id(old, new)` that appends messages and replaces one with the same id. The next lesson uses it.
3. Add a node `person` for refunds above 50 euros. It writes a message and ends the run. Which arrow changes, and which function can you test alone?

### Interview questions

**What does a graph framework give you over a while loop?** Nothing for the simplest agent. It names the steps and the routes and fixes how updates merge. On that it builds checkpoints, pauses, parallel steps and traces. The price is a dependency and one more layer to debug.

**Two parallel nodes write the same key. What happens?** Without a reducer LangGraph raises an error. With one, both updates are merged, and their order is not promised.

**Why do nodes return partial updates and not the new state?** With whole states, two nodes side by side would overwrite each other's work. With updates, the library can merge them and save after every super-step.

**An agent burned through its budget overnight although it had a recursion limit. How?** The limit counts super-steps, not money. The default is over ten thousand, about 5,000 model calls for a loop of two nodes. Set a low limit, and a budget beside it.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A node returns `{"messages": [reply]}`. When does the list grow, and when does it hold one message afterwards?

<div slot="answer">

It grows when the key is declared with a reducer such as `operator.add`: old value plus update. Without a reducer the update replaces the old value.

</div>
</recall-q>
<recall-q id="r2">

What is a super-step? How many does an agent take that asks for two tools, one per reply, and then answers?

<div slot="answer">

One round: the nodes whose turn it is run on the same state, their updates are merged, then the edges are followed. Five: model, tools, model, tools, model.

</div>
</recall-q>
<recall-q id="r3">

Two branches of different length lead into one node with two separate edges. What happens, and what do you write to avoid it?

<div slot="answer">

The node runs once for each super-step in which a branch arrives, so twice, first with only part of the facts. One edge with a list of start nodes waits for all of them.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="langgraph-graph-api,langgraph-quickstart,langgraph-control-flow,langgraph-workflows-agents"></res-list>
