# Supplied for the lesson "LangGraph 3: human approval".
#
# Pauses for the graphs of small_graph.py: interrupt(), Command(resume=...) and a graph that understands both.
#
# A STAND-IN, like small_graph: written for this lesson, not LangGraph, and it shares no code with it. It follows the steps
# that the LangGraph docs describe under "Interrupts" and the source of version 1.3.6, both read on 26 December 2026:
# interrupt() stops a node with an exception, the question is saved beside the checkpoint, and a resume runs the node again
# from its first line, with the answers matched to the questions by their position.
#
# What it leaves out: response schemas, streaming, subgraphs, Command(update=..., goto=...), interrupt_before and
# interrupt_after, and a resume at an older checkpoint. The ids of our questions are short names. LangGraph's are hashes.
#
# widgets/langgraph-human-approval.js holds a small copy of this logic. Change both.
#
# Standard library only. In a cell, small_graph and graph_shop are loaded first. In a script they are imported here.
if "CompiledGraph" not in globals():
    from small_graph import CompiledGraph, EmptyInputError, StateSnapshot
if "build_agent" not in globals():
    from graph_shop import State, build_agent, run_tool
from collections import namedtuple

Interrupt = namedtuple("Interrupt", "value id")
PausedSnapshot = namedtuple("PausedSnapshot", StateSnapshot._fields + ("interrupts",))
NOW = {}    # the node that is running: its name, its saved answers, and how many questions it has asked so far


class GraphInterrupt(Exception):
    """Stops a node. In LangGraph too it is an Exception, so a broad `except` catches it."""


class Command:
    """What you pass to invoke() to answer: Command(resume=value), or Command(resume={question id: value})."""

    def __init__(self, resume):
        self.resume = resume


def interrupt(value):
    """Asks a person. With no answer yet it stops the node. When the node runs again, it returns the answer."""
    if not NOW:
        raise RuntimeError("interrupt() works only inside a node of a running graph")
    place = NOW["asked"]
    NOW["asked"] += 1
    if place < len(NOW["answers"]):
        return NOW["answers"][place]
    raise GraphInterrupt(value)


class PausingGraph(CompiledGraph):
    """A compiled graph whose nodes may call interrupt()."""

    def __init__(self, builder, checkpointer):
        super().__init__(builder, checkpointer)
        self.asks, self.answers = {}, {}
        self.starts = []                                  # every node that this process started, also the ones that stopped
        inner = type(builder)(builder.schema)
        inner.__dict__.update(builder.__dict__)
        inner.nodes = {name: self._watched(name, function) for name, function in builder.nodes.items()}
        self.b = inner

    def _watched(self, name, function):
        def run(state):
            self.starts.append(name)
            # An answer belongs to this one start. If the graph comes back to the node later, it asks again.
            NOW.update(name=name, answers=self.answers.pop(name, []), asked=0)
            try:
                return function(state)
            except GraphInterrupt as pause:
                self.asks[name] = pause.args[0]
                raise
            finally:
                NOW.clear()
        return run

    # Questions and answers are stored beside the checkpoint, in the same table as pending writes.

    def _stored(self, thread_id, checkpoint_id):
        found = self.saver.get_writes(thread_id, checkpoint_id)
        return found.get("?asks", {}), found.get("?answers", {})

    def _waiting(self, thread_id, record):
        asks, answers = self._stored(thread_id, record["id"])
        return [Interrupt(value, f"q-{record['id'][3:]}-{name}-{len(answers.get(name, []))}") for name, value in sorted(asks.items())]

    def invoke(self, given, config=None):
        where = (config or {}).get("configurable", {})
        thread_id = where.get("thread_id")
        self.asks, self.answers = {}, {}
        newest = self.saver.get(thread_id) if self.saver and thread_id else None
        if isinstance(given, Command):
            if not self.saver:
                raise RuntimeError("Cannot use Command(resume=...) without checkpointer")
            if where.get("checkpoint_id"):
                raise NotImplementedError("this stand-in resumes only the newest checkpoint of a thread")
            if newest is None:
                raise EmptyInputError("this thread has no checkpoint: is it the right thread_id?")
            waiting = self._waiting(thread_id, newest)
            asks, answers = self._stored(thread_id, newest["id"])
            by_id = isinstance(given.resume, dict) and bool(given.resume) and all(str(k).startswith("q-") for k in given.resume)
            if not by_id and len(waiting) > 1:
                raise RuntimeError("When there are multiple pending interrupts, you must specify the interrupt id when resuming.")
            for name, question in zip(sorted(asks), waiting):
                if not by_id or question.id in given.resume:
                    answers.setdefault(name, []).append(given.resume[question.id] if by_id else given.resume)
                    asks.pop(name)                        # answered: it waits no longer
            self.saver.put_writes(thread_id, newest["id"], {"?asks": asks, "?answers": answers})
            given = None
        if given is None and newest and not where.get("checkpoint_id"):
            finished = self.saver.get_writes(thread_id, newest["id"])       # these nodes are not run again
            self.answers = {name: said for name, said in self._stored(thread_id, newest["id"])[1].items() if name not in finished}
        try:
            return super().invoke(given, config)
        except GraphInterrupt:
            if not self.saver:
                raise RuntimeError("interrupt() needs a checkpointer") from None
            newest = self.saver.get(thread_id)
            _, answers = self._stored(thread_id, newest["id"])
            self.saver.put_writes(thread_id, newest["id"], {"?asks": self.asks, "?answers": answers})
            return {**newest["values"], "__interrupt__": self._waiting(thread_id, newest)}

    def get_state(self, config):
        snapshot = super().get_state(config)
        where = config["configurable"]
        record = self.saver.get(where["thread_id"], where.get("checkpoint_id"))
        return PausedSnapshot(*snapshot, tuple(self._waiting(where["thread_id"], record)) if record else ())


def card(request):
    """What the person sees: the exact action, taken from the request."""
    return {"tool": request["name"], **request["args"]}


def said_no(request, reason):
    """The result of a request that did not run."""
    return {"role": "tool", "id": request["id"], "name": request["name"], "content": f"nothing was refunded. Reason: {reason}"}


def ask_first(state):
    """A working version of what step 2 of the lesson builds: the node `tools`, with a question before a refund."""
    request = state["messages"][-1]["request"]
    if request["name"] == "refund_order":
        answer = interrupt(card(request))
        if answer["decision"] != "approve":
            return {"messages": [said_no(request, answer["reason"])]}
    return {"messages": [run_tool(request)]}


def pausing_agent(checkpointer, tools=ask_first, schema=State):
    """The refund agent of the two lessons before, in a graph that can wait."""
    return PausingGraph(build_agent(checkpointer, tools=tools, schema=schema).b, checkpointer)
