# Supplied for the lesson "Checkpoints and resuming" (10-agents/checkpoints-and-resuming).
#
# One agent run in the shop of shop_world.py that can be killed at any moment and started again.
#
#   1. A STAND-IN for the model: a fixed list of five replies that we wrote. No model runs. Like a real API it
#      gives every reply a new request id, also when it is asked the same thing twice.
#   2. A way to die: tick() marks a moment, and plan_crash(n) kills the run at moment n.
#   3. Working versions of what the lesson builds: save, load, run, kill_and_resume, run_tool_once.
#
# What survives a crash: the file, and the world (the shop's database). What does not: every Python variable of run().
#
# widgets/checkpoints-and-resuming.js holds a copy of this logic. Change both.
#
# Standard library only. In a cell, shop_world is loaded first. In a script it is imported here.
if "fresh_world" not in globals():
    from shop_world import call, fresh_world, play
import json
import os
import tempfile

RUN_ID = "run-7"
PATH = os.path.join(tempfile.gettempdir(), "run-7.json")
REQUEST = "The floor lamp from order A-1042 arrived broken. Please refund it and confirm by email."

# ---------- 1. the stand-in for the model ----------

SCRIPT = [
    ("I'll look at the order.", "get_order", {"order_id": "A-1042"}),
    ("I'll read the policy.", "read_policy", {}),
    ("60 euros are due.", "refund_order", {"order_id": "A-1042", "amount": 60}),
    ("I'll tell the customer.", "send_email", {"customer": "C-7", "text": "We have refunded 60 euros for your floor lamp."}),
    ("Done. I refunded 60 euros and sent an email.", None, None),
]
CALLS = []       # one entry for every call to the model, over all processes: the bill


def waiting(messages):
    """The requests at the end of the list that have no result yet."""
    last = messages[-1]
    return [b for b in last["content"] if b["type"] == "tool_use"] if last["role"] == "assistant" else []


def finished(messages):
    return messages[-1]["role"] == "assistant" and not waiting(messages)


def ask_model(messages):
    """The next reply of the script. The id is new on every call, as with a real API."""
    if waiting(messages):
        raise ValueError("400: every tool_use needs a tool_result before the model is called again")
    text, name, arguments = SCRIPT[sum(m["role"] == "assistant" for m in messages)]
    CALLS.append(name or "answer")
    content = [{"type": "text", "text": text}]
    if name:
        content.append({"type": "tool_use", "id": f"toolu_{len(CALLS):02d}", "name": name, "input": arguments})
    return {"role": "assistant", "content": content}


def answer_of(messages):
    return messages[-1]["content"][0]["text"]


# ---------- the tools ----------

WRITES = {"refund_order", "cancel_order", "send_email"}


def run_tool(world, request):
    """Runs one request in the shop. Returns the result block that carries its id."""
    step = play([call(request["name"], **request["input"])], world)[0]
    return {"type": "tool_result", "tool_use_id": request["id"], "content": step["result"], "is_error": not step["ok"]}


# ---------- 2. a way to die ----------

class Killed(BaseException):
    """The process is gone. A BaseException, so that no `except Exception` can survive it."""


MOMENTS = []                   # the name of every moment the current process has passed
_crash = {"at": None}


def plan_crash(point):
    """The next process dies at its moment number `point`. None: it lives."""
    _crash["at"] = point
    MOMENTS.clear()


def tick(name):
    MOMENTS.append(name)
    if len(MOMENTS) == _crash["at"]:
        raise Killed(name)


# ---------- 3. working versions of what the lesson builds ----------

def save(path, messages):
    """Writes a new file beside the old one, then swaps the two in one step."""
    with open(path + ".tmp", "w", encoding="utf-8") as f:
        json.dump(messages, f)
        f.flush()
        os.fsync(f.fileno())
    os.replace(path + ".tmp", path)


def load(path):
    """What the last process left behind. None when there is nothing."""
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def run(path, world, tool=run_tool):
    """The loop with a save after every step. A new process calls it with the same path and goes on."""
    messages = load(path) or [{"role": "user", "content": REQUEST}]
    while not finished(messages):
        asked = waiting(messages)
        if asked:                                             # answer what is waiting first
            messages.append({"role": "user", "content": [tool(world, r) for r in asked]})
            tick("tool ran")
        else:
            messages.append(ask_model(messages))
            tick("reply arrived")
        save(path, messages)
        tick("saved")
    return answer_of(messages)


def run_unsaved(path, world, tool=run_tool):
    """The same loop without a file. A new process starts from the customer's message."""
    messages = [{"role": "user", "content": REQUEST}]
    while not finished(messages):
        asked = waiting(messages)
        if asked:
            messages.append({"role": "user", "content": [tool(world, r) for r in asked]})
            tick("tool ran")
        else:
            messages.append(ask_model(messages))
            tick("reply arrived")
        tick("not saved")
    return answer_of(messages)


def start_clean():
    """No file, no bill, no crash planned. Forgets everything of the run before."""
    for name in (PATH, PATH + ".tmp"):
        if os.path.exists(name):
            os.remove(name)
    CALLS.clear()
    NOTEBOOK.clear()
    plan_crash(None)


def kill_and_resume(loop, point, tool=run_tool):
    """Kills the run at one moment, starts a new process, and counts what the outside world has seen."""
    start_clean()
    world = fresh_world()                     # one shop. It does not care about our process
    plan_crash(point)
    died = None
    try:
        loop(PATH, world, tool)
    except Killed as moment:
        died = str(moment)
        plan_crash(None)
        loop(PATH, world, tool)               # a new process: the same file, the same shop
    return {"point": point, "died": died, "refunds": len(world["refunds"]), "emails": len(world["emails"]), "calls": len(CALLS)}


def crash_everywhere(loop, tool=run_tool):
    """One row for every moment at which the run can die."""
    start_clean()
    loop(PATH, fresh_world(), tool)
    return [kill_and_resume(loop, point, tool) for point in range(1, len(MOMENTS) + 1)]


def key_of(request):
    return f"{RUN_ID}:{request['id']}"


def run_tool_once(world, request, key=key_of):
    """The shop's side: an effect and its key are stored together, so a repeat is answered from memory."""
    if request["name"] not in WRITES:
        return run_tool(world, request)
    seen = world.setdefault("keys", {})
    if key(request) in seen:
        return {**seen[key(request)], "tool_use_id": request["id"]}
    result = run_tool(world, request)
    if not result["is_error"]:
        seen[key(request)] = result           # no tick between the two: they stand for one transaction
    return result


# ---------- Break it ----------

def run_per_round(path, world, tool=run_tool):
    """Saves once per round, after the tools. Half the writes."""
    messages = load(path) or [{"role": "user", "content": REQUEST}]
    while not finished(messages):
        messages.append(ask_model(messages))
        tick("reply arrived")
        if waiting(messages):
            messages.append({"role": "user", "content": [tool(world, r) for r in waiting(messages)]})
            tick("tool ran")
        save(path, messages)
        tick("saved")
    return answer_of(messages)


NOTEBOOK = {}       # our own table of finished requests. It survives a crash, and it is not in the shop's database


def note_first(world, request):
    """Writes "done" in our notebook, then acts."""
    if request["name"] not in WRITES:
        return run_tool(world, request)
    if request["id"] in NOTEBOOK:
        return {"type": "tool_result", "tool_use_id": request["id"], "content": "already done", "is_error": False}
    NOTEBOOK[request["id"]] = True
    tick("note written")
    return run_tool(world, request)


def note_last(world, request):
    """Acts, then writes "done" in our notebook."""
    if request["name"] not in WRITES:
        return run_tool(world, request)
    if request["id"] in NOTEBOOK:
        return {"type": "tool_result", "tool_use_id": request["id"], "content": "already done", "is_error": False}
    result = run_tool(world, request)
    tick("acted, no note yet")
    NOTEBOOK[request["id"]] = True
    return result
