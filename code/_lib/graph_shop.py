# Supplied for the lessons "LangGraph 1: state, nodes, edges" and "LangGraph 2: checkpoints and time travel".
#
# The refund agent that both lessons run as a graph.
#
#   1. A STAND-IN for the model: a few rules that we wrote. No model runs. It reads the messages it is sent and nothing
#      else, so other messages give another reply. Like a real API it gives every request a new id, and it refuses a list
#      in which a tool result has no request, or a request no result.
#   2. A small shop as WORLD. It is outside the graph: no checkpoint holds it, and nothing rolls it back.
#   3. Working versions of the two nodes and the route that lesson 1 builds.
#
# widgets/small-graph.js holds a copy of this logic. Change both.
#
# Standard library only. In a cell, small_graph is loaded first. In a script it is imported here.
if "StateGraph" not in globals():
    from small_graph import END, START, StateGraph
import json
import operator
import re
from typing import Annotated, TypedDict

ASK = "The floor lamp from order A-1042 arrived broken. Please refund it."
ORDERS = {"A-1042": {"item": "floor lamp", "paid": 60}, "A-1043": {"item": "desk lamp", "paid": 35}}
WORLD = {"refunds": []}    # the shop's own records
KEYS = {}                  # the shop's own memory of idempotency keys
CALLS = []                 # one entry per call to the model: how many messages it was sent


def reset():
    """A fresh shop, and no calls yet."""
    WORLD["refunds"] = []
    KEYS.clear()
    CALLS.clear()


def user(text):
    return {"role": "user", "content": text}


# ---------- 1. the stand-in for the model ----------

def ask_model(messages, rule="full"):
    """The next message. It asks for the order, then for the refund, then it writes a closing sentence.

    `rule` is part of the instructions the agent works under: "full" pays the whole price back, "half" one half."""
    CALLS.append(len(messages))
    asked = {m["request"]["id"] for m in messages if m.get("request")}
    answered = {m["id"] for m in messages if m["role"] == "tool"}
    if answered - asked:
        raise ValueError("400: a tool result without the request it answers")
    if asked - answered:
        raise ValueError("400: a request without its result")
    questions = [i for i, m in enumerate(messages) if m["role"] == "user"]
    question, since = messages[questions[-1]]["content"], messages[questions[-1]:]
    results = {m["name"]: m["content"] for m in since if m["role"] == "tool"}
    order = re.search(r"A-\d+", question)
    if not order:
        earlier = [messages[i]["content"] for i in questions[:-1]]
        return {"role": "assistant", "content": f"Earlier you wrote: {' / '.join(earlier)}" if earlier else "I see no earlier message."}
    if "get_order" not in results:
        name, args = "get_order", {"order_id": order[0]}
    elif "refund_order" not in results and not results["get_order"].startswith("Error"):
        paid = json.loads(results["get_order"])["paid"]
        name, args = "refund_order", {"order_id": order[0], "amount": paid if rule == "full" else paid // 2}
    else:
        return {"role": "assistant", "content": f"Done: {results['refund_order']}." if "refund_order" in results else "I cannot find that order."}
    return {"role": "assistant", "content": "", "request": {"id": f"req-{len(CALLS)}", "name": name, "args": args}}


# ---------- 2. the tools ----------

def get_order(order_id):
    if order_id not in ORDERS:
        raise LookupError(f"no order {order_id}")
    return json.dumps(ORDERS[order_id])


def refund_order(order_id, amount):
    """Pays. It does not check whether money went back before."""
    paid = ORDERS[order_id]["paid"]
    if not 0 < amount <= paid:
        raise ValueError(f"amount must be from 1 to {paid}, got {amount}")
    WORLD["refunds"].append(amount)
    return f"refunded {amount} euros on {order_id}"


TOOLS = {"get_order": get_order, "refund_order": refund_order}


def run_tool(request):
    """Runs one request in the shop. Returns the message that carries its id. A failed tool is a result too."""
    try:
        content = TOOLS[request["name"]](**request["args"])
    except Exception as error:
        content = f"Error: {error}"
    return {"role": "tool", "id": request["id"], "name": request["name"], "content": content}


def run_tool_once(request, key):
    """The same, with an idempotency key for refunds. A key the shop has seen is answered from memory and pays nothing."""
    if request["name"] != "refund_order":
        return run_tool(request)
    if key not in KEYS:
        KEYS[key] = run_tool(request)
    return {**KEYS[key], "id": request["id"]}


def paid_out():
    """Every refund the shop has made, in order."""
    return list(WORLD["refunds"])


# ---------- 3. working versions of what lesson 1 builds ----------

class State(TypedDict):
    messages: Annotated[list, operator.add]      # an update is appended
    model_calls: Annotated[int, operator.add]    # an update is added up
    rule: str                                    # an update replaces


def model(state):
    return {"messages": [ask_model(state["messages"], state.get("rule", "full"))], "model_calls": 1}


def tools(state):
    return {"messages": [run_tool(state["messages"][-1]["request"])]}


def route(state):
    return "tools" if state["messages"][-1].get("request") else END


def build_agent(checkpointer=None, tools=tools, schema=State):
    g = StateGraph(schema)
    g.add_node("model", model)
    g.add_node("tools", tools)
    g.add_edge(START, "model")
    g.add_conditional_edges("model", route, ["tools", END])
    g.add_edge("tools", "model")
    return g.compile(checkpointer=checkpointer)


def short(message):
    """One message on one line."""
    if message.get("request"):
        r = message["request"]
        return f"assistant asks {r['name']}({', '.join(str(v) for v in r['args'].values())})  {r['id']}"
    return f"{message['role']}: {message['content']}"


def print_history(graph, config):
    """The thread's checkpoints, oldest first."""
    print("id      from    source  step  next   last message")
    for s in reversed(list(graph.get_state_history(config))):
        messages = s.values["messages"]
        parent = s.parent_config["configurable"]["checkpoint_id"] if s.parent_config else "-"
        print(f"{s.config['configurable']['checkpoint_id']}  {parent:6}  {s.metadata['source']:6}  {s.metadata['step']:4}  "
              f"{(s.next or ('-',))[0].strip('_'):5}  {short(messages[-1])[:48] if messages else '(empty)'}")
