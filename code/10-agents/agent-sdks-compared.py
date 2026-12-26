"""One agent, three SDKs: the same order desk behind three sets of defaults.

Run:  python agent-sdks-compared.py      (standard library only, no key, nothing is sent)

No SDK is imported. code/_lib/sdk_desk.py holds three STAND-INS: one loop with the defaults that the docs or source of
OpenAI Agents SDK 0.30.0, Claude Agent SDK 0.2.205 and Pydantic AI 2.84.0 gave on 26 December 2026. The model is a
stand-in too. The real SDK code is in the lesson, and it was not run.
"""
import functools
import inspect
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import sdk_desk
from sdk_desk import (FAULT, FUNCTIONS, HIDDEN, LOG, QUESTION, SDKS, SORRY, DemoStop, LimitReached, MaxTurnsExceeded,
                      UsageLimitExceeded, engine, find_orders, never_done, parcel_eta, run_claude, run_openai,
                      run_pydantic, stand_in)

KINDS = {str: "string", int: "integer", float: "number", bool: "boolean"}


# ----- 1. what the tool decorator does -----

def tool_definition(function):
    parameters = inspect.signature(function).parameters
    return {
        "name": function.__name__,
        "description": inspect.getdoc(function),
        "input_schema": {
            "type": "object",
            "properties": {name: {"type": KINDS[p.annotation]} for name, p in parameters.items()},
            "required": [name for name, p in parameters.items() if p.default is inspect.Parameter.empty],
        },
    }


# ----- 2. one loop, three sets of defaults -----

def tool_failed(sdk, error):
    if sdk["tool_error"] == "hide":
        return HIDDEN
    if sdk["tool_error"] == "show":
        return str(error)
    raise error


def run_loop(model, question, sdk):
    messages, calls = [{"role": "user", "text": question}], 0
    while True:
        if sdk["limit"] is not None and calls >= sdk["limit"]:
            raise LimitReached(f"stopped after {calls} model calls")
        reply = model(messages)
        calls += 1
        messages.append(reply)
        if not reply.get("calls"):
            return reply["text"]
        for call in reply["calls"]:
            try:
                text = FUNCTIONS[call["name"]](**call["input"])
            except Exception as error:
                text = tool_failed(sdk, error)
            messages.append({"role": "tool", "id": call["id"], "text": text})


# ----- 3. the adapter -----

def ask(name, question, limit="default", functions=None):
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
    except (MaxTurnsExceeded, UsageLimitExceeded):
        return {"status": "stopped", "text": SORRY}
    except Exception as error:
        LOG.append(f"{type(error).__name__}: {error}")
        return {"status": "failed", "text": SORRY}
    return {"status": "answered", "text": text}


# ----- 4. a tool that never raises -----

def guarded(function, known):
    @functools.wraps(function)
    def safe(*args, **kwargs):
        try:
            return function(*args, **kwargs)
        except Exception as error:
            LOG.append(f"{type(error).__name__}: {error}")
            for kind, sentence in known.items():
                if isinstance(error, kind):
                    return sentence
            return "The tool failed. Do not try it again."
    return safe


# ----- 5. a retry budget -----

def run_with_retries(outcomes, retries=1):
    asked_again = 0
    for n, outcome in enumerate(outcomes, 1):
        if outcome == "ok":
            return "ok", n
        asked_again += 1
        if asked_again > retries:
            return "ToolRetriesExceeded", n
    return "still running", len(outcomes)


if __name__ == "__main__":
    print("1. a definition from a signature:", tool_definition(find_orders))
    assert tool_definition(find_orders)["input_schema"]["required"] == ["customer"]

    print("\n2. everything works: three equal answers")
    answers = {key: run_loop(stand_in, QUESTION, sdk) for key, sdk in SDKS.items()}
    assert len(set(answers.values())) == 1
    print("  ", answers["openai"])

    print("\n3. the parcel service is down, on defaults")
    FAULT["parcel"] = True
    down = {key: ask(key, QUESTION) for key in SDKS}
    for key, result in down.items():
        print("  ", key.ljust(9), result)
    assert [r["status"] for r in down.values()] == ["answered", "answered", "failed"]
    assert [k for k, r in down.items() if "db-7.internal" in r["text"]] == ["claude"]

    safe = {**FUNCTIONS, "parcel_eta": guarded(parcel_eta, {TimeoutError: "The parcel service is down."})}
    fixed = [ask(key, QUESTION, functions=safe) for key in SDKS]
    FAULT["parcel"] = False
    assert fixed[0] == fixed[1] == fixed[2] and fixed[0]["status"] == "answered"
    assert safe["parcel_eta"].__name__ == "parcel_eta"
    print("   with a guarded tool, all three:", fixed[0])

    print("\n4. a limit of 2, for a task that needs 3 model calls")
    assert all(ask(key, QUESTION, limit=2)["status"] == "stopped" for key in SDKS)
    assert all(ask(key, QUESTION, limit=3)["status"] == "answered" for key in SDKS)
    swapped = f"Answer: {run_claude(QUESTION, max_turns=2).result}"
    print("   all three: stopped. The swapped service prints:", swapped)
    assert swapped == "Answer: None"

    print("\n5. a model that never finishes, on defaults")
    seen = {}
    for key, sdk in SDKS.items():
        try:
            _, stats = engine(never_done, QUESTION, sdk, FUNCTIONS)
            seen[key] = (stats["model_calls"], stats["tokens_in"])
        except DemoStop as stop:
            seen[key] = str(stop)
        print("  ", key.ljust(9), seen[key])
    assert seen["openai"] == (10, 2255) and seen["pydantic"] == (50, 57495)
    _, stats = engine(never_done, QUESTION, SDKS["claude"], FUNCTIONS, limit=200)
    assert stats["tokens_in"] == 929295
    print("   200 calls would send about", f"{stats['tokens_in']:,}", "input tokens")

    print("\n6. retry budgets:", [run_with_retries(["retry", "retry", "ok"], n) for n in (0, 1, 2)])
    assert run_with_retries(["retry", "retry", "ok"]) == ("ToolRetriesExceeded", 2)
    assert sdk_desk.ask("claude", QUESTION) == ask("claude", QUESTION)
    print("\nAll checks passed.")
