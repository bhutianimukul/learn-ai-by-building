---
id: 12-production/traces
title: Traces
build: A tracer in plain Python. It records one request as a tree of timed steps under OpenTelemetry's own field names, finds where the time went, and exports nothing that is personal or secret.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["tool-calling-basics"]
widget: traces
sources:
  - OpenTelemetry, GenAI semantic conventions (repository, docs) | https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/README.md | opened 2026-12-26
  - OpenTelemetry, GenAI semantic conventions, release v0.1.0 | https://github.com/open-telemetry/semantic-conventions-genai/releases/tag/v0.1.0 | 2026-11-21
  - OpenTelemetry, Traces (concepts) | https://opentelemetry.io/docs/concepts/signals/traces/ | opened 2026-12-26
  - OpenTelemetry, Sampling | https://opentelemetry.io/docs/concepts/sampling/ | opened 2026-12-26
  - OpenTelemetry, Handling sensitive data | https://opentelemetry.io/docs/security/handling-sensitive-data/ | opened 2026-12-26
  - OpenTelemetry, Versioning and stability | https://opentelemetry.io/docs/specs/otel/versioning-and-stability/ | opened 2026-12-26
  - OpenTelemetry, Recording errors | https://github.com/open-telemetry/semantic-conventions/blob/main/docs/general/recording-errors.md | opened 2026-12-26
  - OpenTelemetry, Python instrumentation | https://opentelemetry.io/docs/languages/python/instrumentation/ | opened 2026-12-26
  - W3C, Trace Context | https://www.w3.org/TR/trace-context/ | opened 2026-12-26
---

[Measuring latency](#/l/12-production/measuring-latency) told you that some requests are slow. It could not tell you why. One question to an AI service may search documents, call a model, run a tool and call the model again, and a log line shows only the total. In this lesson you build a tracer: a few lines of code that record one request as a tree of timed steps. You use the field names of OpenTelemetry, the open standard for this. Then you find out what such a record must never contain.

### What runs on this page

- **The service is a simulation.** It answers one question about an order. No model runs. We invented every duration, token count and text, and the clock is simulated too, so you see the same numbers we did. Never quote them as the speed of anything.
- **The tracer is real code.** It would time a real service with a real clock.
- **The field names are OpenTelemetry's**, read at the source on 26 December 2026. Names that start with `app.` are ours.
- **The email address and the API key are made up.**

## Predict

One request took 3,487 ms. Inside it, four steps ran one after another:

| Step | Time |
|---|---|
| Search the handbook | 90 ms |
| First model call, which asks for a tool | 845 ms |
| The tool: look up the order | 180 ms |
| Second model call, which writes the answer | 2,350 ms |

The rest is your own code. A colleague wants to rewrite the service in a faster language.

<predict-q id="p-own-code" kind="number" answer="22" tolerance="0">

If your own code took no time at all, how many milliseconds would the user save?

<div slot="reveal">

**22.** The four steps add up to 3,465 ms, and 3,487 − 3,465 = 22. The rewrite would make this request 0.6% faster.

A log line that says `POST /ask 200 3487 ms` cannot tell you that. The table can. This lesson builds the table, for every request, without anybody writing it by hand.

</div>
</predict-q>

## Play

Below is the same request as a tree of bars. Each bar is one step: it starts where the step started and is as long as the step took. Three things to try:

1. Select the longest bar and read its fields. Which one says why it took so long?
2. Choose **The model API refuses once**. One bar grows by about two seconds. Does anything say "error"?
3. Choose **The search finds nothing**. The status is still 200. Which field gives the problem away?

Then switch on **Record the texts** and look at the fields once more.

<trace-lab id="lab"></trace-lab>

The player shows how the tree is made. The steps do not arrive as a tree. They arrive one by one, in an order you may not expect.

<flow-player flow="trace-assembly" input-from="#lab" title="From loose records to a tree"></flow-player>

## The idea

A [[span]] is the record of one step: a name, a start, an end, and some facts about it. A [[trace]] is all the spans of one request. OpenTelemetry's own words for a span: "a unit of work or operation. Spans are the building blocks of Traces."

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 236" role="img" aria-label="Three fields make the tree: trace_id is the same for the whole request, span_id is this step, parent_id is the step that started it. The root has no parent.">
  <text x="12" y="30" font-size="20">trace_id</text>
  <text x="120" y="30" font-size="16" class="soft">same for all</text>
  <text x="12" y="66" font-size="20">span_id</text>
  <text x="120" y="66" font-size="16" class="soft">this step</text>
  <text x="12" y="102" font-size="20">parent_id</text>
  <text x="120" y="102" font-size="16" class="soft">who started it</text>
  <path class="ink hl" d="M10 110 Q60 116 104 109"/>
  <path class="ink" d="M40 140 L240 140 M70 164 L110 164 M116 188 L222 188"/>
  <text x="12" y="222" font-size="16" class="soft">no parent = the root</text>
</svg>
</figure>

Three ids turn a pile of records into a tree:

- **`trace_id`** is the same on every span of one request.
- **`span_id`** is this step's own id.
- **`parent_id`** is the `span_id` of the step that started this one. The first span has none. It is the [[root span|root-span]].

You know this from a stack trace, where each frame has a caller. The comparison holds for the shape. It stops at time: a stack trace is one frozen moment, and a trace has a start and an end for every frame. A trace can also cross to another machine.

Facts about a step go into its [[attributes|span-attribute]], which are plain keys and values. Two teams could call the same fact `tokens_in` and `promptTokens`, and then no tool could add them up. So OpenTelemetry publishes agreed names, called [[semantic conventions|semantic-conventions]]. For a model call:

| Question | Attribute |
|---|---|
| What kind of step is it? | `gen_ai.operation.name`: `chat`, `retrieval` or `execute_tool` here |
| Which model did we ask for? | `gen_ai.request.model` |
| Which one answered? | `gen_ai.response.model` |
| How much went in and out? | `gen_ai.usage.input_tokens`, `gen_ai.usage.output_tokens` |
| Why did it stop? | `gen_ai.response.finish_reasons`, a list |
| What failed? | `error.type` |

One idea is left: whose time is it? The root lasted 3,487 ms, but its children used nearly all of that. The time in which a span ran and none of its children did is its [[self time|self-time]].

<predict-q id="p-self" kind="number" answer="70">

A span runs from 0 to 500 ms. It has two children: one from 20 to 200 ms, one from 250 to 500 ms. What is its self time, in ms?

<div slot="reveal">

**70.** The children cover 180 + 250 = 430 ms. 500 − 430 = 70: the 20 ms before the first child and the 50 ms between the two. Those 70 ms are the only part that you can fix inside this span.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 440 128" role="img" aria-label="Crossed out: the longest span is the problem. Instead: the longest self time is where to look.">
  <text x="12" y="34" font-size="21">the longest span is the problem</text>
  <path class="ink no" d="M8 29 L314 22"/>
  <text x="326" y="34" font-size="16" class="soft">that is the root</text>
  <text x="12" y="82" font-size="21">look at the longest SELF time</text>
  <path class="ink hl" d="M10 91 Q150 98 292 90"/>
  <text x="12" y="116" font-size="16" class="soft">self times of one request add up to its total, if nothing overlaps</text>
</svg>
</figure>

## Code along

Four steps. Each cell has gaps marked `____`. Replace them and press **Run**.

Already loaded: `clock`, with `now()` and `sleep(ms)`. `new_id(n)` makes a random id of `n` bytes. `open_spans` is the list of steps that are running, innermost last. `finished` is the list of steps that have ended. `reset()` empties both.

### Step 1: a span is a timed block with a parent

Python's `with` runs code before and after a block, even when the block fails. That is all a tracer needs. Fill in where the new span takes its trace from, who its parent is, and when it ended.

<py-cell id="s1-span" title="Step 1 · the tracer" uses="spans">
<script type="text/x-python" data-part="starter">
from contextlib import contextmanager

@contextmanager
def span(name, kind="INTERNAL"):
    parent = open_spans[-1] if open_spans else None        # the step that is running now
    record = {
        "name": name,
        "kind": kind,
        "trace_id": ____ if parent else new_id(16),        # same trace as the parent, or a new one
        "span_id": new_id(8),
        "parent_id": ____ if parent else None,
        "start_ms": clock.now(),
        "status": "UNSET",                                 # OpenTelemetry's word for: no error
        "attributes": {},
    }
    open_spans.append(record)
    try:
        yield record                                       # the block runs here
    except Exception as error:
        record["status"] = "ERROR"
        record["attributes"]["error.type"] = type(error).__name__
        raise                                              # a tracer records. It never hides an error
    finally:
        record["end_ms"] = ____
        open_spans.pop()
        finished.append(record)

reset()
with span("POST /ask", kind="SERVER"):
    clock.sleep(5)
    with span("retrieval"):
        clock.sleep(90)
    clock.sleep(10)

for s in finished:
    print(f"{s['name']:10} {s['start_ms']:3} to {s['end_ms']:3} ms   trace {s['trace_id'][:6]}   span {s['span_id'][:6]}   parent {str(s['parent_id'])[:6]}")
</script>
<script type="text/x-python" data-part="solution">
from contextlib import contextmanager

@contextmanager
def span(name, kind="INTERNAL"):
    parent = open_spans[-1] if open_spans else None        # the step that is running now
    record = {
        "name": name,
        "kind": kind,
        "trace_id": parent["trace_id"] if parent else new_id(16),    # same trace as the parent, or a new one
        "span_id": new_id(8),
        "parent_id": parent["span_id"] if parent else None,
        "start_ms": clock.now(),
        "status": "UNSET",                                 # OpenTelemetry's word for: no error
        "attributes": {},
    }
    open_spans.append(record)
    try:
        yield record                                       # the block runs here
    except Exception as error:
        record["status"] = "ERROR"
        record["attributes"]["error.type"] = type(error).__name__
        raise                                              # a tracer records. It never hides an error
    finally:
        record["end_ms"] = clock.now()
        open_spans.pop()
        finished.append(record)

reset()
with span("POST /ask", kind="SERVER"):
    clock.sleep(5)
    with span("retrieval"):
        clock.sleep(90)
    clock.sleep(10)

for s in finished:
    print(f"{s['name']:10} {s['start_ms']:3} to {s['end_ms']:3} ms   trace {s['trace_id'][:6]}   span {s['span_id'][:6]}   parent {str(s['parent_id'])[:6]}")
</script>
<script type="text/x-python" data-part="check">
reset()
with span("a"):
    clock.sleep(5)
    with span("b"):
        with span("c"):
            clock.sleep(7)
    with span("d"):
        clock.sleep(1)
_by = {s["name"]: s for s in finished}
assert len({s["trace_id"] for s in finished}) == 1, "Four spans of one request have different trace ids. A child takes the trace of its parent: parent['trace_id']."
assert _by["a"]["parent_id"] is None, "The first span has no parent. Keep `if parent else None`."
assert _by["b"]["parent_id"] != _by["a"]["trace_id"], "You used the parent's trace_id as parent_id. The parent is a span, so it is named by its span id: parent['span_id']."
assert _by["b"]["parent_id"] == _by["a"]["span_id"], f"b was started inside a, so its parent_id is a's span_id. Yours is {_by['b']['parent_id']!r}. Use parent['span_id']."
assert _by["c"]["parent_id"] == _by["b"]["span_id"], "c was started inside b, so its parent is b, not a. The parent is the innermost open span, open_spans[-1]."
assert _by["d"]["parent_id"] == _by["a"]["span_id"], "d started after b had ended, so its parent is a. Keep open_spans.pop() in the finally block."
assert not callable(_by["c"]["end_ms"]), "end_ms holds a function, not a time. Call it: clock.now()."
assert _by["c"]["end_ms"] == 12 and _by["a"]["end_ms"] == 13, f"c should end at 12 ms and a at 13. Yours end at {_by['c']['end_ms']} and {_by['a']['end_ms']}. The end is the time on the clock when the block is over: clock.now()."
reset()
try:
    with span("fails"):
        clock.sleep(3)
        raise TimeoutError("no answer")
except TimeoutError:
    pass
assert finished and finished[0]["status"] == "ERROR" and finished[0]["end_ms"] == 3, "A step that fails still needs an end and a record. Keep the except and finally blocks as they were given."
reset()
</script>
<div data-hint>The parent is itself a record with the same keys. Its trace is <code>parent["trace_id"]</code> and its own id is <code>parent["span_id"]</code>.</div>
<div data-hint>The end is read from the clock at the moment the block is over: <code>clock.now()</code>.</div>
</py-cell>

The search was printed first, although it started second. A span is recorded when it ends, and the root ends last. So if a process dies in the middle of a request, you may have the children and no root.

### Step 2: describe a model call in the agreed words

`call_model` stands in for a model API. It waits on the simulated clock and returns a dictionary with counts. Fill in the span's name and the facts from the reply. The convention for the name is the operation, a space, and the model that was asked for: `chat example-small`.

<py-cell id="s2-chat" title="Step 2 · a traced model call" uses="spans" needs="s1-span">
<script type="text/x-python" data-part="starter">
def chat(request):
    model = "example-small"                                       # an invented model name
    with span(____, kind="CLIENT") as s:                          # CLIENT: a call that leaves this process
        s["attributes"]["gen_ai.operation.name"] = "chat"
        s["attributes"]["gen_ai.provider.name"] = "example"
        s["attributes"]["gen_ai.request.model"] = model
        reply = call_model(request)
        s["attributes"]["gen_ai.response.model"] = ____           # which version really answered
        s["attributes"]["gen_ai.usage.input_tokens"] = ____
        s["attributes"]["gen_ai.usage.output_tokens"] = reply["output_tokens"]
        s["attributes"]["gen_ai.response.finish_reasons"] = [reply["finish_reason"]]
        return reply

reset()
print("the reply:", chat({"input_tokens": 1900, "output_tokens": 40, "finish": "tool_call"}))
print()
for key, value in finished[0].items():
    print(f"{key:12} {value}")
</script>
<script type="text/x-python" data-part="solution">
def chat(request):
    model = "example-small"                                       # an invented model name
    with span(f"chat {model}", kind="CLIENT") as s:               # CLIENT: a call that leaves this process
        s["attributes"]["gen_ai.operation.name"] = "chat"
        s["attributes"]["gen_ai.provider.name"] = "example"
        s["attributes"]["gen_ai.request.model"] = model
        reply = call_model(request)
        s["attributes"]["gen_ai.response.model"] = reply["model"]           # which version really answered
        s["attributes"]["gen_ai.usage.input_tokens"] = reply["input_tokens"]
        s["attributes"]["gen_ai.usage.output_tokens"] = reply["output_tokens"]
        s["attributes"]["gen_ai.response.finish_reasons"] = [reply["finish_reason"]]
        return reply

reset()
print("the reply:", chat({"input_tokens": 1900, "output_tokens": 40, "finish": "tool_call"}))
print()
for key, value in finished[0].items():
    print(f"{key:12} {value}")
</script>
<script type="text/x-python" data-part="check">
reset()
chat({"input_tokens": 700, "output_tokens": 8, "finish": "stop"})
assert len(finished) == 1, f"One model call should leave one span. Yours left {len(finished)}."
_s, _a = finished[0], finished[0]["attributes"]
assert "example-small-2026" not in _s["name"], "The name uses the model you asked for, not the version that answered. The name is chosen before the reply exists."
assert _s["name"] == "chat example-small", f"The span's name should be the operation, a space and the requested model: 'chat example-small'. Yours is {_s['name']!r}."
assert _a["gen_ai.response.model"] != "example-small", "gen_ai.response.model holds the model that was asked for. The reply says which version answered: reply['model']."
assert _a["gen_ai.response.model"] == "example-small-2026-10-01", f"The version that answered is reply['model']. Yours is {_a['gen_ai.response.model']!r}."
assert _a["gen_ai.usage.input_tokens"] == 700, f"This call read 700 tokens. Yours says {_a['gen_ai.usage.input_tokens']!r}. Take the count from the reply: reply['input_tokens']."
assert _s["end_ms"] - _s["start_ms"] == 385, "The model call must happen inside the with block, or the span does not time it."
reset()
</script>
<div data-hint>The name can be built with an f-string: <code>f"chat {model}"</code>.</div>
<div data-hint>The reply was printed on the first line of output, so you can see its keys: <code>reply["model"]</code> and <code>reply["input_tokens"]</code>.</div>
</py-cell>

Asked for `example-small`, answered by `example-small-2026-10-01`. When a name points to a new version one night, only the second field shows it. Record both.

### Step 3: find where the time went

`handle_request` is the whole service with your kind of spans in it. The settings in the first line change what happens. Compute the self time of one span: its own length, minus the lengths of its children. No children overlap here.

<py-cell id="s3-self" title="Step 3 · self time" uses="spans">
<script type="text/x-python" data-part="starter">
def self_ms(s, spans):
    total = s["end_ms"] - s["start_ms"]
    children = [c for c in spans if ____]                      # the spans that s started
    return total - sum(____ for c in children)

spans, answer = handle_request(tool_ms=1400)                   # also try: refused=True, or found=False
show(spans)
print()
for s in sorted(spans, key=lambda s: -self_ms(s, spans)):
    print(f"{self_ms(s, spans):5} ms   {s['name']}")
print("sum of all self times:", sum(self_ms(s, spans) for s in spans))
print("the user reads:", answer)
</script>
<script type="text/x-python" data-part="solution">
def self_ms(s, spans):
    total = s["end_ms"] - s["start_ms"]
    children = [c for c in spans if c["parent_id"] == s["span_id"]]      # the spans that s started
    return total - sum(c["end_ms"] - c["start_ms"] for c in children)

spans, answer = handle_request(tool_ms=1400)                   # also try: refused=True, or found=False
show(spans)
print()
for s in sorted(spans, key=lambda s: -self_ms(s, spans)):
    print(f"{self_ms(s, spans):5} ms   {s['name']}")
print("sum of all self times:", sum(self_ms(s, spans) for s in spans))
print("the user reads:", answer)
</script>
<script type="text/x-python" data-part="check">
_spans, _ = handle_request()
_root = [s for s in _spans if s["parent_id"] is None][0]
_got = self_ms(_root, _spans)
assert _got != 3487, "The root's self time came out as its whole length, so no children were found. A child of s is a span whose parent_id equals s['span_id']."
assert _got != 0, "The root's self time came out as 0. Did you count the root as its own child? Compare c['parent_id'] with s['span_id'], not the trace ids."
assert _got == 22, f"With the default settings the root's own work is 22 ms, as in Predict. Yours is {_got}. Subtract each child's length: c['end_ms'] - c['start_ms']."
assert self_ms(_spans[0], _spans) == 90, f"The search has no children, so its self time is its whole length, 90 ms. Yours is {self_ms(_spans[0], _spans)}."
_nested = [{"span_id": "r", "parent_id": None, "start_ms": 0, "end_ms": 500}, {"span_id": "x", "parent_id": "r", "start_ms": 20, "end_ms": 200}, {"span_id": "y", "parent_id": "x", "start_ms": 30, "end_ms": 100}, {"span_id": "z", "parent_id": "r", "start_ms": 250, "end_ms": 500}]
assert self_ms(_nested[0], _nested) == 70, f"In a tree with a grandchild, only direct children count: the grandchild's time is already inside its parent. Expected 70, got {self_ms(_nested[0], _nested)}."
</script>
<div data-hint>A child names its parent. So the test is <code>c["parent_id"] == s["span_id"]</code>.</div>
<div data-hint>The length of a child is <code>c["end_ms"] - c["start_ms"]</code>, the same sum as in the first line of the function.</div>
</py-cell>

The tool is now the second largest line. Change the first line to `refused=True`: the first model call grows from 845 to 2,905 ms and is not an error. OpenTelemetry's rule is that this span covers "the logical operation as observed by the caller, including automatic retries". The two seconds were spent waiting to try again. Without the field `app.retries`, which is ours, you would blame the model.

Now try `found=False`. The answer is wrong, the request returns 200, and no span is an error. **A trace shows what happened, not whether the answer is right.** It does show the cause, if you thought of recording it: `app.documents.returned` is 0.

### Step 4: export only what is on a list

`careless_request()` returns the spans of a service in which somebody recorded everything: the texts, the user's address, the request's headers. `leaks(spans)` lists every field where the made-up address or key can still be read. Write the exporter that lets through only names on a list.

<py-cell id="s4-export" title="Step 4 · an allow-list" uses="spans">
<script type="text/x-python" data-part="starter">
SAFE = {
    "gen_ai.operation.name", "gen_ai.provider.name", "gen_ai.request.model", "gen_ai.response.model",
    "gen_ai.usage.input_tokens", "gen_ai.usage.output_tokens", "gen_ai.response.finish_reasons",
    "gen_ai.tool.name", "gen_ai.tool.call.id", "gen_ai.retrieval.top_k", "error.type",
    "http.request.method", "http.route", "http.response.status_code", "app.retries", "app.documents.returned",
}

def export(spans):
    out = []
    for s in spans:
        kept = {key: value for key, value in s["attributes"].items() if ____}
        out.append({**s, "attributes": ____})                  # a copy. The original stays as it was
    return out

raw = careless_request()
print("before:")
for place in leaks(raw):
    print("  ", place)
print("after: ", leaks(export(raw)))
print()
print(export(raw)[-1]["attributes"])
</script>
<script type="text/x-python" data-part="solution">
SAFE = {
    "gen_ai.operation.name", "gen_ai.provider.name", "gen_ai.request.model", "gen_ai.response.model",
    "gen_ai.usage.input_tokens", "gen_ai.usage.output_tokens", "gen_ai.response.finish_reasons",
    "gen_ai.tool.name", "gen_ai.tool.call.id", "gen_ai.retrieval.top_k", "error.type",
    "http.request.method", "http.route", "http.response.status_code", "app.retries", "app.documents.returned",
}

def export(spans):
    out = []
    for s in spans:
        kept = {key: value for key, value in s["attributes"].items() if key in SAFE}
        out.append({**s, "attributes": kept})                  # a copy. The original stays as it was
    return out

raw = careless_request()
print("before:")
for place in leaks(raw):
    print("  ", place)
print("after: ", leaks(export(raw)))
print()
print(export(raw)[-1]["attributes"])
</script>
<script type="text/x-python" data-part="check">
_raw = careless_request()
_out = export(_raw)
assert len(_out) == 5, f"Every span is exported, only with fewer attributes. Five went in and {len(_out)} came out."
assert leaks(_out) == [], f"These fields still hold the address or the key: {leaks(_out)}. Keep a key only when it is in SAFE, and export the filtered dictionary `kept`."
_a = _out[1]["attributes"]
assert _a.get("gen_ai.usage.input_tokens") == 1900, "The token count is gone from the first model call. It is on the list, so it should pass: key in SAFE."
_new = [{"name": "x", "attributes": {"app.debug.prompt": "hello", "gen_ai.tool.name": "get_order"}}]
assert export(_new)[0]["attributes"] == {"gen_ai.tool.name": "get_order"}, "This check added a field nobody has reviewed, app.debug.prompt, and it was exported. Test for names you allow (key in SAFE), not for names you know to be bad."
assert "user.email" in _raw[-1]["attributes"], "The original spans were changed. Build a new dictionary and leave s['attributes'] alone."
</script>
<div data-hint>The loop gives you each name as <code>key</code>. It may pass when <code>key in SAFE</code>.</div>
<div data-hint>The second gap is the dictionary you just built: <code>kept</code>.</div>
</py-cell>

Five fields leaked, and none does now. An allow-list fails in the safe direction: a field somebody adds next month stays out until somebody reviews it. A block-list has the opposite default.

<figure class="hand-note">
<svg viewBox="0 0 440 132" role="img" aria-label="Crossed out: remove the fields I know are secret. Instead: keep only the fields I have checked.">
  <text x="12" y="34" font-size="21">remove what I know is secret</text>
  <path class="ink no" d="M8 29 L288 22"/>
  <text x="302" y="34" font-size="16" class="soft">and the new field?</text>
  <text x="12" y="82" font-size="21">keep what I have checked</text>
  <path class="ink hl" d="M10 91 Q130 98 252 90"/>
  <text x="12" y="118" font-size="16" class="soft">a field nobody has reviewed stays at home</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: another service.** The order lookup moves to a service of its own. That is another process, so it cannot see your list of open spans. Both services have a tracer, and nothing else changes.

<predict-q id="b1-p" kind="number" answer="2">

One user sends one request. How many separate traces does your tracing tool show?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · two processes, without and with a header" uses="spans">
<script type="text/x-python" data-part="starter">
def one_request(send_header):
    reset()
    with span("POST /ask", kind="SERVER"):
        with span("execute_tool get_order") as tool:
            headers = {"traceparent": make_traceparent(tool)} if send_header else {}
            orders_service(headers)                    # runs in the other process
    return headers

for send_header in (False, True):
    headers = one_request(send_header)
    print("headers sent:", headers)
    print("traces:", len({s["trace_id"] for s in finished}))
    show(finished)
    print()
</script>
</py-cell>

<div slot="why">

**Two.** The second service found no open span, so it started a trace of its own. Your trace shows 180 ms in the tool and no reason for it. The reason, a query of 150 ms, is in another trace that nothing links to yours.

The fix is to send the two ids along, in an HTTP header. This is [[context propagation|context-propagation]], and the header has a standard: `traceparent`, from the W3C. It holds a version, the trace id, the caller's span id and flags. The receiver uses them as its trace and its parent, and the two halves become one tree.

You know this as a correlation id. A correlation id says that two log lines belong to the same request. This header also says which step called which. Go deeper builds both ends of it.

The trace breaks at every hop that drops the header: a queue, a background job, a proxy. If a trace ends suddenly, look there first.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the tool fails.** The exporter below is the one you just wrote, and its list has not changed. This time the order lookup times out, and the error is recorded as it should be.

<predict-q id="b2-p" kind="number" answer="1">

In how many fields can the address or the key still be read after the export?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the same exporter, on a failed request" uses="spans" needs="s4-export">
<script type="text/x-python" data-part="starter">
failed = careless_request(fail=True)
exported = export(failed)

print("leaks before:", len(leaks(failed)))
print("leaks after: ", leaks(exported))
for s in exported:
    if s["status"] == "ERROR":
        print("\nerror.type:         ", s["attributes"]["error.type"])
        print("status_description: ", s["status_description"])
</script>
</py-cell>

<div slot="why">

**One, and it holds both secrets.** The list covers attributes. An error also carries a text, the status description, and OpenTelemetry's rule is to put the exception's message there. This message contains the address of the failed call, and somebody had put an email and a key in that address.

The rule has a condition that is easy to miss: record a description when it "is not expected to contain sensitive details". Your code cannot know that about a message written by a library. So export the error's type, which comes from a small fixed set of words, and drop the message or replace it with your own.

The wider lesson: secrets leave through the side doors. Error messages, URLs, headers, file names. Test the exporter as this page does: put a made-up address and a made-up key into a request that fails, then search everything that comes out.

</div>
</break-it>

## In real models

What we expect to last:

- **One request is a tree of steps**, joined by three ids. The names of the fields may change. The shape has not.
- **A retried call hides inside one span** unless you record the retries.
- **A trace can be complete, green and about a wrong answer.** Quality needs its own signal.
- **What people type is personal until proved otherwise.** So is what the model writes back.

<right-now checked="2026-12-26">

**The GenAI conventions are usable and not finished.** <claim-tag kind="documented"></claim-tag> Read at the source on 26 December 2026.

- **They have moved.** The pages on opentelemetry.io now say only that. The conventions live in their own repository, `open-telemetry/semantic-conventions-genai`. Its first release on its own, v0.1.0, is dated 21 November 2026.
- **Their status is Development**, for every `gen_ai.*` name on this page. OpenTelemetry's rule for that status: "breaking changes and performance issues MAY occur" and "Long-term dependencies SHOULD NOT be taken". `error.type` and `http.route` belong to the general conventions and are Stable.
- **They do change.** `gen_ai.system` became `gen_ai.provider.name`. Release v0.1.0 renamed `gen_ai.usage.cache_creation.input_tokens` to `gen_ai.usage.cache_write.input_tokens`. The older span type for calls to a search service, `gen_ai.retrieval.client`, is deprecated.

| Step | Span name | Kind | Required attributes |
|---|---|---|---|
| Model call | `chat {gen_ai.request.model}` | `CLIENT` | `gen_ai.operation.name`, `gen_ai.provider.name` |
| Search for passages | `retrieval` | `INTERNAL` | `gen_ai.operation.name` |
| Tool | `execute_tool {gen_ai.tool.name}` | `INTERNAL` | `gen_ai.operation.name`, `gen_ai.tool.name` |

**Prompts and answers are off by default.** "Model instructions, user messages, and model outputs are considered sensitive and are often large in size." Instrumentation "SHOULD NOT capture them by default". The switch is `OTEL_INSTRUMENTATION_GENAI_CAPTURE_CONTENT`, with the values `NO_CONTENT` (the default), `SPAN_ONLY`, `EVENT_ONLY` and `SPAN_AND_EVENT`.

Sources: [GenAI conventions](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/README.md) · [release v0.1.0](https://github.com/open-telemetry/semantic-conventions-genai/releases/tag/v0.1.0) · [versioning and stability](https://opentelemetry.io/docs/specs/otel/versioning-and-stability/)

</right-now>

### What to record, and what never

| | Examples | What to do |
|---|---|---|
| **Always** | Model asked for and model that answered, token counts, finish reason, durations, status, `error.type`, retries, number of passages found | On every span. `gen_ai.prompt.name` and `gen_ai.prompt.version` too, when your prompts have versions |
| **Only on purpose** | Prompts, answers, search queries, tool arguments and results | Off by default. If you need them, store them apart, with their own access rights and an end date, and put a reference on the span |
| **Never** | API keys, passwords, session tokens, `Authorization` headers | No setting should make this possible. If a key was exported, treat it as leaked and replace it |

Personal data belongs to the second row at best. OpenTelemetry lists as sensitive personal information, credentials, session tokens, financial information, health data and user behaviour, and says it "can't determine what data is sensitive in your specific context". The conventions name the pattern for production too: store content externally and "record references on the spans", because "using external storage enables separate access controls". The attribute for the reference is, for example, `gen_ai.input.messages_ref`.

This has a price. [Error analysis](#/l/11-evals/error-analysis-read-the-outputs) needs the texts: with counts alone nobody can see that an answer was wrong. So the question is who may read the texts, for how long, and whether users were told. That is a decision for your team and its lawyers, not a default in a library.

**What to do with this as an engineer**

1. Open one span per step that leaves your process or can fail: search, each model call, each tool.
2. Use the agreed names, and set them in one small module. When a name changes, you change one file.
3. Send `traceparent` on every call between your own services, queues included.
4. Export from an allow-list, and test it with a made-up secret in a request that fails.
5. Record the number of passages found, the retries and the finish reason. Those three explain many bad answers that no error reports.

## Go deeper

### The same thing with the real library

This is Step 2 with OpenTelemetry's Python package. We read these calls in its docs and did not run them here.

```python
from opentelemetry import trace

tracer = trace.get_tracer("shop.assistant")

with tracer.start_as_current_span("chat example-small") as span:
    span.set_attribute("gen_ai.operation.name", "chat")
    span.set_attribute("gen_ai.request.model", "example-small")
    ...
```

`start_as_current_span` is your `span`: it reads the current span to find the parent, and closes the new one when the block ends. The package adds what a page cannot show. It hands finished spans to an exporter in batches, on another thread, and it speaks OTLP, OpenTelemetry's own protocol. Many tracing tools read OTLP, so you can change the tool without touching the code that records.

Ready-made instrumentation can also wrap a vendor's client and open these spans for you. Before you switch one on, read what it captures. The conventions say content is off by default. A given library, or an old version of it, may do something else.

### Both ends of the header

The W3C format is four fields joined by hyphens: version `00`, a trace id of 32 hexadecimal digits, a span id of 16, and two digits of flags. An id made only of zeros is not valid. The header and its companion `tracestate` exist to join traces and for nothing else: vendors "MUST NOT use `traceparent` and `tracestate` fields for any personally identifiable or otherwise sensitive information." <claim-tag kind="documented"></claim-tag>

<py-cell id="d1-header" title="Exercise · write and read traceparent" uses="spans">
<script type="text/x-python" data-part="starter">
def write_header(s):
    return ____                       # version 00, the trace, this span, flags 01

def read_header(header):
    """The remote parent, or None when the header is missing or broken."""
    parts = (header or "").split("-")
    if len(parts) != 4 or len(parts[1]) != 32 or len(parts[2]) != 16:
        return None
    if ____:                          # an id of only zeros is not valid
        return None
    return {"trace_id": parts[1], "span_id": parts[2]}

reset()
with span("execute_tool get_order") as tool:
    header = write_header(tool)
print(header)
print(read_header(header))
print(read_header(None), read_header("hello"), read_header("00-" + "0" * 32 + "-00f067aa0ba902b7-01"))
</script>
<script type="text/x-python" data-part="solution">
def write_header(s):
    return f"00-{s['trace_id']}-{s['span_id']}-01"      # version 00, the trace, this span, flags 01

def read_header(header):
    """The remote parent, or None when the header is missing or broken."""
    parts = (header or "").split("-")
    if len(parts) != 4 or len(parts[1]) != 32 or len(parts[2]) != 16:
        return None
    if set(parts[1]) == {"0"} or set(parts[2]) == {"0"}:      # an id of only zeros is not valid
        return None
    return {"trace_id": parts[1], "span_id": parts[2]}

reset()
with span("execute_tool get_order") as tool:
    header = write_header(tool)
print(header)
print(read_header(header))
print(read_header(None), read_header("hello"), read_header("00-" + "0" * 32 + "-00f067aa0ba902b7-01"))
</script>
<script type="text/x-python" data-part="check">
_s = {"trace_id": "0af7651916cd43dd8448eb211c80319c", "span_id": "b7ad6b7169203331", "parent_id": "1111111111111111"}
_h = write_header(_s)
assert isinstance(_h, str), "The header is a string: four parts joined by hyphens."
assert "1111111111111111" not in _h, "You sent this span's parent. The next service's parent is the span that makes the call: s['span_id']."
assert _h == "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01", f"Expected 00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01, the example from the W3C page. Yours is {_h}."
assert read_header(_h) == {"trace_id": _s["trace_id"], "span_id": _s["span_id"]}, "A good header must give back both ids. Is your test true for ids that merely contain a zero? It should be true only when every digit is 0."
assert read_header("00-" + "0" * 32 + "-b7ad6b7169203331-01") is None, "A trace id of only zeros is not valid, so the result should be None."
assert read_header("00-0af7651916cd43dd8448eb211c80319c-" + "0" * 16 + "-01") is None, "The same rule holds for the span id: parts[2] of only zeros is not valid either."
assert read_header(None) is None and read_header("x-y") is None, "Keep the first test: a missing or broken header gives None, and the service starts a new trace."
</script>
<div data-hint>An f-string with four parts: <code>f"00-{...}-{...}-01"</code>. The third part is the id of the span that makes the call.</div>
<div data-hint><code>set(text) == {"0"}</code> is true when a text holds no other character than 0. Test <code>parts[1]</code> and <code>parts[2]</code>, joined by <code>or</code>.</div>
</py-cell>

A header from outside your company is input from a stranger. A public endpoint can start a new trace and keep the caller's id as an attribute.

### When children overlap

Step 3 subtracted the length of every child. Now let the service search and look up the order at the same time. Two children of 300 ms run side by side inside a parent of 320 ms, and the subtraction gives 320 − 600 = −280. No span has negative time. Count the time that at least one child covers, and count it once.

<py-cell id="d2-overlap" title="Exercise · self time with overlapping children" uses="spans">
<script type="text/x-python" data-part="starter">
def self_ms(s, spans):
    children = sorted((c for c in spans if c["parent_id"] == s["span_id"]), key=lambda c: c["start_ms"])
    covered, reached = 0, s["start_ms"]              # everything before `reached` has been counted
    for c in children:
        begin = ____                                 # do not count again what is already covered
        if c["end_ms"] > begin:
            covered += c["end_ms"] - begin
            reached = ____
    return s["end_ms"] - s["start_ms"] - covered

def fake(span_id, parent_id, start, end):
    return {"span_id": span_id, "parent_id": parent_id, "start_ms": start, "end_ms": end}

together = [fake("root", None, 0, 320), fake("search", "root", 10, 310), fake("tool", "root", 12, 312)]
print("side by side:  ", self_ms(together[0], together))
inside = [fake("root", None, 0, 320), fake("long", "root", 10, 310), fake("short", "root", 50, 60)]
print("one in another:", self_ms(inside[0], inside))
</script>
<script type="text/x-python" data-part="solution">
def self_ms(s, spans):
    children = sorted((c for c in spans if c["parent_id"] == s["span_id"]), key=lambda c: c["start_ms"])
    covered, reached = 0, s["start_ms"]              # everything before `reached` has been counted
    for c in children:
        begin = max(c["start_ms"], reached)          # do not count again what is already covered
        if c["end_ms"] > begin:
            covered += c["end_ms"] - begin
            reached = c["end_ms"]
    return s["end_ms"] - s["start_ms"] - covered

def fake(span_id, parent_id, start, end):
    return {"span_id": span_id, "parent_id": parent_id, "start_ms": start, "end_ms": end}

together = [fake("root", None, 0, 320), fake("search", "root", 10, 310), fake("tool", "root", 12, 312)]
print("side by side:  ", self_ms(together[0], together))
inside = [fake("root", None, 0, 320), fake("long", "root", 10, 310), fake("short", "root", 50, 60)]
print("one in another:", self_ms(inside[0], inside))
</script>
<script type="text/x-python" data-part="check">
_f = lambda i, p, a, b: {"span_id": i, "parent_id": p, "start_ms": a, "end_ms": b}
_t = [_f("r", None, 0, 320), _f("a", "r", 10, 310), _f("b", "r", 12, 312)]
_got = self_ms(_t[0], _t)
assert _got >= 0, f"The self time is {_got}. Time was counted twice. A child may start counting only where the counted part ends: max(c['start_ms'], reached)."
assert _got == 18, f"The children cover 10 to 312, which is 302 of 320 ms, so 18 are left. Yours is {_got}."
_apart = [_f("r", None, 0, 500), _f("a", "r", 20, 200), _f("b", "r", 250, 500)]
assert self_ms(_apart[0], _apart) == 70, f"With a gap between the children the answer is 70, as in The idea. Yours is {self_ms(_apart[0], _apart)}. The gap is not covered: begin is the later of the child's start and `reached`."
_in = [_f("r", None, 0, 320), _f("a", "r", 10, 310), _f("b", "r", 50, 60), _f("c", "r", 100, 315)]
assert self_ms(_in[0], _in) == 15, f"With a short child inside a long one, 10 to 315 is covered and 15 ms are left. Yours is {self_ms(_in[0], _in)}. After a child is counted, `reached` moves to that child's end."
</script>
<div data-hint><code>begin</code> is the later of two times: when this child started, and how far you have counted.</div>
<div data-hint>After counting a child, everything up to its end is covered: <code>reached = c["end_ms"]</code>.</div>
</py-cell>

With overlap, self times no longer add up to the total. And speeding up one of two equal parallel steps saves nothing: the user waits for the slower one. The chain of steps that decides the end is called the critical path.

### One list of open spans is not enough

Your tracer keeps one list for the whole program. That is correct while one request runs at a time. Two requests at once share the list, and one becomes the parent of the other.

<py-cell id="d3-async" title="Two users at once" uses="spans">
<script type="text/x-python" data-part="starter">
import asyncio, contextvars

current = contextvars.ContextVar("current", default=None)     # each asyncio task sees its own value

async def ask(user, use_list):
    parent = (shared[-1] if shared else None) if use_list else current.get()
    shared.append(f"root of {user}")
    current.set(f"root of {user}")
    print(f"   root of {user}: parent = {parent}")
    await asyncio.sleep(0)                                     # waiting for a model. The other request runs
    child_of = shared[-1] if use_list else current.get()
    print(f"   model call of {user}: parent = {child_of}")

async def two_users(use_list):
    await asyncio.gather(ask("A", use_list), ask("B", use_list))

for use_list in (True, False):
    shared = []
    print("one shared list:" if use_list else "a context variable:")
    asyncio.run(two_users(use_list))
</script>
</py-cell>

With the shared list, the request of B is a child of A's, and A's model call belongs to B. With a context variable each task keeps its own value, and both trees are right. Python's `contextvars` exists for this. A tracer that mixes users is also a privacy bug: one customer's data sits in another customer's trace.

### Keep the traces that matter

At high volume you keep a sample. **Head sampling** decides at the start, usually from the trace id, so that every service makes the same choice. It is cheap, and it cannot know yet which request will fail. **Tail sampling** waits until the trace is complete and then decides.

<py-cell id="d4-sampling" title="2,000 requests, two ways to keep a few" uses="spans">
<script type="text/x-python" data-part="starter">
traces = []
for i in range(2000):
    tool_ms = 9000 if i % 100 == 37 else 180                 # 1 request in 100: the tool times out
    spans, _ = handle_request(tool_ms=tool_ms, refused=(i % 50 == 11), seed=i + 1)
    traces.append(spans)

def failed(spans):  return any(s["status"] == "ERROR" for s in spans)
def slow(spans):    return spans[-1]["end_ms"] > 5000          # the root ends last
def chosen(spans):  return int(spans[0]["trace_id"][-8:], 16) % 20 == 0      # 1 in 20, from the trace id

head = [t for t in traces if chosen(t)]
tail = [t for t in traces if failed(t) or slow(t) or chosen(t)]
print(f"{'':6}{'kept':>6}{'failed':>8}{'slow':>6}")
for name, kept in [("all", traces), ("head", head), ("tail", tail)]:
    print(f"{name:6}{len(kept):6}{sum(map(failed, kept)):8}{sum(map(slow, kept)):6}")
</script>
</py-cell>

In this run, head sampling keeps 113 of the 2,000 requests and 1 of the 20 that failed. Tail sampling keeps all 20, and all 60 slow ones, for a total of 169. It has to hold every span until the request is over, and OpenTelemetry's page says the parts that do this "must be stateful systems". The same page advises against sampling for small services: "tens of small traces per second or lower".

A sample skewed toward failures is good for reading and wrong for counting. Take error rates, token totals and latency percentiles from metrics that count every request, not from kept traces.

### Tokens counted twice

A span around a whole agent run may carry the sum of its model calls. Add up every span and you count those tokens twice. The conventions give an example: model calls that read 70, 50 and 80 tokens, inside two agent spans that report 150 and 50. The true total is 200, and "summing all spans double-counts them (400)". Filter by `gen_ai.operation.name` first. One more trap: `gen_ai.usage.input_tokens` should include cached tokens, while a vendor's own field may leave them out. Check which one your library copies before you compute a bill, as in [cost per successful task](#/l/12-production/cost-per-successful-task).

### Attach the verdict

The trace of the failed search was all green. When something later judges the answer, a person or a check in code, the verdict belongs on the same trace. The conventions have an event for it, `gen_ai.evaluation.result`, with `gen_ai.evaluation.name` and a label such as `pass` or `fail`, attached to the span that was judged. Then you can ask the question that matters: of the answers that failed, how many had `app.documents.returned` at 0? The lessons on quality monitoring and [alerts](#/l/12-production/alerts-worth-waking-for) use that signal. Reading the long trace of an agent, with dozens of steps, has a lesson of its own in module 10.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| A trace has no root | The process died, or the root was never closed | Look for an exception between start and end. Use `with`, not two separate calls |
| Children outside their parent | Two machines with different clocks, or a background task that outlived the request | Compare the hosts. Give background work its own trace and link it |
| One request, several traces | A hop dropped `traceparent` | Look at the last span before the break: a queue, a proxy, a thread pool |
| Steps of two users in one trace | A global "current span" with concurrent requests | Use the language's context mechanism, and test with two requests at once |
| Thousands of different span names | An id in the name: `GET /orders/1042` | Put the pattern in the name and the id in an attribute |
| A retried request shows as failed | The error of attempt one was set on the outer span | A handled error does not belong on the operation that succeeded |
| The tracing bill exceeds the model bill | Prompts and passages on every span | Content off, or stored apart. Sample |

### Interview questions

**A user says one answer took ten seconds. Walk me through finding out why.**
Find the trace by request id. Sort by self time, not by length. If it is a model call, look at input tokens, output tokens and retries before you blame the model. If it is the root, the gap is your own code or a step nobody traced.

**The dashboard is green and users say the answers are wrong. What can traces do?**
They show the inputs of the wrong answers: how many passages were found, which model version and prompt version answered, whether the reply was cut off, whether a tool failed and was handled. Group the bad answers by those fields. Traces do not say which answers are wrong. That needs a verdict from a person or a check.

**What would you never put in a span, and how do you enforce it?**
Keys, tokens, passwords, and by default the texts and personal data. Enforce it with an allow-list at the exporter, drop free-text error messages, and test with planted secrets in both a successful and a failing request.

**Head or tail sampling?**
Neither while volume is small. Head for a cheap, unbiased sample. Tail when rare failures are the reason you trace, accepting a stateful component. Counts come from metrics in both cases.

**The conventions are in Development. Do you use them?**
Yes, behind one module that maps your facts to their names, with the version written down. Inventing your own names costs the same work and no tool will understand them.

### Harder exercises

1. Change `export` so that it also handles `status_description`: keep it only when it is one of a fixed set of messages you wrote yourself. Run Experiment 2 again.
2. Add a field `app.first_text_ms` to the second model call, and draw it in `show` as a `|` inside the bar.
3. Write `diff(trace_a, trace_b)` that lines up two traces of the same route by span name and prints which self time changed most. Compare the default request with `refused=True`.
4. In the sampling cell, make failures 1 in 500 and find how many requests head sampling needs before it keeps one. Work it out first: 1 in 500 and 1 in 20 give 1 in 10,000 on average.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="trace_id, span_id, parent_id">

Which three fields turn a pile of span records into a tree, and what does each one say?

<div slot="answer">

`trace_id`: which request, the same on every span. `span_id`: this step. `parent_id`: the step that started it, empty on the root. In another process the first two travel in the `traceparent` header.

</div>
</recall-q>
<recall-q id="r2">

A model call lasted 2,905 ms instead of 845, and the span shows no error. What could have happened inside it, and which field would tell you?

<div slot="answer">

The first attempt was refused and the client waited before it tried again. One span covers the whole call, retries included, so record the number of retries on it. Longer input or output would also stretch the call: look at the token counts.

</div>
</recall-q>
<recall-q id="r3">

Your exporter lets through only attributes on a list. Name a place where a key can still leave, and say how to test for it.

<div slot="answer">

The error message in the span's status description, for example with a URL inside. Test with a made-up key in a request that fails, and search everything that was exported. Export the error's type and drop the message.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="otel-genai-semconv,otel-traces-concept,otel-sampling,otel-sensitive-data,w3c-trace-context"></res-list>
