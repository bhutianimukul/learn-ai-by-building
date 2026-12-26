# Supplied for the lesson "LangGraph 4: tracing with LangSmith" (10-agents/langsmith-tracing).
#
# A SMALL TRACER OF OUR OWN, not LangSmith, and it shares no code with it. It borrows LangSmith's word "run" for one
# step, the names of the fields of a run, and the name `traceable`. Nothing is sent anywhere: runs go into the list RUNS.
#
# What it watches is the refund agent of the lessons LangGraph 1 to 3, on the stand-in for LangGraph (small_graph.py)
# with the stand-in for the model (graph_shop.py). NO MODEL RUNS. The clock is SIMULATED, and we chose every duration:
#
#   a model call        300 ms + 1 ms for 10 input tokens + 10 ms for each output token
#   its input tokens    700 for instructions and tools + 60 for each message
#   its output tokens   30 when it asks for a tool, 60 for the closing sentence
#   get_order           40 ms
#   refund_order        check_rules 120 ms, then pay. The first payment is refused after 400 ms ("busy"), the tool waits
#                       WAIT ms and pays again, 250 ms
#   each node           2 ms of its own
#
# Standard library only. In a cell, small_graph and graph_shop are loaded first. widgets/langsmith-tracing.js is a port.
import contextvars
import functools

if "build_agent" not in globals():
    import graph_shop
    from graph_shop import ASK, END, START, State, StateGraph, ask_model, get_order, refund_order, route, user
    _new_shop = graph_shop.reset
else:
    _new_shop = reset


class Clock:
    """A clock that moves only when the code says so."""
    time = 0

    def now(self):
        return self.time

    def sleep(self, ms):
        self.time += ms


CLOCK = Clock()
RUNS = []                                                     # every run, in the order they STARTED
CURRENT = contextvars.ContextVar("current run", default=None)    # the run whose code is being executed now


def start_run(name, run_type, parent, inputs=None, metadata=None):
    """A new run, already in RUNS. Without a parent it is the root of a new trace."""
    number = f"r{len(RUNS) + 1:02}"
    run = {"id": number, "name": name, "run_type": run_type,
           "parent_run_id": parent["id"] if parent else None,
           "trace_id": parent["trace_id"] if parent else number,       # LangSmith too: the id of the root run
           "start_time": CLOCK.now(), "end_time": None, "inputs": inputs, "outputs": None, "error": None,
           "metadata": dict(metadata or {}), "total_tokens": 0}
    RUNS.append(run)
    return run


def traceable(run_type="chain", name=None):
    """A decorator: every call of the function becomes a run."""
    def wrap(function):
        @functools.wraps(function)
        def traced(*args, **kwargs):
            run = start_run(name or function.__name__, run_type, CURRENT.get(), args)
            token = CURRENT.set(run)
            try:
                run["outputs"] = function(*args, **kwargs)
                return run["outputs"]
            except Exception as error:
                run["error"] = f"{type(error).__name__}: {error}"
                raise
            finally:
                CURRENT.reset(token)
                run["end_time"] = CLOCK.now()
        return traced
    return wrap


# ---------- the agent that is traced ----------

class Busy(Exception):
    pass


def handle_ticket(text=ASK, traceable=traceable, wait=1500, instructions=700, skip=(), new_thread=()):
    """One ticket through the graph, traced with the given decorator. Returns the last message.

    wait        how long refund_order waits before it tries a refused payment again
    instructions  tokens of instructions and tools in every model call
    skip        names of functions that nobody decorated
    new_thread  names of functions that run with an EMPTY context, as in a new thread that was not given one"""
    RUNS.clear()
    CLOCK.time = 0
    _new_shop()
    attempts = []

    def trace(run_type, function):
        name = function.__name__
        out = function if name in skip else traceable(run_type, name)(function)
        if name in new_thread:
            return lambda *args: contextvars.Context().run(out, *args)
        return out

    def call_model(messages):
        reply = ask_model(messages)
        tokens_in, tokens_out = instructions + 60 * len(messages), 30 if reply.get("request") else 60
        CLOCK.sleep(300 + tokens_in // 10 + 10 * tokens_out)
        run = CURRENT.get()
        if run and run["name"] == "call_model":
            run["total_tokens"] = tokens_in + tokens_out
        return reply

    def look_up(order_id):
        CLOCK.sleep(40)
        return get_order(order_id)

    def check_rules(order_id):
        CLOCK.sleep(120)
        return "a broken item may be refunded in full"

    def pay(order_id, amount):
        attempts.append(amount)
        CLOCK.sleep(400 if len(attempts) == 1 else 250)
        if len(attempts) == 1:
            raise Busy("the payment service is busy, try again")
        return refund_order(order_id, amount)

    look_up.__name__ = "get_order"
    call_model, look_up = trace("llm", call_model), trace("tool", look_up)
    check_rules, pay = trace("retriever", check_rules), trace("tool", pay)

    def refund(order_id, amount):
        check_rules(order_id)
        while True:
            try:
                return pay(order_id, amount)
            except Busy:
                CLOCK.sleep(wait)                              # nobody sees this line in the trace

    refund.__name__ = "refund_order"
    shop = {"get_order": look_up, "refund_order": trace("tool", refund)}

    def model(state):
        CLOCK.sleep(2)
        return {"messages": [call_model(state["messages"])], "model_calls": 1}

    def tools(state):
        CLOCK.sleep(2)
        request = state["messages"][-1]["request"]
        content = shop[request["name"]](*request["args"].values())
        return {"messages": [{"role": "tool", "id": request["id"], "name": request["name"], "content": content}]}

    g = StateGraph(State)
    g.add_node("model", trace("chain", model))
    g.add_node("tools", trace("chain", tools))
    g.add_edge(START, "model")
    g.add_conditional_edges("model", route, ["tools", END])
    g.add_edge("tools", "model")
    graph = g.compile()

    def refund_agent(text):
        return graph.invoke({"messages": [user(text)], "rule": "full"})["messages"][-1]["content"]

    return trace("chain", refund_agent)(text)


# ---------- reading the runs ----------

def ms(run):
    return run["end_time"] - run["start_time"]


def dotted_order(run, runs=None):
    """The start and id of every run from the root down to this one. Sorted as text, a trace comes out as a tree."""
    by_id = {r["id"]: r for r in (RUNS if runs is None else runs)}
    own = f"{run['start_time']:06}Z{run['id']}"
    parent = by_id.get(run["parent_run_id"])
    return f"{dotted_order(parent, runs)}.{own}" if parent else own


def self_time(run, runs=None):
    """The run's own milliseconds: its length without its direct children. They never overlap in this agent."""
    return ms(run) - sum(ms(r) for r in (RUNS if runs is None else runs) if r["parent_run_id"] == run["id"])


def print_tree(runs=None):
    runs = RUNS if runs is None else runs
    print("    ms   self")
    for run in sorted(runs, key=lambda r: dotted_order(r, runs)):
        depth = dotted_order(run, runs).count(".")
        print(f"{ms(run):6} {self_time(run, runs):6}  {'  ' * depth}{run['name']} [{run['run_type']}]"
              + (f"  ERROR {run['error']}" if run["error"] else ""))
