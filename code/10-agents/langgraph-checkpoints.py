"""LangGraph 2: checkpoints and time travel. Persist a run, resume it, replay it, and fork it.

Run:  python langgraph-checkpoints.py

Standard library only. LANGGRAPH DOES NOT RUN HERE: code/_lib/small_graph.py is a stand-in that we wrote, with the same
names and steps for this small part. THE MODEL IS A STAND-IN too, a few rules in code/_lib/graph_shop.py. The checkpoints
are rows in a real SQLite file. No key is needed.

The steps, as in the lesson:
  1. get        the newest checkpoint of a thread, or one by its id (class SqliteSaver)
  2. resume     a new process goes on after a crash
  3. replay     run on from the checkpoint before the refund: the shop pays again
  4. fork       one value changed, a second ending
then two experiments (a key from the request's id; one thread for two customers) and two parts of Go deeper: a key that
every branch shares, and a reducer that replaces a message with the same id.
"""
import operator
import os
import sys
import tempfile
from pathlib import Path
from typing import Annotated, TypedDict

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from graph_shop import ASK, CALLS, State, build_agent, paid_out, print_history, reset, run_tool_once, tools, user
from small_graph import EmptyInputError, InMemorySaver, SqliteSaver

CONFIG = {"configurable": {"thread_id": "ticket-881"}}
START_INPUT = {"messages": [user(ASK)], "rule": "full"}


def find(agent, node, count):
    """The newest checkpoint where `node` is next and the list holds `count` messages."""
    return next(s for s in agent.get_state_history(CONFIG) if s.next == (node,) and len(s.values["messages"]) == count)


# ----- 1 and 2: resume in a new process -------------------------------------------------------------------

def broken_tools(state):
    if state["messages"][-1]["request"]["name"] == "refund_order":
        raise ConnectionError("the shop does not answer")
    return tools(state)


with tempfile.TemporaryDirectory() as folder:
    path = os.path.join(folder, "threads.sqlite")
    reset()
    first = build_agent(SqliteSaver(path), tools=broken_tools)
    try:
        first.invoke(START_INPUT, CONFIG)
        raise SystemExit("this should have failed")
    except ConnectionError as error:
        print("process 1 dies:", error, "| refunds:", paid_out())
    second = build_agent(SqliteSaver(path))
    assert second.get_state(CONFIG).next == ("tools",)
    final = second.invoke(None, CONFIG)
    print("process 2:", final["messages"][-1]["content"], "| model calls:", final["model_calls"], "| refunds:", paid_out())
    assert (final["model_calls"], paid_out(), len(list(second.get_state_history(CONFIG)))) == (3, [60], 7)
    first.saver.db.close()
    second.saver.db.close()

try:
    build_agent(InMemorySaver()).invoke(None, CONFIG)     # no checkpoint: nothing to resume
    raise SystemExit("this should have failed")
except EmptyInputError as error:
    print("without a checkpoint:", error)

# ----- 3: replay ------------------------------------------------------------------------------------------

reset()
agent = build_agent(InMemorySaver())
agent.invoke(START_INPUT, CONFIG)
history = list(agent.get_state_history(CONFIG))
assert [len(s.values["messages"]) for s in reversed(history)] == [0, 1, 2, 3, 4, 5, 6]     # 21 stored messages
assert sum(range(7)) == 21 and sum(range(201)) == 20_100
agent.invoke(None, find(agent, "tools", 4).config)
print_history(agent, CONFIG)
print("refunds:", paid_out(), "| model calls:", len(CALLS))
assert paid_out() == [60, 60] and len(CALLS) == 4 and len(list(agent.get_state_history(CONFIG))) == 10

# ----- 4: fork --------------------------------------------------------------------------------------------

reset()
agent = build_agent(InMemorySaver())
agent.invoke(START_INPUT, CONFIG)
past = find(agent, "model", 3)
final = agent.invoke(None, agent.update_state(past.config, {"rule": "half"}))
print("fork:", final["messages"][-1]["content"], "| refunds:", paid_out())
assert paid_out() == [60, 30] and len(final["messages"]) == 6 and agent.get_state(past.config).values["rule"] == "full"
assert len(list(agent.get_state_history(CONFIG))) == 11
assert agent.get_state(CONFIG).values["rule"] == "half"   # the thread goes on from its newest checkpoint: the branch

reset()                                                   # exercise 1: too late, the request already says 60
agent = build_agent(InMemorySaver())
agent.invoke(START_INPUT, CONFIG)
agent.invoke(None, agent.update_state(find(agent, "tools", 4).config, {"rule": "half"}))
assert paid_out() == [60, 60]


# ----- experiment 1 and Go deeper: which key? -------------------------------------------------------------

def refunds_with(key_for, node, count, change=None):
    def careful_tools(state):
        request = state["messages"][-1]["request"]
        return {"messages": [run_tool_once(request, key=key_for(request))]}
    reset()
    agent = build_agent(InMemorySaver(), tools=careful_tools)
    agent.invoke(START_INPUT, CONFIG)
    past = find(agent, node, count)
    agent.invoke(None, agent.update_state(past.config, change) if change else past.config)
    return paid_out()


KEYS = {"request id": lambda r: r["id"], "order + amount": lambda r: f"refund:{r['args']}",
        "order": lambda r: f"refund:{r['args'].get('order_id')}"}
table = {name: [refunds_with(k, "tools", 4), refunds_with(k, "model", 3), refunds_with(k, "model", 3, {"rule": "half"})]
         for name, k in KEYS.items()}
for name, row in table.items():
    print(f"key from {name:15} before tools {row[0]}  before model {row[1]}  fork {row[2]}")
assert table == {"request id": [[60], [60, 60], [60, 30]], "order + amount": [[60], [60], [60, 30]], "order": [[60], [60], [60]]}

# ----- experiment 2: one thread for two people ------------------------------------------------------------

reset()
agent = build_agent(InMemorySaver())
agent.invoke({"messages": [user(ASK)]}, {"configurable": {"thread_id": "support"}})
sizes = {}
for thread in ("support", "ticket-882"):
    out = agent.invoke({"messages": [user("Hello! What do you know about me?")]}, {"configurable": {"thread_id": thread}})
    sizes[thread] = len(out["messages"])
    print(f"{thread}: {out['messages'][-1]['content']}")
assert sizes == {"support": 8, "ticket-882": 2}


# ----- Go deeper: an update goes through the reducer ------------------------------------------------------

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


def corrected(schema):
    reset()
    agent = build_agent(InMemorySaver(), schema=schema)
    agent.invoke({"messages": [{**user("Refund A-1042, please."), "id": "m1"}], "rule": "full"}, CONFIG)
    past = next(s for s in agent.get_state_history(CONFIG) if len(s.values["messages"]) == 1)
    branch = agent.update_state(past.config, {"messages": [{**user("Refund A-1043, please."), "id": "m1"}]})
    return [m["content"] for m in agent.get_state(branch).values["messages"]]


assert corrected(State) == ["Refund A-1042, please.", "Refund A-1043, please."]
assert corrected(ById) == ["Refund A-1043, please."]
print("all checks passed")
