# One small agent and three STAND-INS for agent SDKs. Used by 10-agents/agent-sdks-compared.
#
# No SDK is imported and no model runs. Each stand-in is the same loop with the defaults that the SDK's own docs
# give, read on 26 December 2026: OpenAI Agents SDK 0.30.0, Claude Agent SDK 0.2.205, Pydantic AI 2.84.0.
# widgets/agent-sdks-compared.js holds a copy of the tools, the model and the loop. Change both together.
import json
from types import SimpleNamespace

QUESTION = "Where is order 1042, and when does it arrive?"
FAULT = {"parcel": False}            # True makes the parcel service time out
LOG = []                             # what our own code logged


# ----- the two tools (the orders are invented) -----

def order_status(order_id: str) -> str:
    """Look up an order by its number."""
    if order_id != "1042":
        raise KeyError(f"no order {order_id}")
    return "Order 1042 has shipped as parcel P-77."


def parcel_eta(parcel_id: str) -> str:
    """Look up the delivery day of a parcel."""
    if FAULT["parcel"]:
        raise TimeoutError("no answer from db-7.internal after 5 s")
    return "Parcel P-77 arrives on Tuesday."


def find_orders(customer: str, limit: int = 5) -> str:
    """List the latest orders of a customer."""
    return "1042"


FUNCTIONS = {"order_status": order_status, "parcel_eta": parcel_eta}


# ----- two stand-in models: rules of ours, not AI -----

def ask_tool(messages, name, **arguments):
    return {"role": "assistant", "calls": [{"id": f"call_{len(messages)}", "name": name, "input": arguments}]}


def stand_in(messages):
    """Asks for the order, then the parcel, then answers with whatever the tools said. It repeats tool text as it is."""
    told = [m["text"] for m in messages if m["role"] == "tool"]
    if not told:
        return ask_tool(messages, "order_status", order_id="1042")
    if len(told) == 1:
        return ask_tool(messages, "parcel_eta", parcel_id="P-77")
    return {"role": "assistant", "text": " ".join(told)}


def never_done(messages):
    """Asks for the same parcel for ever."""
    return ask_tool(messages, "parcel_eta", parcel_id="P-77")


# ----- the defaults that differ -----

HIDDEN = "An error occurred while running the tool."        # the OpenAI SDK's fixed text, word for word

SDKS = {
    "openai": {"name": "OpenAI Agents SDK", "limit": 10, "at_limit": "raise", "tool_error": "hide"},
    "claude": {"name": "Claude Agent SDK", "limit": None, "at_limit": "return", "tool_error": "show"},
    "pydantic": {"name": "Pydantic AI", "limit": 50, "at_limit": "raise", "tool_error": "raise"},
}


class LimitReached(Exception):
    pass


class MaxTurnsExceeded(LimitReached):       # the name the OpenAI Agents SDK uses
    pass


class UsageLimitExceeded(LimitReached):     # the name Pydantic AI uses
    pass


class DemoStop(Exception):
    """OUR safety stop, so that a loop with no limit ends on this page. No SDK has it."""


def tokens(messages):
    """An estimate: characters of the JSON text / 4, rounded up."""
    return -(-len(json.dumps(messages, ensure_ascii=False)) // 4)


def engine(model, question, sdk, functions, limit="default", demo_stop=200):
    """The loop inside every stand-in. Returns (text or None at the limit, stats)."""
    limit = sdk["limit"] if limit == "default" else limit
    messages, stats = [{"role": "user", "text": question}], {"model_calls": 0, "tokens_in": 0}
    stats["messages"] = messages
    while True:
        if limit is not None and stats["model_calls"] >= limit:
            return None, stats
        if stats["model_calls"] >= demo_stop:
            raise DemoStop(f"our demo stopped it after {demo_stop} model calls")
        stats["model_calls"] += 1
        stats["tokens_in"] += tokens(messages)            # the whole conversation is sent again each time
        reply = model(messages)
        messages.append(reply)
        if not reply.get("calls"):
            return reply["text"], stats
        for call in reply["calls"]:
            try:
                text = functions[call["name"]](**call["input"])
            except Exception as error:
                if sdk["tool_error"] == "raise":
                    raise
                text = HIDDEN if sdk["tool_error"] == "hide" else str(error)
            messages.append({"role": "tool", "id": call["id"], "text": text})


# ----- three front doors, each with the result shape of its SDK -----

LAST = {}                                                 # stats of the last run, for our tables


def _go(key, question, model, functions, limit):
    LAST.clear()
    try:
        text, stats = engine(model or stand_in, question, SDKS[key], functions or FUNCTIONS, limit)
    except Exception:
        LAST.update({"model_calls": None})
        raise
    LAST.update(stats)
    return text, stats


def run_openai(question, model=None, functions=None, max_turns="default"):
    text, stats = _go("openai", question, model, functions, max_turns)
    if text is None:
        raise MaxTurnsExceeded(f"Max turns ({stats['model_calls']}) exceeded")
    return SimpleNamespace(final_output=text)


def run_claude(question, model=None, functions=None, max_turns="default"):
    text, stats = _go("claude", question, model, functions, max_turns)
    if text is None:                                      # our helper: keeps the result, drops the SDK's error
        return SimpleNamespace(subtype="error_max_turns", is_error=True, result=None, num_turns=stats["model_calls"])
    return SimpleNamespace(subtype="success", is_error=False, result=text, num_turns=stats["model_calls"])


def run_pydantic(question, model=None, functions=None, request_limit="default"):
    text, stats = _go("pydantic", question, model, functions, request_limit)
    if text is None:
        raise UsageLimitExceeded(f"The next request would exceed the request_limit of {stats['model_calls']}")
    return SimpleNamespace(output=text)


# ----- finished versions of what the lesson builds -----

SORRY = "Sorry, I could not finish this. A colleague will answer you."


def ask(name, question, limit="default", functions=None):
    """One result shape, whichever SDK is behind it."""
    try:
        if name == "openai":
            text = run_openai(question, functions=functions, max_turns=limit).final_output
        elif name == "pydantic":
            text = run_pydantic(question, functions=functions, request_limit=limit).output
        else:
            result = run_claude(question, functions=functions, max_turns=limit)
            if result.subtype == "error_max_turns":
                return {"status": "stopped", "text": SORRY}
            if result.is_error:
                return {"status": "failed", "text": SORRY}
            text = result.result
    except LimitReached:
        return {"status": "stopped", "text": SORRY}
    except Exception as error:
        LOG.append(f"{type(error).__name__}: {error}")
        return {"status": "failed", "text": SORRY}
    return {"status": "answered", "text": text}


KINDS = {str: "string", int: "integer", float: "number", bool: "boolean"}


def tool_definition(function):
    import inspect
    parameters = inspect.signature(function).parameters
    return {
        "name": function.__name__,
        "description": inspect.getdoc(function),
        "input_schema": {
            "type": "object",
            "properties": {n: {"type": KINDS[p.annotation]} for n, p in parameters.items()},
            "required": [n for n, p in parameters.items() if p.default is inspect.Parameter.empty],
        },
    }
