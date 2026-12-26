# Supplied for the lessons "LangGraph 1: state, nodes, edges" and "LangGraph 2: checkpoints and time travel".
#
# A STAND-IN FOR LANGGRAPH, written for these two lessons. It is not LangGraph and shares no code with it. It has the
# same names and does the same steps for the small part that the lessons use, so that a graph can run in a browser.
# Checked against the LangGraph docs and the source of version 1.3.6, both read on 26 December 2026.
#
# What it leaves out, among other things: real parallelism (nodes of one super-step run one after the other, each on the
# same snapshot of the state), async, streaming, retries, Send, Command, interrupts, subgraphs and durability modes.
#
# widgets/small-graph.js holds a copy of this logic. Change both.
#
# Standard library only.
import copy
import json
import sqlite3
from collections import namedtuple
from typing import get_args, get_origin, get_type_hints

START, END = "__start__", "__end__"


class InvalidUpdateError(Exception):
    pass


class GraphRecursionError(RecursionError):
    pass


class EmptyInputError(Exception):
    pass


# ---------- state: which keys have a reducer ----------

def reducers_of(schema):
    """{key: reducer} for every key declared as Annotated[type, reducer]."""
    hints = get_type_hints(schema, include_extras=True)
    return {key: hint.__metadata__[-1] for key, hint in hints.items() if hasattr(hint, "__metadata__")}


def empty_values(schema):
    """A key with a reducer starts at its type's empty value: [] for a list, 0 for an int. Other keys do not exist yet."""
    hints = get_type_hints(schema, include_extras=True)
    out = {}
    for key in reducers_of(schema):
        kind = get_args(hints[key])[0]
        out[key] = (get_origin(kind) or kind)()
    return out


# ---------- the builder ----------

class StateGraph:
    def __init__(self, schema):
        self.schema, self.nodes, self.edges, self.joins, self.branches = schema, {}, [], [], {}

    def add_node(self, name, function=None):
        if function is None:                              # add_node(function): the name is the function's own
            name, function = name.__name__, name
        self.nodes[name] = function
        return self

    def add_edge(self, start, end):
        if isinstance(start, (list, tuple)):              # one edge from several nodes: wait for all of them
            self.joins.append((tuple(start), end))
        else:
            self.edges.append((start, end))
        return self

    def add_conditional_edges(self, start, route, path_map=None):
        self.branches.setdefault(start, []).append((route, path_map))
        return self

    def compile(self, checkpointer=None):
        starts = {a for a, _ in self.edges} | {a for many, _ in self.joins for a in many} | set(self.branches)
        ends = {b for _, b in self.edges} | {b for _, b in self.joins}
        for branches in self.branches.values():
            for _, path_map in branches:
                ends |= set(path_map.values() if isinstance(path_map, dict) else path_map or ())
        for name in sorted(starts - set(self.nodes) - {START}):
            raise ValueError(f"Found edge starting at unknown node '{name}'")
        if START not in starts:
            raise ValueError("Graph must have an entrypoint: add at least one edge from START to another node")
        for name in sorted(ends - set(self.nodes) - {END}):
            raise ValueError(f"Found edge ending at unknown node '{name}'")
        return CompiledGraph(self, checkpointer)


# ---------- the engine ----------

StateSnapshot = namedtuple("StateSnapshot", "values next config metadata parent_config")


def thread_config(thread_id, checkpoint_id=None):
    where = {"thread_id": thread_id}
    if checkpoint_id:
        where["checkpoint_id"] = checkpoint_id
    return {"configurable": where}


class CompiledGraph:
    def __init__(self, builder, checkpointer):
        self.b, self.saver, self.reducers = builder, checkpointer, reducers_of(builder.schema)
        self.keys = set(get_type_hints(builder.schema))
        self.log = []                                     # one entry per super-step of the last run

    # ----- the three parts of a super-step -----

    def _merge(self, values, updates):
        """Applies the updates of one super-step. `updates` is a list of (node, update), in the order of the names."""
        values, plain = copy.deepcopy(values), {}
        for node, update in updates:
            if update is None:
                continue
            if not isinstance(update, dict):
                raise InvalidUpdateError(f"Expected dict, got {update!r}")
            for key, value in update.items():
                if key not in self.keys:
                    continue                              # as in LangGraph 1.3.6: an unknown key is dropped without a word
                if key in self.reducers:
                    values[key] = self.reducers[key](values[key], copy.deepcopy(value))
                elif key in plain:
                    raise InvalidUpdateError(f"At key '{key}': Can receive only one value per step. "
                                             "Use an Annotated key to handle multiple values.")
                else:
                    plain[key] = copy.deepcopy(value)
        return {**values, **plain}

    def _after(self, ran, values, waiting):
        """The nodes to run next, once the nodes in `ran` are done and their updates are in `values`."""
        found = {b for a, b in self.b.edges if a in ran}
        for name in ran:
            for route, path_map in self.b.branches.get(name, []):
                went = route(copy.deepcopy(values))
                for target in went if isinstance(went, (list, tuple)) else [went]:
                    target = path_map[target] if isinstance(path_map, dict) else target
                    if target not in self.b.nodes and target != END:
                        raise ValueError(f"the route after '{name}' returned {target!r}, which is not a node")
                    found.add(target)
        waiting = {k: list(v) for k, v in waiting.items()}
        for i, (many, end) in enumerate(self.b.joins):
            seen = set(waiting.get(str(i), [])) | (set(many) & set(ran))
            if seen == set(many):
                found.add(end)
                seen = set()
            waiting[str(i)] = sorted(seen)
        return tuple(sorted(found - {END})), waiting

    def _save(self, thread_id, record):
        if self.saver:
            record["id"] = self.saver.put(thread_id, record)
        return record

    # ----- run -----

    def invoke(self, given, config=None):
        config = config or {}
        where, limit = config.get("configurable", {}), config.get("recursion_limit", 10007)
        thread_id, addressed = where.get("thread_id"), where.get("checkpoint_id")
        if self.saver and not thread_id:
            raise ValueError("Checkpointer requires a thread_id in config['configurable']")
        self.log = []
        now = self.saver.get(thread_id, addressed) if self.saver else None
        writes = {}
        if given is not None:                             # new input: applied to the saved state, from START
            values = now["values"] if now else empty_values(self.b.schema)
            step = now["step"] + 1 if now else -1
            now = self._save(thread_id, {"values": values, "next": (START,), "source": "input", "step": step, "waiting": {},
                                         "ran": (), "parent": now["id"] if now else None, "given": given})
        elif now is None:
            raise EmptyInputError("Received no input for __start__")
        elif addressed:                                   # time travel: a branch of its own
            if now["next"] and (now["source"] not in ("update", "fork") or self.saver.get(thread_id)["id"] != now["id"]):
                now = self._save(thread_id, {**now, "source": "fork", "step": now["step"] + 1, "parent": now["id"]})
        else:                                             # resume: what finished in the broken super-step is not run again
            writes = self.saver.get_writes(thread_id, now["id"])

        done = 0
        while now["next"]:
            if now["next"] == (START,):
                updates, ran = [(START, now["given"])], (START,)
            else:
                if done == limit:
                    raise GraphRecursionError(f"Recursion limit of {limit} reached without hitting a stop condition.")
                done += 1
                ran, updates, failed = now["next"], [], None
                for name in ran:                          # every node reads the same snapshot
                    if name not in self.b.nodes:
                        raise ValueError(f"the saved run wants to enter '{name}', and this graph has no such node")
                    if name in writes:
                        updates.append((name, writes[name]))
                        continue
                    try:
                        updates.append((name, self.b.nodes[name](copy.deepcopy(now["values"]))))
                    except Exception as error:
                        failed = failed or error
                if failed:                                # none of this step's updates reach the state
                    if self.saver:
                        self.saver.put_writes(thread_id, now["id"], dict(updates))
                    raise failed
                writes = {}
            values = self._merge(now["values"], updates)
            following, waiting = self._after(ran, values, now["waiting"])
            if ran != (START,):
                self.log.append({"nodes": ran, "updates": dict(updates), "values": values, "next": following})
            now = self._save(thread_id, {"values": values, "next": following, "source": "loop", "step": now["step"] + 1,
                                         "waiting": waiting, "ran": ran, "parent": now.get("id"), "given": None})
        return copy.deepcopy(now["values"])

    # ----- look back, and change -----

    def _snapshot(self, thread_id, r):
        return StateSnapshot(r["values"], tuple(r["next"]), thread_config(thread_id, r["id"]),
                             {"source": r["source"], "step": r["step"]}, thread_config(thread_id, r["parent"]) if r["parent"] else None)

    def get_state(self, config):
        where = config["configurable"]
        record = self.saver.get(where["thread_id"], where.get("checkpoint_id"))
        return self._snapshot(where["thread_id"], record) if record else StateSnapshot({}, (), config, None, None)

    def get_state_history(self, config):
        """Newest first."""
        thread_id = config["configurable"]["thread_id"]
        for record in self.saver.list(thread_id):
            yield self._snapshot(thread_id, record)

    def update_state(self, config, values, as_node=None):
        """Saves a new checkpoint, as if `as_node` had returned `values`. It changes no old one. Returns its config."""
        where = config["configurable"]
        old = self.saver.get(where["thread_id"], where.get("checkpoint_id"))
        if as_node is None:
            if old is None or len(old["ran"]) != 1:
                raise InvalidUpdateError("Ambiguous update, specify as_node")
            as_node = old["ran"][0]
        base = old or {"values": empty_values(self.b.schema), "step": -2, "waiting": {}, "id": None}
        merged = self._merge(base["values"], [(as_node, values)])
        following, waiting = self._after((as_node,), merged, base["waiting"])
        new = self._save(where["thread_id"], {"values": merged, "next": following, "source": "update", "step": base["step"] + 1,
                                              "waiting": waiting, "ran": (as_node,), "parent": base["id"], "given": None})
        return thread_config(where["thread_id"], new["id"])


# ---------- the checkpointer ----------

class SqliteSaver:
    """Every checkpoint is one row. Nothing is ever overwritten. LangGraph's savers have longer signatures."""

    def __init__(self, path=":memory:"):
        self.db = sqlite3.connect(path)
        self.db.execute("CREATE TABLE IF NOT EXISTS checkpoints (n INTEGER PRIMARY KEY AUTOINCREMENT, thread_id TEXT, "
                        "checkpoint_id TEXT, parent_id TEXT, record TEXT)")
        self.db.execute("CREATE TABLE IF NOT EXISTS writes (thread_id TEXT, checkpoint_id TEXT, writes TEXT)")
        self.db.commit()

    def put(self, thread_id, record):
        n = self.db.execute("SELECT COALESCE(MAX(n), 0) + 1 FROM checkpoints").fetchone()[0]
        checkpoint_id = f"cp-{n:03d}"                     # the ids sort by age, as LangGraph's do
        self.db.execute("INSERT INTO checkpoints VALUES (?, ?, ?, ?, ?)",
                        (n, thread_id, checkpoint_id, record["parent"], json.dumps({**record, "id": checkpoint_id})))
        self.db.commit()
        return checkpoint_id

    def _read(self, row):
        record = json.loads(row[0])
        return {**record, "next": tuple(record["next"]), "ran": tuple(record["ran"])}

    def get(self, thread_id, checkpoint_id=None):
        """The one with this id, or the newest of the thread. None when there is none."""
        if checkpoint_id:
            row = self.db.execute("SELECT record FROM checkpoints WHERE thread_id = ? AND checkpoint_id = ?",
                                  (thread_id, checkpoint_id)).fetchone()
        else:
            row = self.db.execute("SELECT record FROM checkpoints WHERE thread_id = ? ORDER BY checkpoint_id DESC LIMIT 1",
                                  (thread_id,)).fetchone()
        return self._read(row) if row else None

    def list(self, thread_id):
        rows = self.db.execute("SELECT record FROM checkpoints WHERE thread_id = ? ORDER BY checkpoint_id DESC", (thread_id,))
        return [self._read(row) for row in rows.fetchall()]

    def put_writes(self, thread_id, checkpoint_id, writes):
        old = self.get_writes(thread_id, checkpoint_id)
        self.db.execute("INSERT INTO writes VALUES (?, ?, ?)", (thread_id, checkpoint_id, json.dumps({**old, **writes})))
        self.db.commit()

    def get_writes(self, thread_id, checkpoint_id):
        row = self.db.execute("SELECT writes FROM writes WHERE thread_id = ? AND checkpoint_id = ? ORDER BY rowid DESC LIMIT 1",
                              (thread_id, checkpoint_id)).fetchone()
        return json.loads(row[0]) if row else {}


class InMemorySaver(SqliteSaver):
    """The same tables, gone with the process."""

    def __init__(self):
        super().__init__(":memory:")
