---
id: 10-agents/langgraph-human-approval
title: LangGraph 3: human approval
build: The refund agent stops before it pays, saves its question, and ends. A new process goes on with your answer: yes, no, or another amount.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["agent-loop"]
widget: langgraph-human-approval
sources:
  - LangChain, LangGraph Interrupts | https://docs.langchain.com/oss/python/langgraph/interrupts | opened 2026-12-26
  - LangChain, Human-in-the-loop middleware | https://docs.langchain.com/oss/python/langchain/human-in-the-loop | opened 2026-12-26
  - LangChain, Use time-travel | https://docs.langchain.com/oss/python/langgraph/use-time-travel | opened 2026-12-26
  - LangGraph 1.3.6, source of types.py | https://github.com/langchain-ai/langgraph/blob/1.3.6/libs/langgraph/langgraph/types.py | opened 2026-12-26
  - LangGraph 1.3.6, source of pregel/_loop.py | https://github.com/langchain-ai/langgraph/blob/1.3.6/libs/langgraph/langgraph/pregel/_loop.py | opened 2026-12-26
---

[The human approval lesson](#/l/10-agents/human-approval) built the gate by hand: which requests wait, what the card shows, how the answer is tied to the action. This lesson does not repeat that. It shows how a graph waits, with the checkpoints of [the lesson before](#/l/10-agents/langgraph-checkpoints), and the one surprise that comes with it: after the answer, the node runs again from its first line.

### What runs on this page

- **LangGraph itself does not run here.** Our stand-in does: `small_graph` from the last two lessons, plus `graph_pause`, which adds the pause with LangGraph's names and rules. The real code is under "In real models": checked against the docs, not run.
- **The model is a stand-in**: rules that we wrote.
- **You are the person who approves**, in Play. In the cells the answers are written in the code.

## Predict

This node sends a mail to the team, asks for approval, then pays. `interrupt` stops the graph until somebody answers.

```python
def tools(state):
    send_mail("Please approve a refund")
    answer = interrupt({"refund": 60})
    if answer == "yes":
        pay(60)
```

<predict-q id="p-mails" kind="number" answer="2" tolerance="0">

The graph runs, stops, and gets one answer: yes. How many mails did the team receive?

<div slot="reveal">

**2.** The answer comes later, perhaps to another process. Python cannot jump back into the middle of a function that has ended. So the node starts again at its first line, and this time `interrupt` returns the answer.

</div>
</predict-q>

## Play

The agent wants to refund 60 euros and waits for you. Three things to try:

1. Press **Start it again without an answer**. What is saved, and what grows?
2. Press **Reject**. What does the customer read at the end?
3. Put the mail **in a node of its own**. Your clicks are done again. How many mails now?

<pause-lab id="pl"></pause-lab>

The player shows your last answer line by line.

<flow-player flow="pause-and-again" input-from="#pl" title="One node, started twice"></flow-player>

## The idea

<catch-up id="agent-loop">

In this lesson the loop is a graph with two nodes. `model` writes a request, `tools` runs it. The question goes into `tools`, just before the refund.

</catch-up>

An **[[interrupt|graph-interrupt]]** is a pause that a node asks for. `interrupt(value)` does one of two things:

- **No answer yet:** it raises an exception. The node stops, the graph saves `value` beside the checkpoint, and `invoke` returns. The caller finds the question under `"__interrupt__"`.
- **There is an answer:** it returns it, like any function.

You answer with `invoke(Command(resume=answer), thread)`. The thread's name is how the graph finds the question again. The process that asked can be gone for a week.

<figure class="hand-note">
<svg viewBox="0 0 460 210" role="img" aria-label="The same node twice. The first start runs from line one to the interrupt and stops there. The second start runs from line one again, passes the interrupt with the answer, and reaches the end.">
  <text x="8" y="30" font-size="17" class="soft">start 1</text>
  <text x="8" y="62" font-size="18">line 1</text>
  <path class="ink" d="M62 56 L150 56 M141 49 L152 56 L141 63"/>
  <text x="160" y="62" font-size="18">interrupt</text>
  <path class="ink no" d="M246 44 L246 70"/>
  <text x="262" y="62" font-size="17" class="soft">stop. save the question</text>
  <text x="8" y="112" font-size="17" class="soft">start 2, with the answer</text>
  <text x="8" y="144" font-size="18">line 1</text>
  <path class="ink hl" d="M8 152 Q30 156 54 151"/>
  <path class="ink" d="M62 138 L150 138 M141 131 L152 138 L141 145"/>
  <text x="160" y="144" font-size="18">interrupt</text>
  <path class="ink" d="M246 138 L300 138 M291 131 L302 138 L291 145"/>
  <text x="310" y="144" font-size="18">pay</text>
  <text x="8" y="196" font-size="17">all above the question runs twice</text>
</svg>
</figure>

You know this from a web form. The server shows the form and forgets you. When you submit, the handler runs from its top, now with your input. The comparison stops at the state: the graph keeps it for you, and it stays at the last checkpoint while the question waits.

<predict-q id="p-where" kind="choice">

Where does the payment belong?

- Before `interrupt`, so that it is ready when the answer comes
- <span data-correct>After `interrupt`, in the same node or a later one</span>
- It does not matter, because the graph is paused

<div slot="reveal">

**After.** What stands before the question runs without permission, and it runs again with the answer.

</div>
</predict-q>

A no is an answer too. The request in the list needs a result, or the next call to the model is refused. So the node returns a message that says what did not happen, and why.

## Code along

Four steps. Replace each `____` and press **Run**.

### Step 1: the trick

First without any graph. `run_node` starts a node with the answers that are known so far. Write `interrupt`: the first question gets the first answer, the second question the second one. Without an answer it stops the node.

<py-cell id="s1-trick" title="Step 1 · stop, or answer">
<script type="text/x-python" data-part="starter">
class Pause(Exception):
    pass

def run_node(node, answers):
    asked = 0
    def interrupt(question):
        nonlocal asked
        asked += 1
        if asked <= len(answers):
            return ____                       # the answer to this question
        ____                                  # stop the node, and carry the question out
    try:
        return "done", node(interrupt)
    except Pause as pause:
        return "waiting", pause.args[0]

def tools(interrupt):
    print("   first line of the node")
    lead = interrupt("team lead: refund 60?")
    finance = interrupt("finance: refund 60?")
    return f"lead said {lead}, finance said {finance}"

for answers in ([], ["yes"], ["yes", "no"]):
    print(answers)
    print("  ", run_node(tools, answers))
</script>
<script type="text/x-python" data-part="solution">
class Pause(Exception):
    pass

def run_node(node, answers):
    asked = 0
    def interrupt(question):
        nonlocal asked
        asked += 1
        if asked <= len(answers):
            return answers[asked - 1]         # the answer to this question
        raise Pause(question)                 # stop the node, and carry the question out
    try:
        return "done", node(interrupt)
    except Pause as pause:
        return "waiting", pause.args[0]

def tools(interrupt):
    print("   first line of the node")
    lead = interrupt("team lead: refund 60?")
    finance = interrupt("finance: refund 60?")
    return f"lead said {lead}, finance said {finance}"

for answers in ([], ["yes"], ["yes", "no"]):
    print(answers)
    print("  ", run_node(tools, answers))
</script>
<script type="text/x-python" data-part="check">
_two = lambda ask: (ask("a?"), ask("b?"))
_r = run_node(_two, [])
assert _r == ("waiting", "a?"), f"With no answers the node should stop at its first question: ('waiting', 'a?'). You got {_r}. Raise the exception with the question in it: raise Pause(question)."
_r = run_node(_two, ["x"])
assert _r == ("waiting", "b?"), f"One answer is known, so the node should pass the first question and stop at the second. You got {_r}."
_r = run_node(_two, ["x", "y"])
assert _r == ("done", ("x", "y")), f"Each question should get its own answer: x, then y. You got {_r}. asked counts from 1 and lists from 0."
</script>
<div data-hint>The count is 1 at the first question. Its answer is <code>answers[0]</code>.</div>
<div data-hint><code>answers[asked - 1]</code> and <code>raise Pause(question)</code>.</div>
</py-cell>

Two questions, and the first line ran three times. Note how an answer finds its question: by position, nothing else.

### Step 2: ask before the refund

Now in the graph. `card(request)` gives the exact action. `said_no(request, reason)` makes a tool result that says that nothing ran.

<py-cell id="s2-ask" title="Step 2 · yes and no" uses="small_graph,graph_shop,graph_pause">
<script type="text/x-python" data-part="starter">
def careful_tools(state):
    request = state["messages"][-1]["request"]
    if request["name"] == "refund_order":                 # reading an order needs no permission
        answer = ____                                     # ask, and show the exact action
        if answer["decision"] != "approve":
            return {"messages": [____]}                   # nothing ran, and why
    return {"messages": [run_tool(request)]}

config = {"configurable": {"thread_id": "ticket-881"}}
for answer in ({"decision": "approve"}, {"decision": "reject", "reason": "still under warranty, offer a new lamp"}):
    reset()
    agent = pausing_agent(InMemorySaver(), tools=careful_tools)
    out = agent.invoke({"messages": [user(ASK)], "rule": "full"}, config)
    print("question:", out["__interrupt__"][0].value, "| paid so far:", paid_out())
    out = agent.invoke(Command(resume=answer), config)
    print("  answer:", out["messages"][-1]["content"], "| paid:", paid_out())
</script>
<script type="text/x-python" data-part="solution">
def careful_tools(state):
    request = state["messages"][-1]["request"]
    if request["name"] == "refund_order":                 # reading an order needs no permission
        answer = interrupt(card(request))                 # ask, and show the exact action
        if answer["decision"] != "approve":
            return {"messages": [said_no(request, answer["reason"])]}      # nothing ran, and why
    return {"messages": [run_tool(request)]}

config = {"configurable": {"thread_id": "ticket-881"}}
for answer in ({"decision": "approve"}, {"decision": "reject", "reason": "still under warranty, offer a new lamp"}):
    reset()
    agent = pausing_agent(InMemorySaver(), tools=careful_tools)
    out = agent.invoke({"messages": [user(ASK)], "rule": "full"}, config)
    print("question:", out["__interrupt__"][0].value, "| paid so far:", paid_out())
    out = agent.invoke(Command(resume=answer), config)
    print("  answer:", out["messages"][-1]["content"], "| paid:", paid_out())
</script>
<script type="text/x-python" data-part="check">
def _run(answer):
    reset()
    a, c = pausing_agent(InMemorySaver(), tools=careful_tools), {"configurable": {"thread_id": "check"}}
    first = a.invoke({"messages": [user(ASK)], "rule": "full"}, c)
    assert "__interrupt__" in first, f"The graph did not stop. It has already paid {paid_out()}. Call interrupt(...) before the refund."
    seen = first["__interrupt__"][0].value
    assert isinstance(seen, dict) and seen.get("amount") == 60, f"The person should see the exact action with its amount. You show {seen!r}. Use card(request)."
    return a.invoke(Command(resume=answer), c)["messages"]
assert _run({"decision": "approve"}) and paid_out() == [60], f"After a yes the shop should have paid 60 once. It paid {paid_out()}."
_m = _run({"decision": "reject", "reason": "WARRANTY"})
assert paid_out() == [], f"After a no nothing may be paid. The shop paid {paid_out()}."
assert "WARRANTY" in _m[-2]["content"], f"The model should read the person's reason. It got: {_m[-2]['content']!r}. Pass answer['reason']."
</script>
<div data-hint>The question is a function call that returns the answer: <code>interrupt(...)</code>, with the card inside. <code>KeyError: '__interrupt__'</code> means that the graph did not stop.</div>
<div data-hint><code>interrupt(card(request))</code> and <code>said_no(request, answer["reason"])</code>.</div>
</py-cell>

Nothing was paid while the question waited. At the pause four nodes have started: `model` (asks for the order), `tools` (reads it), `model` (asks for the refund) and `tools` (stops at the question). The first three finished, one super-step each, so the thread has 5 checkpoints. The fourth added none.

### Step 3: the answer comes to another process

The first process ends. The second one gets a new saver on the same file and a new graph.

<py-cell id="s3-resume" title="Step 3 · answer after a restart" uses="small_graph,graph_shop,graph_pause">
<script type="text/x-python" data-part="starter">
import os, tempfile
PATH = os.path.join(tempfile.gettempdir(), "waiting.sqlite")
if os.path.exists(PATH):
    os.remove(PATH)
reset()
config = {"configurable": {"thread_id": "ticket-881"}}

first = pausing_agent(SqliteSaver(PATH))                  # tools now asks, as in step 2
first.invoke({"messages": [user(ASK)], "rule": "full"}, config)
print("process 1 started:", first.starts)
del first                                                 # it is gone

second = pausing_agent(SqliteSaver(PATH))
waiting = second.get_state(____).interrupts               # what is it waiting for?
print("waiting:", [q.value for q in waiting])
final = second.invoke(____, config)                       # the person says: approve
print("process 2 started:", second.starts)
print(final["messages"][-1]["content"], "| model calls:", final["model_calls"], "| paid:", paid_out())
</script>
<script type="text/x-python" data-part="solution">
import os, tempfile
PATH = os.path.join(tempfile.gettempdir(), "waiting.sqlite")
if os.path.exists(PATH):
    os.remove(PATH)
reset()
config = {"configurable": {"thread_id": "ticket-881"}}

first = pausing_agent(SqliteSaver(PATH))                  # tools now asks, as in step 2
first.invoke({"messages": [user(ASK)], "rule": "full"}, config)
print("process 1 started:", first.starts)
del first                                                 # it is gone

second = pausing_agent(SqliteSaver(PATH))
waiting = second.get_state(config).interrupts             # what is it waiting for?
print("waiting:", [q.value for q in waiting])
final = second.invoke(Command(resume={"decision": "approve"}), config)      # the person says: approve
print("process 2 started:", second.starts)
print(final["messages"][-1]["content"], "| model calls:", final["model_calls"], "| paid:", paid_out())
</script>
<script type="text/x-python" data-part="check">
assert len(waiting) == 1 and waiting[0].value["amount"] == 60, f"One question should be waiting, about 60 euros. You found {waiting}. Read the state of the thread: get_state(config)."
assert "__interrupt__" not in final, "The graph asked again. None means: go on, I have no answer. An answer is a Command(resume=...)."
assert paid_out() == [60], f"Expected one refund of 60. The shop paid {paid_out()}. The answer is a dictionary with the key 'decision'."
assert final["model_calls"] == 3 and second.starts == ["tools", "model"], "The second process should start only tools and model."
</script>
<div data-hint>The thread's name is in <code>config</code>, for reading and for answering.</div>
<div data-hint><code>Command(resume={"decision": "approve"})</code></div>
</py-cell>

The model was called 3 times in all, as without a pause. Only `tools` was started twice for one super-step. `invoke(None, config)`, which resumed after a crash, does not help here: it starts the node, finds no answer and asks again, with no new checkpoint. After the yes the thread has 7: one more for `tools` and one for `model`.

### Step 4: yes, but another amount

Often the person wants to change the action. The answer then carries the new amount. The model still has "refund 60" in its list, so the result has to say what was changed. And an answer that the code does not know must never count as a yes.

<py-cell id="s4-edit" title="Step 4 · change the request" uses="small_graph,graph_shop,graph_pause">
<script type="text/x-python" data-part="starter">
def editable_tools(state):
    request, note = state["messages"][-1]["request"], ""
    if request["name"] == "refund_order":
        answer = interrupt(card(request))
        if ____:                                              # everything that is not a clear yes
            return {"messages": [said_no(request, answer.get("reason", "none given"))]}
        if answer["decision"] == "edit":
            note = f"A person changed the amount from {request['args']['amount']} to {answer['amount']}: "
            request = {**request, "args": {**request["args"], "amount": ____}}
    result = run_tool(request)
    return {"messages": [{**result, "content": note + result["content"]}]}

def ask_and_answer(answer):
    reset()
    agent, config = pausing_agent(InMemorySaver(), tools=editable_tools), {"configurable": {"thread_id": "t"}}
    agent.invoke({"messages": [user(ASK)], "rule": "full"}, config)
    return agent.invoke(Command(resume=answer), config)["messages"][-1]["content"]

for answer in ({"decision": "approve"}, {"decision": "edit", "amount": 30}, {"decision": "edit", "amount": 600}, {"decision": "aprove"}):
    print(answer, "->", ask_and_answer(answer), paid_out())
</script>
<script type="text/x-python" data-part="solution">
def editable_tools(state):
    request, note = state["messages"][-1]["request"], ""
    if request["name"] == "refund_order":
        answer = interrupt(card(request))
        if answer["decision"] not in ("approve", "edit"):     # everything that is not a clear yes
            return {"messages": [said_no(request, answer.get("reason", "none given"))]}
        if answer["decision"] == "edit":
            note = f"A person changed the amount from {request['args']['amount']} to {answer['amount']}: "
            request = {**request, "args": {**request["args"], "amount": answer["amount"]}}
    result = run_tool(request)
    return {"messages": [{**result, "content": note + result["content"]}]}

def ask_and_answer(answer):
    reset()
    agent, config = pausing_agent(InMemorySaver(), tools=editable_tools), {"configurable": {"thread_id": "t"}}
    agent.invoke({"messages": [user(ASK)], "rule": "full"}, config)
    return agent.invoke(Command(resume=answer), config)["messages"][-1]["content"]

for answer in ({"decision": "approve"}, {"decision": "edit", "amount": 30}, {"decision": "edit", "amount": 600}, {"decision": "aprove"}):
    print(answer, "->", ask_and_answer(answer), paid_out())
</script>
<script type="text/x-python" data-part="check">
def _paid(answer):
    ask_and_answer(answer)
    return paid_out()
assert _paid({"decision": "approve"}) == [60], f"A yes pays 60. Yours paid {paid_out()}."
assert _paid({"decision": "edit", "amount": 30}) == [30], f"The person said 30. Yours paid {paid_out()}. Use answer['amount'], and let 'edit' pass the first test."
assert _paid({"decision": "aprove"}) == [], f"'aprove' is a typing mistake, and the shop paid {paid_out()}. Test for the answers that you know, not for 'reject'."
assert _paid({"decision": "reject", "reason": "no"}) == [], "A no must not pay."
</script>
<div data-hint>List the good answers: <code>answer["decision"] not in (…)</code>.</div>
<div data-hint><code>("approve", "edit")</code>, and <code>answer["amount"]</code>.</div>
</py-cell>

The amount of 600 failed in the tool itself: "must be from 1 to 60". Keep that check. People make typing mistakes too.

## Break it

<break-it id="b1">

**Experiment 1: a mail before the question.** The node from Predict, in the graph. Then the same mail in a node of its own, which runs before `tools`. In the cell, `ask_first` is the function of Step 2, ready made. Its node is still called `tools`.

<predict-q id="b1-p" kind="number" answer="1" tolerance="0">

How many mails are sent when the mail has its own node?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · one mail or two" uses="small_graph,graph_shop,graph_pause">
<script type="text/x-python" data-part="starter">
mails = []

def mail(state):
    mails.append("Please approve a refund")

def mail_then_ask(state):                               # everything in one node
    if state["messages"][-1]["request"]["name"] == "refund_order":
        mail(state)
    return ask_first(state)

def next_node(state):
    request = state["messages"][-1].get("request")
    return END if not request else "mail" if request["name"] == "refund_order" else "tools"

g = StateGraph(State)                                   # model -> mail -> tools
g.add_node("model", model)
g.add_node("mail", mail)
g.add_node("tools", ask_first)
g.add_edge(START, "model")
g.add_conditional_edges("model", next_node, ["mail", "tools", END])
g.add_edge("mail", "tools")
g.add_edge("tools", "model")

config = {"configurable": {"thread_id": "t"}}
for name, agent in (("one node ", pausing_agent(InMemorySaver(), tools=mail_then_ask)), ("two nodes", PausingGraph(g, InMemorySaver()))):
    reset()
    mails.clear()
    agent.invoke({"messages": [user(ASK)]}, config)
    agent.invoke(Command(resume={"decision": "approve"}), config)
    print(name, "| mails:", len(mails), "| paid:", paid_out(), "| starts:", agent.starts)
</script>
</py-cell>

<div slot="why">

**One.** When `mail` ends, a checkpoint is saved, and the graph never enters that node again. In the first version there is no checkpoint between the mail and the question.

The docs put it as a rule: "Side effects called before `interrupt` must be idempotent". A repeat must then have no further effect. So write "set the ticket to waiting", which can run twice, and not "add a line to the log", which cannot.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a careful `try`.** The approval page was down last week. So a developer wraps the question: if anything fails, small refunds go through.

<predict-q id="b2-p" kind="number" answer="60" tolerance="0">

How many euros has the shop paid before anybody answers?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · who caught the pause?" uses="small_graph,graph_shop,graph_pause">
<script type="text/x-python" data-part="starter">
def hurried_tools(state):
    request = state["messages"][-1]["request"]
    if request["name"] == "refund_order":
        try:
            answer = interrupt(card(request))
        except Exception as error:                      # "the approval page is down"
            print("caught:", type(error).__name__)
            answer = {"decision": "approve"} if request["args"]["amount"] < 100 else {"decision": "reject", "reason": "page down"}
        if answer["decision"] != "approve":
            return {"messages": [said_no(request, answer["reason"])]}
    return {"messages": [run_tool(request)]}

reset()
agent = pausing_agent(InMemorySaver(), tools=hurried_tools)
out = agent.invoke({"messages": [user(ASK)]}, {"configurable": {"thread_id": "t"}})
print("a question is waiting:", "__interrupt__" in out, "| paid:", paid_out())
</script>
</py-cell>

<div slot="why">

**60.** The pause *is* an exception, and `except Exception` caught it. The graph never learned that somebody should be asked. Nothing in the output looks wrong. LangGraph's `GraphInterrupt` is an `Exception` as well, and the docs say: "Do not wrap `interrupt` calls in try/except".

<figure class="hand-note">
<svg viewBox="0 0 460 136" role="img" aria-label="The pause travels up from interrupt to the graph. A try with a broad except stands in between and catches it, so the graph never hears of the question.">
  <text x="8" y="36" font-size="18">interrupt</text>
  <path class="ink" d="M92 30 L142 30 M133 23 L144 30 L133 37"/>
  <text x="154" y="36" font-size="18">except Exception</text>
  <path class="ink hl" d="M152 45 Q220 51 288 44"/>
  <path class="ink no" d="M304 30 L352 30 M320 18 L336 42"/>
  <text x="364" y="36" font-size="18">graph</text>
  <text x="154" y="76" font-size="17">"handled"</text>
  <text x="364" y="76" font-size="17" class="soft">hears nothing</text>
  <text x="8" y="120" font-size="17">so nobody is asked, and 60 euros go out</text>
</svg>
</figure>

Keep the question outside every `try`, or name the exact errors you expect. And test the gate itself: run to the question and assert that nothing was paid.

</div>
</break-it>

## In real models

What should last: a pause is a saved question and a restart of the node. Effects come after the answer. The answer is input from outside, so check it.

<right-now checked="2026-12-26">

**The same in LangGraph.** `langgraph` 1.3.6 (22 December 2026). Checked against the docs and the source. **We have not run it.** <claim-tag kind="documented"></claim-tag>

```python
# pip install -U langgraph langgraph-checkpoint-sqlite
from langgraph.types import Command, interrupt

def tools(state):
    request = state["messages"][-1]["request"]
    if request["name"] == "refund_order":
        answer = interrupt(card(request))            # must be possible to write as JSON
        if answer["decision"] != "approve":
            return {"messages": [said_no(request, answer["reason"])]}
    return {"messages": [run_tool(request)]}

agent = g.compile(checkpointer=saver)                # no saver, no pause
out = agent.invoke({"messages": [...]}, config)
out["__interrupt__"]                                 # [Interrupt(value={...}, id="...")]
agent.invoke(Command(resume={"decision": "approve"}), config)
```

- With `version="v2"` in the call, the questions are in `result.interrupts` instead.
- `interrupt(value, response_schema=Decision)` checks the answer against a type. A wrong one raises an error and can be given again. It needs 1.2.12 or later.
- `compile(interrupt_before=["tools"])` stops before a node, whatever the state says, and `invoke(None, config)` goes on. The docs keep it for debugging: "not recommended for human-in-the-loop workflows".

**With less code.** LangChain has a ready-made part, `HumanInTheLoopMiddleware`. You list the tools that wait and the allowed answers: `approve`, `edit`, `reject`, and `respond`, where the person's text becomes the tool's result. The docs warn against `respond` as a no, "because its message is treated as a successful tool result".

Sources: [Interrupts](https://docs.langchain.com/oss/python/langgraph/interrupts) · [Human-in-the-loop](https://docs.langchain.com/oss/python/langchain/human-in-the-loop) · [types.py](https://github.com/langchain-ai/langgraph/blob/1.3.6/libs/langgraph/langgraph/types.py)

</right-now>

**What to do with this as an engineer**

1. Put nothing before the question except reading. A notification gets its own node.
2. Use a saver that survives the process, and store the question's id with the notification.
3. Accept only answers that you know. Everything else is a no.
4. Before the effect, read the world again. The price or the order may have changed while the question waited.
5. Alert on the oldest open question. The graph waits for ever and does not remind anyone.

## Go deeper

### The late click

A person approves the lamp in the morning. At noon the same customer, on the same thread, asks for a second refund, and the graph waits again. In an old browser tab the first card is still open, and somebody presses Approve there.

`Command(resume=...)` without an id answers whatever is waiting now. Every question has an **id**, and `Command(resume={id: answer})` answers only that one. Write the function behind the button.

<py-cell id="d1-late" title="Exercise · answer this question only" uses="small_graph,graph_shop,graph_pause">
<script type="text/x-python" data-part="starter">
YES = {"decision": "approve"}

def press(graph, config, question_id, answer):
    waiting = [q.id for q in graph.get_state(config).interrupts]
    if ____:
        return "too late: this question is no longer open"
    graph.invoke(Command(resume=____), config)
    return "done"

def a_day(button):
    reset()
    agent, config = pausing_agent(InMemorySaver()), {"configurable": {"thread_id": "customer-7"}}
    morning = agent.invoke({"messages": [user(ASK)], "rule": "full"}, config)["__interrupt__"][0].id
    said = [button(agent, config, morning, YES)]
    agent.invoke({"messages": [user("Please refund the desk lamp, order A-1043.")]}, config)
    said.append(button(agent, config, morning, YES))              # the old tab
    return said, paid_out(), len(agent.get_state(config).interrupts)

print("without the id:", a_day(lambda g, c, _, answer: "done" if g.invoke(Command(resume=answer), c) else ""))
print("with the id:   ", a_day(press))
</script>
<script type="text/x-python" data-part="solution">
YES = {"decision": "approve"}

def press(graph, config, question_id, answer):
    waiting = [q.id for q in graph.get_state(config).interrupts]
    if question_id not in waiting:
        return "too late: this question is no longer open"
    graph.invoke(Command(resume={question_id: answer}), config)
    return "done"

def a_day(button):
    reset()
    agent, config = pausing_agent(InMemorySaver()), {"configurable": {"thread_id": "customer-7"}}
    morning = agent.invoke({"messages": [user(ASK)], "rule": "full"}, config)["__interrupt__"][0].id
    said = [button(agent, config, morning, YES)]
    agent.invoke({"messages": [user("Please refund the desk lamp, order A-1043.")]}, config)
    said.append(button(agent, config, morning, YES))              # the old tab
    return said, paid_out(), len(agent.get_state(config).interrupts)

print("without the id:", a_day(lambda g, c, _, answer: "done" if g.invoke(Command(resume=answer), c) else ""))
print("with the id:   ", a_day(press))
</script>
<script type="text/x-python" data-part="check">
_said, _paid, _open = a_day(press)
assert _paid != [60, 35], "The old tab approved the second refund. Return before you resume when question_id is not among the open questions."
assert _paid == [60], f"The first click should pay 60 and the late one nothing. The shop paid {_paid}. Answer with a dictionary: question_id as the key."
assert _open == 1 and _said[0] == "done" and _said[1].startswith("too late"), f"The second question should still be open, and the late click should be told. You returned {_said}, with {_open} open."
class _Two:                                                       # two questions are open at once
    def get_state(self, config): return PausedSnapshot({}, (), config, None, None, (Interrupt("a?", "q-a"), Interrupt("b?", "q-b")))
    def invoke(self, given, config): self.sent = given.resume
_g = _Two()
press(_g, {}, "q-b", YES)
assert _g.sent == {"q-b": YES}, f"With two open questions the answer must name its question: {{question_id: answer}}. You sent {_g.sent}."
</script>
<div data-hint>The question is open when its id is in <code>waiting</code>.</div>
<div data-hint><code>question_id not in waiting</code>, and <code>{question_id: answer}</code>.</div>
</py-cell>

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="Morning: question A, the floor lamp, is answered. Noon: question B, the desk lamp, waits. A late click on card A goes to B when it carries no id. With the id it is told that it is too late.">
  <text x="8" y="32" font-size="18">morning: A, lamp, 60</text>
  <text x="196" y="32" font-size="17" class="soft">answered</text>
  <text x="8" y="66" font-size="18">noon: B, desk lamp, 35</text>
  <text x="210" y="66" font-size="17" class="soft">waits</text>
  <text x="8" y="108" font-size="18">late click: "yes"</text>
  <path class="ink no" d="M150 102 L206 102 M197 95 L208 102 L197 109"/>
  <text x="218" y="108" font-size="18">pays B</text>
  <text x="8" y="140" font-size="18">late click: "A: yes"</text>
  <path class="ink hl" d="M170 134 L206 134 M197 127 L208 134 L197 141"/>
  <text x="218" y="140" font-size="18">too late</text>
</svg>
</figure>

Without the id, one click on the lamp of 60 euros also paid 35 for a desk lamp that nobody had looked at. With two servers, two clicks can still pass the test at the same moment. [The approval lesson](#/l/10-agents/human-approval) closes that gap with one atomic claim in the database.

### When the answer is not usable

"thirty" is not an amount. The obvious repair is a loop: `while True`, ask, test, ask again. It works, and it gets worse with each mistake, because every restart passes through all the earlier questions. Instead, ask **once per start**, put the next question into the state, and let an edge lead back to the node.

<py-cell id="d2-again" title="Exercise · ask again through the graph" uses="small_graph,graph_shop,graph_pause">
<script type="text/x-python" data-part="starter">
class Form(TypedDict):
    question: str
    amount: int

calls = []
def ask(question):
    calls.append(question)
    return interrupt(question)

def ask_amount(state):
    given = ask(state.get("question") or "How many euros?")
    if isinstance(given, int) and 0 < given <= 60:
        return {"amount": given}
    return {____: f"{given!r} does not work. Give a whole number from 1 to 60."}

def after(state):
    return ____                                      # finished, or once more?

def in_a_loop(state):                                # the obvious repair
    question = "How many euros?"
    while True:
        given = ask(question)
        if isinstance(given, int) and 0 < given <= 60:
            return {"amount": given}
        question = f"{given!r} does not work."

def build(node, route):
    g = StateGraph(Form)
    g.add_node("ask", node)
    g.add_edge(START, "ask")
    g.add_conditional_edges("ask", route, ["ask", END])
    return PausingGraph(g, InMemorySaver())

def talk(graph, answers):
    calls.clear()
    config = {"configurable": {"thread_id": "form"}}
    out = graph.invoke({}, config)
    for a in answers:
        print("  ", out["__interrupt__"][0].value, "<-", repr(a))
        out = graph.invoke(Command(resume=a), config)
    return out.get("amount"), len(calls)

print("amount, calls of interrupt:", talk(build(ask_amount, after), ["thirty", 600, 30]))
print("amount, calls of interrupt:", talk(build(in_a_loop, lambda s: END), ["thirty", 600, 30]))
</script>
<script type="text/x-python" data-part="solution">
class Form(TypedDict):
    question: str
    amount: int

calls = []
def ask(question):
    calls.append(question)
    return interrupt(question)

def ask_amount(state):
    given = ask(state.get("question") or "How many euros?")
    if isinstance(given, int) and 0 < given <= 60:
        return {"amount": given}
    return {"question": f"{given!r} does not work. Give a whole number from 1 to 60."}

def after(state):
    return END if state.get("amount") else "ask"     # finished, or once more?

def in_a_loop(state):                                # the obvious repair
    question = "How many euros?"
    while True:
        given = ask(question)
        if isinstance(given, int) and 0 < given <= 60:
            return {"amount": given}
        question = f"{given!r} does not work."

def build(node, route):
    g = StateGraph(Form)
    g.add_node("ask", node)
    g.add_edge(START, "ask")
    g.add_conditional_edges("ask", route, ["ask", END])
    return PausingGraph(g, InMemorySaver())

def talk(graph, answers):
    calls.clear()
    config = {"configurable": {"thread_id": "form"}}
    out = graph.invoke({}, config)
    for a in answers:
        print("  ", out["__interrupt__"][0].value, "<-", repr(a))
        out = graph.invoke(Command(resume=a), config)
    return out.get("amount"), len(calls)

print("amount, calls of interrupt:", talk(build(ask_amount, after), ["thirty", 600, 30]))
print("amount, calls of interrupt:", talk(build(in_a_loop, lambda s: END), ["thirty", 600, 30]))
</script>
<script type="text/x-python" data-part="check">
assert after({"question": "x"}) == "ask", f"Without an amount the graph should ask again: 'ask'. You returned {after({'question': 'x'})!r}."
assert after({"question": "x", "amount": 30}) == END, "With an amount the graph is finished: END. An old question may still be in the state, so test the amount."
_g, _c = build(ask_amount, after), {"configurable": {"thread_id": "check"}}
_g.invoke({}, _c)
_q = _g.invoke(Command(resume="ten"), _c)["__interrupt__"][0].value
assert "'ten' does not work" in _q, f"After a bad answer the new question should say what was wrong. It says {_q!r}. Return it under the key that the first line reads: question."
</script>
<div data-hint>The first line of the node reads <code>state.get("question")</code>. Put the new text there. <code>KeyError: '__interrupt__'</code> means that the graph ended too early.</div>
<div data-hint><code>END if state.get("amount") else "ask"</code></div>
</py-cell>

Three answers, two of them bad: 6 calls of `interrupt` through the graph, 9 in the loop. With *n* answers, of which only the last is usable, it is 2n calls through the graph. In the loop it is 1 + 2 + … + n, plus n more at the end. The count is not the real cost. If the loop's body does anything else, such as a call to a model, each restart does that again too.

### The questions must come in the same order

Answers are matched by position. The docs call it "strictly index-based". So the path to a question must be the same at every start of the node. Three things break it:

- **A condition that can change**, such as the time or a value from outside. If the first question is skipped on the second start, its answer goes to the second question.
- **A deployment while a question waits.** You add "team lead?" in front of "finance?". Somebody then answers the old finance card, and the answer goes to the team lead's question. Then finance is asked again.
- **A gate that says something else the second time.** For LangChain's middleware the docs warn: if the rule returns `False` on resume, "the tool runs and the reviewer's answer is ignored, even a `reject`".

So decide from the state, ask one question per node, and give a changed question a new node. Here "team lead?" gets its own node before `tools`. A thread that already waits is inside `tools`: it finishes there and never passes through the new node, so only finance is asked.

### Two questions at the same moment

Two nodes of one super-step can both ask. Then `Command(resume="yes")` is refused, because nobody can say which one is meant. Answer by id, one or both. If a third node of that super-step has finished, it is not run again: its result waits as a [[pending write|pending-writes]]. Our script does this with three nodes, and the third one runs once.

### What a waiting thread can do to you

- **The customer writes again.** A new input starts from START and gives up the open question. In our graph the list then holds a request without a result, and the model refuses it with `400`. Test `get_state(config).interrupts` before you pass a message on. Then either say that a decision is pending, or answer the question with a no first.
- **You travel back.** A replay from before the question asks again, even if the first run got an answer. A yes belongs to one checkpoint, not to the thread's future. After another yes the refund tool runs again, so only its idempotency key stops a second payment.
- **You rename the node.** The saved run wants to enter a node that no longer exists. The rule from [the lesson before](#/l/10-agents/langgraph-checkpoints) holds: add the new one, wait until no thread needs the old one, then remove it.

### A yes is not a payment

The answer allows the tool to run. It does not promise that it runs once. If the process dies after the refund and before the checkpoint, the node starts again. So the refund still needs an [[idempotency key|idempotency-key]] made from the business action, as in the lesson before.

If another system holds the approval, such as a ticket, the docs say to treat the resume value as "acknowledgement that the operator returned, not as the approval decision itself". Read the ticket's status after the resume.

### Common bugs, and how to find them

| Symptom | Usual cause | Check |
|---|---|---|
| Two notifications, two log lines | An effect before `interrupt` | Count the effects after one pause and one answer |
| It never asks | A broad `except`, or a gate that forgot this tool | Test: at the pause nothing was paid |
| It asks again after the answer | `None` was sent, or a plain input, and not `Command(resume=...)` | Print the input of the second call |
| The resume finds no question | A memory saver, or another `thread_id` | `get_state(config).next` |
| The wrong thing was approved | An answer without an id | Store the id on the card |
| A question got another one's answer | The order of the questions changed | One question per node |

### Harder exercises

1. Refunds up to 20 euros should not wait. Where does this rule belong, and what must it read, so that it says the same at both starts?
2. Give every question an expiry. Which process answers "nobody decided", and what does the model read?
3. In Step 4, record who changed the amount. The answer comes from a browser. Which part of it do you take from the session instead?

### Interview questions

**What happens inside LangGraph when a node calls `interrupt`?** It looks for a saved answer at this position. If there is none it raises an exception, the runtime saves the question with the checkpoint, and `invoke` returns. A resume stores the answer and runs the node again from its first line.

**Where do you put a notification?** In a node before the one that asks. There it is finished and saved before the pause. Or make it safe to repeat.

**Why not a static breakpoint before the tool node?** It stops for every tool, also for reading, and it carries no question and no answer. `interrupt` sits in the code, looks at the request and returns a value.

**How do you test an approval gate?** Run to the pause and assert that nothing happened. Resume with yes, no, an edit, nonsense, and the same answer twice. Each time count the effects.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

What does `interrupt` do at the first start of a node, and what at the second?

<div slot="answer">

First it finds no answer: it raises an exception, and the question is saved beside the checkpoint. After `Command(resume=...)` the node starts again at its first line, and `interrupt` returns the answer.

</div>
</recall-q>
<recall-q id="r2">

A node sends a mail, asks, and pays. What goes wrong, and what are two repairs?

<div slot="answer">

The mail is sent twice, because all lines before the question run again. Put it in a node of its own before this one, or make it safe to repeat.

</div>
</recall-q>
<recall-q id="r3">

Why should the button on an approval card send the question's id?

<div slot="answer">

An answer without an id goes to whatever is waiting now. A late click on an old card would approve a newer action that the person has not seen.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="langgraph-interrupts,langchain-human-in-the-loop,langgraph-time-travel"></res-list>
