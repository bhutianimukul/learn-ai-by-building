"""Tool calling: the code between a model's request and your functions.

Run:  python tool-calling.py           no key needed, nothing is sent anywhere
      python tool-calling.py --real    the last step also calls Claude or GPT, if a key is set
                                       (ANTHROPIC_API_KEY or OPENAI_API_KEY; a few requests of a
                                       few hundred tokens: far below one US cent in December 2026)

Needs only the Python standard library, and code/_lib/llm.py and code/_lib/tool_calls.py
from this repository.

The idea: a model never runs anything. It writes a request, and your code is a small server
that receives it. So treat the request as you treat any request from outside: parse it,
validate it, decide whether it may run, run it, and report back, with an id that ties each
report to its request. A failure is a report too.

Where the tool requests in this file come from. Steps 1 to 6 use two EXAMPLES COPIED FROM
THE VENDORS' DOCS on 2026-12-25 (they are in tool_calls.py, with their addresses): one
response from Anthropic's docs with one request, and one from OpenAI's docs with three.
No model was run to make them. Step 7 runs a loop against the stand-in, which is a few
hundred lines of rules and not a model, unless you pass --real. The makers of this course
never ran this file with a key, so it claims no result for Claude or GPT.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and the rest in Go deeper:
  1. parse both vendors' shapes into one
  2. validate the arguments against the tool's schema
  3. run one call so that every outcome, a failure included, is a result
  4. answer in each vendor's shape, every result tied to its call by id
  5. the silent bug: results paired by position
  6. the expensive bug: the same reply handled twice
  7. a live loop, a permission gate, tool choice, running at the same time, and what definitions cost
"""

import asyncio
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from llm import LLMError, chat, tool_result
from tool_calls import (ANTHROPIC_RESPONSE, FUNCTIONS, GOOD_TOOL, LOG, OPENAI_OUTPUT, OUTBOX, POOR_TOOL, SCHEMAS,
                        TOOLS, WRITES, broken_rules, estimate_tokens, fits_type, reset)


# ----- 1. parse: two shapes in, one shape out -------------------------------------------------

def parse_anthropic(response):
    """Anthropic puts requests among the content blocks, next to any text the model wrote."""
    return [{"id": block["id"], "name": block["name"], "args": block["input"]}
            for block in response["content"] if block["type"] == "tool_use"]


def parse_openai(output):
    """OpenAI gives each request two ids. call_id is the one a result must carry.

    The arguments arrive as a string of JSON, so they are parsed here, once, at the edge.
    """
    return [{"id": item["call_id"], "name": item["name"], "args": json.loads(item["arguments"])}
            for item in output if item["type"] == "function_call"]


# ----- 2. validate: the arguments are input from outside -------------------------------------

def problems(args, schema):
    """Every way the arguments break the schema, written so that a model can fix them."""
    if not isinstance(args, dict):
        return [f"the arguments must be a JSON object, got {type(args).__name__}"]
    found = []
    for name in schema.get("required", []):
        if name not in args:
            found.append(f"missing required argument '{name}'")
    for name, value in args.items():
        spec = schema.get("properties", {}).get(name)
        if spec is None:
            found.append(f"unknown argument '{name}'")
        elif not fits_type(value, spec["type"]):
            found.append(f"'{name}' must be a {spec['type']}, got {json.dumps(value)}")
        elif "enum" in spec and value not in spec["enum"]:
            found.append(f"'{name}' must be one of {spec['enum']}, got {json.dumps(value)}")
    return found


# ----- 3. run one call: every outcome is a result -------------------------------------------

def run_call(call):
    """Never raises. The API wants one result for every request, so a failure must become one."""
    if call["name"] not in FUNCTIONS:
        return {"id": call["id"], "is_error": True,
                "content": f"Error: no tool named '{call['name']}'. The tools are: {', '.join(FUNCTIONS)}."}
    found = problems(call["args"], SCHEMAS[call["name"]])
    if found:                                    # checked BEFORE the function runs: a bad email is never half sent
        return {"id": call["id"], "is_error": True, "content": "Error: " + "; ".join(found)}
    try:
        value = FUNCTIONS[call["name"]](**call["args"])
    except Exception as error:                   # the message is prompt text: the model reads it and may try again
        return {"id": call["id"], "is_error": True, "content": f"Error: {error}"}
    return {"id": call["id"], "is_error": False, "content": str(value)}


# ----- 4. answer: each vendor's shape, each result tied to its call by id -------------------

def answer_anthropic(results):
    """All results of one reply in ONE user message. Anthropic documents that a message per
    result makes later replies less likely to ask for several tools at once."""
    return {"role": "user", "content": [
        {"type": "tool_result", "tool_use_id": r["id"], "content": r["content"], "is_error": r["is_error"]}
        for r in results]}


def answer_openai(results):
    """One input item per result. The item has no error flag, so the text carries the word Error."""
    return [{"type": "function_call_output", "call_id": r["id"], "output": r["content"]} for r in results]


# ----- 6. the same reply, handled twice -----------------------------------------------------

def run_once(run, done):
    """Answers a call id it has seen from memory. In production `done` is a table, not a dict."""
    def runner(call):
        if call["id"] not in done:
            done[call["id"]] = run(call)
        return done[call["id"]]
    return runner


# ----- 7. a permission gate, tool choice, running together, cost ----------------------------

def gate(call, approved=()):
    """The model asks, code decides. A call that is not run still gets a result."""
    if call["name"] in WRITES and call["id"] not in approved:
        return {"id": call["id"], "is_error": True,
                "content": f"Not executed: {call['name']} changes something and needs a person's approval."}
    return None


def with_choice(body, vendor, mode="auto", one_at_a_time=False):
    """The same four choices in two spellings: "auto", "must", "none", or a tool's name."""
    body = dict(body)
    if vendor == "anthropic":
        choice = {"auto": {"type": "auto"}, "must": {"type": "any"}, "none": {"type": "none"}}.get(
            mode, {"type": "tool", "name": mode})
        if one_at_a_time:
            choice = {**choice, "disable_parallel_tool_use": True}     # inside tool_choice, not beside it
        body["tool_choice"] = choice
    else:
        body["tool_choice"] = {"auto": "auto", "must": "required", "none": "none"}.get(
            mode, {"type": "function", "name": mode})
        if one_at_a_time:
            body["parallel_tool_calls"] = False                        # a field of the request itself
    return body


def lint_tool(tool):
    """Two checks on a tool definition that code can make. Whether the words are true, it cannot."""
    warnings = []
    sentences = [s for s in tool.get("description", "").replace("?", ".").replace("!", ".").split(".") if s.strip()]
    if len(sentences) < 3:
        warnings.append(f"description has {len(sentences)} sentence(s); aim for at least 3")
    for name, spec in tool["input_schema"].get("properties", {}).items():
        if not spec.get("description"):
            warnings.append(f"parameter '{name}' has no description")
    return warnings


async def run_together(calls, delays):
    """Reads run at the same time. asyncio.gather returns results in the order of the CALLS,
    whichever finished first, so nothing has to be matched up afterwards."""
    finished = []

    async def one(call, delay):
        await asyncio.sleep(delay)               # stands for a slow network call
        finished.append(call["id"])
        return run_call(call)

    results = await asyncio.gather(*(one(c, d) for c, d in zip(calls, delays)))
    return list(results), finished


def live_loop(question, provider=None, limit=6):
    """The dispatcher inside a loop. Without a key the stand-in answers: rules, not a model."""
    messages, rounds = [{"role": "user", "content": question}], 0
    for _ in range(limit):                       # a limit: an error message can invite retries for ever
        reply = chat(messages, tools=TOOLS, provider=provider)
        rounds += 1
        messages.append(reply["message"])
        if reply["stop_reason"] != "tool_use":
            return reply, rounds, messages
        for asked in reply["tool_calls"]:
            result = run_call({"id": asked["id"], "name": asked["name"], "args": asked["input"]})
            print(f"      {asked['name']}({asked['input']}) -> {'ERROR ' if result['is_error'] else ''}{result['content']}")
            messages.append(tool_result(result["id"], result["content"], result["is_error"]))
    return reply, rounds, messages


def main(real=False):
    print("1. PARSE")
    one = parse_anthropic(ANTHROPIC_RESPONSE)
    three = parse_openai(OPENAI_OUTPUT)
    for call in one + three:
        print("  ", call)
    assert len(one) == 1 and one[0]["id"] == "toolu_01A09q90qw90lq917835lq9"
    assert [c["id"] for c in three] == ["call_12345xyz", "call_67890abc", "call_99999def"]
    assert three[0]["args"] == {"location": "Paris, France"} and isinstance(OPENAI_OUTPUT[0]["arguments"], str)

    print("\n2. VALIDATE (the four bad inputs are ours, written to test the validator)")
    weather = SCHEMAS["get_weather"]
    tests = [one[0]["args"], three[0]["args"], {"unit": "celsius"}, {"location": 75001},
             {"location": "Paris, France", "unit": "kelvin"}, {"location": "Paris, France", "city": "Paris"}]
    for args in tests:
        print(f"   {json.dumps(args, ensure_ascii=False):52} {problems(args, weather) or 'fits'}")
    assert problems(one[0]["args"], weather) == [] and problems(three[0]["args"], weather) == []
    assert problems({"unit": "celsius"}, weather) == ["missing required argument 'location'"]
    assert problems({"location": 75001}, weather) == ["'location' must be a string, got 75001"]
    assert problems({"location": "Paris, France", "unit": "kelvin"}, weather) == [
        "'unit' must be one of ['celsius', 'fahrenheit'], got \"kelvin\""]
    assert problems({"location": "Paris, France", "city": "Paris"}, weather) == ["unknown argument 'city'"]

    print("\n3. RUN ONE CALL: every outcome is a result")
    reset()
    outcomes = [three[0],
                {"id": "test_1", "name": "get_weather", "args": {"location": "Paris"}},
                # The schema says body is a string. send_email itself would take the 5 and send it.
                {"id": "test_2", "name": "send_email", "args": {"to": "bob@email.com", "body": 5}},
                {"id": "test_3", "name": "delete_everything", "args": {}}]
    for call in outcomes:
        result = run_call(call)
        print(f"   {call['name']:18} {'error' if result['is_error'] else 'ok   '} {result['content']}")
    assert [run_call(c)["is_error"] for c in outcomes] == [False, True, True, True]
    assert all(isinstance(run_call(c)["content"], str) for c in outcomes), "content is text: it travels as JSON"
    assert OUTBOX == [], "arguments are checked before the function runs, so the number 5 is never sent"
    assert [name for name, _ in LOG] == ["get_weather"] * 6, "only the two weather calls ever reached a function"

    print("\n4. ANSWER: three calls in, three results out, each with its call's id")
    reset()
    results = [run_call(call) for call in three]
    print(json.dumps(answer_openai(results), indent=1, ensure_ascii=False))
    print(json.dumps(answer_anthropic([run_call(one[0])]), indent=1))
    assert broken_rules(three, results) == []
    assert [r["content"] for r in results] == ["15 degrees celsius", "18 degrees celsius", "Email sent to bob@email.com."]
    assert len(OUTBOX) == 1
    assert len(answer_anthropic(results)["content"]) == 3 and len(answer_openai(results)) == 3

    print("\n5. THE SILENT BUG: results paired by position")
    reset()
    finished = [run_call(call) for call in reversed(three)]            # the email came back first
    by_position = [{**result, "id": call["id"]} for call, result in zip(three, finished)]
    print("   rules broken:", broken_rules(three, by_position))
    for call, result in zip(three, by_position):
        print(f"   {call['name']}({json.dumps(call['args'], ensure_ascii=False)}) is told: {result['content']}")
    assert broken_rules(three, by_position) == [], "every id is there once, so no rule is broken"
    assert by_position[0]["content"] == "Email sent to bob@email.com."
    by_id = {result["id"]: result for result in finished}
    assert [by_id[c["id"]]["content"] for c in three][0] == "15 degrees celsius"

    print("\n6. THE EXPENSIVE BUG: the same reply handled twice")
    reset()
    for attempt in (1, 2):
        [run_call(call) for call in three]
    print("   plain run_call, twice:  emails sent =", len(OUTBOX))
    assert len(OUTBOX) == 2
    reset()
    done = {}
    safe = run_once(run_call, done)
    first = [safe(call) for call in three]
    again = [safe(call) for call in three]
    print("   run_once, twice:        emails sent =", len(OUTBOX), " tool runs =", len(LOG))
    assert len(OUTBOX) == 1 and len(LOG) == 3 and first == again

    print("\n7a. A PERMISSION GATE")
    reset()
    gated = [gate(call) or run_call(call) for call in three]
    for call, result in zip(three, gated):
        print(f"   {call['name']:12} {result['content']}")
    assert OUTBOX == [] and gated[2]["is_error"] and broken_rules(three, gated) == []
    approved = [gate(call, approved={"call_99999def"}) or run_call(call) for call in three]
    assert len(OUTBOX) == 1 and not approved[2]["is_error"]

    print("\n7b. TOOL CHOICE, in two spellings")
    for mode in ("auto", "must", "none", "get_weather"):
        a = with_choice({}, "anthropic", mode)["tool_choice"]
        o = with_choice({}, "openai", mode)["tool_choice"]
        print(f"   {mode:12} {json.dumps(a):42} {json.dumps(o)}")
    assert with_choice({}, "anthropic", "auto", one_at_a_time=True) == {
        "tool_choice": {"type": "auto", "disable_parallel_tool_use": True}}
    assert with_choice({}, "openai", "auto", one_at_a_time=True) == {"tool_choice": "auto", "parallel_tool_calls": False}

    print("\n7c. TWO DESCRIPTIONS FROM ANTHROPIC'S DOCS, linted")
    print("   poor:", lint_tool(POOR_TOOL))
    print("   good:", lint_tool(GOOD_TOOL))
    assert len(lint_tool(POOR_TOOL)) == 2 and lint_tool(GOOD_TOOL) == []

    print("\n7d. READS AT THE SAME TIME")
    reset()
    together, finished_ids = asyncio.run(run_together(three[:2], [0.06, 0.0]))
    print("   finished first:", finished_ids[0], "  results in call order:", [r["id"] for r in together])
    assert [r["id"] for r in together] == ["call_12345xyz", "call_67890abc"]
    assert [r["content"] for r in together] == ["15 degrees celsius", "18 degrees celsius"]

    print("\n7e. WHAT THE DEFINITIONS COST (an estimate: JSON text, 4 characters to a token)")
    ours, poor, good = estimate_tokens(TOOLS), estimate_tokens(POOR_TOOL), estimate_tokens(GOOD_TOOL)
    print(f"   our two tools: about {ours} tokens   poor description: {poor}   good description: {good}")
    per_request = ours + 286                     # 286: Anthropic's documented tool-use system prompt on Claude Haiku 5.5
    print(f"   with the documented 286-token tool-use system prompt: about {per_request} tokens on every request")
    print(f"   a million requests at $0.10 per million input tokens: ${per_request * 0.10:.2f}")
    assert good > poor

    provider = None if real else "standin"
    print("\n7f. A LIVE LOOP", "(a real model, if a key is set)" if real else "(the stand-in: rules, not a model)")
    for question in ("What is the weather in Paris?", "What is the weather in Oslo?",
                     'Send an email to bob@email.com saying "Hi bob"'):
        reset()
        print("  ", question)
        try:
            reply, rounds, messages = live_loop(question, provider)
        except LLMError as error:
            print(f"      the call failed: {error.kind}: {error.message}")
            continue
        print(f"      {rounds} model call(s), answered by {reply['model']}: {reply['text']!r}   emails sent: {len(OUTBOX)}")
        if not real:
            if "Paris" in question:
                assert rounds == 3 and "15 degrees" in reply["text"], "the stand-in should recover from the hint"
            if "Oslo" in question:
                assert rounds == 2, "an error that names no value to try: the stand-in stops"
            if "email" in question:
                assert OUTBOX == [], "the stand-in's wrong address must be refused by the tool"
    print("\nAll checks passed.")


if __name__ == "__main__":
    main(real="--real" in sys.argv)
