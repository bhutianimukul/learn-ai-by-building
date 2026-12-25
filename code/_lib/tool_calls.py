# Supplied for the lesson "Tool calling" (8-building/tool-calling).
#
# Three kinds of thing live here, and the lesson keeps them apart:
#
#   1. Two vendors' DOCUMENTED EXAMPLES of a tool request, copied exactly from their
#      public docs on 2026-12-25. They are the vendors' samples of what a model sends.
#      Nobody ran a model to make them, and this file does not pretend otherwise.
#   2. Two small tools of our own, get_weather and send_email. Ordinary Python, no AI.
#   3. Working versions of the functions the lesson builds, so that a later cell never
#      depends on an earlier one being finished.
#
# Standard library only.
import json

# ---------- 1. the vendors' documented examples ----------

# Anthropic, "Handle tool calls", the example under
# "Example API response with a tool_use content block".
# https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls
ANTHROPIC_RESPONSE = {
    "id": "msg_01Aq9w938a90dw8q",
    "model": "claude-opus-5-6",
    "stop_reason": "tool_use",
    "role": "assistant",
    "content": [
        {"type": "text", "text": "I'll check the current weather in San Francisco for you."},
        {"type": "tool_use", "id": "toolu_01A09q90qw90lq917835lq9", "name": "get_weather",
         "input": {"location": "San Francisco, CA", "unit": "celsius"}},
    ],
}

# OpenAI, "Function calling", the example titled
# "Sample response with multiple function calls". It is the `output` array of a response.
# https://developers.openai.com/api/docs/guides/function-calling
OPENAI_OUTPUT = [
    {"id": "fc_12345xyz", "call_id": "call_12345xyz", "type": "function_call", "name": "get_weather",
     "arguments": "{\"location\":\"Paris, France\"}"},
    {"id": "fc_67890abc", "call_id": "call_67890abc", "type": "function_call", "name": "get_weather",
     "arguments": "{\"location\":\"Bogotá, Colombia\"}"},
    {"id": "fc_99999def", "call_id": "call_99999def", "type": "function_call", "name": "send_email",
     "arguments": "{\"to\":\"bob@email.com\",\"body\":\"Hi bob\"}"},
]

# Anthropic, "Define tools": the page's examples of a good and a poor description.
GOOD_TOOL = {
    "name": "get_stock_price",
    "description": "Retrieves the current stock price for a given ticker symbol. The ticker symbol must be a valid symbol for a publicly traded company on a major US stock exchange like NYSE or NASDAQ. The tool will return the latest trade price in USD. It should be used when the user asks about the current or most recent price of a specific stock. It will not provide any other information about the stock or company.",
    "input_schema": {"type": "object",
                     "properties": {"ticker": {"type": "string",
                                               "description": "The stock ticker symbol, e.g. AAPL for Apple Inc."}},
                     "required": ["ticker"]},
}
POOR_TOOL = {
    "name": "get_stock_price",
    "description": "Gets the stock price for a ticker.",
    "input_schema": {"type": "object", "properties": {"ticker": {"type": "string"}}, "required": ["ticker"]},
}


# ---------- 2. two tools of our own ----------

LOG = []      # every time a tool really runs: (name, arguments)
OUTBOX = []   # every email "sent". The side effect you can count.

# The three temperatures are the ones the two vendors' examples use in their own final answers.
WEATHER = {"Paris, France": 15, "Bogotá, Colombia": 18, "San Francisco, CA": 15}


def get_weather(location, unit="celsius"):
    """Reads a dictionary. A real one would call a weather service. It changes nothing."""
    LOG.append(("get_weather", {"location": location, "unit": unit}))
    if location not in WEATHER:
        near = [name for name in WEATHER if str(location).lower() in name.lower()]
        hint = f' did you mean "{near[0]}"?' if near else f" Known locations: {'; '.join(WEATHER)}."
        raise LookupError(f'no weather for "{location}".{hint}')
    degrees = WEATHER[location]
    if unit == "fahrenheit":
        degrees = round(degrees * 9 / 5 + 32)
    return f"{degrees} degrees {unit}"


def send_email(to, body):
    """Appends to OUTBOX. It stands for any tool that CHANGES something outside the program."""
    LOG.append(("send_email", {"to": to, "body": body}))
    if "@" not in str(to):
        raise ValueError(f'"{to}" is not an email address. Pass an address such as bob@email.com.')
    OUTBOX.append({"to": to, "body": body})
    return f"Email sent to {to}."


FUNCTIONS = {"get_weather": get_weather, "send_email": send_email}

TOOLS = [
    # The weather definition is Anthropic's documented "simple tool definition", unchanged.
    {"name": "get_weather",
     "description": "Get the current weather in a given location",
     "input_schema": {"type": "object",
                      "properties": {
                          "location": {"type": "string", "description": "The city and state, e.g. San Francisco, CA"},
                          "unit": {"type": "string", "enum": ["celsius", "fahrenheit"],
                                   "description": "The unit of temperature, either 'celsius' or 'fahrenheit'"}},
                      "required": ["location"]}},
    # OpenAI's sample calls send_email and never defines it. This definition is ours.
    {"name": "send_email",
     "description": "Send a plain-text email to one address. It is sent at once and cannot be recalled.",
     "input_schema": {"type": "object",
                      "properties": {"to": {"type": "string", "description": "One email address, e.g. bob@email.com"},
                                     "body": {"type": "string", "description": "The text of the email"}},
                      "required": ["to", "body"]}},
]
SCHEMAS = {tool["name"]: tool["input_schema"] for tool in TOOLS}
WRITES = {"send_email"}     # the tools that change something. Everything else only reads.


def reset():
    """Empties LOG and OUTBOX, so that a cell starts from nothing."""
    LOG.clear()
    OUTBOX.clear()


# ---------- 3. working versions of what the lesson builds ----------

def parse_anthropic(response):
    """One vendor's reply -> [{"id", "name", "args"}]. Text blocks are not calls."""
    return [{"id": block["id"], "name": block["name"], "args": block["input"]}
            for block in response["content"] if block["type"] == "tool_use"]


def parse_openai(output):
    """The same list from OpenAI's output items. The id to answer with is call_id, and arguments is a string."""
    return [{"id": item["call_id"], "name": item["name"], "args": json.loads(item["arguments"])}
            for item in output if item["type"] == "function_call"]


PYTHON_TYPES = {"string": str, "number": (int, float), "integer": int, "boolean": bool, "object": dict, "array": list}


def fits_type(value, name):
    if name in ("number", "integer") and isinstance(value, bool):      # in Python, True is also an int
        return False
    return isinstance(value, PYTHON_TYPES[name])


def problems(args, schema):
    """Every way the arguments break the schema, as sentences a model can act on. [] means they fit."""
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


def run_call(call):
    """Runs one call and ALWAYS returns {"id", "content", "is_error"}. It never raises."""
    if call["name"] not in FUNCTIONS:
        return {"id": call["id"], "is_error": True,
                "content": f"Error: no tool named '{call['name']}'. The tools are: {', '.join(FUNCTIONS)}."}
    found = problems(call["args"], SCHEMAS[call["name"]])
    if found:                                    # invalid arguments: the function must not run at all
        return {"id": call["id"], "is_error": True, "content": "Error: " + "; ".join(found)}
    try:
        value = FUNCTIONS[call["name"]](**call["args"])
    except Exception as error:                   # the tool failed: that is a result too
        return {"id": call["id"], "is_error": True, "content": f"Error: {error}"}
    return {"id": call["id"], "is_error": False, "content": str(value)}


def answer_anthropic(results):
    """Every result of one reply goes back in ONE user message."""
    return {"role": "user", "content": [
        {"type": "tool_result", "tool_use_id": r["id"], "content": r["content"], "is_error": r["is_error"]}
        for r in results]}


def answer_openai(results):
    """One input item per result. There is no error flag, so the text has to say it."""
    return [{"type": "function_call_output", "call_id": r["id"], "output": r["content"]} for r in results]


def broken_rules(calls, results):
    """Three pairing rules, as code. Returns the rules that are broken.

    Both vendors document "one result for each request". The other two rules follow from it.
    """
    asked, answered = [c["id"] for c in calls], [r["id"] for r in results]
    broken = []
    missing = [i for i in asked if i not in answered]
    if missing:
        broken.append(f"no result for {missing}: every call needs one, even a failed one")
    unknown = [i for i in answered if i not in asked]
    if unknown:
        broken.append(f"a result for {unknown}, which nobody asked for")
    twice = sorted({i for i in answered if answered.count(i) > 1})
    if twice:
        broken.append(f"more than one result for {twice}")
    return broken


def run_once(run, done):
    """Wraps a runner so that a call id already in `done` is answered from memory, not run again."""
    def runner(call):
        if call["id"] not in done:
            done[call["id"]] = run(call)
        return done[call["id"]]
    return runner


def gate(call, approved=()):
    """None when the call may run. Otherwise the error result to send back instead of running it."""
    if call["name"] in WRITES and call["id"] not in approved:
        return {"id": call["id"], "is_error": True,
                "content": f"Not executed: {call['name']} changes something and needs a person's approval."}
    return None


def lint_tool(tool):
    """Warnings for a tool definition, from the two checks Anthropic's docs make easiest to test."""
    warnings = []
    sentences = [s for s in tool.get("description", "").replace("?", ".").replace("!", ".").split(".") if s.strip()]
    if len(sentences) < 3:
        warnings.append(f"description has {len(sentences)} sentence(s); aim for at least 3")
    for name, spec in tool["input_schema"].get("properties", {}).items():
        if not spec.get("description"):
            warnings.append(f"parameter '{name}' has no description")
    return warnings


def with_choice(body, vendor, mode="auto", one_at_a_time=False):
    """A copy of the request body with the vendor's own spelling of a tool choice.

    mode: "auto", "must" (some tool), "none", or a tool's name (that tool).
    """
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
            body["parallel_tool_calls"] = False                        # a top-level field
    return body


def estimate_tokens(obj):
    """A rough count: the JSON text, 4 characters to a token, rounded up. Not a tokenizer."""
    return -(-len(json.dumps(obj, ensure_ascii=False)) // 4)
