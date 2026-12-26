"""LangGraph 3: human approval. Stop a graph before a refund, wait, and go on with a person's answer.

Run:  python langgraph-human-approval.py

Standard library only. LANGGRAPH DOES NOT RUN HERE: code/_lib/small_graph.py and code/_lib/graph_pause.py are stand-ins that
we wrote, with the same names and steps for this small part. THE MODEL IS A STAND-IN too, a few rules in
code/_lib/graph_shop.py. THE ANSWERS ARE WRITTEN IN THIS SCRIPT: no person approved anything. The checkpoints are rows in a
real SQLite file. No key is needed.

The steps, as in the lesson:
  1. interrupt   the trick itself: stop with an exception, run again with the answer
  2. ask         a question before the refund, and a no that reaches the model
  3. resume      a new process answers
  4. edit        a person changes the amount
then two experiments (a mail before the question; a broad except) and two parts of Go deeper: a late click, and an answer
that is checked by the graph.
"""
import os
import sys
import tempfile
from pathlib import Path
from typing import TypedDict

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from graph_pause import Command, PausingGraph, ask_first, card, interrupt, pausing_agent, said_no
from graph_shop import ASK, State, model, paid_out, reset, route, run_tool, user
from small_graph import END, START, EmptyInputError, InMemorySaver, SqliteSaver, StateGraph

CONFIG = {"configurable": {"thread_id": "ticket-881"}}
YES = {"decision": "approve"}
NO = {"decision": "reject", "reason": "the lamp is under warranty, offer a new one"}


def start(agent, text=ASK):
    return agent.invoke({"messages": [user(text)], "rule": "full"}, CONFIG)


def last(result):
    return result["messages"][-1]["content"]


# ----- 1: the trick ----------------------------------------------------------------------------------------

class Pause(Exception):
    pass


def run_node(node, answers):
    asked = 0

    def ask(question):
        nonlocal asked
        asked += 1
        if asked <= len(answers):
            return answers[asked - 1]
        raise Pause(question)
    try:
        return "done", node(ask)
    except Pause as pause:
        return "waiting", pause.args[0]


lines = []


def two_questions(ask):
    lines.append("first line")
    lead = ask("team lead?")
    money = ask("finance?")
    return f"{lead}, {money}"


assert run_node(two_questions, []) == ("waiting", "team lead?")
assert run_node(two_questions, ["yes"]) == ("waiting", "finance?")
assert run_node(two_questions, ["yes", "no"]) == ("done", "yes, no")
assert len(lines) == 3
print("1. two questions, and the node started", len(lines), "times")

# ----- 2: ask, and a no ------------------------------------------------------------------------------------

for answer, closing, paid in ((YES, "Done: refunded 60 euros on A-1042.", [60]), (NO, f"Done: nothing was refunded. Reason: {NO['reason']}.", [])):
    reset()
    agent = pausing_agent(InMemorySaver())
    out = start(agent)
    assert out["__interrupt__"][0].value == {"tool": "refund_order", "order_id": "A-1042", "amount": 60}
    assert (paid_out(), out["model_calls"], len(list(agent.get_state_history(CONFIG)))) == ([], 2, 5)
    out = agent.invoke(Command(resume=answer), CONFIG)
    assert (last(out), paid_out(), out["model_calls"]) == (closing, paid, 3), (last(out), paid_out())
    assert "__interrupt__" not in out and agent.get_state(CONFIG).interrupts == ()
    print("2.", answer["decision"], "->", last(out), paid_out())

# ----- 3: a new process answers ----------------------------------------------------------------------------

with tempfile.TemporaryDirectory() as folder:
    path = os.path.join(folder, "waiting.sqlite")
    reset()
    first = pausing_agent(SqliteSaver(path))
    start(first)
    first.saver.db.close()                                # process 1 is gone
    second = pausing_agent(SqliteSaver(path))
    snapshot = second.get_state(CONFIG)
    assert snapshot.next == ("tools",) and snapshot.interrupts[0].value["amount"] == 60
    out = second.invoke(None, CONFIG)                     # no answer: it asks again
    assert out["__interrupt__"] and paid_out() == []
    second.starts.clear()
    out = second.invoke(Command(resume=YES), CONFIG)
    assert (paid_out(), out["model_calls"], len(list(second.get_state_history(CONFIG)))) == ([60], 3, 7)
    assert first.starts == ["model", "tools", "model", "tools"] and second.starts == ["tools", "model"]
    print("3. process 1 started", first.starts, "| process 2 started", second.starts, "| paid", paid_out())
    second.saver.db.close()

reset()
agent = pausing_agent(InMemorySaver())
start(agent)
try:                                                      # the customer writes again while the question waits
    start(agent, "Is there any news?")
    raise SystemExit("this should have failed")
except ValueError as error:
    assert "request without its result" in str(error)

lost = pausing_agent(InMemorySaver())                     # a saver that forgot
try:
    lost.invoke(Command(resume=YES), CONFIG)
    raise SystemExit("this should have failed")
except EmptyInputError:
    pass

# ----- 4: change the amount --------------------------------------------------------------------------------


def editable_tools(state):
    request, note = state["messages"][-1]["request"], ""
    if request["name"] == "refund_order":
        answer = interrupt(card(request))
        if answer["decision"] not in ("approve", "edit"):
            return {"messages": [said_no(request, answer.get("reason", "none given"))]}
        if answer["decision"] == "edit":
            note = f"A person changed the amount from {request['args']['amount']} to {answer['amount']}: "
            request = {**request, "args": {**request["args"], "amount": answer["amount"]}}
    result = run_tool(request)
    return {"messages": [{**result, "content": note + result["content"]}]}


for answer, paid in ((YES, [60]), ({"decision": "edit", "amount": 30}, [30]), ({"decision": "edit", "amount": 600}, []), ({"decision": "aprove"}, [])):
    reset()
    agent = pausing_agent(InMemorySaver(), tools=editable_tools)
    start(agent)
    out = agent.invoke(Command(resume=answer), CONFIG)
    assert paid_out() == paid, (answer, paid_out())
    print("4.", answer, "->", last(out))

# ----- experiment 1: a mail before the question ------------------------------------------------------------

MAILS = []


def mail(state):
    MAILS.append("Please approve a refund")


def mail_then_ask(state):
    if state["messages"][-1]["request"]["name"] == "refund_order":
        mail(state)
    return ask_first(state)


def route_with_mail(state):
    request = state["messages"][-1].get("request")
    return END if not request else "mail" if request["name"] == "refund_order" else "tools"


def mail_graph():
    """The mail in a node of its own."""
    g = StateGraph(State)
    for name, function in (("model", model), ("mail", mail), ("tools", ask_first)):
        g.add_node(name, function)
    g.add_edge(START, "model")
    g.add_conditional_edges("model", route_with_mail, ["mail", "tools", END])
    g.add_edge("mail", "tools")
    g.add_edge("tools", "model")
    return PausingGraph(g, InMemorySaver())


for name, agent, want in (("same node", pausing_agent(InMemorySaver(), tools=mail_then_ask), 2), ("own node", mail_graph(), 1)):
    reset()
    MAILS.clear()
    start(agent)
    agent.invoke(Command(resume=YES), CONFIG)
    assert (len(MAILS), paid_out()) == (want, [60]), (name, len(MAILS), paid_out())
    print(f"experiment 1, {name}: {len(MAILS)} mails")

# ----- experiment 2: a broad except ------------------------------------------------------------------------


def hurried_tools(state):
    request = state["messages"][-1]["request"]
    if request["name"] == "refund_order":
        try:
            answer = interrupt(card(request))
        except Exception:
            answer = YES
        if answer["decision"] != "approve":
            return {"messages": [said_no(request, answer["reason"])]}
    return {"messages": [run_tool(request)]}


reset()
out = start(pausing_agent(InMemorySaver(), tools=hurried_tools))
assert "__interrupt__" not in out and paid_out() == [60]
print("experiment 2: nobody was asked, and the shop paid", paid_out())

# ----- go deeper: a late click, and a checked answer -------------------------------------------------------


def answer_question(graph, config, question_id, value):
    if question_id not in [q.id for q in graph.get_state(config).interrupts]:
        return "too late"
    graph.invoke(Command(resume={question_id: value}), config)
    return "ok"


def two_tickets(click):
    """Two refunds on one thread. The first card is clicked twice, the second time after the second question was asked."""
    reset()
    agent = pausing_agent(InMemorySaver())
    first_card = start(agent)["__interrupt__"][0].id
    said = [click(agent, first_card)]
    start(agent, "Please refund the desk lamp, order A-1043.")
    said.append(click(agent, first_card))
    return said, paid_out(), len(agent.get_state(CONFIG).interrupts)


plain = two_tickets(lambda agent, _: agent.invoke(Command(resume=YES), CONFIG) and "ok")
safe = two_tickets(lambda agent, question: answer_question(agent, CONFIG, question, YES))
assert plain == (["ok", "ok"], [60, 35], 0) and safe == (["ok", "too late"], [60], 1), (plain, safe)
print("late click, without the id:", plain[1], "| with the id:", safe[1])


class Form(TypedDict):
    question: str
    amount: int


asked = []


def ask_amount(state):
    asked.append(state.get("question"))
    given = interrupt(state.get("question") or "How many euros?")
    if isinstance(given, int) and 0 < given <= 60:
        return {"amount": given}
    return {"question": f"{given!r} does not work. Give a whole number from 1 to 60."}


g = StateGraph(Form)
g.add_node("ask_amount", ask_amount)
g.add_edge(START, "ask_amount")
g.add_conditional_edges("ask_amount", lambda s: END if s.get("amount") else "ask_amount", ["ask_amount", END])
form = PausingGraph(g, InMemorySaver())
out = form.invoke({}, CONFIG)
for given in ("thirty", 600, 30):
    out = form.invoke(Command(resume=given), CONFIG)
assert out["amount"] == 30 and "__interrupt__" not in out
print("checked answer: amount", out["amount"], "| node starts:", len(asked))
assert len(asked) == 6

calls = []


def ask_in_a_loop(state):
    question = "How many euros?"
    while True:
        calls.append(question)
        given = interrupt(question)
        if isinstance(given, int) and 0 < given <= 60:
            return {"amount": given}
        question = f"{given!r} does not work. Give a whole number from 1 to 60."


g = StateGraph(Form)
g.add_node("ask", ask_in_a_loop)
g.add_edge(START, "ask")
g.add_edge("ask", END)
loop = PausingGraph(g, InMemorySaver())
loop.invoke({}, CONFIG)
for given in ("thirty", 600, 30):
    out = loop.invoke(Command(resume=given), CONFIG)
assert out["amount"] == 30
print("the same with while True: interrupt() was called", len(calls), "times")
assert len(calls) == 9

# ----- two questions in one super-step ---------------------------------------------------------------------


class Votes(TypedDict):
    lead: str
    finance: str
    log: str


wrote = []
g = StateGraph(Votes)
g.add_node("lead", lambda s: {"lead": interrupt("lead?")})
g.add_node("finance", lambda s: {"finance": interrupt("finance?")})
g.add_node("log", lambda s: wrote.append(1) or {"log": "written"})
for node in ("lead", "finance", "log"):
    g.add_edge(START, node)
    g.add_edge(node, END)
votes = PausingGraph(g, InMemorySaver())
out = votes.invoke({}, CONFIG)
ids = {q.value: q.id for q in out["__interrupt__"]}
try:
    votes.invoke(Command(resume="yes"), CONFIG)
    raise SystemExit("this should have failed")
except RuntimeError:
    pass
out = votes.invoke(Command(resume={ids["lead?"]: "yes"}), CONFIG)
assert [q.value for q in out["__interrupt__"]] == ["finance?"]
out = votes.invoke(Command(resume={ids["finance?"]: "no"}), CONFIG)
assert (out["lead"], out["finance"], len(wrote)) == ("yes", "no", 1)
print("two questions at once:", out["lead"], out["finance"], "| the third node ran", len(wrote), "time")
print("all checks passed")
