"""LangGraph 1: state, nodes, edges. The refund agent as a graph.

Run:  python langgraph-state-nodes-edges.py

Standard library only. LANGGRAPH DOES NOT RUN HERE: code/_lib/small_graph.py is a stand-in that we wrote, with the same
names and steps for this small part. THE MODEL IS A STAND-IN too, a few rules in code/_lib/graph_shop.py. No key is needed.

The steps, as in the lesson:
  1. merge     one update into the state, with a reducer or without
  2. run       a runner for nodes and edges
  3. agent     model, tools, and the arrow back
  4. receipt   code writes the ending in place of the model
then two experiments (no reducer; two writers in one super-step) and two parts of Go deeper: the node that never runs, and
one edge that waits for two branches.
"""
import operator
import sys
from pathlib import Path
from typing import Annotated, TypedDict

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from graph_shop import ASK, CALLS, State, build_agent, model, paid_out, reset, route, short, tools, user
from small_graph import END, START, InvalidUpdateError, StateGraph


# ----- 1: merge -------------------------------------------------------------------------------------------

def merge(state, update, reducers):
    new = dict(state)
    for key, value in update.items():
        new[key] = reducers[key](state[key], value) if key in reducers else value
    return new


assert merge({"m": [1, 2, 3]}, {"m": [4]}, {"m": operator.add}) == {"m": [1, 2, 3, 4]}
assert merge({"m": [1, 2, 3]}, {"m": [4]}, {}) == {"m": [4]}


# ----- 2: run ---------------------------------------------------------------------------------------------

def run(nodes, edges, start, state, reducers, limit=20):
    here, path = start, []
    while here != END:
        if len(path) == limit:
            raise RecursionError(f"{limit} super-steps and no end")
        state = merge(state, nodes[here](state), reducers)
        path.append(here)
        here = edges[here](state) if callable(edges[here]) else edges[here]
    return state, path


state, path = run({"double": lambda s: {"n": s["n"] * 2}, "report": lambda s: {"text": f"stopped at {s['n']}"}},
                  {"double": lambda s: "double" if s["n"] < 100 else "report", "report": END}, "double", {"n": 3}, {})
print(state, path)
assert state["n"] == 192 and path == ["double"] * 6 + ["report"]

# ----- 3: the agent ---------------------------------------------------------------------------------------

reset()
agent = build_agent()
final = agent.invoke({"messages": [user(ASK)]})
for m in final["messages"]:
    print("  ", short(m))
print("model calls:", final["model_calls"], " super-steps:", len(agent.log), " refunds:", paid_out(), " sent:", CALLS)
assert (len(final["messages"]), final["model_calls"], len(agent.log), paid_out(), CALLS) == (6, 3, 5, [60], [1, 3, 5])


# ----- 4: a path without the model ------------------------------------------------------------------------

def receipt(state):
    return {"messages": [{"role": "assistant", "content": f"Done: {state['messages'][-1]['content']}."}]}


def after_tools(state):
    last = state["messages"][-1]
    return "receipt" if last["name"] == "refund_order" and last["content"].startswith("refunded") else "model"


def with_receipt(both=False):
    g = StateGraph(State)
    g.add_node("model", model)
    g.add_node("tools", tools)
    g.add_node("receipt", receipt)
    g.add_edge(START, "model")
    g.add_conditional_edges("model", route, ["tools", END])
    g.add_conditional_edges("tools", after_tools, ["receipt", "model"])
    if both:                                              # exercise 1: the fixed edge was left in
        g.add_edge("tools", "model")
    g.add_edge("receipt", END)
    return g.compile()


reset()
agent = with_receipt()
final = agent.invoke({"messages": [user(ASK)]})
print("with receipt:", [s["nodes"][0] for s in agent.log], "model calls:", final["model_calls"])
assert (final["model_calls"], len(agent.log), paid_out()) == (2, 5, [60])

reset()
agent = with_receipt(both=True)
final = agent.invoke({"messages": [user(ASK)]})
print("both kinds of edge:", [s["nodes"] for s in agent.log], "model calls:", final["model_calls"])
assert agent.log[-1]["nodes"] == ("model", "receipt") and final["model_calls"] == 3


# ----- experiments ----------------------------------------------------------------------------------------

class Forgetful(TypedDict):
    messages: list
    model_calls: Annotated[int, operator.add]


reset()
try:
    build_agent(schema=Forgetful).invoke({"messages": [user(ASK)]})
    raise SystemExit("this should have failed")
except ValueError as error:
    print("without a reducer:", error, " sent:", CALLS)
assert CALLS == [1, 1]


class Plain(TypedDict):
    facts: list


class Added(TypedDict):
    facts: Annotated[list, operator.add]


def two_writers(schema):
    g = StateGraph(schema)
    g.add_node("order", lambda s: {"facts": ["paid 60 euros"]})
    g.add_node("policy", lambda s: {"facts": ["30 days"]})
    g.add_edge(START, "order")
    g.add_edge(START, "policy")
    return g.compile().invoke({})


try:
    two_writers(Plain)
    raise SystemExit("this should have failed")
except InvalidUpdateError as error:
    print("two writers:", error)
assert two_writers(Added)["facts"] == ["paid 60 euros", "30 days"]


# ----- go deeper ------------------------------------------------------------------------------------------

def never_reached(nodes, edges):
    seen, todo = set(), [START]
    while todo:
        name = todo.pop()
        if name not in seen:
            seen.add(name)
            todo += edges.get(name, [])
    return sorted(set(nodes) - seen)


assert never_reached({"model", "tools", "receipt"},
                     {START: ["model"], "model": ["tools", END], "tools": ["model"], "receipt": [END]}) == ["receipt"]


class Facts(TypedDict):
    facts: Annotated[list, operator.add]
    answers: Annotated[list, operator.add]


def answers(*edges):
    g = StateGraph(Facts)
    g.add_node("order", lambda s: {"facts": ["paid 60"]})
    g.add_node("policy", lambda s: {})
    g.add_node("shorten", lambda s: {"facts": ["30 days"]})
    g.add_node("answer", lambda s: {"answers": [" and ".join(s["facts"])]})
    g.add_edge(START, "order")
    g.add_edge(START, "policy")
    g.add_edge("policy", "shorten")
    for start in edges:
        g.add_edge(start, "answer")
    return g.compile().invoke({})["answers"]


print("two edges:", answers("order", "shorten"), " one edge:", answers(["order", "shorten"]))
assert answers("order", "shorten") == ["paid 60", "paid 60 and 30 days"]
assert answers(["order", "shorten"]) == ["paid 60 and 30 days"]
print("all checks passed")
