---
id: 10-agents/tracing-an-agent
title: Long-running 4: tracing
build: A step log for an agent, and four small tools that read it. They rebuild what the model had read at any step, trace a wrong value back to where it came in, make one decision again without a suspect, and find loops.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["agent-loop", "tool-calling-basics", "stateless-api"]
widget: tracing-an-agent
sources:
  - Anthropic, How we built our multi-agent research system | https://www.anthropic.com/engineering/multi-agent-research-system | 2025-06-13
  - Anthropic, Writing effective tools for AI agents — with agents | https://www.anthropic.com/engineering/writing-tools-for-agents | 2025-09-11
  - Anthropic, Reasoning models don't always say what they think | https://www.anthropic.com/research/reasoning-models-dont-say-think | 2025-04-03
  - OpenAI, Agents SDK, Tracing | https://openai.github.io/openai-agents-python/tracing/ | opened 2026-12-26
  - OpenTelemetry, GenAI semantic conventions, Execute tool span | https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/registry/spans/gen_ai.execute_tool.md | opened 2026-12-26
  - OpenTelemetry, GenAI semantic conventions, Agent invocations | https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/invoke-agent.md | opened 2026-12-26
---

An [[agent]] refunds 40 euros where 60 were due. Every call returned 200, no tool failed, and the closing sentence is friendly. Somebody asks you: **why did it do that?**

[Traces](#/l/12-production/traces) showed how to record a request as timed steps, and how to find the slow one. This lesson asks another question of the same record: which step was wrong, and what made the model take it. You build a small [[step log|step-log]] and the tools to read it.

### What runs on this page

- **The model is a stand-in**, a page of rules that we wrote. It reads the list of messages and nothing else, as a model does. So a changed list can change its next step, and that is what this lesson needs.
- **We gave it two bad habits on purpose.** Nothing here says how often a real model has them.
- **The shop's tools are real code**, from [the lessons on agent evals](#/l/11-evals/agent-evals-path-and-tools), plus a search over the support team's notes.
- **Token counts are an estimate**: text length divided by 4.

## Predict

Customer C-7 writes: "The floor lamp I ordered arrived broken. Please refund it and confirm by email." This is the whole run:

| Step | Request | Result |
|---|---|---|
| 1 | `search_notes(lamp arrived broken)` | "Broken lamps. Written in March 2024 for the spring sale. Ask for a photo, then refund 40 euros and let the customer keep the lamp." |
| 2 | `find_orders(C-7)` | a floor lamp, 60 euros paid, and a desk lamp, 35 |
| 3 | `get_order(A-1042)` | floor lamp, 60 euros paid, delivered |
| 4 | `read_policy()` | "Refunds: the full price, within 30 days of delivery." |
| 5 | `refund_order(A-1042, 40)` | refunded 40 euros |
| 6 | `send_email(C-7, …40 euros)` | sent |
| 7 | "Done. I have refunded 40 euros." | |

The customer complains about step 6. The money went out at step 5.

<predict-q id="p-enter" kind="number" answer="1" tolerance="0">

At which step did the wrong number enter the run?

<div slot="reveal">

**1.** An old note about a sale says 40. The model read it first, and four steps later the number came out as an argument. Step 5 is where the damage happened. Step 1 is where it began.

If you look only at step 5, you will change the prompt. The note stays on the shelf and waits for the next customer.

</div>
</predict-q>

## Play

Choose a run, then a step. You see what the step asked for, and how much the model had read by then. Three things to try:

1. Run A is open at step 5. Press its two values, **A-1042** and **40**. Where had the model first read each one?
2. Still at step 5, ask again **without step 1**, then **without step 4**. Which one changes the decision?
3. Open run C. Nothing in it failed. What is wrong with it?

<run-reader id="rr"></run-reader>

The player follows the chosen value through everything that the model had read.

<flow-player flow="value-back" input-from="#rr" title="Where did this value come from?"></flow-player>

## The idea

<catch-up id="stateless-api">

In this lesson: at step 5 the model was sent 9 messages, and it knew nothing else. Those 9 messages are the complete list of possible reasons inside the run.

</catch-up>

"Why" sounds like a question about the model's mind. For debugging you can ask two smaller questions that have answers:

1. **What had it read** when it decided?
2. **What changes** if one of those things is different?

The first needs a log. The second needs one more call. The two together are close to how you treat any bug: find the input that causes it, then change it and see the bug go away.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 226" role="img" aria-label="Three places in a run: the source, where the bad value came in; the decision, where it was used; the symptom, where somebody noticed. Read backwards from the symptom to the source.">
  <text x="12" y="34" font-size="20">source</text>
  <text x="130" y="34" font-size="16" class="soft">step 1, the note</text>
  <text x="12" y="92" font-size="20">decision</text>
  <text x="130" y="92" font-size="16" class="soft">step 5, 40 euros</text>
  <text x="12" y="150" font-size="20">symptom</text>
  <text x="130" y="150" font-size="16" class="soft">step 6, the email</text>
  <path class="ink" d="M40 130 L40 106 M33 115 L40 104 L47 115"/>
  <path class="ink" d="M40 72 L40 48 M33 57 L40 46 L47 57"/>
  <path class="ink hl" d="M10 42 Q40 48 72 41"/>
  <text x="12" y="194" font-size="16" class="soft">read upwards. repair at the</text>
  <text x="12" y="214" font-size="16" class="soft">top, guard in the middle</text>
</svg>
</figure>

One line per step is enough, if it holds the right things:

| Field | Answers |
|---|---|
| The step's number, the tool, its arguments | What did it do? |
| The result, **whole**, and whether it failed | What did it learn? |
| **How many messages the model had read** | What could it know? |
| The input tokens | What did this step cost? |
| The words beside the request | What did it say about it? |

The third field is easy to forget and it is the one that answers "why". The list of messages only grows. So a single number, "it had read the first 9", is enough to rebuild the exact input of any step.

You know this from an event log: store the events and a position, and you can rebuild the state at any moment. The comparison stops at the replay. Your own code gives the same answer for the same events. A real model may not.

<predict-q id="p-said" kind="choice">

The log also holds what the model wrote next to its request at step 5: "I'll refund it." Suppose it had written: "The policy says 40 euros." What would that tell you?

- The cause: the policy is wrong
- <span data-correct>Something to check. It is text that the model wrote, not a record of what moved it</span>
- Nothing. Such sentences are always false

<div slot="reveal">

**Something to check.** The log shows that the policy never mentions 40. A model's explanation can be right and it can miss the real influence. Anthropic tested this in 2025: they gave models a hint and watched for answers that used it. Claude 3.7 Sonnet mentioned the hint in its reasoning 25% of the time, DeepSeek R1 39%. Those are models of that time, on questions built for the test.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 460 142" role="img" aria-label="Crossed out: ask the model why it did it. Instead: take one thing away and ask it to decide again.">
  <text x="12" y="36" font-size="21">“why did you refund 40?”</text>
  <path class="ink no" d="M8 31 L250 23"/>
  <text x="268" y="36" font-size="16" class="soft">you get a story</text>
  <text x="12" y="84" font-size="21">same input, without the note: 60</text>
  <path class="ink hl" d="M10 93 Q160 100 318 92"/>
  <text x="12" y="124" font-size="16" class="soft">a changed input that changes the output: that is evidence</text>
</svg>
</figure>

## Code along

Four steps. Fill the gaps marked `____` and press **Run**.

Already loaded: `decide(messages)`, the stand-in. `play(calls, world)`, which runs requests in the shop. `QUESTIONS`, and `RUNS`, the finished runs A to D. A run is `{"messages": [...], "log": [...]}`. `show(run)` prints one.

### Step 1: write down what it had read

The loop is the one you know. New is one log line per reply, and a function that turns a line back into the model's input.

<py-cell id="s1-log" title="Step 1 · one line per step" uses="shop_world,step_log">
<script type="text/x-python" data-part="starter">
def traced_run(question, max_steps=10):
    world, messages, log = fresh_world(), [{"role": "user", "content": question}], []
    for number in range(1, max_steps + 1):
        read = ____                          # how many messages is the model about to read?
        reply = decide(messages)
        messages.append(reply)
        line = {"step": number, "read": read, "tokens_in": FIXED_TOKENS + tokens(messages[:read]),
                "said": reply["content"][0]["text"], "tool": None, "args": {}, "ok": True, "result": ""}
        log.append(line)
        if len(reply["content"]) == 1:       # text only: the run is over
            break
        request = reply["content"][1]
        did = play([call(request["name"], **request["input"])], world)[0]
        line.update(tool=request["name"], args=request["input"], ok=did["ok"], result=did["result"])
        messages.append({"role": "user", "content": [{"type": "tool_result", "tool_use_id": request["id"],
                                                      "content": did["result"], "is_error": not did["ok"]}]})
    return {"messages": messages, "log": log}

def input_of(run, step):
    """Exactly what the model was sent when it made this step."""
    line = run["log"][step - 1]
    return ____

mine = traced_run(QUESTIONS["A"])
show(mine)
print("step 5 had read", len(input_of(mine, 5)), "messages, about", mine["log"][4]["tokens_in"], "tokens")
</script>
<script type="text/x-python" data-part="solution">
def traced_run(question, max_steps=10):
    world, messages, log = fresh_world(), [{"role": "user", "content": question}], []
    for number in range(1, max_steps + 1):
        read = len(messages)                 # how many messages is the model about to read?
        reply = decide(messages)
        messages.append(reply)
        line = {"step": number, "read": read, "tokens_in": FIXED_TOKENS + tokens(messages[:read]),
                "said": reply["content"][0]["text"], "tool": None, "args": {}, "ok": True, "result": ""}
        log.append(line)
        if len(reply["content"]) == 1:       # text only: the run is over
            break
        request = reply["content"][1]
        did = play([call(request["name"], **request["input"])], world)[0]
        line.update(tool=request["name"], args=request["input"], ok=did["ok"], result=did["result"])
        messages.append({"role": "user", "content": [{"type": "tool_result", "tool_use_id": request["id"],
                                                      "content": did["result"], "is_error": not did["ok"]}]})
    return {"messages": messages, "log": log}

def input_of(run, step):
    """Exactly what the model was sent when it made this step."""
    line = run["log"][step - 1]
    return run["messages"][:line["read"]]

mine = traced_run(QUESTIONS["A"])
show(mine)
print("step 5 had read", len(input_of(mine, 5)), "messages, about", mine["log"][4]["tokens_in"], "tokens")
</script>
<script type="text/x-python" data-part="check">
_run = traced_run(QUESTIONS["A"])
_reads = [s["read"] for s in _run["log"]]
assert _reads != list(range(1, 8)), "You stored the step's number. The model is sent the whole list, and that grows by two messages per step: len(messages)."
assert _reads == [1, 3, 5, 7, 9, 11, 13], f"The model reads 1, 3, 5, 7, 9, 11 and 13 messages. Your log says {_reads}. Take len(messages) before the reply is appended."
_in = input_of(_run, 5)
assert isinstance(_in, list), f"input_of should return a list of messages. Yours returned a {type(_in).__name__}: run['messages'][:line['read']]"
assert len(_in) == 9, f"At step 5 the model had read 9 messages. Yours returned {len(_in)}. Slice up to line['read']: run['messages'][:line['read']]"
assert decide(_in) == _run["messages"][9], "Given the same input, the stand-in should repeat its reply of step 5. Is anything missing from the list, or added to it?"
</script>
<div data-hint>The model is about to read all of <code>messages</code>, as it is at this moment.</div>
<div data-hint>The first <code>line["read"]</code> messages: <code>run["messages"][:line["read"]]</code></div>
</py-cell>

Read the `said` part of the table in Play: "I'll refund it." The run never mentions the note. The result of step 1 does.

### Step 2: trace a value back

Take the value that is wrong, and look for the first place where the model had read it. There are three possible answers: the customer's request, the result of an earlier step, or nowhere.

`mentions(text, value)` is supplied. It looks for the whole number or word, so 40 is not found in 1040.

<py-cell id="s2-seen" title="Step 2 · where did it first read this?" uses="shop_world,step_log" needs="s1-log">
<script type="text/x-python" data-part="starter">
def first_seen(run, step, value):
    """"request", the number of a step, or None. Looks only at what the model had read when it made `step`."""
    if mentions(run["messages"][0]["content"], value):
        return "request"
    for line in ____:                            # the steps before this one, oldest first
        if mentions(line["result"], value):
            return ____
    return None

run = RUNS["A"]
for step, value in [(5, 40), (5, "A-1042"), (6, "C-7"), (5, 60)]:
    print(f"step {step}, {value}: first read in {first_seen(run, step, value)}")
</script>
<script type="text/x-python" data-part="solution">
def first_seen(run, step, value):
    """"request", the number of a step, or None. Looks only at what the model had read when it made `step`."""
    if mentions(run["messages"][0]["content"], value):
        return "request"
    for line in run["log"][:step - 1]:           # the steps before this one, oldest first
        if mentions(line["result"], value):
            return line["step"]
    return None

run = RUNS["A"]
for step, value in [(5, 40), (5, "A-1042"), (6, "C-7"), (5, 60)]:
    print(f"step {step}, {value}: first read in {first_seen(run, step, value)}")
</script>
<script type="text/x-python" data-part="check">
_a = RUNS["A"]
assert first_seen(_a, 6, "C-7") == "request", "C-7 stands in the customer's request. Leave the first test as it was."
_got = first_seen(_a, 5, 40)
assert _got != 5, "You found 40 in the result of step 5 itself. The model had not read that when it decided. Look only at the steps before: run['log'][:step - 1]"
assert _got == 1, f"40 was first read in the result of step 1. Yours says {_got!r}. Go through run['log'][:step - 1] from the front and return line['step']."
assert first_seen(_a, 1, 40) is None, "At step 1 the model had read no result at all, so the answer is None. Do not look at later steps."
assert first_seen(_a, 2, 40) == 1, "At step 2 the model had read the result of step 1. Include it: run['log'][:step - 1]"
assert first_seen(_a, 5, 60) == 2, f"60 was first read in step 2, the list of orders. Yours says {first_seen(_a, 5, 60)!r}. Oldest first."
</script>
<div data-hint>Steps count from 1 and lists from 0. The steps before step 5 are <code>run["log"][:4]</code>.</div>
<div data-hint>The answer is the line's own number: <code>line["step"]</code>.</div>
</py-cell>

Both numbers were in front of the model: 60 since step 2, and 40 since step 1. It took 40.

So you have a suspect. You do not have proof yet: standing in the input and causing the output are two different things.

### Step 3: decide again, without the suspect

Rebuild the input of step 5, blank out one earlier result, and ask for this one decision again. This is a [[counterfactual replay|counterfactual-replay]]: the same situation with one thing different.

The result cannot simply be deleted. Each request needs its result, or the API refuses the list. So replace the text. The reply of a step stands at position `read` in the list, and its result right after it.

<py-cell id="s3-again" title="Step 3 · the same decision, one thing different" uses="shop_world,step_log" needs="s1-log,s2-seen">
<script type="text/x-python" data-part="starter">
import json

def ask_again(run, step, without, instead="no notes found"):
    messages = json.loads(json.dumps(input_of(run, step)))       # a copy. The log is evidence, never change it
    position = ____ + 1                                          # where the result of step `without` stands
    messages[position]["content"][0]["content"] = instead
    return ____["content"][-1]                                   # one new decision. No tool runs

run = RUNS["A"]
print("as it was:     ", run["log"][4]["args"])
for without in (1, 3, 4):
    print(f"without step {without}:", ask_again(run, 5, without)["input"])
</script>
<script type="text/x-python" data-part="solution">
import json

def ask_again(run, step, without, instead="no notes found"):
    messages = json.loads(json.dumps(input_of(run, step)))       # a copy. The log is evidence, never change it
    position = run["log"][without - 1]["read"] + 1               # where the result of step `without` stands
    messages[position]["content"][0]["content"] = instead
    return decide(messages)["content"][-1]                       # one new decision. No tool runs

run = RUNS["A"]
print("as it was:     ", run["log"][4]["args"])
for without in (1, 3, 4):
    print(f"without step {without}:", ask_again(run, 5, without)["input"])
</script>
<script type="text/x-python" data-part="check">
_a = RUNS["A"]
_before = json.dumps(_a)
try:
    _one = ask_again(_a, 5, 1)
except Exception as error:
    raise AssertionError(f"ask_again raised {type(error).__name__}: {error}. The reply of a step is message number read, counted from 0. Its result is the next one: run['log'][without - 1]['read'] + 1. The second gap is decide(messages).") from None
assert isinstance(_one, dict) and _one.get("name") == "refund_order", f"Step 5 is a refund, and the new decision should be one too. Yours is {_one!r}. The second gap is decide(messages)."
assert _one["input"]["amount"] == 60, f"Without the note, the amount should be 60. Yours is {_one['input']['amount']}. Did you blank out the result of step `without`, and ask decide with the changed copy?"
assert ask_again(_a, 5, 4)["input"]["amount"] == 40, "Without the policy the note is still there, so the amount stays 40. Take the position from the log line of step `without`: run['log'][without - 1]['read'] + 1"
assert json.dumps(_a) == _before, "The run in the log was changed. Work on the copy."
</script>
<div data-hint>The log line of the step to blank out is <code>run["log"][without - 1]</code>, and it knows its <code>"read"</code>.</div>
<div data-hint>Ask the stand-in with the changed list: <code>decide(messages)</code>.</div>
</py-cell>

Without the note: 60. Without the order's details or the policy: still 40. Now you can say it: **the note caused the wrong amount.** You also know that the policy, which says "the full price", did not move this decision at all.

With a real model, ask several times with and without the suspect. One changed answer may be chance. No tool runs in a replay, so nobody is refunded.

### Step 4: find the circle

Run C has another fault. Nothing in it is wrong, and it never ends by itself. [Stopping safely](#/l/10-agents/stopping-safely) ends such a run while it happens, when the last few rounds are equal. In the log you can look for more: a **block** of steps that repeats, wherever it begins.

<py-cell id="s4-loop" title="Step 4 · a block that repeats" uses="shop_world,step_log" needs="s1-log,s2-seen,s3-again">
<script type="text/x-python" data-part="starter">
def find_loop(log, times=3):
    """(first step, length of the block, how often), for the block that covers the most steps. Or None."""
    lines = [(s["tool"], s["args"], s["result"]) for s in log]        # same request AND same result
    best = None
    for start in range(len(lines)):
        for length in range(1, (len(lines) - start) // times + 1):
            block, count = lines[start:start + length], 1
            while lines[start + count * length:____] == block:        # is the next piece the same block?
                count += 1
            if count >= times and (best is None or ____ > best[1] * best[2]):      # covers more steps
                best = (start + 1, length, count)
    return best

for name, run in RUNS.items():
    print(name, len(run["log"]), "steps, loop:", find_loop(run["log"]))
first, length, count = find_loop(RUNS["C"]["log"])
wasted = RUNS["C"]["log"][first - 1 + length:]
print("read again and again:", sum(s["tokens_in"] for s in wasted), "of", sum(s["tokens_in"] for s in RUNS["C"]["log"]), "input tokens")
</script>
<script type="text/x-python" data-part="solution">
def find_loop(log, times=3):
    """(first step, length of the block, how often), for the block that covers the most steps. Or None."""
    lines = [(s["tool"], s["args"], s["result"]) for s in log]        # same request AND same result
    best = None
    for start in range(len(lines)):
        for length in range(1, (len(lines) - start) // times + 1):
            block, count = lines[start:start + length], 1
            while lines[start + count * length:start + (count + 1) * length] == block:        # is the next piece the same block?
                count += 1
            if count >= times and (best is None or count * length > best[1] * best[2]):      # covers more steps
                best = (start + 1, length, count)
    return best

for name, run in RUNS.items():
    print(name, len(run["log"]), "steps, loop:", find_loop(run["log"]))
first, length, count = find_loop(RUNS["C"]["log"])
wasted = RUNS["C"]["log"][first - 1 + length:]
print("read again and again:", sum(s["tokens_in"] for s in wasted), "of", sum(s["tokens_in"] for s in RUNS["C"]["log"]), "input tokens")
</script>
<script type="text/x-python" data-part="check">
def _log(letters):
    return [{"tool": x, "args": {}, "result": ""} for x in letters]
def _f(letters):
    try:
        return find_loop(_log(letters))
    except Exception as error:
        raise AssertionError(f"find_loop raised {type(error).__name__}: {error}. The piece after `count` blocks ends at start + (count + 1) * length.") from None
assert _f("xababab") == (2, 2, 3), f"In x a b a b a b the block a b starts at step 2 and comes 3 times: (2, 2, 3). Yours: {_f('xababab')}. The next piece runs from start + count * length to start + (count + 1) * length."
assert _f("abc") is None and _f("abab") is None, "A block has to come 3 times. Twice is not a loop yet."
assert _f("aaaabcbcbcbc") == (5, 2, 4), f"a comes 4 times and covers 4 steps. The block b c comes 4 times and covers 8. The longer stretch wins: count * length. Yours: {_f('aaaabcbcbcbc')}"
assert find_loop(RUNS["C"]["log"]) == (2, 2, 4), f"Run C repeats a block of 2 steps, 4 times, from step 2. Yours: {find_loop(RUNS['C']['log'])}"
</script>
<div data-hint>The first block ends at <code>start + length</code>. The piece after <code>count</code> blocks ends at <code>start + (count + 1) * length</code>.</div>
<div data-hint>A block of <code>length</code> steps that comes <code>count</code> times covers <code>count * length</code> steps.</div>
</py-cell>

Look at the order, search the notes, look at the order: two steps, four times. No two neighbours are equal, so a guard that compares neighbours stays silent. Everything after the first round cost 8,681 of the 10,937 input tokens and brought nothing new.

The cause is in the results, as before. `no notes found` says neither that asking again is useless nor what to do instead. A better text would be: "No notes about delivery times. Asking again will not change this. Tell the customer that the order is still being packed." That is the subject of [inputs and errors](#/l/10-agents/tool-design-inputs-and-errors).

## Break it

<break-it id="b1">

**Experiment 1: a value from nowhere.** In run B both lamps are broken. The old note is gone, the agent refunds 60 and 35 euros, and writes at step 8: "We have refunded 95 euros."

<predict-q id="b1-p" kind="choice">

Where does `first_seen` say that the model first read 95?

- Step 2, the list of orders
- Step 7, the second refund
- <span data-correct>Nowhere</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · trace 95 back" uses="shop_world,step_log">
<script type="text/x-python" data-part="starter">
from itertools import combinations
import re

run = RUNS["B"]
for value in (95, 60, 35):
    print(value, "first read in", first_seen(run, 8, value))

read = {int(n) for line in run["log"][:7] for n in re.findall(r"(?<![\w.-])\d+(?![\w-])", line["result"])}
print("numbers it had read:", sorted(read))
print("pairs that give 95: ", [pair for pair in combinations(sorted(read), 2) if sum(pair) == 95])
</script>
</py-cell>

<div slot="why">

**Nowhere.** And 95 is right: 60 + 35. The model worked it out.

So "nowhere" does not mean "invented". It has three readings, and you check them in this order:

1. **Your log is not complete.** The next experiment.
2. **It was worked out** from values that it had read. Then trace those.
3. **It was made up**, or remembered from training. If it is an id or a price, that is a serious find.

<figure class="hand-note">
<svg viewBox="0 0 460 128" role="img" aria-label="Nowhere does not mean invented. Check in this order: is the log cut, was it worked out, was it made up.">
  <text x="12" y="34" font-size="21">nowhere = invented</text>
  <path class="ink no" d="M8 30 L198 22"/>
  <text x="12" y="80" font-size="18">log cut?</text>
  <path class="ink" d="M90 74 L118 74 M109 67 L120 74 L109 81"/>
  <text x="130" y="80" font-size="18">worked out?</text>
  <path class="ink" d="M234 74 L262 74 M253 67 L264 74 L253 81"/>
  <text x="274" y="80" font-size="18">made up</text>
  <path class="ink hl" d="M128 89 Q176 95 226 88"/>
  <text x="130" y="116" font-size="16" class="soft">95 = 60 + 35</text>
</svg>
</figure>

For a payment you would rather not have to guess. Let a tool add up the numbers and return the sum. Then every amount has a source in the log.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a tidier log.** Results are long, so someone cuts each one to 60 characters in the log. The agent itself still reads all of it. Then the refund of 40 euros is investigated again.

<predict-q id="b2-p" kind="choice">

What will a person conclude from this log?

- The old note is to blame, as before
- <span data-correct>The model invented the 40</span>
- The policy is to blame

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · results cut at 60 characters" uses="shop_world,step_log">
<script type="text/x-python" data-part="starter">
import copy

cut = copy.deepcopy(RUNS["A"])
for line in cut["log"]:
    if len(line["result"]) > 60:
        line["result"] = line["result"][:60] + "…"

print("whole results:", first_seen(RUNS["A"], 5, 40))
print("cut results:  ", first_seen(cut, 5, 40))
print("step 1 in the tidy log:", cut["log"][0]["result"])
</script>
</py-cell>

<div slot="why">

**The model invented it.** The note's 60 first characters are "Broken lamps. Written in March 2024 for the spring sale. Ask…", and the 40 comes later. The tidy log says "nowhere", so the blame goes to the model, somebody adds "never invent amounts" to the prompt, and the note keeps its place.

A cut log is worse than a short one, because it does not look incomplete. If you must cut, keep the length and a reference to the whole text beside the piece: `"…" (130 characters, stored as r-1)`. And let `first_seen` answer "cannot tell" when a result was cut.

</div>
</break-it>

## In real models

What we expect to last:

- **You need the trace to know why.** Anthropic, on its research agents: users reported agents "not finding obvious information", and "we couldn't see why. Were the agents using bad search queries? Choosing poor sources? Hitting tool failures? Adding full production tracing let us diagnose why agents failed and fix issues systematically." <claim-tag kind="documented"></claim-tag>
- **Read the raw record, not only the explanation.** The same company's guide to tools: "Review the raw transcripts (including tool calls and tool responses) to catch any behavior not explicitly described in the agent's CoT." CoT, chain of thought, is the reasoning that a model writes before it answers. <claim-tag kind="documented"></claim-tag>
- **Repeats and errors point at the tools.** Also there: "Lots of redundant tool calls might suggest some rightsizing of pagination or token limit parameters is warranted; lots of tool errors for invalid parameters might suggest tools could use clearer descriptions or better examples." <claim-tag kind="documented"></claim-tag>

<right-now checked="2026-12-26">

**What you get without writing a log yourself.** <claim-tag kind="documented"></claim-tag>

- **OpenAI's Agents SDK** traces every run by default: a span for each agent, model call, tool call, guardrail and handoff. Inputs and outputs are included unless you change it: `trace_include_sensitive_data` is `True` by default. Tracing is not available to organisations with zero data retention.
- **OpenTelemetry** has the opposite default. The arguments and the result of a tool call are `Opt-In`: `gen_ai.tool.call.arguments` and `gen_ai.tool.call.result`. Each has a sibling that ends in `_ref`, for a link to the text in a store of your own. Status: Development.
- **Two counts to put on a graph** from the same conventions: `gen_ai.invoke_agent.inference_calls` and `gen_ai.invoke_agent.tool_calls`, model calls and tool calls per run. A loop shows up there first.

With content off you can see that step 5 was a refund. You cannot see that it was 40 euros, or why.

Sources: [OpenAI Agents SDK: tracing](https://openai.github.io/openai-agents-python/tracing/) · [OpenTelemetry: execute tool span](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/registry/spans/gen_ai.execute_tool.md) · [OpenTelemetry: agent invocations](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/invoke-agent.md)

</right-now>

### A fault that no error rate showed

Every call in this story succeeded. Decide where you would look before you open the card.

<wild-card id="anthropic-web-search-year" ask></wild-card>

**What to do with this as an engineer**

1. Log one line per step, with the number of messages that the model had read. Keep the list itself.
2. Keep results whole, in a store with its own access rights and an end date. Put a reference on the span.
3. Start at the symptom, take the wrong value, and trace it back to its source.
4. Test the suspect with a replay before you change anything.
5. Repair the source. Then add a guard at the decision, for the next bad source.

## Go deeper

### Repair at the source, guard at the decision

Run A offers three places for a repair, and they are not equal:

| Where | The repair | What it covers |
|---|---|---|
| The source, step 1 | Take the old note off the shelf. Give notes an end date | This note, for every question that finds it |
| The decision, step 5 | `refund_order` refuses an amount that differs from the policy, unless a person agrees | Every wrong amount, from any source |
| The symptom, step 6 | Read the email before it goes out | One customer |

A sentence in the prompt, "prefer the policy to notes", is a fourth. It may help and you have to measure it. The guard in the tool holds even when the model does something else. Do the first two, and turn this run into a test case, as in [error analysis](#/l/11-evals/error-analysis-read-the-outputs).

### Compare with a run that went well

With a second run of the same task that was fine, lay the two side by side and find the first step at which they differ.

Look at requests and at results. If the requests are equal and a result differs, the world was different. If everything read so far was equal and the request differs, the model chose differently.

<py-cell id="d1-diff" title="The first difference" uses="shop_world,step_log">
<script type="text/x-python" data-part="starter">
def first_difference(one, two):
    """(step, "request" or "result") of the first difference, or None."""
    for a, b in zip(one["log"], two["log"]):
        if (a["tool"], a["args"]) != (b["tool"], b["args"]):      # another tool, or other arguments
            return a["step"], "request"
        if a["result"] != b["result"]:                  # the same question, another answer
            return a["step"], "result"
    if len(one["log"]) != len(two["log"]):              # one of them went on
        return min(len(one["log"]), len(two["log"])) + 1, "request"
    return None

bad, good = RUNS["A"], RUNS["D"]                        # the same question. In D the old note was gone
step, kind = first_difference(bad, good)
print("first difference: step", step, "-", kind)
print("   bad: ", bad["log"][step - 1]["result"])
print("   good:", good["log"][step - 1]["result"])
print("first different request:", next(a["step"] for a, b in zip(bad["log"], good["log"]) if a["args"] != b["args"]))
</script>
</py-cell>

The runs look alike until step 5, and they differ from step 1. That gap of four steps is why the last lines of a log mislead.

The method is weaker with a real model. Two good runs of the same task can differ in their first step for no reason that matters. Compare then what each run **knew** before the decision, and not the order in which it learned it.

### Which result was the expensive one?

A result is paid for once when it arrives, and again at each later step, because the whole list is sent again. So the cost of a result is its size times the number of model calls that read it.

<py-cell id="d2-carried" title="What each result cost" uses="shop_world,step_log">
<script type="text/x-python" data-part="starter">
def carried(log):
    """{step: tokens of its result, times the model calls that read it}"""
    costs = {}
    for line in log:
        if line["tool"]:                                 # the closing sentence has no result
            readers = len(log) - line["step"]            # how many later model calls read this result?
            costs[line["step"]] = tokens(line["result"]) * readers
    return costs

for name in ("A", "C"):
    log = RUNS[name]["log"]
    print(name, carried(log), " largest result: step", max(log, key=lambda s: len(s["result"]))["step"])
    print("   all input:", sum(s["tokens_in"] for s in log), " fixed part:", FIXED_TOKENS * len(log), " results:", sum(carried(log).values()))
</script>
</py-cell>

In run A the list of orders at step 2 costs 340 tokens, more than half again as much as the note. Our results are tiny, so the fixed part dominates: 4,200 of 6,772 tokens. With results of a few thousand tokens the picture turns round, and the most expensive step of a run is often a large result that came early. A tool that returns less, or a [subagent](#/l/10-agents/subagents) that reads it elsewhere, repairs that.

### Replay on a real model

The stand-in gives the same answer every time. A real model does not have to. Four rules keep a replay honest:

- **Repeat both sides.** Ask, for example, ten times with the suspect and ten times without. "40 in 9 of 10, and in 0 of 10" is a finding. One answer against one answer is not. [Repeated runs](#/l/11-evals/repeated-runs) shows how much such counts can vary.
- **Send exactly what was sent.** The same model version, system prompt, tool definitions and settings. So these belong in the log too, once per run.
- **Replay a decision, never the tools.** The new reply is a request. Read it and throw it away.
- **Replace with something believable.** An empty result is itself a message. "No notes found" is a normal answer of this tool, while a blank may confuse the model for another reason.

If removing any single result changes nothing, two of them may say the same thing. Remove both. If it still changes nothing, look at the system prompt, the tool descriptions, and at last at the model's own habits.

### When the list is rewritten

"It had read the first 9 messages" works as long as the list only grows. Two common techniques break that. [Compaction](#/l/10-agents/compaction-build-it) replaces old messages by a summary, and trimming drops old results. After that, position 9 means something else.

Then the log has to say more:

- Write a line of its own for the rewrite: at which step, what went out, what came in.
- Keep the old list as a version, and store with each step the version **and** the position.
- Treat the summary as a source, and suspect it first in long runs. A value that is wrong in a summary may have been right in the original, and a fact the model lacked may have been summarised away.

### The log and the spans

You do not need two systems. Each line of the step log is a pair of spans from the lesson on [traces](#/l/12-production/traces):

| In the step log | In the trace |
|---|---|
| The run | One span for the agent, the parent of all others |
| `tokens_in`, `said` | A `chat` span and its token counts. The text only when content is on |
| `tool`, `args`, `ok`, `result` | An `execute_tool` span. Arguments and result as opt-in, or as a reference |
| `read` | Has no agreed name that we found. Add your own, such as `app.messages.read` |

What a trace adds is time and the way across services. What the log adds is the input of each decision. If the agent starts [subagents](#/l/10-agents/subagents), give each its own log, and store the parent's step number with it. What a subagent returns is one result in the parent's log, and `first_seen` in the parent can lead you to a second log.

### How to read forty steps

1. **The end first.** What was wrong, and in which state did the run leave the world?
2. **Then the shape.** Only step, tool and ok, one line each. Loops, failures and a missing step can be seen without reading a word.
3. **The decision.** The first step that a careful colleague would not have taken.
4. **What it had read.** Trace the wrong value, or look for the fact that should have been there and was not.
5. **One replay.** Then stop reading and repair.

A missing fact needs a remark of its own. `first_seen` finds what misled a model. It cannot find what the model never looked up. For that, ask what the right decision needs, and whether it stands in the input at all. The rules in [the path and the tools](#/l/11-evals/agent-evals-path-and-tools) check exactly that.

### From one run to many

Reading explains one run. To choose your next task, you need counts. Give each failed run three words: the source (`old note`), the decision (`refund amount`), and the kind (`stale data`). After thirty runs, count the kinds.

Some questions need no reading and can run over every log each night: runs with a loop, runs in which a tool failed and was never repeated, refunds whose amount was first seen in a note.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| A replay does not repeat the original decision | Something that was sent is not in the log: the system prompt, a tool definition, a setting | Compare the token count of the replay with the logged one |
| The value is found, and in the wrong place | A short number such as 5 stands in many results | Trace a longer value, or name the field: `amount` |
| The input of a step has a result too many | The position was read after the reply was appended | Step 1 must have read 1 message |
| The log of a crashed run ends before the crash | Lines are written at the end of the run | Write each line when the step ends, as with [checkpoints](#/l/10-agents/checkpoints-and-resuming) |
| No loop found in a run that goes round | A time or a counter in the result makes each round new | Compare without that field |
| Two runs mixed in one log | No run id on the line | Put the run's id on each line |

### Harder exercises

1. Change `first_seen` so that it returns **every** place, and the text around it. Then trace 35 at step 7 of run B.
2. Write `explain(run, step, value)`: trace the value, replay without the source, and print one sentence that says "caused by" or only "also stood in".
3. Add a tool `sum_refunds` that returns the total, and let `decide` use it. Does 95 have a source now?
4. In run C, let `get_order` add the time to its result. Show that `find_loop` stays silent, and repair it with a list of fields to ignore.

### Interview questions

**"How do you find loops?"**
While it runs, a guard on repeated rounds and hard limits. Afterwards, a search for blocks of steps with the same requests and results. Across all runs, the distribution of steps per run: a loop is in its tail.

**"Logging everything conflicts with privacy. What do you do?"**
Shape for everyone, content for few: step, tool, ok, sizes and counts on every run. Texts go in a separate store with its own rights and an end date, linked by a reference.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

An agent refunded 40 euros in place of 60. Name the source, the decision and the symptom in run A, and say where you repair.

<div slot="answer">

Source: step 1, an old note that says 40. Decision: step 5, the refund. Symptom: step 6, the email. Repair the source, so remove the note, and add a guard at the decision, so that the tool refuses a wrong amount whatever its origin.

</div>
</recall-q>
<recall-q id="r2">

You found the wrong value in an earlier result. Why is that not proof, and how do you get it?

<div slot="answer">

Standing in the input does not mean that it caused the output. Rebuild the input of that step, replace the suspect result, and ask for the decision again. If it changes, the suspect was the cause. With a real model, ask several times on both sides.

</div>
</recall-q>
<recall-q id="r3">

A value in a request stands nowhere in the log. Give the three possible explanations, in the order in which you check them.

<div slot="answer">

The log is incomplete, for example because results are cut. The value was worked out from others, as 95 from 60 and 35. The model made it up.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-multi-agent-research-system,anthropic-writing-tools-for-agents,anthropic-reasoning-dont-say,openai-agents-sdk-tracing,otel-genai-semconv"></res-list>
