---
id: 8-building/tool-calling
title: Tool calling
build: A dispatcher for a model's tool requests. It parses both vendors' wire shapes, validates the arguments, runs each request, and sends back one result per request under its own id, failures included.
minutes: 20
moving: true
checked: 2026-12-25
review_after: 2027-01-24
needs: ["tool-calling-basics", "stop-reason", "json-schema", "messages-list"]
widget: tool-calling
sources:
  - Anthropic, Handle tool calls | https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls | opened 2026-12-25
  - Anthropic, Parallel tool use | https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use | opened 2026-12-25
  - Anthropic, Define tools | https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools | opened 2026-12-25
  - Anthropic, Tool use with Claude (overview and pricing) | https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview | opened 2026-12-25
  - Anthropic, How tool use works | https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works | opened 2026-12-25
  - Anthropic, Strict tool use | https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use | opened 2026-12-25
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-25
  - OpenAI, Function calling | https://developers.openai.com/api/docs/guides/function-calling | opened 2026-12-25
  - OpenAI, GPT-6 Luna | https://developers.openai.com/api/docs/models/gpt-6-luna | opened 2026-12-25
  - Anthropic, Writing effective tools for AI agents — with agents | https://www.anthropic.com/engineering/writing-tools-for-agents | 2025-09-11
  - OpenAI, API reference, Create a response | https://developers.openai.com/api/reference/resources/responses/methods/create | opened 2026-12-25
  - Anthropic, How we built our multi-agent research system | https://www.anthropic.com/engineering/multi-agent-research-system | 2025-06-13
  - Block, Block's Playbook for Designing MCP Servers | https://engineering.block.xyz/blog/blocks-playbook-for-designing-mcp-servers | 2025-06-16
---

A tool is one of your functions, described to a model so that the model can ask for it. When a model "uses a tool", it has only written a request and stopped. Your code receives that request the way a server receives one from a client it does not control. In this lesson you build the code that receives it, the [[dispatcher]]: it parses the request, checks it, runs it and reports back. You build it for two vendors' formats, for several requests at once, and for the request that fails.

### What runs on this page

- **The tool requests are examples copied from the vendors' docs**, one from Anthropic and one from OpenAI, on 25 December 2026. No model was run to make them. OpenAI's is in the format of its Responses API. Its older Chat Completions API spells the same things differently. A few test requests are ours, and each says so.
- **Everything else is computed by your code** and by two small functions of ours, `get_weather` and `send_email`. Neither is AI.
- **One optional cell**, under "In real models", runs a live loop. Without a key it talks to a stand-in made of rules, not a model. We had no key, so this page claims no result for Claude or GPT.

## Predict

This is the first request in OpenAI's documented example of a reply. Your code looks up the weather in Paris and gets 15 degrees.

```json
{
  "id": "fc_12345xyz",
  "call_id": "call_12345xyz",
  "type": "function_call",
  "name": "get_weather",
  "arguments": "{\"location\":\"Paris, France\"}"
}
```

<predict-q id="p-which-id" kind="choice">

The result you send back must say which request it answers. Which value goes with it?

- `fc_12345xyz`
- <span data-correct>`call_12345xyz`</span>
- `get_weather`
- Nothing. Results are matched to requests by their order

<div slot="reveal">

**`call_12345xyz`.** OpenAI's guide says each request has "a `call_id` (used later to submit the function result)". The other id, `fc_…`, names the item itself.

The name cannot do the job. The same example asks for `get_weather` twice, once for Paris and once for Bogotá. And neither vendor's docs say that order is used. Both say to match by id.

Look at `arguments` too. It is a string that contains JSON, not an object. Anthropic's format has one id per request and sends the arguments as an object. You will parse both.

</div>
</predict-q>

## Play

The box holds that example in full: three requests in one reply. Two ask for `get_weather` and one for `send_email`. The functions behind them are ours. Three things to try:

1. Before you press anything, read the three requests. How many emails have been sent? Then press **Run the requests** and read the message your code sends back.
2. Set the second request to **the tool is down** and look at the message again. How many results does it hold now?
3. In the arguments of the last request, delete `"to": "bob@email.com",` and look once more. Was an email sent?

<tool-wire id="wire"></tool-wire>

The player shows the same reply slowly, one request at a time. It stops twice to ask you a question.

<flow-player flow="tool-round-trip" input-from="#wire" title="One reply, request by request"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 300" role="img" aria-label="The five duties in order: parse the request, validate its arguments, decide whether it may run, run it, and report back with the same id. A failure at any step is also a report.">
  <text x="14" y="30" font-size="20">a request arrives</text>
  <path class="ink" d="M40 40 L40 58 M33 50 L40 60 L47 50"/>
  <text x="14" y="84" font-size="20">1 parse</text>
  <text x="14" y="116" font-size="20">2 validate</text>
  <text x="14" y="148" font-size="20">3 decide</text>
  <text x="14" y="180" font-size="20">4 run</text>
  <text x="14" y="212" font-size="20">5 report, same id</text>
  <path class="ink hl" d="M12 220 Q100 227 190 219"/>
  <path class="ink" d="M128 68 Q142 70 142 84 L142 172 Q142 186 128 188"/>
  <text x="156" y="114" font-size="15" class="soft">a failure at</text>
  <text x="156" y="132" font-size="15" class="soft">any step is</text>
  <text x="156" y="150" font-size="15" class="soft">a report too</text>
  <text x="14" y="262" font-size="16" class="soft">the model is the client.</text>
  <text x="14" y="284" font-size="16" class="soft">your code is the server.</text>
</svg>
</figure>

<catch-up id="tool-calling-basics">

In this lesson: the reply above holds three requests. When it arrives, no weather has been looked up and no email has been sent.

</catch-up>

You already know how to treat a request from outside. A web server does five things with one, and a dispatcher does the same five.

| Duty | For a tool request | If you skip it |
|---|---|---|
| **Parse** | Find the requests in the reply. Each has an id, a name and arguments | Your code breaks on the second vendor |
| **Validate** | Check the arguments against the tool's schema: the names and types you declared | Your function gets a number where it wanted text |
| **Decide** | May this request run? A lookup, yes. An email, perhaps only after a person agrees | The model's guess becomes an action |
| **Run** | Call your function. The model never does | Nothing happens |
| **Report** | Send one result for every request, carrying that request's id. A failure is a result too | Anthropic's API rejects your next request |

<catch-up id="stop-reason">

In this lesson: run the requests in a reply only when its stop reason is `tool_use`. With any other stop reason the last request may be cut short. OpenAI's API reports a cut-off reply in its `status` field.

</catch-up>

The id is what ties a report to its request. The two vendors use different field names for the same idea.

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="Anthropic: the request is a tool_use block with an id, and the result is a tool_result block whose tool_use_id holds the same value. OpenAI: the request is a function_call item with a call_id, and the result is a function_call_output item with the same call_id.">
  <text x="12" y="28" font-size="19">Anthropic</text>
  <text x="12" y="58" font-size="17">tool_use . id</text>
  <path class="ink" d="M150 52 L212 52 M202 45 L214 52 L202 59"/>
  <text x="224" y="58" font-size="17">tool_result . tool_use_id</text>
  <text x="12" y="112" font-size="19">OpenAI</text>
  <text x="12" y="142" font-size="17">function_call . call_id</text>
  <path class="ink" d="M206 136 L240 136 M230 129 L242 136 L230 143"/>
  <text x="252" y="142" font-size="17">…_output . call_id</text>
  <path class="ink hl" d="M10 152 Q220 160 440 151"/>
  <text x="12" y="180" font-size="16" class="soft">same value out as came in. your code only copies it.</text>
</svg>
</figure>

Work through the example by hand. Three requests come in. Suppose the Bogotá lookup fails because the weather service is down, and your code refuses to send the email until a person has agreed.

<predict-q id="p-errors" kind="number" answer="2">

Three results go back, one per request. How many of them are marked as errors?

<div slot="reveal">

**2.** The Paris result is `15 degrees celsius`. The Bogotá result is an error message. The email result says it was not sent, and why, and it is marked as an error too: a request your code refused did not do what was asked. Anthropic's docs: "one `tool_result` block for each `tool_use` block in that content, even if the tool failed." OpenAI's: "return a result for each call."

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="A common mistake, crossed out: result number i answers request number i. The right version: a result answers the request whose id it carries.">
  <text x="12" y="36" font-size="22">results[i] answers requests[i]</text>
  <path class="ink no" d="M6 31 L330 23"/>
  <text x="346" y="36" font-size="17" class="soft">no</text>
  <path class="ink" d="M40 50 L40 76 M33 67 L40 78 L47 67"/>
  <text x="12" y="112" font-size="22">a result answers the request</text>
  <text x="12" y="138" font-size="22">whose id it carries</text>
  <path class="ink hl" d="M10 146 Q110 152 214 145"/>
</svg>
</figure>

One thing is new compared with a web server. The client is a model, and before its first request all it knows about your tool is what you wrote: the name, the description, the schema and anything in the system prompt. So a [[tool definition|tool-definition]] is a prompt, and you pay for it on every request. Go deeper measures both.

## Code along

Four steps. Each cell has gaps marked `____`. Replace them and press **Run**.

Already loaded: `ANTHROPIC_RESPONSE` and `OPENAI_OUTPUT`, the two documented examples. `FUNCTIONS` maps a tool's name to its Python function. `SCHEMAS` maps a name to the schema of its arguments. `OUTBOX` is the list of emails sent, and `reset()` empties it.

### Step 1: parse both shapes into one

Write two small parsers that return the same thing: a list of `{"id", "name", "args"}`. The rest of your code then never needs to know which vendor it is talking to.

<py-cell id="s1-parse" title="Step 1 · two shapes in, one shape out" uses="tool_calls">
<script type="text/x-python" data-part="starter">
import json

def parse_anthropic(response):
    # Requests sit among the content blocks, next to any text the model wrote.
    return [{"id": block["id"], "name": block["name"], "args": ____}
            for block in response["content"] if block["type"] == "tool_use"]

def parse_openai(output):
    # Each item has TWO ids, and its arguments are a string.
    return [{"id": ____, "name": item["name"], "args": ____}
            for item in output if item["type"] == "function_call"]

print(ANTHROPIC_RESPONSE["content"][1])
print(OPENAI_OUTPUT[0])
print()
for call in parse_anthropic(ANTHROPIC_RESPONSE) + parse_openai(OPENAI_OUTPUT):
    print(call)
</script>
<script type="text/x-python" data-part="solution">
import json

def parse_anthropic(response):
    # Requests sit among the content blocks, next to any text the model wrote.
    return [{"id": block["id"], "name": block["name"], "args": block["input"]}
            for block in response["content"] if block["type"] == "tool_use"]

def parse_openai(output):
    # Each item has TWO ids, and its arguments are a string.
    return [{"id": item["call_id"], "name": item["name"], "args": json.loads(item["arguments"])}
            for item in output if item["type"] == "function_call"]

print(ANTHROPIC_RESPONSE["content"][1])
print(OPENAI_OUTPUT[0])
print()
for call in parse_anthropic(ANTHROPIC_RESPONSE) + parse_openai(OPENAI_OUTPUT):
    print(call)
</script>
<script type="text/x-python" data-part="check">
_a = parse_anthropic(ANTHROPIC_RESPONSE)
assert isinstance(_a, list) and len(_a) == 1, f"Anthropic's example holds one request (its other block is text). You returned {len(_a)} items."
assert _a[0]["args"] == {"location": "San Francisco, CA", "unit": "celsius"}, f"For Anthropic, args is the block's input, which is already an object: block['input']. Yours is {_a[0]['args']!r}."
assert _a[0]["id"] == "toolu_01A09q90qw90lq917835lq9", "Keep the id of the Anthropic block as it is."
_o = parse_openai(OPENAI_OUTPUT)
assert len(_o) == 3, f"OpenAI's example holds three requests. You returned {len(_o)}."
assert not str(_o[0]["id"]).startswith("fc_"), "You used item['id'], which starts with fc_. That names the item. The id a result must carry is item['call_id']."
assert _o[0]["id"] == "call_12345xyz", f"The id of the first request should be call_12345xyz. Yours is {_o[0]['id']!r}."
assert not isinstance(_o[0]["args"], str), "args is still a string. OpenAI sends the arguments as text that contains JSON. Parse it: json.loads(item['arguments'])."
assert _o[0]["args"] == {"location": "Paris, France"}, f"The first request's args should be the dictionary with location Paris, France. Yours is {_o[0]['args']!r}."
assert [c["name"] for c in _o] == ["get_weather", "get_weather", "send_email"], "Keep the three names in the order they arrived."
assert parse_openai([{"type": "message", "content": []}] + OPENAI_OUTPUT[:1])[0]["id"] == "call_12345xyz", "An output item that is not a function_call must be skipped. Keep the `if item['type'] == 'function_call'` filter."
</script>
<div data-hint>Anthropic's block keeps its arguments under <code>input</code>, already as an object. <code>TypeError: the JSON object must be str</code> means you called <code>json.loads</code> on it. It does not need parsing.</div>
<div data-hint>OpenAI: the id is <code>item["call_id"]</code>, and the arguments need <code>json.loads(item["arguments"])</code>. A <code>KeyError</code> means the field has another name: the first two lines of output show the real keys. A <code>ValueError</code> from <code>dict(...)</code> means you tried to convert the string. It has to be parsed.</div>
</py-cell>

Four requests, one shape. Notice that the Anthropic reply also held a sentence of text. Text beside a request is normal, and your parser skipped it.

### Step 2: validate the arguments

The arguments were written by a model. A model can leave one out, invent one, or send `"2"` where you wanted `2`. Check them against the schema before any function runs.

<catch-up id="json-schema">

In this lesson: the schema of `get_weather` says `location` is a required string, and `unit` is optional and must be `celsius` or `fahrenheit`.

</catch-up>

`problems` returns a list of sentences, empty when the arguments fit. The sentences will be read by the model, so they say what to fix. The bad arguments below were written by us, to test your validator.

<py-cell id="s2-validate" title="Step 2 · validate" uses="tool_calls">
<script type="text/x-python" data-part="starter">
import json

def problems(args, schema):
    found = []
    for name in schema["required"]:
        if ____:                                       # this argument is not there
            found.append(f"missing required argument '{name}'")
    for name, value in args.items():
        spec = schema["properties"].get(name)          # None when the schema has no such argument
        if spec is None:
            found.append(f"unknown argument '{name}'")
        elif not fits_type(value, spec["type"]):       # fits_type is given
            found.append(f"'{name}' must be a {spec['type']}, got {json.dumps(value)}")
        elif "enum" in spec and ____:                  # the value is not one of the allowed ones
            found.append(f"'{name}' must be one of {spec['enum']}, got {json.dumps(value)}")
    return found

weather = SCHEMAS["get_weather"]
print(problems({"location": "Paris, France"}, weather))                      # from OpenAI's example
print(problems({"unit": "celsius"}, weather))                                # ours
print(problems({"location": 75001}, weather))                                # ours
print(problems({"location": "Paris, France", "unit": "kelvin"}, weather))    # ours
</script>
<script type="text/x-python" data-part="solution">
import json

def problems(args, schema):
    found = []
    for name in schema["required"]:
        if name not in args:                           # this argument is not there
            found.append(f"missing required argument '{name}'")
    for name, value in args.items():
        spec = schema["properties"].get(name)          # None when the schema has no such argument
        if spec is None:
            found.append(f"unknown argument '{name}'")
        elif not fits_type(value, spec["type"]):       # fits_type is given
            found.append(f"'{name}' must be a {spec['type']}, got {json.dumps(value)}")
        elif "enum" in spec and value not in spec["enum"]:      # the value is not one of the allowed ones
            found.append(f"'{name}' must be one of {spec['enum']}, got {json.dumps(value)}")
    return found

weather = SCHEMAS["get_weather"]
print(problems({"location": "Paris, France"}, weather))                      # from OpenAI's example
print(problems({"unit": "celsius"}, weather))                                # ours
print(problems({"location": 75001}, weather))                                # ours
print(problems({"location": "Paris, France", "unit": "kelvin"}, weather))    # ours
</script>
<script type="text/x-python" data-part="check">
_w, _e = SCHEMAS["get_weather"], SCHEMAS["send_email"]
assert problems({"location": "Paris, France"}, _w) == [], f"The arguments from OpenAI's example fit the schema, so the list should be empty. Yours is {problems({'location': 'Paris, France'}, _w)}. Is the first test the right way round? Missing means: name not in args."
assert problems({"location": "San Francisco, CA", "unit": "celsius"}, _w) == [], f"celsius is an allowed unit, so the arguments from Anthropic's example fit. Yours gave {problems({'location': 'San Francisco, CA', 'unit': 'celsius'}, _w)}. The enum test should fire when the value is NOT in spec['enum']."
assert problems({"unit": "celsius"}, _w) == ["missing required argument 'location'"], f"With location left out, the list should hold one sentence about the missing argument. Yours is {problems({'unit': 'celsius'}, _w)}."
assert problems({"to": "bob@email.com", "body": ""}, _e) == [], "An empty body is still an argument that is there. Test for the key, with `name not in args`, not for a value that happens to be empty."
assert problems({"location": "Paris, France", "unit": "kelvin"}, _w) == ["'unit' must be one of ['celsius', 'fahrenheit'], got \"kelvin\""], f"kelvin is not an allowed unit, so the list should hold one sentence about 'unit'. Yours gave {problems({'location': 'Paris, France', 'unit': 'kelvin'}, _w)}. The second gap must be true when the value is not in the list spec['enum']: value not in spec['enum']."
assert problems({"location": 75001}, _w) == ["'location' must be a string, got 75001"], "Keep the type test as it was given."
assert problems({}, _e) == ["missing required argument 'to'", "missing required argument 'body'"], "With nothing sent, send_email is missing both of its arguments, and the list should name both."
</script>
<div data-hint>An argument is missing when its name is not a key of <code>args</code>: <code>name not in args</code>. <code>KeyError: 'location'</code> means you looked the argument up with <code>args[name]</code>, and it is not there. Test for the key.</div>
<div data-hint>The allowed values are the list <code>spec["enum"]</code>. The test is <code>value not in spec["enum"]</code>.</div>
</py-cell>

A schema checks shape, not truth. `{"location": "Atlantis"}`, an example of ours, fits. Finding out that there is no such place is the tool's job, in the next step. Go deeper shows how a vendor can hold the model to your schema while it writes, and why you validate anyway.

### Step 3: run one request, and make every outcome a result

`run_call` must never raise. Whatever happens, it returns `{"id", "content", "is_error"}`. Three things can go wrong: no such tool, bad arguments, or the tool itself fails. The order is the point: arguments are checked before any function runs. You fill in that test, and the text the model reads when a tool fails.

<py-cell id="s3-run" title="Step 3 · every outcome is a result" uses="tool_calls" needs="s1-parse,s2-validate">
<script type="text/x-python" data-part="starter">
def failed(call, text):
    # A failure is a result too: the same three fields, with is_error True.
    return {"id": call["id"], "is_error": True, "content": text}

def run_call(call):
    name, args = call["name"], call["args"]
    if name not in FUNCTIONS:
        return failed(call, f"Error: no tool named '{name}'. The tools are: {', '.join(FUNCTIONS)}.")
    found = problems(args, SCHEMAS[name])
    if ____:                                   # were any problems found? Then answer now. Nothing runs
        return failed(call, "Error: " + "; ".join(found))
    try:
        value = FUNCTIONS[name](**args)        # YOUR code runs the function
    except Exception as error:
        return failed(call, ____)              # the tool failed. What should the model read?
    return {"id": call["id"], "is_error": False, "content": str(value)}

reset()
tests = [
    parse_openai(OPENAI_OUTPUT)[0],          # from OpenAI's example. The other three are ours
    {"id": "test_1", "name": "get_weather", "args": {"location": "Paris"}},        # the tool fails
    {"id": "test_2", "name": "send_email", "args": {"to": "bob@email.com", "body": 5}},  # a number
    {"id": "test_3", "name": "delete_everything", "args": {}},                     # no such tool
]
for call in tests:
    result = run_call(call)
    print("error" if result["is_error"] else "ok   ", result["content"])
print("emails sent:", len(OUTBOX))
</script>
<script type="text/x-python" data-part="solution">
def failed(call, text):
    # A failure is a result too: the same three fields, with is_error True.
    return {"id": call["id"], "is_error": True, "content": text}

def run_call(call):
    name, args = call["name"], call["args"]
    if name not in FUNCTIONS:
        return failed(call, f"Error: no tool named '{name}'. The tools are: {', '.join(FUNCTIONS)}.")
    found = problems(args, SCHEMAS[name])
    if found:                                  # were any problems found? Then answer now. Nothing runs
        return failed(call, "Error: " + "; ".join(found))
    try:
        value = FUNCTIONS[name](**args)        # YOUR code runs the function
    except Exception as error:
        return failed(call, f"Error: {error}") # the tool failed. What should the model read?
    return {"id": call["id"], "is_error": False, "content": str(value)}

reset()
tests = [
    parse_openai(OPENAI_OUTPUT)[0],          # from OpenAI's example. The other three are ours
    {"id": "test_1", "name": "get_weather", "args": {"location": "Paris"}},        # the tool fails
    {"id": "test_2", "name": "send_email", "args": {"to": "bob@email.com", "body": 5}},  # a number
    {"id": "test_3", "name": "delete_everything", "args": {}},                     # no such tool
]
for call in tests:
    result = run_call(call)
    print("error" if result["is_error"] else "ok   ", result["content"])
print("emails sent:", len(OUTBOX))
</script>
<script type="text/x-python" data-part="check">
def _try(call):
    try:
        return run_call(call)
    except Exception as e:
        raise AssertionError(f"run_call raised {type(e).__name__}: {e}. It must never raise. Return a dictionary with id, content and is_error instead, so the model gets a result for this request.")

def _shape(result, what):
    assert isinstance(result, dict) and {"id", "content", "is_error"} <= set(result), f"{what}, run_call must return a dictionary with id, content and is_error. Yours returned {result!r}."
    assert isinstance(result["content"], str), f"{what}, the content is a {type(result['content']).__name__}: {result['content']!r}. Content travels to the model as JSON text, so it must be a string. A list or an exception object is not one. Build the text: 'Error: ' + '; '.join(found) for problems, f'Error: {{error}}' for a failed tool."

# The schema says body is a string. send_email itself would accept 5 and send it.
reset()
_bad = _try({"id": "t2", "name": "send_email", "args": {"to": "bob@email.com", "body": 5}})
assert OUTBOX == [], f"An email went out: {OUTBOX}. The schema says body is a string, and this request had body 5. send_email ran before the arguments were checked, or the test let the request through. With a real mail server, Bob would now have an email nobody validated, and no error result can take it back. Ask problems() before FUNCTIONS[name] is called, and return when it found anything: if found:"
assert LOG == [], f"A tool ran with arguments that do not fit the schema: {LOG}. Nothing may run before problems() has been asked. Check first, and return when anything was found."
_shape(_bad, "For arguments that do not fit")
assert _bad["id"] == "t2", f"The result must carry the id of its request, call['id']. Yours carries {_bad['id']!r}."
assert _bad["is_error"] is True, "Arguments that do not fit are a failure: is_error should be True."
assert "body" in _bad["content"], f"The content should say what was wrong, so the model can fix it. Yours says {_bad['content']!r}."
_ok = _try({"id": "t0", "name": "get_weather", "args": {"location": "Paris, France"}})
_shape(_ok, "For a request that works")
assert _ok == {"id": "t0", "is_error": False, "content": "15 degrees celsius"}, f"A request whose arguments fit was not run. It should return the tool's value with is_error False, and yours returned {_ok!r}. The first gap must be true only when the list `found` holds a problem: if found:"
_fail = _try({"id": "t1", "name": "get_weather", "args": {"location": "Paris"}})
_shape(_fail, "When the tool raises")
assert _fail["id"] == "t1" and _fail["is_error"] is True, f"When the tool raises, return failed(call, ...). Yours returned {_fail!r}."
assert "did you mean" in _fail["content"], f"Pass the tool's own message on: f'Error: {{error}}'. It says what to try next, and the model can only use what it can read. Yours says {_fail['content']!r}."
_none = _try({"id": "t3", "name": "delete_everything", "args": {}})
assert isinstance(_none, dict) and _none.get("is_error") is True, "A request for a tool that does not exist is an error result. Keep the first three lines of run_call as they were."
reset()
_try({"id": "t4", "name": "send_email", "args": {"to": "bob@email.com"}})
assert OUTBOX == [] and LOG == [], "A request with no body reached send_email. Check the arguments before the function is called."
reset()
</script>
<div data-hint>The first gap: <code>problems</code> returned a list, and an empty list means the arguments fit. A list that holds something is true in Python, so the test is <code>if found:</code>.</div>
<div data-hint>The second gap is text for the model: <code>f"Error: {error}"</code>. An exception has no <code>.message</code> in Python, so <code>AttributeError</code> on that line means you wrote <code>error.message</code>. The f-string turns the exception into its text.</div>
</py-cell>

One request worked and three failed, in three different ways. All four produced a result. Look at the third: `send_email` itself would have taken the number 5 and sent it. The check came first, so no email went out.

The second line is prompt text. The model reads it and may ask again with `"Paris, France"`.

### Step 4: answer, with every result tied to its request

Last duty: put the results on the wire in each vendor's shape.

<catch-up id="messages-list">

In this lesson: the results are appended to the conversation after the model's reply, and the whole list is sent again. Anthropic takes them as one `user` message. OpenAI takes them as items in its `input` list.

</catch-up>

<py-cell id="s4-answer" title="Step 4 · report back" uses="tool_calls" needs="s1-parse,s2-validate,s3-run">
<script type="text/x-python" data-part="starter">
import json

def answer_anthropic(results):
    blocks = [{"type": "tool_result", "tool_use_id": ____, "content": r["content"], "is_error": r["is_error"]}
              for r in results]
    return ____                              # ONE user message whose content is the list of blocks

def answer_openai(results):
    # This item has no error flag. The text of a failed result has to say that it failed.
    return [{"type": "function_call_output", "call_id": ____, "output": r["content"]} for r in results]

reset()
calls = parse_openai(OPENAI_OUTPUT)
results = [run_call(call) for call in calls]             # three requests in, three results out
print(json.dumps(answer_openai(results), indent=1))
print("emails sent:", len(OUTBOX), "  rules broken:", broken_rules(calls, results))
</script>
<script type="text/x-python" data-part="solution">
import json

def answer_anthropic(results):
    blocks = [{"type": "tool_result", "tool_use_id": r["id"], "content": r["content"], "is_error": r["is_error"]}
              for r in results]
    return {"role": "user", "content": blocks}           # ONE user message whose content is the list of blocks

def answer_openai(results):
    # This item has no error flag. The text of a failed result has to say that it failed.
    return [{"type": "function_call_output", "call_id": r["id"], "output": r["content"]} for r in results]

reset()
calls = parse_openai(OPENAI_OUTPUT)
results = [run_call(call) for call in calls]             # three requests in, three results out
print(json.dumps(answer_openai(results), indent=1))
print("emails sent:", len(OUTBOX), "  rules broken:", broken_rules(calls, results))
</script>
<script type="text/x-python" data-part="check">
_rs = [{"id": "a1", "content": "15 degrees celsius", "is_error": False}, {"id": "b2", "content": "Error: the service is down", "is_error": True}]
_m = answer_anthropic(_rs)
assert not isinstance(_m, list), "answer_anthropic returned a list. Anthropic wants every result of one reply in a single user message, and documents one message per result as the wrong format. Return {'role': 'user', 'content': blocks}."
assert isinstance(_m, dict) and _m.get("role") == "user", f"The results go back in a message with the role user. You returned {_m!r}."
assert isinstance(_m.get("content"), list) and len(_m["content"]) == 2, "The message's content should be the list of blocks, one per result."
assert [b["tool_use_id"] for b in _m["content"]] == ["a1", "b2"], f"Each block's tool_use_id is the id of the request it answers: r['id']. Yours are {[b['tool_use_id'] for b in _m['content']]}."
assert _m["content"][1]["is_error"] is True, "Keep is_error on each block."
_o = answer_openai(_rs)
assert isinstance(_o, list) and len(_o) == 2, "answer_openai returns a list with one item per result."
assert [i["call_id"] for i in _o] == ["a1", "b2"], f"Each item's call_id is the id of the request it answers: r['id']. Yours are {[i['call_id'] for i in _o]}."
assert _o[1]["output"] == "Error: the service is down", "The output is the result's content, unchanged."
assert len(results) == 3 and len(OUTBOX) == 1, "Leave the last five lines of the cell as they were: three requests, three results, one email."
</script>
<div data-hint>Both ids are the same value: <code>r["id"]</code>. Your code only copies it from the request to the result. <code>KeyError: 'tool_use_id'</code> or <code>'call_id'</code> means you read the vendor's field name from <code>r</code>. Our results keep the id under <code>"id"</code>.</div>
<div data-hint>The Anthropic message is <code>{"role": "user", "content": blocks}</code>.</div>
</py-cell>

Three requests, three results, one email, no rule broken. `broken_rules` is given. It tests what follows from "one result for each request", which both vendors document: a result for every request, none for an id nobody asked for, and no id answered twice.

That is a dispatcher. A loop around it, which calls the model again until it stops asking, was built in an earlier lesson and is not repeated here.

## Break it

<break-it id="b1">

**Experiment 1: match results by position.** Your code runs the three requests of OpenAI's example at the same time, and they finish in a different order: the email first, Paris last. A helper then gives the first finished result the first request's id, the second the second's, and so on.

<predict-q id="b1-p" kind="number" answer="0">

`broken_rules` tests three rules. How many of the three does the mismatched message break?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · by position, then by id" uses="tool_calls">
<script type="text/x-python" data-part="starter">
import json

reset()
calls = parse_openai(OPENAI_OUTPUT)
finished = [run_call(call) for call in reversed(calls)]      # the email came back first, Paris last

by_position = [{**result, "id": call["id"]} for call, result in zip(calls, finished)]     # the bug
lookup = {result["id"]: result for result in finished}
by_id = [lookup[call["id"]] for call in calls]                                            # the fix

for label, results in [("BY POSITION", by_position), ("BY ID", by_id)]:
    print(label, "  rules broken:", broken_rules(calls, results))
    for call, result in zip(calls, results):
        print(f"   {call['name']}({json.dumps(call['args'], ensure_ascii=False)}) is told: {result['content']}")
</script>
</py-cell>

<div slot="why">

**None.** Every id is there, exactly once. And the request for the weather in Paris is told `Email sent to bob@email.com.`, while the request to send the email is told `15 degrees celsius`.

The rules cannot catch this, because they are about ids and the ids are all present. We did not send this to a model, so this page does not say what a model would answer. The message is well formed and its content is wrong.

The fix is a habit. A result gets its id when it is made, inside `run_call`, and nothing reattaches ids afterwards. This is the correlation id you know from message queues, with one difference. On a queue a mismatched reply often fails to parse when the message types differ. Here both results are plain strings that a model will read as true. The box in Play has this switch too: "Match results to requests by".

</div>
</break-it>

<break-it id="b2">

**Experiment 2: handle the same reply twice.** Your code runs the same three requests. Then the next call to the model times out. Your retry code starts again from the saved reply and runs the three requests a second time.

<predict-q id="b2-p" kind="number" answer="2">

How many emails has Bob received?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the same reply, twice" uses="tool_calls">
<script type="text/x-python" data-part="starter">
def run_once(run, done):
    def runner(call):
        if call["id"] not in done:           # first time we see this request
            done[call["id"]] = run(call)
        return done[call["id"]]              # first time or fifth, the same result
    return runner

calls = parse_openai(OPENAI_OUTPUT)

reset()
for attempt in (1, 2):
    results = [run_call(call) for call in calls]
print("run_call: emails sent =", len(OUTBOX), "  tool runs =", len(LOG))

reset()
safe_call = run_once(run_call, done={})
for attempt in (1, 2):
    results = [safe_call(call) for call in calls]
print("run_once: emails sent =", len(OUTBOX), "  tool runs =", len(LOG))
</script>
</py-cell>

<div slot="why">

**2.** The two weather lookups also ran twice, and nobody was hurt: reading is safe to repeat. Sending is not. A tool is [[idempotent]] when running it again with the same request changes nothing more, and `send_email` is not.

`run_once` makes the dispatcher remember which request ids it has finished, and answer a repeat from memory: 1 email and 3 tool runs, where `run_call` alone made 2 and 6. The request's id is the [[idempotency key|idempotency-key]].

It has two limits. A dictionary is forgotten on a restart, so in production the memory is a table, written together with the effect. And if the model never sees the result and asks again in a new reply, the new request has a new id and the email goes out twice. Go deeper has the stronger key.

</div>
</break-it>

## In real models

What we expect to last, from both vendors' docs and from what you just built:

- **The model writes a request, and your code is the server.** Anthropic: "The model never runs anything on its own. It emits a structured request, your code (or Anthropic's servers) runs the operation, and the result flows back into the conversation."
- **An id ties each result to its request.** The field names differ. The duty to copy it does not.
- **Every request gets a result.** A failed tool, a refused request and bad arguments all go back as results that say what happened.
- **A tool definition is prompt text.** It is sent, read and billed on every request.
- **Holding the arguments to a schema fixes their shape, not their sense.** Your code still validates, and your tool still checks what a schema cannot say.
- **A tool result is input from outside.** Anthropic's docs warn that results "often carry content from sources outside your control" and that an attacker "might embed instructions that try to redirect Claude". The lesson on prompt attacks builds that attack and the first defences.

<right-now checked="2026-12-25">

**The same controls, in two spellings.** Read on the vendors' pages on 25 December 2026. <claim-tag kind="documented"></claim-tag> unless a row says otherwise.

| You want | Anthropic, Messages API | OpenAI, Responses API |
|---|---|---|
| The model decides (the default) | `tool_choice: {"type": "auto"}` | `tool_choice: "auto"` |
| Some tool must be called | `{"type": "any"}` | `"required"` |
| This tool must be called | `{"type": "tool", "name": "get_weather"}` | `{"type": "function", "name": "get_weather"}` |
| No tool this time | `{"type": "none"}` | `"none"` |
| Only some of the listed tools | not on the pages we read | `{"type": "allowed_tools", …}` |
| At most one request per reply | `"disable_parallel_tool_use": true`, inside `tool_choice` | `"parallel_tool_calls": false`, a field of the request |
| Arguments held to the schema | `"strict": true` on the definition | `"strict": true`. "We recommend always enabling strict mode." It needs `additionalProperties: false` and every field listed as required |
| A failed result | `"is_error": true` | The API reference lists no error field for this item, so the text has to say it |
| Advice on how many tools | "Consolidate related operations into fewer tools." | "Aim for fewer than 20 functions available at the start of a turn", which it calls "just a soft suggestion" |

**Three things that are easy to get wrong today.**

- **Forcing a tool is refused by most of the newest Claude models.** Anthropic lists Claude Fable 5.1 and 5.2, Mythos 5.1 and 5.2, Opus 5.5 and 5.6, and Sonnet 5.5 and 5.6 as models that "return a 400 error" for `any` and `tool`. Its advice is to leave the choice on `auto`, ask for the tool in the message, and "check the response for a `tool_use` block". The same page says other models, which include Claude Haiku 5.5, accept forcing, except with manual extended thinking (`thinking: {"type": "enabled"}`), which returns an error.
- **Tools add tokens you did not write.** Anthropic adds "a special system prompt for the model that enables tool use": 286 tokens on Claude Haiku 5.5 and 285 on Claude Opus 5.6, before your definitions are counted. OpenAI says definitions "are injected into the system message" and "are billed as input tokens", and gives no size. <claim-tag kind="not-public"></claim-tag> for the size at OpenAI.
- **One message for all results.** Anthropic documents a separate user message for each result as the wrong format, and says it "teaches" Claude to stop asking for several tools at once.

Sources: [Anthropic: define tools](https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools) · [Anthropic: parallel tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use) · [Anthropic: handle tool calls](https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls) · [Anthropic: tool use overview, pricing](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview#pricing) · [Anthropic: strict tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use) · [OpenAI: function calling](https://developers.openai.com/api/docs/guides/function-calling) · [OpenAI: API reference, create a response](https://developers.openai.com/api/reference/resources/responses/methods/create)

</right-now>

### Your dispatcher in a live loop

This cell is optional. It puts `run_call` inside a loop and asks a question. `chat()` has already turned the vendor's shape into one shape, so the loop needs no parser.

<right-now checked="2026-12-25">

**What this cell costs with a key.** It makes at most 6 requests to the cheapest current model of your provider, `claude-haiku-5-5` or `gpt-6-luna`. Both are listed at $0.10 per million input tokens and $0.50 per million output tokens. Allowing 600 input tokens a request, and the most a request may write, 1,024 output tokens with thinking included, one run costs under $0.004 (our arithmetic: 6 × (600 × $0.10 + 1,024 × $0.50) ÷ 1,000,000 = $0.0034), and usually far less. It is the only cell in this lesson that can spend money. Use a personal key with a spending limit.

Sources: [Anthropic: pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [OpenAI: GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna)

</right-now>

<api-key provider="anthropic"></api-key>

<py-cell id="m1-live" title="A live loop around run_call" uses="tool_calls" llm>
<script type="text/x-python" data-part="starter">
question = "What is the weather in Paris?"
# also try:  "What is the weather in Oslo?"
#            'Send an email to bob@email.com saying "Hi bob"'

reset()
messages, reply, model_calls = [{"role": "user", "content": question}], None, 0
for step in range(6):                                    # never more than 6 calls to the model
    try:
        reply = chat(messages, tools=TOOLS)
    except LLMError as e:
        print("the call failed:", e.kind, e.message)
        break
    model_calls += 1
    messages.append(reply["message"])
    if reply["stop_reason"] != "tool_use":
        break
    for asked in reply["tool_calls"]:
        result = run_call({"id": asked["id"], "name": asked["name"], "args": asked["input"]})
        print(f"{asked['name']}({asked['input']}) -> {'ERROR ' if result['is_error'] else ''}{result['content']}")
        messages.append(tool_result(result["id"], result["content"], result["is_error"]))

if reply:
    print("answered by:", reply["model"])
    print(reply["text"])
print("model calls:", model_calls, "  emails sent:", len(OUTBOX))
</script>
</py-cell>

Without a key the stand-in answers. It is rules, not a model, and it matches words. Here is what it does, so you know what you are looking at:

- **Paris.** It asks for `{'location': 'Paris'}`. Our tool fails with `no weather for "Paris". did you mean "Paris, France"?`. The stand-in has a rule for "did you mean", so it asks again with `Paris, France` and answers. Three model calls.
- **Oslo.** The error lists the known places and has no "did you mean", so the stand-in's rule does not fire. It stops after two model calls.
- **The email.** The stand-in fills arguments by simple rules, and here they put the quoted words into both: it asks for `{'to': 'Hi bob', 'body': 'Hi bob'}`. That fits the schema: both are strings. The tool's own check refuses it: `Error: "Hi bob" is not an email address. Pass an address such as bob@email.com.` No email is sent.

With a key the requests come from a real model, and this page cannot tell you what they will be. Whatever they are, your dispatcher treats them the same way.

### Two teams, two halves of this lesson

One team worked on the words of a tool, the other on who may run it. Read the first problem and decide what you would do before you open the card.

<wild-card id="anthropic-tool-testing-agent" ask></wild-card>

<wild-card id="block-one-risk-level-per-tool"></wild-card>

**What to do with this as an engineer**

1. Parse at the edge, into one shape. Nothing past the parser should know which vendor sent the request.
2. Validate before you run, and write errors for the model to read: what was wrong, and what to try.
3. Give each result its id where it is made. Never match by position.
4. Mark every tool as reading or changing. A tool that changes something needs an idempotency key and a decision about who approves it.
5. Count what your definitions cost per request, and test tool selection the way you test a prompt.

## Go deeper

### Where the comparison with a server stops

A client of a web server is a program. Give it the same state and it sends the same request, and it reads your error code. This client is a model. It may send a different request for the same question tomorrow. It reads your error as prose and decides what to do. And it learned what your endpoint does from one paragraph that you wrote. So two things that are documentation for a normal API are behaviour here: the description and the error text.

### The description is a prompt

Anthropic's docs say of descriptions: "This is by far the most important factor in tool performance", and ask for "at least 3–4 sentences for each tool description". They list what to cover: what the tool does, when it should be used and when it should not, what each parameter means, and its limits. OpenAI's guide gives a test for it: "Can an intern/human correctly use the function given nothing but what you gave the model?" <claim-tag kind="documented"></claim-tag>

Some of that can be checked by code. `GOOD_TOOL` and `POOR_TOOL` are the two definitions of `get_stock_price` that Anthropic's page shows as a good and a poor example, copied exactly.

<py-cell id="d1-lint" title="Exercise · lint a tool definition" uses="tool_calls">
<script type="text/x-python" data-part="starter">
def lint_tool(tool):
    warnings = []
    text = tool["description"].replace("?", ".").replace("!", ".")
    sentences = [s for s in text.split(".") if s.strip()]
    if ____:                                             # fewer than 3 sentences
        warnings.append(f"description has {len(sentences)} sentence(s); aim for at least 3")
    for name, spec in tool["input_schema"]["properties"].items():
        if ____:                                         # this parameter has no description
            warnings.append(f"parameter '{name}' has no description")
    return warnings

print("poor:", lint_tool(POOR_TOOL))
print("good:", lint_tool(GOOD_TOOL))
for tool in TOOLS:                                       # the two tools of this lesson
    print(tool["name"], lint_tool(tool))
</script>
<script type="text/x-python" data-part="solution">
def lint_tool(tool):
    warnings = []
    text = tool["description"].replace("?", ".").replace("!", ".")
    sentences = [s for s in text.split(".") if s.strip()]
    if len(sentences) < 3:                               # fewer than 3 sentences
        warnings.append(f"description has {len(sentences)} sentence(s); aim for at least 3")
    for name, spec in tool["input_schema"]["properties"].items():
        if not spec.get("description"):                  # this parameter has no description
            warnings.append(f"parameter '{name}' has no description")
    return warnings

print("poor:", lint_tool(POOR_TOOL))
print("good:", lint_tool(GOOD_TOOL))
for tool in TOOLS:                                       # the two tools of this lesson
    print(tool["name"], lint_tool(tool))
</script>
<script type="text/x-python" data-part="check">
assert lint_tool(GOOD_TOOL) == [], f"Anthropic's good example has five sentences and a described parameter, so it should get no warning. Yours got {lint_tool(GOOD_TOOL)}."
_p = lint_tool(POOR_TOOL)
assert any(w.startswith("description has") for w in _p), f"The poor example has one sentence, so it needs the warning about sentences. Yours got {_p}. Count the list, not the characters of the text: len(sentences) < 3."
assert any(w.startswith("parameter 'ticker'") for w in _p), f"The poor example's parameter has no description, so it needs that warning too. Yours got {_p}. The test is: not spec.get('description')."
assert len(_p) == 2 and _p[0].startswith("description has 1 sentence"), f"The poor example should get two warnings, and the first should count 1 sentence. Yours got {_p}."
_two = lint_tool(TOOLS[1])
assert _two and _two[0].startswith("description has 2 sentence"), f"send_email's description has two sentences, and the rule asks for at least three, so it should get a warning. Yours got {_two}. The test is len(sentences) < 3. With < 2, a two-sentence description slips through."
_three = {"description": "One. Two. Three.", "input_schema": {"properties": {"x": {"type": "string", "description": ""}}}}
assert lint_tool(_three) == ["parameter 'x' has no description"], f"For a description of exactly three sentences and a parameter whose description is empty, expect one warning, about the parameter. Yours got {lint_tool(_three)}. Three sentences are enough: use < 3, not <= 3. And an empty description counts as none: not spec.get('description')."
</script>
<div data-hint>The sentences are in a list. Its length is <code>len(sentences)</code>, and the test is <code>len(sentences) &lt; 3</code>. <code>TypeError: '&lt;' not supported</code> means you compared the list itself with a number.</div>
<div data-hint><code>not spec.get("description")</code> is true when the key is missing and when the text is empty. <code>KeyError: 'description'</code> means you wrote <code>spec["description"]</code>, and the poor example has no such key.</div>
</py-cell>

Both of this lesson's own tools get a warning. The weather definition is Anthropic's "simple" example, and it has one sentence. Rewrite `send_email`'s description until the warning goes: say what it does, when to use it and when not to, and that a sent email cannot be recalled.

A lint tests length, not quality. Three sentences of nothing pass. What counts is whether the model picks the right tool with the right arguments, and that is measured the way the prompting lessons measure a prompt: a fixed set of questions, a check written as code, one change at a time. OpenAI's guide says the same: "Check whether the model calls the expected functions with the right arguments. Include requests that need no function calls."

Two more habits from the same pages:

- **Name parameters so they cannot be misread.** Anthropic: "instead of a parameter named `user`, try a parameter named `user_id`."
- **Do not ask the model for what your code knows.** OpenAI: "if you already have an `order_id` based on a previous menu, don't include an `order_id` parameter." An argument the model never writes cannot be wrong.

### Three layers of checking an argument

| Layer | What it catches | Who does it |
|---|---|---|
| Shape | A missing argument, a wrong type, a value outside an enum | Strict mode at the API, and `problems` in your code |
| Meaning | `"Hi bob"` as an address, a city that does not exist, a date in the past | The tool itself |
| Permission | A valid request that this user, or this model, should not make | Your code, before the tool runs |

The stand-in's email request in the live cell passed the first layer and failed the second. Anthropic's docs warn of something close to it: asked "What's the weather?" with no place named, Claude (particularly Claude Sonnet) "might guess values you didn't supply", and the page shows a request for `New York, NY`. A guessed value has the right shape. <claim-tag kind="documented"></claim-tag>

With strict mode the first layer moves into the API. You switch it on with `"strict": true` on the tool's definition, at both vendors. Anthropic: "Strict tool use guarantees type-safe parameters when the stop reason is `tool_use`." It adds that "in rare cases" a reply stops with `schema_enforcement_failed`, and says: "Discard such a response, and don't run its calls." It also says that on models later than Claude 5.5 such a reply can simply hold fewer requests than you expect, with no error. OpenAI's strict mode needs `additionalProperties: false` and every field listed as required, and rejects a request whose schema does not meet that. The two schemas on this page would need that change first. <claim-tag kind="documented"></claim-tag> How the guarantee is built, and its limits, belong to the lesson on structured output.

Validate in your own code anyway. The check is cheap, it still works when the setting is off or the request was not strict, and it is the place where a failure becomes a result the model can read.

### A gate for tools that change things

The model asks. Whether a request may run is decided by code, which can ask a person. A request that is not run still needs a result. Anthropic's docs: "If you choose not to run a particular call … still return a `tool_result` for it with `is_error: true` and a brief explanation."

`WRITES` is the set of tool names that change something. Here it holds `send_email`.

<py-cell id="d2-gate" title="Exercise · a permission gate" uses="tool_calls">
<script type="text/x-python" data-part="starter">
def gate(call, approved=()):
    """None when the request may run. Otherwise the result to send back in its place."""
    if ____ and call["id"] not in approved:              # the tool changes something
        return {"id": call["id"], "is_error": True,
                "content": f"Not executed: {call['name']} changes something and needs a person's approval."}
    return None

def handle(calls, approved=()):
    # the gate's result if there is one, else run the request
    return [____ for call in calls]

reset()
calls = parse_openai(OPENAI_OUTPUT)
for result in handle(calls):
    print(result["content"])
print("emails sent:", len(OUTBOX))
print("after approval:", handle(calls, approved={"call_99999def"})[2]["content"], "| emails sent:", len(OUTBOX))
</script>
<script type="text/x-python" data-part="solution">
def gate(call, approved=()):
    """None when the request may run. Otherwise the result to send back in its place."""
    if call["name"] in WRITES and call["id"] not in approved:      # the tool changes something
        return {"id": call["id"], "is_error": True,
                "content": f"Not executed: {call['name']} changes something and needs a person's approval."}
    return None

def handle(calls, approved=()):
    # the gate's result if there is one, else run the request
    return [gate(call, approved) or run_call(call) for call in calls]

reset()
calls = parse_openai(OPENAI_OUTPUT)
for result in handle(calls):
    print(result["content"])
print("emails sent:", len(OUTBOX))
print("after approval:", handle(calls, approved={"call_99999def"})[2]["content"], "| emails sent:", len(OUTBOX))
</script>
<script type="text/x-python" data-part="check">
_calls = parse_openai(OPENAI_OUTPUT)
reset()
_r = handle(_calls)
assert isinstance(_r, list) and len(_r) == 3, f"handle must return one result for every request, the refused one too. You returned {len(_r) if isinstance(_r, list) else _r!r}. Use `gate(call, approved) or run_call(call)`, not a filter."
assert broken_rules(_calls, _r) == [], f"The pairing rules are broken: {broken_rules(_calls, _r)}."
assert OUTBOX == [], "The email was sent without approval. gate should return the Not executed result when call['name'] is in WRITES and the id is not approved."
assert _r[2]["is_error"] is True and "Not executed" in _r[2]["content"], f"The refused request should get the Not executed result. It got {_r[2]!r}."
assert _r[0]["content"] == "15 degrees celsius", "A tool that only reads should run without approval. Is your test `call['name'] in WRITES`?"
reset()
_other = [{"id": "call_other", "name": "send_email", "args": {"to": "eve@example.com", "body": "Hi"}}]
handle(_calls + _other, approved={"call_99999def"})
assert OUTBOX != [], "The request call_99999def was approved and still was not sent. handle must pass its `approved` on to the gate: gate(call, approved)."
assert len(OUTBOX) == 1 and OUTBOX[0]["to"] == "bob@email.com", f"Approval is for one request, by its id. This check added a second send_email request of ours, to eve@example.com, with an id nobody approved. Approving call_99999def must not let it through. OUTBOX is {OUTBOX}."
</script>
<div data-hint>The tool changes something when its name is in the set: <code>call["name"] in WRITES</code>. <code>TypeError: unhashable type: 'dict'</code> means you tested the whole request, <code>call in WRITES</code>. The set holds names.</div>
<div data-hint><code>gate(call, approved) or run_call(call)</code>: when the gate returns <code>None</code>, the <code>or</code> runs the request. <code>TypeError: 'NoneType' object is not subscriptable</code> means <code>handle</code> kept the gate's <code>None</code> for a request that may run.</div>
</py-cell>

Approval here is for one request, by id, not for a tool. Approving the tool once and for all is a wider grant, and it is the one people click by habit. The second company story above is about making that choice easy to judge: a tool that only reads, or a tool that only changes. Block asks authors to avoid mixing the two where they can, and to document it clearly when they cannot.

This `handle` asks the gate before `run_call` checks the arguments, to keep the cell short. In a real dispatcher, check the arguments first, so nobody is asked to approve a request that cannot run.

This gate is authorisation middleware, and the comparison holds: it sits before the handler and it fails closed. It stops at identity. A web request carries a token that says who is asking. A tool request carries no such thing. It was written by a model, from text that may include a web page or an email. The permission question is "what may this conversation do", and your code has to know whose conversation it is. Module 10 builds approval flows and sandboxes.

### The right idempotency key

Experiment 2 used the request's id as the key. Three choices of key, weakest to strongest:

| Key | Stops | Does not stop |
|---|---|---|
| The request's id | The same reply handled twice: a retry, a restart from a saved conversation | The model asking again in a new reply, with a new id |
| The tool's name and arguments | The model repeating itself, whatever the id | A legitimate second action with the same arguments. And `1475` against `1475.0` makes two keys |
| A key your code makes for the user's intent | Both of the above | Nothing, if you can define it: "this user's turn, this action, this target" |

For the third, the key is made outside the model and passed to the tool by your code, as OpenAI's advice above suggests for anything your code already knows. The tool stores it in the same transaction as the effect. You know the pattern from payment APIs, which often accept such a key from the caller so that a retried charge happens once. A tool that wraps one can pass the key straight through.

The comparison stops at the caller. A payment client chooses its key on purpose. A model does not know it is repeating itself, so the key cannot come from the model.

### Several requests at the same time

Several requests in one reply are called [[parallel tool calls|parallel-tool-calls]]. Both vendors document them as normal. Anthropic: "By default, Claude may call multiple tools in a single response." OpenAI: "The model may choose to call multiple functions in a single turn." The word parallel describes how the requests arrive. How they run is up to you.

Anthropic again: "The API doesn't prescribe an execution order: you can run the calls concurrently … sequentially in the order they appear, or in any combination that suits your tools." Its rule of thumb: "Independent, read-only operations are usually safe to run in parallel for lower latency. Tools with side effects, shared state, or ordering requirements might be better run sequentially." <claim-tag kind="documented"></claim-tag>

The cell runs the two weather lookups of OpenAI's example together. The first is made slow on purpose, so the second finishes first.

<py-cell id="d4-together" title="Two lookups at once" uses="tool_calls">
<script type="text/x-python" data-part="starter">
import asyncio

async def run_together(calls, delays):
    finished = []
    async def one(call, delay):
        await asyncio.sleep(delay)               # stands for a slow network call
        finished.append(call["id"])
        return run_call(call)
    results = await asyncio.gather(*(one(c, d) for c, d in zip(calls, delays)))
    return list(results), finished

reset()
reads = parse_openai(OPENAI_OUTPUT)[:2]
results, finished = asyncio.run(run_together(reads, delays=[0.06, 0.0]))
print("requests:      ", [c["id"] for c in reads])
print("finished order:", finished)
print("results:       ", [(r["id"], r["content"]) for r in results])
print("rules broken:  ", broken_rules(reads, results))
</script>
</py-cell>

`asyncio.gather` returns its results in the order of the requests, whichever finished first, and each result was born with its id. Code that collects results as they complete gets them in finishing order, which is where Experiment 1's bug comes from.

Whether the results may be listed in any order inside the message, neither vendor's page says. Both say to match by id. Keeping the order of the requests costs nothing. <claim-tag kind="inferred"></claim-tag>

Sometimes a model puts two requests that depend on each other in one reply. Anthropic's advice has two parts. Run such a batch in order and stop at the first failure, and "return `is_error: true` for any call you didn't run". Or run them together, return the natural error, and "Claude will reissue the call on the next turn." It also gives a sentence for the system prompt: "Only batch tool calls that are independent of each other."

If one tool must never run twice in one reply, switch parallel requests off for that request to the model. The next section has the spelling.

### Tool choice

By default the model decides whether to ask for a tool. The [[tool choice|tool-choice]] setting narrows that. The table under "In real models" lists the spellings. This exercise writes them.

<py-cell id="d3-choice" title="Exercise · one setting, two spellings" uses="tool_calls">
<script type="text/x-python" data-part="starter">
import json

def with_choice(body, vendor, mode="auto", one_at_a_time=False):
    """mode: "auto", "must" (some tool), "none", or the name of one tool."""
    body = dict(body)
    if vendor == "anthropic":
        choice = {"auto": {"type": "auto"}, "must": {"type": ____}, "none": {"type": "none"}}.get(
            mode, {"type": "tool", "name": mode})
        if one_at_a_time:
            ____                                         # Anthropic's switch lives INSIDE tool_choice
        body["tool_choice"] = choice
    else:
        body["tool_choice"] = {"auto": "auto", "must": ____, "none": "none"}.get(
            mode, {"type": "function", "name": mode})
        if one_at_a_time:
            ____                                         # OpenAI's switch is a field of the request
    return body

for mode in ("auto", "must", "none", "get_weather"):
    print(f"{mode:12}", json.dumps(with_choice({}, "anthropic", mode)), json.dumps(with_choice({}, "openai", mode)))
print(with_choice({}, "anthropic", one_at_a_time=True))
print(with_choice({}, "openai", one_at_a_time=True))
</script>
<script type="text/x-python" data-part="solution">
import json

def with_choice(body, vendor, mode="auto", one_at_a_time=False):
    """mode: "auto", "must" (some tool), "none", or the name of one tool."""
    body = dict(body)
    if vendor == "anthropic":
        choice = {"auto": {"type": "auto"}, "must": {"type": "any"}, "none": {"type": "none"}}.get(
            mode, {"type": "tool", "name": mode})
        if one_at_a_time:
            choice["disable_parallel_tool_use"] = True   # Anthropic's switch lives INSIDE tool_choice
        body["tool_choice"] = choice
    else:
        body["tool_choice"] = {"auto": "auto", "must": "required", "none": "none"}.get(
            mode, {"type": "function", "name": mode})
        if one_at_a_time:
            body["parallel_tool_calls"] = False          # OpenAI's switch is a field of the request
    return body

for mode in ("auto", "must", "none", "get_weather"):
    print(f"{mode:12}", json.dumps(with_choice({}, "anthropic", mode)), json.dumps(with_choice({}, "openai", mode)))
print(with_choice({}, "anthropic", one_at_a_time=True))
print(with_choice({}, "openai", one_at_a_time=True))
</script>
<script type="text/x-python" data-part="check">
assert with_choice({}, "anthropic", "must") == {"tool_choice": {"type": "any"}}, f"Anthropic's word for 'some tool must be called' is any. Yours gave {with_choice({}, 'anthropic', 'must')}. 'required' is OpenAI's word."
assert with_choice({}, "openai", "must") == {"tool_choice": "required"}, f"OpenAI's word for 'some tool must be called' is the string required. Yours gave {with_choice({}, 'openai', 'must')}."
_a = with_choice({"model": "m"}, "anthropic", "auto", one_at_a_time=True)
assert "disable_parallel_tool_use" not in _a, "Anthropic's switch is not a field of the request. The docs say: 'It is not a top-level request parameter.' Put it inside the choice: choice['disable_parallel_tool_use'] = True."
assert _a == {"model": "m", "tool_choice": {"type": "auto", "disable_parallel_tool_use": True}}, f"For Anthropic the result should be tool_choice with type auto and disable_parallel_tool_use True. Yours is {_a}."
_o = with_choice({"model": "m"}, "openai", "auto", one_at_a_time=True)
assert _o == {"model": "m", "tool_choice": "auto", "parallel_tool_calls": False}, f"For OpenAI the switch is a field of the request: body['parallel_tool_calls'] = False. Yours is {_o}."
assert with_choice({}, "anthropic", "get_weather") == {"tool_choice": {"type": "tool", "name": "get_weather"}}, "Keep the line that names one tool as it was given."
assert with_choice({}, "anthropic", "auto") == {"tool_choice": {"type": "auto"}}, "Without one_at_a_time, the choice should have no parallel switch in it."
</script>
<div data-hint>Anthropic says <code>"any"</code>, OpenAI says <code>"required"</code>.</div>
<div data-hint><code>choice["disable_parallel_tool_use"] = True</code> for Anthropic, and <code>body["parallel_tool_calls"] = False</code> for OpenAI. <code>TypeError: 'str' object does not support item assignment</code> means you put OpenAI's switch inside <code>tool_choice</code>, which is the string <code>"auto"</code> there.</div>
</py-cell>

When to use each:

- **`auto`** for almost everything. Anthropic's overview adds that the boundary can be moved with the system prompt, with a sentence such as "Use the tools to investigate before responding."
- **Some tool, or this tool**, when a reply in plain text would be a bug, such as a step that must end in an action. Anthropic's newest Fable, Mythos, Opus and Sonnet models refuse this, as the Right now box says. A forced reply also changes shape: "Claude writes no explanation first, even if you ask for one."
- **`none`** for a turn where the model should only talk, without removing the tools from the request.
- **One at a time** when your tools have ordering requirements.

Changing the tool choice or the tool list between requests has a cost in prompt caching, which a later lesson covers. Anthropic: "changing `tool_choice` … between requests invalidates the cached messages." OpenAI offers `allowed_tools` so that you can narrow the choice and "not modify the list of tools you pass in".

### What the definitions cost

Definitions are sent with every request, so they are part of the price of every request, including the ones where no tool is used.

<py-cell id="d5-cost" title="The price of two definitions" uses="tool_calls">
<script type="text/x-python" data-part="starter">
ours = estimate_tokens(TOOLS)               # JSON text, 4 characters to a token. An estimate, not a tokenizer
print("our two tools:      about", ours, "tokens")
print("poor description:   about", estimate_tokens(POOR_TOOL))
print("good description:   about", estimate_tokens(GOOD_TOOL))

hidden = 286                                # Anthropic's documented tool-use system prompt, Claude Haiku 5.5
per_request = ours + hidden
print("per request:        about", per_request, "tokens before the user has said anything")
print(f"a million requests: ${per_request * 0.10:.2f} at $0.10 per million input tokens")
</script>
</py-cell>

About 188 tokens for two small tools by our estimate, and 474 with the documented 286. A million requests pay $47.40 for them at $0.10 per million (our arithmetic). The good description costs about three times the poor one, 155 against 47, and it is the one Anthropic tells you to write. Each example you add to a definition costs more: Anthropic gives "about 100" tokens for a flat one and "about 200" for a nested one.

Two tools are cheap. The cost that matters arrives with fifty tools from five teams. Then the definitions can be the largest part of a short request, and the model has more to choose between. An earlier lesson has two company stories about cutting a tool list. Both vendors now offer a tool search feature that loads definitions only when needed. This lesson does not cover it.

### A result is prompt text too

Three things follow from the fact that the model reads your result as text.

- **Size.** A result is input tokens on this request and on every later one. Anthropic's post on writing tools says: "For Claude Code, we restrict tool responses to 25,000 tokens by default." Cut, page or summarise a large result inside the tool, and say in the result that it was cut.
- **Errors steer.** Step 3's error said what to try, and the stand-in tried it. The same post says to make error responses "clearly communicate specific and actionable improvements, rather than opaque error codes or tracebacks". An error that says "try again" gets a model that tries again, so the loop needs a limit.
- **Trust.** A result that holds a web page or an email holds text written by a stranger, and the model may follow it. A dispatcher cannot fix that. It can limit what the next request is allowed to do, which is the gate above. The lesson on prompt attacks goes further.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Anthropic's API answers 400 and names ids without results | A request got no result: your code raised, skipped a refused request, or put another message in between | Run `broken_rules` on every reply before you send. Make `run_call` unable to raise |
| The model's answer mixes up two results | Results matched by position after running at the same time | Give each result its id where it is made. Add a test that reverses the finishing order |
| `TypeError` inside your tool on OpenAI only | `arguments` used as a dictionary while it is still a string | Parse once, at the edge |
| A result goes back under an id starting with `fc_` | The item's `id` was used where `call_id` belongs | Assert on the prefix in the parser's test |
| The model stops asking for several tools at once | Each result sent as its own user message on Anthropic | One user message, results first, text after |
| A customer gets two emails | The same reply was handled twice, or the model asked twice | An idempotency key stored with the effect, and a log line for every answer served from memory |
| The model keeps calling a failing tool | The error text invites a retry and the loop has no limit | A limit on rounds, and errors that say what to do instead |
| The wrong tool is chosen | Two descriptions overlap, or one is a single vague sentence | A fixed set of questions with the expected tool, run after every change to a description |
| A forced tool call fails after a model upgrade | The new model refuses `any` and `tool` | Leave `auto`, ask in the message, and check the reply for a request |
| Costs rise while traffic is flat | Definitions or results grew | Log the token count of the definitions and of each result |

### In production

- **Log every request and its result**: the id, the name, the arguments, the outcome, the time taken, and whether it was run, refused or served from memory. This is the audit trail when someone asks what "the AI" did.
- **A timeout per tool.** OpenAI's guide: "Set a timeout for each call that fits within the remaining time." A tool that hangs makes the whole reply hang. A timeout is a failure, and a failure is a result.
- **A limit on tool calls per task**, counted before each run. OpenAI: "Count each call before you run it."
- **Run the calls only from a finished reply.** Check the stop reason first. With streaming, a request can arrive in pieces and be cut off. Anthropic's page on strict tool use: "Run the tool calls in a response only if the stream ends with `message_stop` and the stop reason is `tool_use`." The streaming lesson builds this.
- **Test the dispatcher without a model.** Everything in Code along ran against fixed examples. Keep them as unit tests, and add one per bug.
- **Treat a description change as a prompt change.** Version it, review it and run the selection set, as the lesson on prompt versioning does for prompts.

### Harder exercises

1. Write `run_in_order(calls)` for requests that depend on each other. It runs them one by one and stops at the first error. Every later request gets the result `Not executed: an earlier call failed.` with `is_error` true. Test it with three requests where the second fails, and run `broken_rules` on the result.
2. Add a timeout to the cell with `asyncio`: wrap each request in `asyncio.wait_for` and turn `asyncio.TimeoutError` into an error result. Give the slow lookup a longer delay than the timeout. How many results come back?
3. `problems` does not look inside nested objects or arrays. Extend it to check an argument whose type is `object` against its own `properties`, by calling itself. Keep recursion shallow: stop at a depth of 5 and report "too deeply nested".
4. Write the stronger idempotency key from the table: a function `key_for(user_turn_id, call)` for `send_email` that gives the same key when the model asks again with the same address and body in the same user turn, and a different one for a new turn. What should happen to the body `Hi bob` against `Hi Bob`? Decide and say why.
5. Without a key: change `send_email`'s error so it includes `try "bob@email.com"`, and ask the stand-in to send the email again. Then ask yourself whether a tool should ever suggest an address. What could an attacker do with an error message that suggests values?
6. Rewrite both of this lesson's descriptions until `lint_tool` is silent. With a key, run the live loop with the old and the new `TOOLS` on five questions of your own, two of which need no tool. Write down the expected tool for each question before you run anything.

### Interview questions

**A model "called" your refund function with the wrong amount. Walk me through where that should have been stopped.**
The model wrote a request, and code ran it. Three layers sit between them. Shape: was the amount a number, within the schema? Meaning: does the tool check the amount against the order? Permission: does a refund need a person's approval, or a limit per conversation? Then ask where the amount came from. If the code already knew it, the model should never have been asked to write it.

**Why does every tool request need a result, even a failed one?**
Both vendors' docs ask for it, and Anthropic documents the error you get otherwise: the next request is rejected. And the model can use the failure. An error that says what was wrong and what to try lets it ask again or tell the user.

**How do you match results to requests when you run tools concurrently?**
By the id the request arrived with: `tool_use_id` on Anthropic, `call_id` on OpenAI. Each result takes its id when it is created. Matching by position passes every documented rule and puts results on the wrong requests.

**Your agent sent a customer the same email twice. What are the possible causes and the fix?**
The same reply was handled twice after a timeout or a restart, or the model asked again in a new reply because it never saw the result. The fix is an idempotency key stored in the same transaction as the send. The request's id covers the first cause only. A key built from the user's turn and the action covers both.

**What does strict mode give you, and what does it leave to you?**
Arguments that fit the schema: types, required fields, allowed values. It does not make a value true or wise, it does not authorise the request, and Anthropic documents rare cases where it fails. So the tool still checks meaning, and code still decides permission.

**When would you force a tool call, and what can go wrong?**
When a plain-text reply would be a bug. A forced reply carries no explanation, some current models refuse the setting, and changing the setting between requests can cost cache hits. The alternative is `auto`, an instruction in the message, and a check in code that a request arrived.

**You have 60 tools. What do you measure before deciding to cut them?**
The token count of the definitions per request, and tool selection on a fixed set of questions with the expected tool written down, including questions that need none. Then cut or merge, and run the set again.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="parse, validate, decide, run, report">

Name the five things a dispatcher does with a model's tool request, in order.

<div slot="answer">

Parse it into one shape. Validate the arguments against the schema. Decide whether it may run. Run the function. Report back with one result per request, carrying that request's id. A failure at any step is also a result.

</div>
</recall-q>
<recall-q id="r2">

A reply holds three requests. One tool fails, and your code refuses another. How many results do you send, and what ties each to its request on Anthropic's API and on OpenAI's?

<div slot="answer">

Three. The failed and the refused request each get a result that says what happened, marked as an error. On Anthropic the result's `tool_use_id` holds the request's `id`. On OpenAI the result's `call_id` holds the request's `call_id`, not the item's `id` that starts with `fc_`.

</div>
</recall-q>
<recall-q id="r3">

The same reply is handled twice after a timeout. Which requests are harmed, what fixes it, and where does a fix based on the request's id stop working?

<div slot="answer">

Only requests for tools that change something, such as `send_email`: reading twice is harmless. The fix is an idempotency key: remember which requests are done and answer a repeat from memory. Keyed on the request's id, it stops working when the model asks again in a new reply, because that request has a new id.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-handle-tool-calls,anthropic-parallel-tool-use,anthropic-define-tools,anthropic-strict-tool-use,openai-function-calling-guide,anthropic-writing-tools-for-agents,anthropic-multi-agent-research-system,block-mcp-playbook"></res-list>
