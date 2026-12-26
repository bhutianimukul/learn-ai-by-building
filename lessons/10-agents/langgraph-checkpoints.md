---
id: 10-agents/langgraph-checkpoints
title: LangGraph 2: checkpoints and time travel
build: The refund agent with a checkpointer. You resume it after a crash, find the moment before a decision, run on from there, and branch off with one value changed. Then you stop the replays from paying again.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["agent-loop"]
widget: langgraph-checkpoints
sources:
  - LangChain, LangGraph Checkpointers | https://docs.langchain.com/oss/python/langgraph/checkpointers | opened 2026-12-26
  - LangChain, Use time-travel | https://docs.langchain.com/oss/python/langgraph/use-time-travel | opened 2026-12-26
  - LangChain, Fault tolerance | https://docs.langchain.com/oss/python/langgraph/fault-tolerance | opened 2026-12-26
  - LangChain, LangGraph Graph API overview | https://docs.langchain.com/oss/python/langgraph/graph-api | opened 2026-12-26
  - LangChain, Backward compatibility | https://docs.langchain.com/oss/python/langgraph/backward-compatibility | opened 2026-12-26
  - LangGraph 1.3.6, source of pregel/_loop.py | https://github.com/langchain-ai/langgraph/blob/1.3.6/libs/langgraph/langgraph/pregel/_loop.py | opened 2026-12-26
  - PyPI, langgraph-checkpoint-sqlite | https://pypi.org/project/langgraph-checkpoint-sqlite/ | 2026-12-10
---

[The checkpoints lesson](#/l/10-agents/checkpoints-and-resuming) saved an agent's run in one file, so that a new process could go on. LangGraph does this for any graph, and it keeps every save. So you can do more than go on. You can open the state before a bad decision, change one value and run a second ending. The docs call it [[time travel|time-travel]].

In this lesson you build the table behind it and use it three ways: resume, replay and fork. You also find out what does not travel back.

### What runs on this page

- **LangGraph itself does not run here**, for the reason given in [the lesson before](#/l/10-agents/langgraph-state-nodes-edges). Our stand-in `small_graph` runs, with LangGraph's names and rules for this part. The real code is under "In real models": checked against the docs, not run.
- **The model is a stand-in**: rules that we wrote. It asks for the order, then for a refund, then answers.
- **The table is real SQLite, and the shop is real code.** Refunds are counted.

## Predict

The agent has refunded 60 euros for a broken lamp, and the run is over. All its checkpoints are still there. To study the run, you go back to the checkpoint just before the refund and let the graph run on from it.

<predict-q id="p-replay" kind="number" answer="2" tolerance="0">

How many refunds of 60 euros has the shop paid now?

<div slot="reveal">

**2.** The state went back. The shop did not. LangGraph's docs warn about it: "Replay re-executes nodes—it doesn't just read from cache."

</div>
</predict-q>

## Play

Each row is a checkpoint of one run, the oldest on top. **next** is the node that was about to run. Three things to try:

1. Choose the row before the second `tools` and press **Run on from here**. What is new in the list, and what did the shop pay?
2. Choose the row before the second `model` and press **Change the rule to half, then run on**. Why does this branch pay 30?
3. Set the shop's key to **the order**. Your trips are done again with it. What has the shop paid now?

<time-lab id="tl"></time-lab>

The player shows your last action slowly.

<flow-player flow="time-travel" input-from="#tl" title="Back to a checkpoint, and on"></flow-player>

## The idea

<catch-up id="agent-loop">

In this lesson the loop is a graph with two nodes, `model` and `tools`. The run takes five super-steps, five rounds: model, tools, model, tools, model.

</catch-up>

A **[[checkpointer]]** is an object that saves the state after every super-step. You pass it to `compile`, and the nodes do not change. Each **checkpoint** is a new row: the values, the name of the next node, and the id of the checkpoint it came from. No row is ever overwritten.

Rows that belong together share a **[[thread|graph-thread]]**: a name that you choose, such as one per support ticket. The library uses it as the key under which it finds the saved state.

A run also saves two checkpoints before your first node: one when the input arrives, and one when it has been merged.

<predict-q id="p-count" kind="number" answer="7" tolerance="0">

How many checkpoints does the refund run leave, with its five super-steps?

<div slot="reveal">

**7**: 2 before the first node, and 1 after each of the 5 super-steps. The docs count the same way for a graph of two nodes: "exactly 4 checkpoints".

</div>
</predict-q>

What you pass to `invoke` decides what happens on a thread that already exists.

| You want to | Call | What runs |
|---|---|---|
| Start, or say something new | `invoke(input, thread)` | The input is merged into the saved state, then from START |
| **Resume** after an error | `invoke(None, thread)` | Goes on from the newest checkpoint |
| **Replay** | `invoke(None, old_checkpoint)` | Goes on from that checkpoint |
| **[[Fork|run-fork]]** | `update_state(old_checkpoint, values)`, then `invoke(None, ...)` | The same, with changed values |

<figure class="hand-note">
<svg viewBox="0 0 460 196" role="img" aria-label="Checkpoints as a line that branches. The first run goes from checkpoint 2 to 7. A fork leaves at checkpoint 4 and gets its own checkpoints 8 to 11. The old line stays. The shop's refunds add up below both.">
  <text x="8" y="44" font-size="18">2</text>
  <path class="ink" d="M24 38 L52 38 M43 31 L54 38 L43 45"/>
  <text x="62" y="44" font-size="18">3</text>
  <path class="ink" d="M78 38 L106 38 M97 31 L108 38 L97 45"/>
  <text x="116" y="44" font-size="18">4</text>
  <path class="ink" d="M132 38 L160 38 M151 31 L162 38 L151 45"/>
  <text x="170" y="44" font-size="18">5</text>
  <path class="ink" d="M186 38 L214 38 M205 31 L216 38 L205 45"/>
  <text x="224" y="44" font-size="18">6   pays 60</text>
  <path class="ink" d="M318 38 L346 38 M337 31 L348 38 L337 45"/>
  <text x="356" y="44" font-size="18">7</text>
  <path class="ink hl" d="M122 52 C124 90 136 98 160 98 M150 90 L162 98 L150 106"/>
  <text x="170" y="104" font-size="18">8 … 10   pays 30</text>
  <path class="ink" d="M302 98 L330 98 M321 91 L332 98 L321 105"/>
  <text x="340" y="104" font-size="18">11</text>
  <text x="8" y="150" font-size="18">the shop: 60 + 30</text>
  <text x="8" y="178" font-size="16" class="soft">two lines of state. one world.</text>
</svg>
</figure>

Git is close: checkpoints are commits, a fork is a branch, and nothing rewrites history. The comparison stops at the working directory. `git checkout` puts your files back. Going back to a checkpoint puts back only what is in the state. Refunds, emails and rows in other databases stay as they are.

<predict-q id="p-half" kind="choice">

The refund request, "refund 60", is written by the `model` node and carried out by `tools`. You want a branch in which the rule is "pay half". Where do you fork?

- At the checkpoint before `tools`, just before the money leaves
- <span data-correct>At the checkpoint before `model`, before the amount was decided</span>

<div slot="reveal">

**Before `model`.** Before `tools`, the state already holds the request for 60, and `tools` does what the request says. A change only affects nodes that run after it.

</div>
</predict-q>

## Code along

Four steps. Replace each `____` and press **Run**. The agent is the one from the lesson before: `build_agent(saver)` compiles it with a checkpointer.

### Step 1: find a checkpoint

Every checkpoint is a row. Without an id you want the newest row of the thread, with an id exactly that one. The ids sort by age.

<py-cell id="s1-get" title="Step 1 · the newest, or this one">
<script type="text/x-python" data-part="starter">
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE checkpoints (thread_id TEXT, checkpoint_id TEXT, next_node TEXT)")
db.executemany("INSERT INTO checkpoints VALUES (?, ?, ?)", [
    ("ticket-1", "cp-001", "model"), ("ticket-1", "cp-002", "tools"),
    ("ticket-2", "cp-003", "model"), ("ticket-1", "cp-004", "model"), ("ticket-2", "cp-005", "tools")])

def get(thread_id, checkpoint_id=None):
    if checkpoint_id:
        sql, values = "SELECT * FROM checkpoints WHERE ____", (thread_id, checkpoint_id)
    else:
        sql, values = "SELECT * FROM checkpoints WHERE thread_id = ? ORDER BY ____ LIMIT 1", (thread_id,)
    return db.execute(sql, values).fetchone()             # None when there is no such row

print(get("ticket-1"))
print(get("ticket-1", "cp-002"))
</script>
<script type="text/x-python" data-part="solution">
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE checkpoints (thread_id TEXT, checkpoint_id TEXT, next_node TEXT)")
db.executemany("INSERT INTO checkpoints VALUES (?, ?, ?)", [
    ("ticket-1", "cp-001", "model"), ("ticket-1", "cp-002", "tools"),
    ("ticket-2", "cp-003", "model"), ("ticket-1", "cp-004", "model"), ("ticket-2", "cp-005", "tools")])

def get(thread_id, checkpoint_id=None):
    if checkpoint_id:
        sql, values = "SELECT * FROM checkpoints WHERE thread_id = ? AND checkpoint_id = ?", (thread_id, checkpoint_id)
    else:
        sql, values = "SELECT * FROM checkpoints WHERE thread_id = ? ORDER BY checkpoint_id DESC LIMIT 1", (thread_id,)
    return db.execute(sql, values).fetchone()             # None when there is no such row

print(get("ticket-1"))
print(get("ticket-1", "cp-002"))
</script>
<script type="text/x-python" data-part="check">
assert get("ticket-1") != ("ticket-1", "cp-001", "model"), "That is the OLDEST checkpoint. SQL sorts upwards unless you add DESC."
assert get("ticket-1") == ("ticket-1", "cp-004", "model"), f"The newest checkpoint of ticket-1 is cp-004. You returned {get('ticket-1')}."
assert get("ticket-1", "cp-002") == ("ticket-1", "cp-002", "tools"), f"With an id, return that row. You returned {get('ticket-1', 'cp-002')}."
assert get("ticket-1", "cp-003") is None, "cp-003 belongs to ticket-2, and you returned it for ticket-1. Test the thread AND the id."
assert get("ticket-9") is None, "A thread without checkpoints should give None."
</script>
<div data-hint>The first gap needs two conditions, joined by <code>AND</code>, in the order of the values.</div>
<div data-hint><code>thread_id = ? AND checkpoint_id = ?</code> and <code>checkpoint_id DESC</code>.</div>
</py-cell>

`small_graph` has this in its class `SqliteSaver`, with the state as JSON in one more column.

### Step 2: resume after a crash

The shop is down when the refund is due, and the first process dies. The second one gets a new saver on the same file and a new graph. It has nothing else.

<py-cell id="s2-resume" title="Step 2 · a new process goes on" uses="small_graph,graph_shop">
<script type="text/x-python" data-part="starter">
import os, tempfile
PATH = os.path.join(tempfile.gettempdir(), "threads.sqlite")
if os.path.exists(PATH):
    os.remove(PATH)

def broken_tools(state):
    if state["messages"][-1]["request"]["name"] == "refund_order":
        raise ConnectionError("the shop does not answer")
    return tools(state)

reset()
config = {"configurable": {"thread_id": "ticket-881"}}

first = build_agent(SqliteSaver(PATH), tools=broken_tools)
try:
    first.invoke({"messages": [user(ASK)], "rule": "full"}, config)
except ConnectionError as error:
    print("process 1 dies:", error, "| refunds:", paid_out())

second = build_agent(____)                          # process 2: the shop is up again
print("next node:", second.get_state(config).next)
final = second.invoke(____, config)                 # go on. There is no new input
print(final["messages"][-1]["content"], "| model calls:", final["model_calls"], "| refunds:", paid_out())
</script>
<script type="text/x-python" data-part="solution">
import os, tempfile
PATH = os.path.join(tempfile.gettempdir(), "threads.sqlite")
if os.path.exists(PATH):
    os.remove(PATH)

def broken_tools(state):
    if state["messages"][-1]["request"]["name"] == "refund_order":
        raise ConnectionError("the shop does not answer")
    return tools(state)

reset()
config = {"configurable": {"thread_id": "ticket-881"}}

first = build_agent(SqliteSaver(PATH), tools=broken_tools)
try:
    first.invoke({"messages": [user(ASK)], "rule": "full"}, config)
except ConnectionError as error:
    print("process 1 dies:", error, "| refunds:", paid_out())

second = build_agent(SqliteSaver(PATH))             # process 2: the shop is up again
print("next node:", second.get_state(config).next)
final = second.invoke(None, config)                 # go on. There is no new input
print(final["messages"][-1]["content"], "| model calls:", final["model_calls"], "| refunds:", paid_out())
</script>
<script type="text/x-python" data-part="check">
_users = sum(m["role"] == "user" for m in final["messages"])
assert _users == 1, f"The customer's message is in the state {_users} times. A new input starts again from START. To go on, pass None."
assert (final["model_calls"], paid_out()) == (3, [60]), f"Expected 3 model calls in all and one refund. Got {final['model_calls']} and {paid_out()}."
assert len(list(second.get_state_history(config))) == 7, "Both processes together should leave 7 checkpoints."
</script>
<div data-hint>The second process opens the same file: <code>SqliteSaver(PATH)</code>. An <code>EmptyInputError</code> means it found no checkpoint: a different file, or a saver that lives in memory.</div>
<div data-hint>To resume, the input is <code>None</code>. If you send the message again, the model gets a list with an unanswered request in it and refuses: <code>400</code>.</div>
</py-cell>

Three model calls in all, and none was repeated. The crash fell inside `tools`, so `tools` ran again from its first line.

### Step 3: replay

Now the travelling. `get_state_history` gives the checkpoints, **newest first**. Find the one before the refund: `tools` is next, and the last message asks for `refund_order`.

<py-cell id="s3-replay" title="Step 3 · back to before the refund" uses="small_graph,graph_shop">
<script type="text/x-python" data-part="starter">
reset()
agent = build_agent(InMemorySaver())
config = {"configurable": {"thread_id": "ticket-881"}}
agent.invoke({"messages": [user(ASK)], "rule": "full"}, config)

def before_refund(history):
    for s in history:                                   # s.next, s.values and s.config are what you need
        if ____:
            return s

past = before_refund(agent.get_state_history(config))
print("next:", past.next, "| last message:", short(past.values["messages"][-1]))
agent.invoke(None, ____)                                # run on from there
print_history(agent, config)
print("refunds:", paid_out(), "| model calls:", len(CALLS))
</script>
<script type="text/x-python" data-part="solution">
reset()
agent = build_agent(InMemorySaver())
config = {"configurable": {"thread_id": "ticket-881"}}
agent.invoke({"messages": [user(ASK)], "rule": "full"}, config)

def before_refund(history):
    for s in history:                                   # s.next, s.values and s.config are what you need
        if s.next == ("tools",) and s.values["messages"][-1]["request"]["name"] == "refund_order":
            return s

past = before_refund(agent.get_state_history(config))
print("next:", past.next, "| last message:", short(past.values["messages"][-1]))
agent.invoke(None, past.config)                         # run on from there
print_history(agent, config)
print("refunds:", paid_out(), "| model calls:", len(CALLS))
</script>
<script type="text/x-python" data-part="check">
assert past is not None and past.next == ("tools",), f"The refund is made by tools, so tools must be next. Yours has next = {past.next if past else None}. next is a tuple: ('tools',)."
assert past.values["messages"][-1]["request"]["name"] == "refund_order", "This is the checkpoint before get_order. Look at the last message too."
assert before_refund(reversed(list(agent.get_state_history(config)))).values["messages"][-1]["request"]["name"] == "refund_order", "Your test only works because the newest one comes first. Test the name of the request as well: refund_order."
assert paid_out() == [60, 60], f"The replay should have run tools again, so the shop has paid twice. It paid {paid_out()}. Did you pass past.config? The plain config means the newest checkpoint, where nothing is left to do."
assert len(CALLS) == 4, f"The replay needs one more model call, 4 in all. You have {len(CALLS)}."
</script>
<div data-hint><code>s.next == ("tools",)</code>, and the last message's request has the name <code>refund_order</code>.</div>
<div data-hint>A snapshot carries its own address: <code>past.config</code>.</div>
</py-cell>

Read the table. The first 7 rows are untouched. `cp-008` came `from` `cp-005` with the source `fork`: a copy that starts the new branch. After it, `tools` ran again and paid again, then the model was called once more. You saved the first two model calls, and you paid 60 euros.

### Step 4: fork

A replay shows the same decision. A fork asks "what if". Change `rule` to `half` before the amount was decided, and let the graph run on.

<py-cell id="s4-fork" title="Step 4 · one value changed" uses="small_graph,graph_shop">
<script type="text/x-python" data-part="starter">
reset()
agent = build_agent(InMemorySaver())
config = {"configurable": {"thread_id": "ticket-881"}}
first = agent.invoke({"messages": [user(ASK)], "rule": "full"}, config)

past = next(s for s in agent.get_state_history(config)
            if s.next == ____ and len(s.values["messages"]) == 3)      # the order is known, the amount is not
branch = agent.update_state(____, {"rule": "half"})                    # returns the address of a NEW checkpoint
second = agent.invoke(None, ____)

print("first :", first["messages"][-1]["content"])
print("second:", second["messages"][-1]["content"])
print("refunds:", paid_out(), "| the old checkpoint still says:", agent.get_state(past.config).values["rule"])
</script>
<script type="text/x-python" data-part="solution">
reset()
agent = build_agent(InMemorySaver())
config = {"configurable": {"thread_id": "ticket-881"}}
first = agent.invoke({"messages": [user(ASK)], "rule": "full"}, config)

past = next(s for s in agent.get_state_history(config)
            if s.next == ("model",) and len(s.values["messages"]) == 3)      # the order is known, the amount is not
branch = agent.update_state(past.config, {"rule": "half"})                   # returns the address of a NEW checkpoint
second = agent.invoke(None, branch)

print("first :", first["messages"][-1]["content"])
print("second:", second["messages"][-1]["content"])
print("refunds:", paid_out(), "| the old checkpoint still says:", agent.get_state(past.config).values["rule"])
</script>
<script type="text/x-python" data-part="check">
assert past.next == ("model",), "The amount is decided by model, so fork where model is next."
assert second["rule"] == "half", "The second run still has the rule 'full'. Run on from the checkpoint that update_state returned: branch. past.config is the old, unchanged one."
assert paid_out() == [60, 30], f"Expected 60 from the first run and 30 from the branch. The shop paid {paid_out()}."
assert agent.get_state(past.config).values["rule"] == "full", "The old checkpoint must stay as it was."
assert len(second["messages"]) == 6, f"The branch should hold 6 messages: 3 from before and 3 new ones. Yours has {len(second['messages'])}. Update the old checkpoint, past.config, not the end of the thread."
</script>
<div data-hint><code>next</code> is a tuple, so compare with <code>("model",)</code>. <code>StopIteration</code> means no checkpoint matched.</div>
<div data-hint>First address: <code>past.config</code>. Second: <code>branch</code>.</div>
</py-cell>

Same customer, same order, one value changed: 30 euros and not 60. The order was not looked up again. You have an experiment with one variable, which a second full run with a real model would not give you: its first steps could already differ.

## Break it

<break-it id="b1">

**Experiment 1: a key from the request.** To stop double payments, the shop now remembers an [[idempotency key|idempotency-key]]: a name for one intended action, so that a repeat is answered from memory. The key is the id of the model's request, which is in the state. Replay from before `tools`, and the shop pays once. Now replay from before `model`.

<predict-q id="b1-p" kind="number" answer="2" tolerance="0">

How many refunds has the shop paid after the replay from before `model`?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · replay from two places" uses="small_graph,graph_shop">
<script type="text/x-python" data-part="starter">
def careful_tools(state):
    request = state["messages"][-1]["request"]
    return {"messages": [run_tool_once(request, key=request["id"])]}

for node, count in [("tools", 4), ("model", 3)]:
    reset()
    agent = build_agent(InMemorySaver(), tools=careful_tools)
    config = {"configurable": {"thread_id": "ticket-881"}}
    agent.invoke({"messages": [user(ASK)], "rule": "full"}, config)
    past = next(s for s in agent.get_state_history(config) if s.next == (node,) and len(s.values["messages"]) == count)
    agent.invoke(None, past.config)
    print(f"replayed from before {node}: refunds {paid_out()}, keys the shop knows: {list(KEYS)}")
</script>
</py-cell>

<div slot="why">

**Two.** Before `tools`, the request is in the checkpoint, so the replay sends the same id. Before `model`, there is no request yet. The model is asked again, its new request has a new id, and the shop sees a new action.

The key has to come from something that both branches share. Go deeper builds one.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: one thread for two people.** A developer sets `thread_id` to `"support"` for everyone. One customer asks for a refund. Then a different customer writes, with no order in their message.

<predict-q id="b2-p" kind="choice">

What does the second customer's run start with?

- An empty state, because a new input begins at START
- <span data-correct>The first customer's messages, with the new one added</span>
- An error, because the first run is finished

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the wrong name for a thread" uses="small_graph,graph_shop">
<script type="text/x-python" data-part="starter">
reset()
agent = build_agent(InMemorySaver())
agent.invoke({"messages": [user(ASK)]}, {"configurable": {"thread_id": "support"}})

for thread in ("support", "ticket-882"):
    out = agent.invoke({"messages": [user("Hello! What do you know about me?")]}, {"configurable": {"thread_id": thread}})
    print(f"{thread}: {len(out['messages'])} messages. Answer: {out['messages'][-1]['content']}")
</script>
</py-cell>

<div slot="why">

**The first customer's messages.** START is where the graph begins, not an empty state. The docs: "New input does not clear the thread." The second customer read what the first one wrote.

<figure class="hand-note">
<svg viewBox="0 0 460 142" role="img" aria-label="One thread named support holds the messages of two customers, crossed out. Two threads, ticket-881 and ticket-882, hold one customer each.">
  <text x="8" y="30" font-size="18">"support":  customer 1 + customer 2</text>
  <path class="ink no" d="M6 27 L286 22"/>
  <text x="8" y="74" font-size="18">"ticket-881":  customer 1</text>
  <text x="8" y="104" font-size="18">"ticket-882":  customer 2</text>
  <path class="ink hl" d="M8 112 Q100 118 206 111"/>
  <text x="8" y="134" font-size="16" class="soft">same name = same memory</text>
</svg>
</figure>

A thread's name is a key to someone's data. Make it on your server from things you have checked, such as the signed-in user and the ticket. Never take it from the browser unchecked, or anyone who guesses a name can read and continue that conversation.

</div>
</break-it>

## In real models

What should last: a saved step can be resumed, replayed and forked. Going back restores state and nothing else. Nodes after the checkpoint really run again.

<right-now checked="2026-12-26">

**The same in LangGraph.** `langgraph` 1.3.6 (22 December 2026) with `langgraph-checkpoint-sqlite` 3.2.0 (10 December 2026). Checked against the docs. **We have not run it.** <claim-tag kind="documented"></claim-tag>

```python
# pip install -U langgraph langgraph-checkpoint-sqlite
from langgraph.checkpoint.sqlite import SqliteSaver

with SqliteSaver.from_conn_string("threads.sqlite") as saver:
    agent = g.compile(checkpointer=saver)                 # g: the graph of the lesson before
    # For the fork, add rule: str to its State, and let model read it
    config = {"configurable": {"thread_id": "ticket-881"}}
    agent.invoke({"messages": [{"role": "user", "content": "..."}]}, config)

    agent.invoke(None, config)                            # resume after an error

    history = agent.get_state_history(config)             # newest first
    past = next(s for s in history if s.next == ("model",) and len(s.values["messages"]) == 3)
    agent.invoke(None, past.config)                       # replay
    branch = agent.update_state(past.config, {"rule": "half"})
    agent.invoke(None, branch)                            # fork
```

| Saver | The docs say |
|---|---|
| `InMemorySaver` | "for experimentation". It is gone with the process |
| `SqliteSaver` | "Ideal for experimentation and local workflows" |
| `PostgresSaver`, `MongoDBSaver` | "Ideal for using in production" |

- **When it saves.** The setting `durability` is `"sync"`, `"async"` or `"exit"`. With `"exit"` only the end is saved, so there is nothing to resume from after a crash and no steps to travel to. [The checkpoints lesson](#/l/10-agents/checkpoints-and-resuming) compares the three.
- **Size.** Each checkpoint holds the full value of every key. `DeltaChannel` stores only the changes, and it is in beta.

Sources: [Checkpointers](https://docs.langchain.com/oss/python/langgraph/checkpointers) · [Time travel](https://docs.langchain.com/oss/python/langgraph/use-time-travel) · [Release](https://pypi.org/project/langgraph-checkpoint-sqlite/)

</right-now>

**What to do with this as an engineer**

1. Before you replay a production thread, point its tools at a test system. Otherwise you repeat every effect after the checkpoint.
2. Give each write a key made from the business action, not from the run.
3. Make thread names on the server, one per conversation and per customer.
4. Decide how long checkpoints are kept. They hold everything your customers wrote.
5. Use forks to test a changed prompt or rule on the exact state where a run went wrong. Then keep that state as an [eval case](#/l/11-evals/agent-evals-path-and-tools).

## Go deeper

### A key that every branch shares

The shop should pay once per order, whatever the graph does. Write the key.

<py-cell id="d1-key" title="Exercise · one refund per order" uses="small_graph,graph_shop">
<script type="text/x-python" data-part="starter">
def key_for(request):
    return ____

def careful_tools(state):
    request = state["messages"][-1]["request"]
    return {"messages": [run_tool_once(request, key=key_for(request))]}

def travel(node, count, change=None, ask=ASK):
    """One run, then one trip back. Returns the final message of the trip."""
    agent = build_agent(InMemorySaver(), tools=careful_tools)
    config = {"configurable": {"thread_id": "ticket"}}
    agent.invoke({"messages": [user(ask)], "rule": "full"}, config)
    past = next(s for s in agent.get_state_history(config) if s.next == (node,) and len(s.values["messages"]) == count)
    start = agent.update_state(past.config, change) if change else past.config
    return agent.invoke(None, start)["messages"][-1]["content"]

reset()
print("replay before tools:", travel("tools", 4), paid_out())
reset()
print("replay before model:", travel("model", 3), paid_out())
reset()
print("fork, rule = half:  ", travel("model", 3, {"rule": "half"}), paid_out())
</script>
<script type="text/x-python" data-part="solution">
def key_for(request):
    return f"refund:{request['args']['order_id']}"

def careful_tools(state):
    request = state["messages"][-1]["request"]
    return {"messages": [run_tool_once(request, key=key_for(request))]}

def travel(node, count, change=None, ask=ASK):
    """One run, then one trip back. Returns the final message of the trip."""
    agent = build_agent(InMemorySaver(), tools=careful_tools)
    config = {"configurable": {"thread_id": "ticket"}}
    agent.invoke({"messages": [user(ask)], "rule": "full"}, config)
    past = next(s for s in agent.get_state_history(config) if s.next == (node,) and len(s.values["messages"]) == count)
    start = agent.update_state(past.config, change) if change else past.config
    return agent.invoke(None, start)["messages"][-1]["content"]

reset()
print("replay before tools:", travel("tools", 4), paid_out())
reset()
print("replay before model:", travel("model", 3), paid_out())
reset()
print("fork, rule = half:  ", travel("model", 3, {"rule": "half"}), paid_out())
</script>
<script type="text/x-python" data-part="check">
reset(); travel("model", 3)
assert paid_out() == [60], f"The replay from before model paid again: {paid_out()}. The new request has a new id. Leave the id out of the key and use the order."
reset(); travel("model", 3, {"rule": "half"})
assert paid_out() == [60], f"The fork paid a second time: {paid_out()}. Its amount is 30, so a key that contains the amount is a new key. One refund per order means: the order alone."
reset(); travel("tools", 4); travel("tools", 4, ask="Please refund the desk lamp, order A-1043.")
assert paid_out() == [60, 35], f"Two different orders should both be paid: [60, 35]. You got {paid_out()}. A key that is always the same blocks the second customer."
</script>
<div data-hint>What makes two refunds the same action? Not the request's id, and not the amount.</div>
<div data-hint><code>f"refund:{request['args']['order_id']}"</code></div>
</py-cell>

<figure class="hand-note">
<svg viewBox="0 0 460 186" role="img" aria-label="Three keys and what they do. A key from the request id protects a replay from before tools, and fails when model is asked again. A key from the order and the amount fails when the fork changes the amount. A key from the order alone protects all three.">
  <text x="8" y="30" font-size="17" class="soft">what goes into the key?</text>
  <text x="8" y="66" font-size="18">request id</text>
  <path class="ink no" d="M6 62 L92 58"/>
  <text x="170" y="66" font-size="16">new when model is asked again</text>
  <text x="8" y="102" font-size="18">order + amount</text>
  <path class="ink no" d="M6 98 L132 94"/>
  <text x="170" y="102" font-size="16">new when the fork says 30</text>
  <text x="8" y="138" font-size="18">order</text>
  <path class="ink hl" d="M6 146 Q30 150 56 145"/>
  <text x="170" y="138" font-size="16">the same on every branch</text>
  <text x="8" y="174" font-size="16" class="soft">name the deed, not the run</text>
</svg>
</figure>

Look at the last line. The fork asked for 30, the shop knew the key, and it answered with its stored result: 60 euros. That is the truth about the world, and the branch reports it. LangGraph's docs build the same kind of key, `f"charge:{state['order_id']}"`, and give the condition: it must be "reproducible from durable state". A shop that allows two partial refunds needs a finer key, such as one per return.

### An update goes through the reducer

`update_state` acts as if a node had returned the values. So a key with a reducer is not replaced. If you "correct" a message on a list that uses `operator.add`, you get the wrong message and the right one.

LangGraph's `add_messages` solves this with ids: a message with a known id replaces the old one. Write that reducer.

<py-cell id="d2-ids" title="Exercise · correct a message in the past" uses="small_graph,graph_shop">
<script type="text/x-python" data-part="starter">
def add_by_id(old, new):
    out = list(old)
    for message in new:
        places = [i for i, m in enumerate(out) if message.get("id") and m.get("id") == message["id"]]
        if places:
            ____                          # the id is known: put the new one in the old one's place
        else:
            out.append(message)
    return out

class ById(TypedDict):
    messages: Annotated[list, add_by_id]
    model_calls: Annotated[int, operator.add]
    rule: str

def fix_the_order(schema):
    reset()
    agent, config = build_agent(InMemorySaver(), schema=schema), {"configurable": {"thread_id": "t"}}
    agent.invoke({"messages": [{**user("Refund A-1042, please."), "id": "m1"}], "rule": "full"}, config)
    past = next(s for s in agent.get_state_history(config) if len(s.values["messages"]) == 1)
    branch = agent.update_state(past.config, {"messages": [{**user("Refund A-1043, please."), "id": "m1"}]})
    return [m["content"] for m in agent.get_state(branch).values["messages"]]

print("operator.add:", fix_the_order(State))
print("add_by_id:   ", fix_the_order(ById))
</script>
<script type="text/x-python" data-part="solution">
def add_by_id(old, new):
    out = list(old)
    for message in new:
        places = [i for i, m in enumerate(out) if message.get("id") and m.get("id") == message["id"]]
        if places:
            out[places[0]] = message
        else:
            out.append(message)
    return out

class ById(TypedDict):
    messages: Annotated[list, add_by_id]
    model_calls: Annotated[int, operator.add]
    rule: str

def fix_the_order(schema):
    reset()
    agent, config = build_agent(InMemorySaver(), schema=schema), {"configurable": {"thread_id": "t"}}
    agent.invoke({"messages": [{**user("Refund A-1042, please."), "id": "m1"}], "rule": "full"}, config)
    past = next(s for s in agent.get_state_history(config) if len(s.values["messages"]) == 1)
    branch = agent.update_state(past.config, {"messages": [{**user("Refund A-1043, please."), "id": "m1"}]})
    return [m["content"] for m in agent.get_state(branch).values["messages"]]

print("operator.add:", fix_the_order(State))
print("add_by_id:   ", fix_the_order(ById))
</script>
<script type="text/x-python" data-part="check">
_old = [{"id": "a", "content": "1"}, {"id": "b", "content": "2"}, {"content": "3"}]
_got = add_by_id(_old, [{"id": "a", "content": "one"}, {"content": "4"}])
assert [m["content"] for m in _got] == ["one", "2", "3", "4"], f"The message with id a should be replaced where it stands, and the one without an id appended. You got {[m['content'] for m in _got]}. Assign to its place: out[places[0]] = message."
assert _old[0]["content"] == "1", "The old list was changed. Assign into out, which is a copy."
assert fix_the_order(ById) == ["Refund A-1043, please."], "The corrected message should stand alone."
</script>
<div data-hint><code>places[0]</code> is the position of the old message in <code>out</code>.</div>
<div data-hint><code>out[places[0]] = message</code></div>
</py-cell>

### Which branch does the thread go on with?

A thread has one newest checkpoint, and after a fork it is the end of the branch. A later `invoke` with only the `thread_id` goes on from there. So do not experiment on a live customer's thread: their next message would continue your experiment. Try it on a copy of the state under a thread name of its own. This page does not show how to make that copy.

### When half a super-step fails

Two nodes run side by side. One finishes, the other fails. None of their updates reaches the state. But LangGraph has stored what the finished node returned, as [[pending writes|pending-writes]], and on resume "you don't re-run the successful nodes". This holds for a resume. A replay runs every node of that super-step again.

Nothing is saved in the middle of a node. A node that sends an email and then fails sends it again on resume. Put each effect in a node of its own, or give it a key.

### Changing the code under a saved run

A resume uses the saved state with the graph you deploy today. The docs say edges can change freely, and new nodes and keys are safe. Two changes that break old threads: renaming or removing a node that a paused thread is about to enter, and making a key required that old checkpoints lack. Renaming or removing a key is risky too. Treat node names and keys like the columns of a table: add the new one, move over, then remove the old one.

### How much is stored

The refund run ends with 6 messages. Its 7 checkpoints hold 0, 1, 2, 3, 4, 5 and 6 of them: 21 stored messages. With one more message per checkpoint, *n* messages cost n(n+1)/2 copies. A conversation of 200 messages stores 20,100. So keep large things, such as files and long tool results, outside the state and store a reference, and delete old threads.

### Common bugs, and how to find them

| Symptom | Usual cause | Check |
|---|---|---|
| A resume starts from the beginning | The input was sent again in place of `None` | Count the user messages in the state |
| "No input" error on resume | A memory saver, another file, or another `thread_id` | `get_state(config).next` before you resume |
| A replay does nothing | The address was the thread's, so the newest checkpoint, which is finished | Print `past.config`: it needs a `checkpoint_id` |
| A fork shows no change | The value was changed after the node that reads it | Fork where that node is `next` |
| A customer sees another customer's data | A shared `thread_id` | List the users per thread |
| A test run sent real emails | A replay with production tools | Test tools in every environment that can replay |

### Harder exercises

1. In Step 4, fork at the checkpoint before `tools` and set `rule` to `half`. What does the shop pay, and why?
2. Write `compare(agent, a, b)`: it takes two final checkpoints, follows `parent_config` back to where they meet, and prints the first message in which the branches differ.
3. Write `prune(db, thread_id, keep)`, which keeps the newest checkpoints of a thread. What can you no longer do afterwards?

### Interview questions

**What is the difference between resume, replay and fork?** Resume goes on from the newest checkpoint after an error. Replay goes on from an older one. Fork does so with changed state. All three run the following nodes for real.

**You replay a failed production run to debug it. What can go wrong?** Every effect after the checkpoint happens again: payments, emails, writes. The model may also decide differently. Use test tools, and keys that name the business action.

**Why save after every step and not only at the end?** To resume after a crash without paying for finished steps, and to have a point to go back to between any two steps. The cost is storage and a write per step.

**Does a checkpointer give you exactly-once effects?** No. A node may run again after a crash, so it is at least once. The side that acts has to recognise a repeat by its key.

[The next lesson](#/l/10-agents/langgraph-human-approval) uses the same table to wait for a person.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A graph takes five super-steps. How many checkpoints does it leave, and why?

<div slot="answer">

Seven. One when the input arrives, one when it has been merged, and one after each super-step.

</div>
</recall-q>
<recall-q id="r2">

You go back to the checkpoint before a payment and run on. What is restored, what is not, and what happens?

<div slot="answer">

The state is restored. The world outside is not. The payment node runs again, and without a key that both branches share the money is paid twice.

</div>
</recall-q>
<recall-q id="r3">

How do you resume after an error, and what goes wrong if you send the same input again?

<div slot="answer">

`invoke(None, config)` with the same `thread_id`. A new input is merged into the saved state and starts from START, so the message is there twice, and a request without a result may sit in between.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="langgraph-checkpointers,langgraph-time-travel,langgraph-fault-tolerance"></res-list>
