---
id: 10-agents/langsmith-tracing
title: LangGraph 4: tracing with LangSmith
build: A small tracer with LangSmith's words. A decorator that turns each call into a run, a key that sorts runs into a tree, and a search for the slowest step of the refund agent.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["agent-loop"]
widget: langsmith-tracing
sources:
  - LangChain, Trace LangGraph agents | https://docs.langchain.com/langsmith/trace-with-langgraph | opened 2026-12-26
  - LangChain, LangSmith observability concepts | https://docs.langchain.com/langsmith/observability-concepts | opened 2026-12-26
  - LangChain, Run data format | https://docs.langchain.com/langsmith/run-data-format | opened 2026-12-26
  - LangChain, Annotate code for tracing | https://docs.langchain.com/langsmith/annotate-code | opened 2026-12-26
  - LangChain, Troubleshoot trace nesting | https://docs.langchain.com/langsmith/nest-traces | opened 2026-12-26
  - LangChain, Threads | https://docs.langchain.com/langsmith/threads | opened 2026-12-26
  - LangChain, Prevent logging of sensitive data in traces | https://docs.langchain.com/langsmith/mask-inputs-outputs | opened 2026-12-26
  - LangChain, Sampling traces | https://docs.langchain.com/langsmith/sample-traces | opened 2026-12-26
  - LangChain, Pricing | https://www.langchain.com/pricing | opened 2026-12-26
---

A customer waited almost five seconds for a refund. The agent is a graph, it called a model three times and two tools, and every step worked. Which line of code do you change? LangSmith is the tracing service from the makers of LangGraph, and it answers this kind of question. You build a small tracer with the same vocabulary, trace one run of the refund agent, and find its slowest step.

### What runs on this page

- **LangSmith does not run here.** It needs an account and a key, and we used neither. What we say about it comes from its docs, read on 26 December 2026. Its code stands under "In real models", not run by us.
- **The tracer is ours and real.** It records the calls that really happen in the agent. It borrows LangSmith's names, and sends nothing anywhere.
- **The agent** is the refund agent of [LangGraph 1](#/l/10-agents/langgraph-state-nodes-edges), on the same stand-ins for LangGraph and for the model.
- **The clock is simulated.** We chose how long each step takes, so that you get the same numbers as this page. They say nothing about a real model or a real payment service.

## Predict

Here is the trace of one refund. Every line is one step, and steps inside a step are indented.

```
    ms
  4684  refund_agent
   678    model  >  call_model 676
    42    tools  >  get_order 40
   690    model  >  call_model 688
  2272    tools
  2270      refund_order
   120        check_rules
   400        pay          ERROR: busy
   250        pay
  1002    model  >  call_model 1000
```

<predict-q id="p-line" kind="choice">

You may improve one place. Where is the largest single block of time?

- In the last model call
- In the payment service
- <span data-correct>In the code of `refund_order` itself</span>

<div slot="reveal">

**In `refund_order` itself.** It lasted 2,270 ms. The three steps inside it took 120 + 400 + 250 = 770. The other 1,500 ms belong to no step at all: the function waited before it tried the payment again.

No line of the trace says "waiting". You find it by subtraction.

</div>
</predict-q>

## Play

The box traces the agent, in five versions. Three things to try:

1. Click `refund_order` and compare its length with its own time. Then sort by **own time**.
2. Choose **pay is not decorated**. The total has not changed. What does the trace blame now?
3. Choose **refund runs in a new thread**. Count the traces.

<run-tree id="tree"></run-tree>

The player shows what the tracer does while the agent works: which steps are open, and who becomes whose parent.

<flow-player flow="open-runs" input-from="#tree" title="Who is the parent?"></flow-player>

## The idea

LangSmith calls one step a **[[run|langsmith-run]]**. Its docs: "If you are familiar with OpenTelemetry, you can think of a run as a span." So everything from [Traces](#/l/12-production/traces) holds, and only the word is new. Take care with it: elsewhere in these lessons "a run" is one whole execution of the agent. That is what LangSmith calls a [[trace]].

| LangSmith | Meaning | In our agent |
|---|---|---|
| **Run** | One unit of work | One call of `pay` |
| **Trace** | All runs of one operation, as a tree | One ticket |
| **[[Thread|graph-thread]]** | The traces of one conversation, in order | All messages about ticket 881 |

Every run carries a **[[run type|run-type]]**, such as `llm`, `tool`, `retriever` or `chain`. A chain is anything made of steps. The type tells the viewer how to show the run. For an `llm` run it can show tokens, for example.

LangGraph knows its own nodes, so with tracing switched on it records them for you. **It does not know what your function does inside a node.** If a node calls a model through a vendor's own library, LangSmith's docs say you must wrap or decorate that call yourself.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 200" role="img" aria-label="The library sees the nodes. You mark what happens inside. What nobody marks becomes the parent's own time.">
  <text x="12" y="30" font-size="18">nodes: recorded for you</text>
  <text x="12" y="66" font-size="18">inside a node: you mark it</text>
  <path class="ink" d="M12 84 L240 84"/>
  <text x="12" y="116" font-size="18">not marked?</text>
  <text x="12" y="144" font-size="18">it is the parent's own time</text>
  <path class="ink hl" d="M10 153 Q110 160 226 152"/>
  <text x="12" y="184" font-size="15" class="soft">not lost, only nameless</text>
</svg>
</figure>

You mark a function with a [[decorator]]: one line above it, `@traceable(...)`, which wraps the function in code that writes a run. That code has one hard question to answer: **who is my parent?** Nobody passes it in. The answer is a variable that always holds the run being executed right now. Whoever starts, reads it, puts itself there, and at the end puts the old value back.

<figure class="hand-note">
<svg viewBox="0 0 440 156" role="img" aria-label="Current is refund_order. Pay starts, reads its parent, becomes current. Pay ends and puts refund_order back.">
  <text x="12" y="28" font-size="16" class="soft">current run</text>
  <text x="12" y="62" font-size="18">refund_order</text>
  <path class="ink" d="M120 56 L150 56 M141 49 L152 56 L141 63"/>
  <text x="162" y="62" font-size="18">pay</text>
  <path class="ink" d="M200 56 L230 56 M221 49 L232 56 L221 63"/>
  <text x="242" y="62" font-size="18">refund_order</text>
  <text x="140" y="94" font-size="15" class="soft">read, then set</text>
  <text x="256" y="94" font-size="15" class="soft">put back</text>
  <path class="ink hl" d="M254 101 Q284 106 316 100"/>
  <text x="12" y="136" font-size="15" class="soft">forget to put it back, and everything later is inside pay</text>
</svg>
</figure>

<catch-up id="agent-loop">

In this lesson: the model is called three times. It asks for `get_order`, then for `refund_order`, then it answers.

</catch-up>

<predict-q id="p-self" kind="number" answer="2" accept="2" tolerance="0">

The second `tools` node lasted 2,272 ms, and its only child `refund_order` 2,270. What is the node's own time, also called [[self time|self-time]]: its length without its children, in ms?

<div slot="reveal">

**2.** So the second-longest line of the trace, right after the whole, has almost nothing to do with the problem. A long parent only says that something below it is long.

</div>
</predict-q>

## Code along

Three steps. Replace each `____` and press **Run**. `handle_ticket` runs the agent with the tracer that you give it. `CURRENT` is the variable from above, and `CLOCK` the simulated clock.

### Step 1: the decorator

`start_run` writes down a new run and needs its parent. In LangSmith the real `traceable` also reads the parent from a context variable, the kind of variable Python calls `ContextVar`. `set` returns a token, and `reset(token)` brings the old value back.

<py-cell id="s1-traceable" title="Step 1 · a call becomes a run" uses="small_graph,graph_shop,run_tree">
<script type="text/x-python" data-part="starter">
import functools

def traceable(run_type="chain", name=None):
    def wrap(function):
        @functools.wraps(function)
        def traced(*args, **kwargs):
            run = start_run(name or function.__name__, run_type, parent=____, inputs=args)
            token = CURRENT.set(run)               # from here on, this run is the current one
            try:
                run["outputs"] = function(*args, **kwargs)
                return run["outputs"]
            except Exception as error:
                run["error"] = f"{type(error).__name__}: {error}"
                raise                              # the tracer watches, it never swallows an error
            finally:
                ____                               # whatever happened: put the old current run back
                run["end_time"] = CLOCK.now()
        return traced
    return wrap

print(handle_ticket(traceable=traceable))
for run in RUNS:
    print(run["id"], "inside", run["parent_run_id"], run["name"], f"[{run['run_type']}]", run["error"] or "")
</script>
<script type="text/x-python" data-part="solution">
import functools

def traceable(run_type="chain", name=None):
    def wrap(function):
        @functools.wraps(function)
        def traced(*args, **kwargs):
            run = start_run(name or function.__name__, run_type, parent=CURRENT.get(), inputs=args)
            token = CURRENT.set(run)               # from here on, this run is the current one
            try:
                run["outputs"] = function(*args, **kwargs)
                return run["outputs"]
            except Exception as error:
                run["error"] = f"{type(error).__name__}: {error}"
                raise                              # the tracer watches, it never swallows an error
            finally:
                CURRENT.reset(token)               # whatever happened: put the old current run back
                run["end_time"] = CLOCK.now()
        return traced
    return wrap

print(handle_ticket(traceable=traceable))
for run in RUNS:
    print(run["id"], "inside", run["parent_run_id"], run["name"], f"[{run['run_type']}]", run["error"] or "")
</script>
<script type="text/x-python" data-part="check">
RUNS.clear(); CURRENT.set(None)
@traceable("tool")
def _in(x):
    if x < 0: raise ValueError("below zero")
    return x + 1
@traceable()
def _out(x):
    a = _in(x)
    try: _in(-1)
    except ValueError: pass
    return a + _in(x)
assert _out(1) == 4, "The decorated function must return what the function returns."
_p = [r["parent_run_id"] for r in RUNS]
assert _p[0] is None, "The first run has no parent. CURRENT.get() is None at that moment."
assert _p != [None] * 4, "No run has a parent, so every run became a trace of its own. The parent is CURRENT.get()."
assert _p[1:] == ["r01"] * 3, f"_out calls _in three times, so all three are children of r01. Yours: {_p[1:]}. After a run ends, also after an error, the old current run must come back: CURRENT.reset(token)."
assert CURRENT.get() is None, "After the last run nothing should be current. Put the old value back with CURRENT.reset(token)."
assert "ValueError" in RUNS[2]["error"], "Keep the except block: a failed run records its error."
</script>
<div data-hint>The parent is whatever run is current at this moment: <code>CURRENT.get()</code>. Read it before the new run becomes current.</div>
<div data-hint>The second gap: <code>CURRENT.reset(token)</code></div>
</py-cell>

14 runs from one ticket. The two `pay` runs have the same parent, `r09`, and the first one carries its error. The agent still answered the customer, so without a trace nobody would know about it. The customer saw only a slow answer: the refund of 60 euros went through, and no error was shown.

### Step 2: a list becomes a tree

Runs arrive as a flat list, and in a real system in any order. LangSmith gives each run a field called **[[dotted order|dotted-order]]**: the start time and id of every run from the root down to this one, joined with dots. Sort by this text and the tree appears, each child right under its parent.

<py-cell id="s2-order" title="Step 2 · sorting makes a tree" uses="small_graph,graph_shop,run_tree">
<script type="text/x-python" data-part="starter">
def dotted_order(run, by_id):
    own = f"{run['start_time']:06}Z{run['id']}"          # 001412Zr09: six digits, so that text sorts like numbers
    parent = by_id.get(run["parent_run_id"])
    if parent is None:
        return own
    return ____                                          # the parent's dotted order, a dot, then your own part

handle_ticket()
arrived = RUNS[::-1]                                     # as if the last one came in first
by_id = {run["id"]: run for run in arrived}
for run in sorted(arrived, key=lambda r: ____):
    order = dotted_order(run, by_id)
    print(f"{ms(run):5}  {'  ' * order.count('.')}{run['name']:14}  {order}")
</script>
<script type="text/x-python" data-part="solution">
def dotted_order(run, by_id):
    own = f"{run['start_time']:06}Z{run['id']}"          # 001412Zr09: six digits, so that text sorts like numbers
    parent = by_id.get(run["parent_run_id"])
    if parent is None:
        return own
    return dotted_order(parent, by_id) + "." + own       # the parent's dotted order, a dot, then your own part

handle_ticket()
arrived = RUNS[::-1]                                     # as if the last one came in first
by_id = {run["id"]: run for run in arrived}
for run in sorted(arrived, key=lambda r: dotted_order(r, by_id)):
    order = dotted_order(run, by_id)
    print(f"{ms(run):5}  {'  ' * order.count('.')}{run['name']:14}  {order}")
</script>
<script type="text/x-python" data-part="check">
_t = {"a": {"id": "a", "parent_run_id": None, "start_time": 0}, "b": {"id": "b", "parent_run_id": "a", "start_time": 5},
      "c": {"id": "c", "parent_run_id": "b", "start_time": 7}, "d": {"id": "d", "parent_run_id": "a", "start_time": 60}}
_d = dotted_order(_t["c"], _t)
assert isinstance(_d, str) and _d.count(".") == 2, f"c is two levels below the root, so its key has two dots. Yours: {_d!r}. Ask for the parent's whole dotted order, not only for its id."
assert _d == "000000Za.000005Zb.000007Zc", f"The key of c should be 000000Za.000005Zb.000007Zc. Yours: {_d!r}."
assert sorted(_t, key=lambda i: dotted_order(_t[i], _t)) == ["a", "b", "c", "d"], "Sorted by this key, c should stand under b and before d."
</script>
<div data-hint>The function can call itself for the parent: <code>dotted_order(parent, by_id)</code>.</div>
<div data-hint><code>dotted_order(parent, by_id) + "." + own</code>, and sort by <code>dotted_order(r, by_id)</code></div>
</py-cell>

This is a path, like a folder path, with the time in front of each name. The number of dots is the depth. The first part is the root, and the root's id is also the `trace_id` of every run in the trace. The times are in ms. All runs below `r09` start with `r09`'s dotted order and a dot, so "everything inside this refund" is a search for that prefix.

### Step 3: the slowest step

Two questions sound alike and have different answers. Which **single run** used the most time of its own? And which **name** used the most in total, over all its runs?

<py-cell id="s3-slow" title="Step 3 · one run, or one name" uses="small_graph,graph_shop,run_tree">
<script type="text/x-python" data-part="starter">
def own_time(run, runs):
    """The run's milliseconds without its direct children. Our agent does one thing at a time."""
    children = [r for r in runs if ____]
    return ms(run) - sum(ms(r) for r in children)

def by_name(runs):
    total = {}
    for run in runs:
        total[run["name"]] = ____
    return sorted(total.items(), key=lambda pair: -pair[1])

handle_ticket()
slowest = max(RUNS, key=lambda r: own_time(r, RUNS))
print("slowest run: ", slowest["name"], own_time(slowest, RUNS), "ms of its own")
print("by name:     ", by_name(RUNS)[:4])
print("all together:", sum(own_time(r, RUNS) for r in RUNS), "of", ms(RUNS[0]))
</script>
<script type="text/x-python" data-part="solution">
def own_time(run, runs):
    """The run's milliseconds without its direct children. Our agent does one thing at a time."""
    children = [r for r in runs if r["parent_run_id"] == run["id"]]
    return ms(run) - sum(ms(r) for r in children)

def by_name(runs):
    total = {}
    for run in runs:
        total[run["name"]] = total.get(run["name"], 0) + own_time(run, runs)
    return sorted(total.items(), key=lambda pair: -pair[1])

handle_ticket()
slowest = max(RUNS, key=lambda r: own_time(r, RUNS))
print("slowest run: ", slowest["name"], own_time(slowest, RUNS), "ms of its own")
print("by name:     ", by_name(RUNS)[:4])
print("all together:", sum(own_time(r, RUNS) for r in RUNS), "of", ms(RUNS[0]))
</script>
<script type="text/x-python" data-part="check">
def _r(i, p, n, a, b): return {"id": i, "parent_run_id": p, "trace_id": "a", "name": n, "start_time": a, "end_time": b}
_t = [_r("a", None, "root", 0, 100), _r("b", "a", "x", 10, 60), _r("c", "b", "y", 20, 50), _r("d", "a", "y", 60, 90)]
assert own_time(_t[0], _t) == 20, f"The root lasts 100 and its direct children 50 + 30, so 20 are its own. Yours: {own_time(_t[0], _t)}. Count only runs whose parent_run_id is this run's id. A grandchild is already inside the child."
assert own_time(_t[2], _t) == 30, "A run without children owns all of its time."
_n = dict(by_name(_t))
assert _n["y"] == 60, f"y ran twice, 30 ms each, so 60. Yours: {_n['y']}. Add to what is there: total.get(name, 0) + own_time(run, runs)."
assert _n == {"y": 60, "x": 20, "root": 20}, f"Expected y 60, x 20, root 20. Yours: {_n}. Add up own times, not lengths, or parents are counted twice."
</script>
<div data-hint>A direct child has <code>r["parent_run_id"] == run["id"]</code>.</div>
<div data-hint><code>total.get(run["name"], 0) + own_time(run, runs)</code></div>
</py-cell>

The slowest run is `refund_order` with 1,500 ms. The slowest name is `call_model` with 2,364 ms over three calls. Together the own times give 4,684, the whole ticket, so nothing is missing.

Which one do you fix? The wait is one number in your own code. Set it to 100 ms and the ticket takes 3,284. The model time needs a bigger decision: a smaller model, a shorter prompt or one call fewer, and each can change the answers. So take the cheap and safe one first, then look at the name with the largest total.

## Break it

<break-it id="b1">

**Experiment 1: forget one decorator.** A new colleague adds the function `pay` and does not mark it.

<predict-q id="b1-p" kind="choice">

The agent does exactly the same. What does the trace show?

- 650 ms are missing from the total
- <span data-correct>The own time of `refund_order` rises to 2,150 ms</span>
- The time moves to the `tools` node

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a step without a name" uses="small_graph,graph_shop,run_tree">
<script type="text/x-python" data-part="starter">
handle_ticket(skip=["pay"])
print_tree()
print("errors in the trace:", [run["name"] for run in RUNS if run["error"]])
</script>
</py-cell>

<div slot="why">

**2,150 ms.** Nothing is lost from the total. Time that nobody marked goes to the nearest marked parent. The trace now blames `refund_order` for a payment service that is slow and busy.

Worse, the error is gone. The first payment failed, the retry hid it, and no run says so. In a chart of failed runs, the payment service looks perfect.

So a large own time means one of two things: this function is slow, or it calls something that nobody marked. Read its code, and mark every call that leaves your process: models, databases, other services.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a new thread.** To keep the agent responsive, `refund_order` now runs in a separate thread, and the node waits for it. A new thread in Python normally starts with empty context variables. Threads do not work in this page, so we call the function with an empty context, which is the same for the tracer.

<predict-q id="b2-p" kind="number" answer="2" tolerance="0">

One customer, one ticket. How many traces do you get?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the lost parent" uses="small_graph,graph_shop,run_tree">
<script type="text/x-python" data-part="starter">
handle_ticket(new_thread=["refund_order"])
print_tree()
for trace_id in sorted({run["trace_id"] for run in RUNS}):
    print("trace", trace_id, "has", sum(run["trace_id"] == trace_id for run in RUNS), "runs")
</script>
</py-cell>

<div slot="why">

**2.** In the new thread `CURRENT` is empty, so `refund_order` believes that it is the first. It starts a trace of its own, with its four runs. In the ticket's trace, the `tools` node now has 2,272 ms of its own time and no hint why.

LangSmith's docs name this case: "Python's stdlib `ThreadPoolExecutor` by default breaks tracing." They offer `ContextThreadPoolExecutor`, which hands the context over, or passing the parent by hand. The same loss can happen with `asyncio` before Python 3.11.

A sign to look for: traces whose root is a tool. A tool should never start a conversation.

<figure class="hand-note">
<svg viewBox="0 0 440 120" role="img" aria-label="A trace that starts with a tool has lost its parent. Pass the context on.">
  <text x="12" y="32" font-size="19">a trace that starts with a tool</text>
  <path class="ink" d="M40 44 L40 66 M33 57 L40 68 L47 57"/>
  <text x="12" y="92" font-size="19">has lost its parent</text>
  <path class="ink hl" d="M10 101 Q90 107 176 100"/>
  <text x="200" y="92" font-size="15" class="soft">threads, queues, old asyncio</text>
</svg>
</figure>

</div>
</break-it>

## In real models

What we expect to last: runs with a parent, own time, and one variable that knows the current run. Names of settings change, and one group has just changed.

<right-now checked="2026-12-26">

**The same with LangSmith.** SDK `langsmith` 0.18.3 (23 December 2026). Checked against the docs. **We have not run it.** <claim-tag kind="documented"></claim-tag>

```bash
export LANGSMITH_TRACING=true
export LANGSMITH_API_KEY=...
export LANGSMITH_AGENT_ID="refund-agent"        # created once in LangSmith
export LANGSMITH_AGENT_ENVIRONMENT="local"      # or development, staging, production
```

```python
from langsmith import traceable

@traceable(run_type="llm")                      # the vendor's own library: mark it yourself
def call_model(messages): ...

def model(state):                               # a node: LangGraph records it
    return {"messages": [call_model(state["messages"])]}

agent.invoke({"messages": [...]}, config={"tags": ["v12"], "metadata": {"thread_id": "ticket-881"}})
```

- With LangChain's own model classes inside a node you need only the settings. For OpenAI's library there is a ready wrapper, `wrap_openai`.
- Older guides send traces to a *project*. The docs now speak of an *agent* with four environments, and call the project behind it storage that some interfaces still use.
- LangSmith also accepts OpenTelemetry's protocol, so the spans of [Traces](#/l/12-production/traces) can go there too.
- **Price:** the free plan has one seat and up to 5,000 base traces a month. The Plus plan costs $39 per seat a month and includes 10,000. More traces are paid by use.
- **Time:** a base trace is kept for 14 days, an extended one for 180.

Sources: [Trace LangGraph agents](https://docs.langchain.com/langsmith/trace-with-langgraph) · [Concepts](https://docs.langchain.com/langsmith/observability-concepts) · [Annotate code](https://docs.langchain.com/langsmith/annotate-code) · [Trace nesting](https://docs.langchain.com/langsmith/nest-traces) · [Pricing](https://www.langchain.com/pricing)

</right-now>

**What to do with this as an engineer**

1. Switch tracing on in development first. Read ten traces of normal requests before you hunt a problem, so that you know what normal looks like.
2. Mark every call that leaves the process, with the right run type.
3. Decide what may be recorded *before* production. By default the inputs and outputs of every run go to another company's servers.
4. Give every run the thread id and the version of the agent. You will filter by both.
5. Look for the largest own time, then for the name with the largest total.

## Go deeper

### Exercise: a thread is more than its roots

A customer writes three times about ticket 881. That is three traces and one thread. LangSmith groups them by a metadata key, `thread_id`. The docs carry a warning: set it on **all** runs, including children. Otherwise filters, token counts and costs for the thread leave the children out.

Tokens live in the `llm` runs, deep in the tree. Let the metadata flow from parent to child when a run starts.

<py-cell id="d1-thread" title="Exercise · metadata flows down" uses="small_graph,graph_shop,run_tree">
<script type="text/x-python" data-part="starter">
THREAD = {"thread_id": "ticket-881"}
_plain = start_run                                     # the supplied version

def tokens_of_thread(thread_id, runs):
    return sum(r["total_tokens"] for r in runs if r["metadata"].get("thread_id") == thread_id)

def start_run(name, run_type, parent, inputs=None, metadata=None):      # only the root gets it
    return _plain(name, run_type, parent, inputs, None if parent else THREAD)

handle_ticket()
print("only the root is marked:", tokens_of_thread("ticket-881", RUNS))

def start_run(name, run_type, parent, inputs=None, metadata=None):
    inherited = ____                                   # the parent's metadata, or THREAD for a root
    own = metadata or {}
    return _plain(name, run_type, parent, inputs, ____)        # both together. The run's own keys win

handle_ticket()
print("every run is marked:    ", tokens_of_thread("ticket-881", RUNS))
</script>
<script type="text/x-python" data-part="solution">
THREAD = {"thread_id": "ticket-881"}
_plain = start_run                                     # the supplied version

def tokens_of_thread(thread_id, runs):
    return sum(r["total_tokens"] for r in runs if r["metadata"].get("thread_id") == thread_id)

def start_run(name, run_type, parent, inputs=None, metadata=None):      # only the root gets it
    return _plain(name, run_type, parent, inputs, None if parent else THREAD)

handle_ticket()
print("only the root is marked:", tokens_of_thread("ticket-881", RUNS))

def start_run(name, run_type, parent, inputs=None, metadata=None):
    inherited = parent["metadata"] if parent else THREAD
    own = metadata or {}
    return _plain(name, run_type, parent, inputs, {**inherited, **own})

handle_ticket()
print("every run is marked:    ", tokens_of_thread("ticket-881", RUNS))
</script>
<script type="text/x-python" data-part="check">
RUNS.clear()
_a = start_run("a", "chain", None)
_b = start_run("b", "tool", _a, metadata={"version": "v12"})
_c = start_run("c", "llm", _b, metadata={"version": "v13"})
assert _a["metadata"] == {"thread_id": "ticket-881"}, f"A root gets THREAD. Yours: {_a['metadata']}."
assert _b["metadata"] == {"thread_id": "ticket-881", "version": "v12"}, f"A child has its parent's keys and its own. Yours: {_b['metadata']}."
assert _c["metadata"]["version"] == "v13", "When both have a key, the run's own value wins. Put it last: {**inherited, **own}."
assert "version" not in _a["metadata"] and "version" not in THREAD, "The child changed its parent's dictionary. Build a new one with {**inherited, **own}."
</script>
<div data-hint><code>parent["metadata"] if parent else THREAD</code></div>
<div data-hint><code>{**inherited, **own}</code> builds a new dictionary, and later keys win.</div>
</py-cell>

0 tokens against 2,760. The first number is dangerous because it is not an error. A cost report by conversation would show free conversations, and the total over all runs would still be right.

### Exercise: did the fix help?

You set the wait to 100 ms. In the same release somebody added 2,000 tokens of rules to the instructions. The ticket went from 4,684 to 3,884 ms, and everyone is happy. Compare the two traces name by name.

<py-cell id="d2-diff" title="Exercise · before and after, by name" uses="small_graph,graph_shop,run_tree">
<script type="text/x-python" data-part="starter">
def summary(runs):
    """{name: (number of runs, own milliseconds in total)}"""
    out = {}
    for r in runs:
        count, own = out.get(r["name"], (0, 0))
        out[r["name"]] = (count + 1, own + self_time(r, runs))
    return out

def compare(before, after):
    """[(name, change in runs, change in ms)], largest change in ms first, in either direction."""
    a, b = summary(before), summary(after)
    rows = []
    for name in ____:                                       # a name may be new, or gone
        (n1, t1), (n2, t2) = a.get(name, (0, 0)), b.get(name, (0, 0))
        rows.append((name, n2 - n1, t2 - t1))
    return sorted(rows, key=lambda row: ____)

handle_ticket()
before = list(RUNS)
handle_ticket(wait=100, instructions=2700)
after = list(RUNS)
print("total:", ms(before[0]), "->", ms(after[0]))
for row in compare(before, after)[:3]:
    print(row)
</script>
<script type="text/x-python" data-part="solution">
def summary(runs):
    """{name: (number of runs, own milliseconds in total)}"""
    out = {}
    for r in runs:
        count, own = out.get(r["name"], (0, 0))
        out[r["name"]] = (count + 1, own + self_time(r, runs))
    return out

def compare(before, after):
    """[(name, change in runs, change in ms)], largest change in ms first, in either direction."""
    a, b = summary(before), summary(after)
    rows = []
    for name in sorted({*a, *b}):                           # a name may be new, or gone
        (n1, t1), (n2, t2) = a.get(name, (0, 0)), b.get(name, (0, 0))
        rows.append((name, n2 - n1, t2 - t1))
    return sorted(rows, key=lambda row: -abs(row[2]))

handle_ticket()
before = list(RUNS)
handle_ticket(wait=100, instructions=2700)
after = list(RUNS)
print("total:", ms(before[0]), "->", ms(after[0]))
for row in compare(before, after)[:3]:
    print(row)
</script>
<script type="text/x-python" data-part="check">
def _r(i, p, n, a, b): return {"id": i, "parent_run_id": p, "trace_id": "a", "name": n, "start_time": a, "end_time": b}
_b = [_r("a", None, "root", 0, 100), _r("b", "a", "old", 0, 80)]
_a = [_r("a", None, "root", 0, 140), _r("c", "a", "new", 0, 60), _r("d", "a", "new", 60, 130)]
_c = compare(_b, _a)
assert {r[0] for r in _c} == {"root", "old", "new"}, f"A step that is gone and a step that is new both matter. Yours has {[r[0] for r in _c]}. Take the names of both: {{*a, *b}}."
assert _c[0] == ("new", 2, 130), f"The largest change is `new`: 2 more runs, 130 ms more. Yours starts with {_c[0]}."
assert _c[1] == ("old", -1, -80), f"Then `old`: one run fewer, 80 ms less. A saving counts by its size: sort by -abs(row[2]). Yours: {_c[1]}."
</script>
<div data-hint>The names of both dictionaries together: <code>{*a, *b}</code></div>
<div data-hint>Size without the sign, largest first: <code>-abs(row[2])</code></div>
</py-cell>

`refund_order` lost 1,400 ms, and `call_model` gained 600. One improvement hid one loss, and the longer prompt also costs money on each of the three calls. A total cannot show that.

Two single traces are an anecdote, though. Our clock is simulated, so every repeat is the same. Real durations vary, so compare many traces of each version, and look at the median and the slow end. [Measuring latency](#/l/12-production/measuring-latency) shows how.

### Where the time of the tracer goes

A tracer that sends each run while the user waits would itself be a slow step. LangSmith's docs say that its SDK processes runs in a background thread and sends them in batches. That creates the opposite problem: if the process ends first, the last runs are lost. This hits functions that live only for one request, and short scripts.

The docs describe settings that make the program wait, or a flush at the end. The rule for any tracer: **flush before you exit**. If the traces of your nightly job always lack the end, look here first.

### What leaves your building

A run holds inputs and outputs. For an agent that means the customer's words, the order and the tool results, repeated in every later model call. By default all of that goes to the vendor, together with names, times, errors and metadata. LangSmith's docs offer several steps, from strict to fine:

- **Nothing at all** for some customers: decide per request whether to trace.
- **Structure only:** `LANGSMITH_HIDE_INPUTS=true` and `LANGSMITH_HIDE_OUTPUTS=true`. You keep names, times and errors.
- **Masked text:** a function or a list of patterns that runs before anything is sent.

The error text and the metadata are separate fields. An exception such as "no account for jane@example.com" is neither an input nor an output, so check that your masking covers it. [Traces](#/l/12-production/traces) builds a filter that lets through only named fields. That is safer than a list of forbidden patterns.

### Sampling

`LANGSMITH_TRACING_SAMPLING_RATE=0.1` keeps about one trace in ten. It is a coin toss, so it also drops nine of ten failures. For errors that you must see, keep a separate count in your ordinary metrics, which is never sampled.

A small service can stay under 5,000 traces a month without sampling. That is about 160 a day.

### LangSmith, OpenTelemetry, or a table of your own?

| | LangSmith | OpenTelemetry and your present tool | Your own table |
|---|---|---|---|
| First trace of a LangGraph agent | A few settings | More work: add the instrumentation | You write the tracer |
| Reading long prompts | Made for it | Often poor, depends on the tool | You build the page |
| The rest of your system in the same trace | Through OpenTelemetry | Its strength | No |
| Leaving again | Export, or use the open protocol from the start | Change the address of the exporter | Nothing to leave |
| Data goes to | LangChain's cloud, or a self-hosted plan | Where you decide | Your database |

This table is our judgement, not a measurement. If other services already send OpenTelemetry, starting there keeps one trace from the web server to the tool. If the agent stands alone and the team must read prompts tomorrow, a service made for it is the shorter way.

### A trace is not the state

[Checkpoints](#/l/10-agents/langgraph-checkpoints) also store what happened, and it is tempting to use one for the other. They answer different questions. A checkpoint holds the *state after a step*, is needed to go on, and must never be lost. A trace holds *what each step did and how long it took*, is there for people, and may be sampled, masked and deleted after 14 days. Never resume from a trace, and do not look for slow steps in checkpoints.

After a pause for [human approval](#/l/10-agents/langgraph-human-approval) the graph is started by a second call, perhaps a day later. Give both calls the same thread id, so that you find the two halves together.

To follow a *wrong value* through a run, you need the full messages and not the times. [Tracing an agent](#/l/10-agents/tracing-an-agent) does that.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| No traces at all | `LANGSMITH_TRACING` is not set, or the key belongs to another region | Print the settings at start, without the key |
| One large own time, no children | A call inside that nobody marked | Read the function, look for network calls |
| Traces that begin with a tool | The context was lost in a thread or a queue | Count the roots by run type |
| Everything after one step is nested inside it | The old current run was not put back | A test with an error inside a child |
| The end of a trace is missing | The process ended before sending | Flush before exit |
| Tokens per conversation are far too low | `thread_id` only on the root | Compare with the sum over all runs |
| Failures are invisible | A retry caught the error, and the attempt has no run of its own | Mark the attempt, not only the loop around it |

### Harder exercises

1. Mark the wait: write a small traced function `wait_before_retry` and use it in `refund_order`. What is the slowest run then?
2. Two nodes run at the same time and overlap. Show with a small list of runs that `own_time` can become negative, and repair it. ([Traces](#/l/12-production/traces) has the idea.)
3. Write a check for a nightly report: every trace has exactly one root, and the root is a chain.

### Interview questions

**How does a tracing decorator know its parent?**
A context variable holds the current run. The wrapper reads it, sets itself, calls the function, and restores the old value in a `finally`, also after errors. It breaks where the context is not carried along: new threads, queues, other processes, and `asyncio` before Python 3.11. There I pass the parent explicitly.

**A trace shows a tool that took 2.3 seconds. What do you do?**
I look at its own time. If the children explain it, I go down. If not, the function waits or computes, or it calls something that nobody marked. In our example it was a fixed wait before a retry.

**The slowest run or the slowest name, what do you optimise?**
I look at both, then at the price of the change. Here the slowest run was one wait of 1,500 ms, fixed by one number. The slowest name was the model with 2,364 ms over three calls, where each improvement needs an evaluation of the answers.

**What would you check before you send production traces to a vendor?**
Which fields contain customer data, what is masked before sending, where the data is stored and for how long, what sampling hides, and what happens to requests when the vendor is down. The last must be "nothing": the tracer may lose data, and never a request.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

What does LangSmith call a span, and what is its word for everything that belongs to one request?

<div slot="answer">

A run, and a trace. Several traces of one conversation form a thread.

</div>
</recall-q>
<recall-q id="r2">

A run lasts 2,270 ms, its children 770 ms together. Name the two possible reasons for the rest.

<div slot="answer">

The function itself waits or computes for 1,500 ms, or it calls something that nobody marked. Reading its code tells you which.

</div>
</recall-q>
<recall-q id="r3">

You find traces whose root is a tool. What happened?

<div slot="answer">

The context was lost, usually in a new thread or a queue. The tool saw no current run and started a trace of its own. Hand over the context or the parent.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="langsmith-trace-langgraph,langsmith-concepts,langsmith-run-format,langsmith-nest-traces"></res-list>
