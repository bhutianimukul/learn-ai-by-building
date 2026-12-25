# Supplied for the lesson "The loop" (10-agents/the-loop).
#
# An on-call helper, in three parts that the lesson keeps apart:
#
#   1. Three small tools of ours. They read a made-up record of three services. No AI.
#   2. A STAND-IN for the model: about 90 lines of rules, not a neural network and not a
#      recording. It takes and returns JSON in the shape of Anthropic's Messages API, and
#      it reads nothing but the messages list it is given. Change the list and it behaves
#      differently, which is what the lesson is about. Its sentences are written by us.
#   3. Working versions of what the lesson builds (run_all, run, pending, next_move).
#
# Standard library only.
import json
import re

# ---------- 1. the tools ----------

SERVICES = {
    "checkout": {
        "errors": {"09:00": 2, "10:00": 2, "11:00": 41, "12:00": 44},
        "deploys": [{"version": "v41", "at": "08:15", "changed": "button text"},
                    {"version": "v42", "at": "10:55", "changed": "payment timeout"}],
        "config": {"payment_timeout_ms": {"value": 300, "previous": 3000},
                   "currency": {"value": "INR", "previous": "INR"}}},
    "billing": {
        "errors": {"09:00": 3, "10:00": 38, "11:00": 40, "12:00": 39},
        "deploys": [{"version": "v7", "at": "09:40", "changed": "retry limit"}],
        "config": {"retry_limit": {"value": 0, "previous": 3}}},
    "search": {
        "errors": {"09:00": 2, "10:00": 3, "11:00": 2, "12:00": 3},
        "deploys": [{"version": "v19", "at": "10:30", "changed": "ranking weights"}],
        "config": {"ranking_weights": {"value": "b", "previous": "a"}}},
}
LOG = []     # every time a tool really runs: (name, arguments)
CALLS = []   # every time the model is called: how many messages it was sent


def _service(name):
    if name not in SERVICES:
        raise LookupError(f"no service '{name}'. Services: {', '.join(SERVICES)}.")
    return SERVICES[name]


def error_rate(service):
    """Failed requests per 1,000, hour by hour."""
    LOG.append(("error_rate", {"service": service}))
    return _service(service)["errors"]


def list_deploys(service):
    """Today's deploys of one service, oldest first."""
    LOG.append(("list_deploys", {"service": service}))
    return _service(service)["deploys"]


def read_config(service, key):
    """One setting: its value now and before the last deploy."""
    LOG.append(("read_config", {"service": service, "key": key}))
    config = _service(service)["config"]
    if key not in config:
        raise LookupError(f"no key '{key}' in {service}. Keys: {', '.join(config)}.")
    return {"key": key, **config[key]}


FUNCTIONS = {"error_rate": error_rate, "list_deploys": list_deploys, "read_config": read_config}


def _tool(name, description, *arguments):
    return {"name": name, "description": description,
            "input_schema": {"type": "object", "properties": {a: {"type": "string"} for a in arguments},
                             "required": list(arguments)}}


TOOLS = [
    _tool("error_rate", "Failed requests per 1,000 for one service, for each hour of today.", "service"),
    _tool("list_deploys", "Today's deploys of one service: version, time and what changed.", "service"),
    _tool("read_config", "One setting of a service, by its exact key: the value now and the value before.", "service", "key"),
]


def run_tool(name, arguments):
    """Runs one request. Never raises. Returns (text for the model, did it fail)."""
    if name not in FUNCTIONS:
        return f"Error: no tool '{name}'. Tools: {', '.join(FUNCTIONS)}.", True
    try:
        return json.dumps(FUNCTIONS[name](**arguments)), False
    except Exception as error:
        return f"Error: {error}", True


def reset():
    """Empties LOG and CALLS, so that a cell starts from nothing."""
    LOG.clear()
    CALLS.clear()


# ---------- 2. the stand-in for the model ----------

class ApiError(Exception):
    """What a real API answers with status 400: the request itself is wrong."""


def blocks(content):
    return [{"type": "text", "text": content}] if isinstance(content, str) else content


def broken_rule(messages):
    """The first pairing rule that a messages list breaks, or None. The rules are Anthropic's, the wording partly ours."""
    if not isinstance(messages, list) or not messages:
        return "messages must be a list with at least one message"
    if any(not isinstance(m, dict) or set(m) != {"role", "content"} for m in messages):
        return "each message must have a role and a content, and nothing else"
    if messages[0]["role"] != "user":
        return "the first message must come from the user"
    waiting = []                                     # requests in the message just before
    for i, message in enumerate(messages):
        inside = blocks(message["content"])
        if not isinstance(inside, list) or any(not isinstance(b, dict) or "type" not in b for b in inside):
            return f"messages.{i}: content must be a string or a list of blocks"
        answered = [b.get("tool_use_id") for b in inside if b["type"] == "tool_result"]
        missing = [w for w in waiting if w not in answered]
        if missing:
            return f"messages.{i}: tool_use ids were found without tool_result blocks immediately after: {', '.join(missing)}"
        unknown = [a for a in answered if a not in waiting]
        if unknown:
            return f"messages.{i}: tool_result for {unknown[0]}, but the message before has no such tool_use"
        if len(set(answered)) < len(answered):
            return f"messages.{i}: more than one tool_result for one tool_use"
        if any(b["type"] == "tool_result" for b in inside[len(answered):]):
            return f"messages.{i}: tool_result blocks must come first"
        waiting = [b["id"] for b in inside if b["type"] == "tool_use"]
    if waiting:
        return f"tool_use ids were found without tool_result blocks immediately after: {', '.join(waiting)}"
    return None


def estimate_tokens(obj):
    """JSON text, 4 characters to a token, rounded up. An estimate, not a tokenizer."""
    return -(-len(json.dumps(obj, ensure_ascii=False)) // 4)


def _words(text):
    return re.findall(r"[a-z]+", text.lower())


WORDS = {"error_rate": "the error rate", "list_deploys": "the deploys"}


def stand_in(messages):
    """Rules in place of a model: one messages list in, one reply out. It keeps nothing."""
    broken = broken_rule(messages)
    if broken:
        raise ApiError(f"400: {broken}")
    asked, results, said = [], {}, []
    for message in messages:
        for b in blocks(message["content"]):
            if b["type"] == "tool_use":
                asked.append(b)
            elif b["type"] == "tool_result":
                results[b["tool_use_id"]] = b
            elif message["role"] == "user":
                said.append(b["text"])

    def reply(text, *requests):
        content = [{"type": "text", "text": text}] if text else []
        for n, (name, arguments) in enumerate(requests, len(asked) + 1):
            content.append({"type": "tool_use", "id": f"toolu_{n:02d}", "name": name, "input": arguments})
        return {"id": f"msg_{len(messages):02d}", "type": "message", "role": "assistant", "model": "stand-in",
                "content": content, "stop_reason": "tool_use" if requests else "end_turn",
                "usage": {"input_tokens": estimate_tokens([TOOLS, messages]), "output_tokens": estimate_tokens(content)}}

    def tried(name, service):
        """Every request of this kind that the list holds, each with the result that carries its id."""
        return [(b, results[b["id"]]) for b in asked if b["name"] == name and b["input"].get("service") == service]

    # The services the user last named. Nothing else tells the stand-in what "it" is.
    services = []
    for text in said:
        services = list(dict.fromkeys(w for w in _words(text) if w in SERVICES)) or services
    if not services:
        return reply(f"Which service do you mean? I can look at {', '.join(SERVICES)}.")
    question = _words(said[-1])
    compare = len(services) > 1
    wanted = [("error_rate", s) for s in services]
    if not compare and "when" not in question:
        wanted.append(("list_deploys", services[0]))
    missing = [(name, {"service": s}) for name, s in wanted if not tried(name, s)]
    if missing:
        return reply("I'll check " + " and ".join(f"{WORDS[n]} of {a['service']}" for n, a in missing) + ".", *missing)
    facts = {}
    for name, s in wanted:
        result = tried(name, s)[-1][1]
        if result.get("is_error"):
            return reply(f"I could not check {WORDS[name]} of {s}. {result['content']}")
        facts[name, s] = json.loads(result["content"])
        if isinstance(facts[name, s], dict) != (name == "error_rate"):
            return reply(f"I asked for {WORDS[name]} of {s} and got something else back.")

    if compare:
        peaks = [(max(facts["error_rate", s].values()), s) for s in services]
        worst = max(peaks, key=lambda p: p[0])
        rest = ", ".join(f"{p} for {s}" for p, s in peaks if s != worst[1])
        return reply(f"{worst[1]} is worse. It peaked at {worst[0]} errors per 1,000 requests, against {rest}.")
    service = services[0]
    hours = list(facts["error_rate", service].items())
    jump = next(((h, before, now) for (_, before), (h, now) in zip(hours, hours[1:]) if now >= 5 * before), None)
    if not jump:
        return reply(f"{service} shows no jump in errors today. The highest was {max(n for _, n in hours)} per 1,000 requests.")
    hour, before, now = jump
    rise = f"Errors on {service} went from {before} to {now} per 1,000 requests at {hour}."
    if "when" in question:
        return reply(rise)
    suspects = [d for d in facts["list_deploys", service] if d["at"] <= hour]
    if not suspects:
        return reply(f"{rise} No deploy came before it.")
    deploy = suspects[-1]
    story = f"{rise} The last deploy before that was {deploy['version']} at {deploy['at']}, which changed the {deploy['changed']}."
    guess = deploy["changed"].replace(" ", "_")
    attempts = tried("read_config", service)
    if not attempts:
        return reply(f"The jump at {hour} follows deploy {deploy['version']}. I'll read the setting it changed.",
                     ("read_config", {"service": service, "key": guess}))
    request, result = attempts[-1]
    if not result.get("is_error"):
        setting = json.loads(result["content"])
        return reply(f"{story} {setting['key']} is {setting['value']} now and was {setting['previous']}. "
                     "Look there first. The timing fits, and that is not proof.")
    # An error is text to read. It helps only if it says which keys exist.
    known = result["content"].split("Keys: ")[1].rstrip(".").split(", ") if "Keys: " in result["content"] else []
    used = [r["input"]["key"] for r, _ in attempts]
    better = [k for k in known if k.startswith(guess) and k not in used]
    if better:
        return reply(f"That key does not exist. Trying {better[0]}.", ("read_config", {"service": service, "key": better[0]}))
    return reply(f"{story} I could not read that setting. {result['content']}")


def ask_model(messages):
    """One call to the model. In this lesson that is the stand-in. A real one would be one HTTP request."""
    CALLS.append(len(messages) if isinstance(messages, list) else 0)
    return stand_in(messages)


def text_of(response):
    return "".join(b["text"] for b in response["content"] if b["type"] == "text")


# ---------- 3. working versions of what the lesson builds ----------

def run_all(content):
    """Every request in one reply -> ONE user message with one result per request, tied by id."""
    results = []
    for block in content:
        if block["type"] != "tool_use":
            continue
        text, failed = run_tool(block["name"], block["input"])
        results.append({"type": "tool_result", "tool_use_id": block["id"], "content": text, "is_error": failed})
    return {"role": "user", "content": results}


def run(messages, max_turns=10):
    """The loop. All of its state is the list it is given, and it appends to that list."""
    for turn in range(max_turns):
        response = ask_model(messages)
        messages.append({"role": "assistant", "content": response["content"]})
        if response["stop_reason"] != "tool_use":
            return response
        messages.append(run_all(response["content"]))
    return {"content": [], "stop_reason": "max_turns"}


def pending(messages):
    """The requests at the end of the list that have no result yet."""
    last = messages[-1]
    return [b for b in blocks(last["content"]) if b["type"] == "tool_use"] if last["role"] == "assistant" else []


def next_move(response):
    """What a loop does next, from the stop reason alone."""
    return {"tool_use": "run tools", "end_turn": "done", "stop_sequence": "done",
            "pause_turn": "send again"}.get(response["stop_reason"], "not finished")
