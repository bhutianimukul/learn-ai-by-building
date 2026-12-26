# Supplied for the lesson "Patterns 5c: code as the action" (10-agents/code-as-action).
#
#   1. The world: up to 20 services with invented numbers, and four tools that read or change it.
#   2. One question, answered in three ways: one tool call per reply, all calls that are known at once in one
#      reply, or a short program. The model is a STAND-IN: the calls and the programs were written by us. The
#      tools, the programs and the token counts are real, that is, they run here.
#   3. Working versions of what the lesson builds.
#
# Tokens are an ESTIMATE: characters of the JSON text / 4, rounded up. The widget copies the logic and reads the
# same JSON: change both together. Standard library only.
import json

DATA = json.loads(r'''
{
 "names": ["auth", "billing", "cart", "catalog", "email", "images", "invoices", "login", "media", "orders",
           "payments", "pricing", "profiles", "queue", "reports", "reviews", "search", "shipping", "stock", "tax"],
 "task": "Which services have at least twice as many errors per hour since their last deploy as before it?",
 "tools": [
  {"name": "list_services", "description": "The names of all services.", "params": [], "returns": "a list of names"},
  {"name": "last_deploy", "description": "The hour of the last deploy of one service, counted from the start of the log.", "params": ["service"], "returns": "{\"service\": name, \"hour\": number}"},
  {"name": "errors_per_hour", "description": "The number of errors in each hour of the log, oldest first.", "params": ["service"], "returns": "{\"service\": name, \"errors\": [numbers]}"},
  {"name": "open_ticket", "description": "Open a ticket for the team that owns a service.", "params": ["service"], "returns": "the ticket number"}
 ],
 "run_program": "Run a short Python program. It can call the functions below. Only what it prints comes back to you.",
 "program_1": "for service in list_services():\n    hour = last_deploy(service)[\"hour\"]\n    errors = errors_per_hour(service)[\"errors\"]\n    before, since = errors[:hour], errors[hour:]\n    if sum(since) / len(since) >= 2 * sum(before) / len(before):\n        print(service)\n",
 "program_2": "for service in list_services():\n    hour = last_deploy(service).get(\"hour\")\n    if hour is None:\n        continue\n    errors = errors_per_hour(service)[\"errors\"]\n    before, since = errors[:hour], errors[hour:]\n    if sum(since) / len(since) >= 2 * sum(before) / len(before):\n        print(service)\n",
 "loud": "for service in list_services():\n    print(last_deploy(service), errors_per_hour(service))\n"
}
''')
NAMES, TASK, TOOLS = DATA["names"], DATA["task"], DATA["tools"]
PROGRAM_1, PROGRAM_2, LOUD = DATA["program_1"], DATA["program_2"], DATA["loud"]

WORLD = {"services": 10, "hours": 24}
RUNS = []        # every tool that ran: (name, service or None)
TICKETS = []     # every ticket that was opened


def reset(services=10, hours=24):
    WORLD.update(services=services, hours=hours)
    RUNS.clear()
    TICKETS.clear()


def _deploy(i):
    return None if i % 10 == 6 else WORLD["hours"] // 4 + (i * 5) % (WORLD["hours"] // 2 + 1)


def _errors(i):
    """Invented numbers, the same on every run. Services 1, 5, 9, 13 and 17 got much worse, 3, 7, 11 ... a little."""
    base, hour, out = 4 + (i * 3) % 5, _deploy(i), []
    for h in range(WORLD["hours"]):
        n = base + (h * (i + 2)) % 3
        if hour is not None and h >= hour:
            n += 2 * base + 2 if i % 4 == 1 else base * 3 // 5 if i % 4 == 3 else 0
        out.append(n)
    return out


def run_tool(name, args):
    """What the program around the model does with one tool request."""
    service = args.get("service")
    if name != "list_services" and service not in NAMES[:WORLD["services"]]:
        raise ValueError(f"no service named {service!r}")
    RUNS.append((name, service))
    if name == "list_services":
        return NAMES[:WORLD["services"]]
    i = NAMES.index(service)
    if name == "last_deploy":
        return {"service": service, "hour": _deploy(i)} if _deploy(i) is not None else {"service": service, "note": "never deployed"}
    if name == "errors_per_hour":
        return {"service": service, "errors": _errors(i)}
    TICKETS.append(service)
    return f"T-{len(TICKETS)}"


def estimate(value):
    """Tokens, roughly: characters of the JSON text / 4. Not a tokenizer."""
    return -(-len(json.dumps(value)) // 4)


# ---------- working versions of what the lesson builds ----------

def as_function(tool):
    """A Python function that sends a tool request, so that a program can call the tool by its name."""
    def call(*values, **named):
        return run_tool(tool["name"], {**dict(zip(tool["params"], values)), **named})
    return call


def stub(tool):
    """The one line about a tool that the model reads."""
    return f"{tool['name']}({', '.join(tool['params'])}) -> {tool['returns']}  # {tool['description']}"


ALLOWED = {f.__name__: f for f in (len, sum, min, max, sorted, range, enumerate, zip, round, abs, any, all, list, dict, set, tuple, str, int, float)}


def line_of(error):
    """The line of the program at which it failed."""
    trace, line = error.__traceback__, getattr(error, "lineno", None)
    while trace:
        if trace.tb_frame.f_code.co_filename == "<program>":
            line = trace.tb_lineno
        trace = trace.tb_next
    return line


def run_program(code, functions):
    """Run the program. Returns the text for the model: what it printed, and the error if there was one.

    NOT a sandbox: only a few built-in functions are offered, but determined code gets around that.
    """
    printed = []
    space = {"__builtins__": {**ALLOWED, "print": lambda *a: printed.append(" ".join(map(str, a)))}, **functions}
    try:
        exec(compile(code, "<program>", "exec"), space)
    except Exception as error:
        printed.append(f"Error in line {line_of(error)}: {type(error).__name__}: {error}")
    return "\n".join(printed)


def tool_definitions():
    return [{"name": t["name"], "description": f"{t['description']} Returns {t['returns']}.",
             "input_schema": {"type": "object", "properties": {p: {"type": "string"} for p in t["params"]}, "required": t["params"]}} for t in TOOLS]


def program_definition():
    return [{"name": "run_program", "description": DATA["run_program"] + "\n" + "\n".join(stub(t) for t in TOOLS),
             "input_schema": {"type": "object", "properties": {"code": {"type": "string"}}, "required": ["code"]}}]


def _asks(calls, first):
    return {"role": "assistant", "content": [{"type": "tool_use", "id": f"call_{first + k:02}", "name": n, "input": a} for k, (n, a) in enumerate(calls)]}


def _results(texts, first):
    return {"role": "user", "content": [{"type": "tool_result", "tool_use_id": f"call_{first + k:02}", "content": t} for k, t in enumerate(texts)]}


def _final(found):
    return {"role": "assistant", "content": "Since their last deploy: " + (", ".join(found) or "none") + "."}


def worse():
    """The right answer, computed directly."""
    found = []
    for i, name in enumerate(NAMES[:WORLD["services"]]):
        hour, errors = _deploy(i), _errors(i)
        if hour is not None and sum(errors[hour:]) / (len(errors) - hour) >= 2 * sum(errors[:hour]) / hour:
            found.append(name)
    return found


def by_calls(together=False):
    """The whole conversation when the model asks for tools. We GIVE it the right answer at the end."""
    messages, n = [{"role": "user", "content": TASK}], 1
    names = NAMES[:WORLD["services"]]
    rounds = [[("list_services", {})]]
    rest = [(tool, {"service": s}) for s in names for tool in ("last_deploy", "errors_per_hour")]
    rounds += [rest] if together else [[c] for c in rest]
    for calls in rounds:
        messages += [_asks(calls, n), _results([json.dumps(run_tool(*c)) for c in calls], n)]
        n += len(calls)
    return messages + [_final(worse())]


def by_program(programs=(PROGRAM_1, PROGRAM_2)):
    """The whole conversation when the model writes programs. It goes on to the next one only after an error."""
    messages, functions = [{"role": "user", "content": TASK}], {t["name"]: as_function(t) for t in TOOLS}
    for n, code in enumerate(programs, 1):
        text = run_program(code, functions)
        messages += [_asks([("run_program", {"code": code})], n), _results([text], n)]
        if "Error in line" not in text:
            break
    return messages + [_final(worse())]


def stand_in(messages):
    """Plays the model in step 3. First program 1. After an error, program 2. After a clean result, an answer made of it."""
    results = [m["content"][0]["content"] for m in messages if m["role"] == "user" and isinstance(m["content"], list)]
    if results and "Error in line" not in results[-1]:
        return _final(results[-1].split("\n") if results[-1] else [])
    return _asks([("run_program", {"code": PROGRAM_2 if results else PROGRAM_1})], len(results) + 1)


def result_message(call, text):
    """The message that carries a tool's result back to the model."""
    return {"role": "user", "content": [{"type": "tool_result", "tool_use_id": call["id"], "content": text}]}


def bill(messages, tools):
    """Every model call reads the definitions and the whole list so far again."""
    calls = tokens_in = tokens_out = 0
    for i, message in enumerate(messages):
        if message["role"] == "assistant":
            calls += 1
            tokens_in += estimate(tools) + estimate(messages[:i])
            tokens_out += estimate(message)
    return {"model_calls": calls, "in": tokens_in, "out": tokens_out}


def three_ways(services=10, hours=24, loud=False):
    """The bills of the three ways, for the lesson's widget."""
    out = {}
    for name, make, tools in (("one by one", by_calls, tool_definitions()), ("together", lambda: by_calls(True), tool_definitions()),
                              ("program", lambda: by_program((LOUD,) if loud else (PROGRAM_1, PROGRAM_2)), program_definition())):
        reset(services, hours)
        out[name] = {**bill(make(), tools), "tool_runs": len(RUNS)}
    return out
