---
id: 10-agents/stopping-safely
title: Stopping safely
build: An agent loop with a turn limit, a token budget that it cannot overspend, a check for going round in circles, and a last call with tools switched off, so that every run ends with a reason and an answer.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["agent-loop", "stop-reason", "max-output-tokens"]
widget: stopping-safely
sources:
  - OpenRouter, How to stop an AI agent stuck in an infinite loop | https://openrouter.ai/blog/tutorials/ai-agent-infinite-loop/ | 2026-11-12
  - OpenRouter, Doom loop detection | https://openrouter.ai/docs/agent-sdk/call-model/doom-loop-detection | opened 2026-12-26
  - Anthropic, Agent SDK, How the agent loop works | https://code.claude.com/docs/en/agent-sdk/agent-loop | opened 2026-12-26
  - OpenAI, Agents SDK, Running agents | https://openai.github.io/openai-agents-python/running_agents/ | opened 2026-12-26
  - OpenAI, Function calling | https://developers.openai.com/api/docs/guides/function-calling | opened 2026-12-26
  - Anthropic, Building effective agents | https://www.anthropic.com/engineering/building-effective-agents | 2024-12-19
  - Anthropic, Define tools | https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools | opened 2026-12-26
  - Anthropic, Stop reasons and fallback | https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons | opened 2026-12-26
---

[The loop](#/l/10-agents/the-loop) goes round until the model stops asking for tools. That leaves the end of the run to the model. In [An agent in 40 lines](#/l/0-start/agent-loop-in-40-lines) you added a turn limit and a sentence that says it was reached. Here you design the whole ending: when the loop stops, what it has spent by then, and what the user gets.

### What runs on this page

- **The loop and its guards are real.** You write them, and the page runs them.
- **The model is a stand-in.** It is a few rules written by us, not a neural network. It is persistent on purpose: while it may use tools, it never gives up. That makes it a good opponent for your guards. It does not measure how often a real model loops.
- **The tools read a made-up record** of 12 invoices and two export jobs.
- **Tokens are an estimate**: 4 characters of JSON to a [[token]].

## Predict

An agent must add up 12 invoices. It reads one per turn. The loop allows 10 turns, so it stops after 10 invoices.

<predict-q id="p-end" kind="choice">

What should the user get?

- The text of the last reply
- An error: the turn limit was reached
- <span data-correct>The total of the 10 invoices, the two that are missing, and the reason it stopped</span>
- Nothing, because the job is not done

<div slot="reveal">

**The partial result, marked as partial.** The run has paid for ten results, and they are all in the list. An error throws them away. The last reply has no text to show: it was a request for a tool.

One more call can turn the list into an answer. It must happen before the budget is gone, and with tools switched off, or the model may ask for invoice 11. You build that in step 3.

</div>
</predict-q>

## Play

The bench runs a job under limits that you set. Three things to try:

1. Read the ending of the first run. Then move the **turn limit** to 20. What stops it now? Move the **token budget** to 8,400.
2. Choose **An invoice in a broken archive** and compare **3 times** with **never check**. Look at the tokens.
3. Go back to the 12 invoices, with the turn limit at 20 and the budget at 4,000. Switch the budget check to **looks only at what is spent**. Two things get worse. Which?

<stop-bench id="bench"></stop-bench>

The player shows the same run from the point of view of the guards. Before each call they look at three meters. The dashed part of the token bar is money set aside: one more round and a final answer.

<flow-player flow="stop-guards" input-from="#bench" title="Three questions before every call"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 268" role="img" aria-label="Before every call ask three things: how many turns, how many tokens including the reserve, and is it the same again. Any yes means stop: tools off, one last call, then a status and an answer.">
  <text x="14" y="32" font-size="21">before EVERY call:</text>
  <path class="ink hl" d="M12 42 Q100 49 190 41"/>
  <text x="14" y="78" font-size="18">1  too many turns?</text>
  <text x="14" y="106" font-size="18">2  can I still pay for</text>
  <text x="40" y="130" font-size="18">a round AND an ending?</text>
  <text x="14" y="158" font-size="18">3  same thing again?</text>
  <path class="ink" d="M40 172 L40 198 M33 189 L40 200 L47 189"/>
  <text x="58" y="192" font-size="16" class="soft">any alarm</text>
  <text x="14" y="226" font-size="18">tools off, one last call</text>
  <text x="14" y="252" font-size="18">status + answer</text>
</svg>
</figure>

<catch-up id="agent-loop">

In this lesson: one tool request per turn, so a run that reads 12 invoices needs 13 turns. The last one is the answer.

</catch-up>

A model ends a run by writing a reply without a tool request. You cannot count on that. A tool may be down, an id may be wrong, or the job may be bigger than anyone thought. So your code needs its own reasons to stop. Each one catches what the others miss.

| Guard | The question | What it catches | What it misses |
|---|---|---|---|
| [[turn limit]] | How many calls so far? | Any run that goes on too long | Cost. Later turns are more expensive |
| [[token budget]] | How much is spent, and what will the next step cost? | Expensive runs, short or long | A cheap run in a circle, until the money is gone |
| [[loop detection]] | Did the same request give the same result again? | A circle, after a few turns | A run that wanders without repeating itself |

The guards decide **when**. The other half is **how**: every run returns a status that code can test and an answer that a person can read.

<predict-q id="p-cost" kind="choice">

The broken-archive job repeats one failing request. Stopped after 3 turns, it uses 1,017 tokens. With no loop detection and a limit of 40 turns, about how many?

- 14,000: about 13 times the turns, 13 times the tokens
- <span data-correct>65,000</span>
- 1,000: the request is the same every time

<div slot="reveal">

**65,429.** Each call sends the whole list again, and the list holds every earlier failure. So a turn limit bounds the number of calls, and only loosely the bill. You need a guard that counts tokens.

</div>
</predict-q>

Where in the loop do the guards go? At the top, before the call. At that moment every request in the list has its result, so the list is valid and ready for one last call. If you stop just after a reply, its requests have no results, and the API would refuse the list.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="A round is: check, call the model, run the tools, append. Stop at the check: nothing is waiting. Stopping between the call and the tools leaves a request without a result.">
  <text x="12" y="40" font-size="20">CHECK</text>
  <path class="ink hl" d="M10 48 Q42 53 78 47"/>
  <path class="ink" d="M90 34 L116 34 M108 28 L118 34 L108 40"/>
  <text x="128" y="40" font-size="20">call</text>
  <path class="ink" d="M172 34 L198 34 M190 28 L200 34 L190 40"/>
  <text x="210" y="40" font-size="20">run tools</text>
  <path class="ink" d="M300 34 L326 34 M318 28 L328 34 L318 40"/>
  <text x="338" y="40" font-size="20">append</text>
  <path class="ink" d="M372 50 Q360 88 210 86 Q60 86 44 60 M37 70 L43 58 L54 66"/>
  <text x="12" y="124" font-size="17">stop here: nothing is waiting</text>
  <path class="ink no" d="M185 14 L185 56"/>
  <text x="244" y="124" font-size="17" class="soft">stop there: one unanswered</text>
</svg>
</figure>

## Code along

Four steps. Replace each gap `____` and press **Run**.

Already loaded: `ask_model(messages, tools=True)`, one call to the stand-in. `size_of(messages)`, the tokens a call with this list sends. `cost_of(response)`, the tokens it used, in and out. `run_tool(name, arguments)`, which returns a text and whether the tool failed. `MAX_OUT = 100`, the most a reply may write.

### Step 1: a budget you cannot overspend

You know what the next call will send, because you hold the list. You do not know what it will write, but you set the cap. So you can work out the worst case before you pay.

A round makes the list longer. `GROWTH = 200` is the most that one round can add here: a reply (100), a tool result (60) and a closing note (40).

<py-cell id="s1-room" title="Step 1 · room for one more round, and an ending" uses="stopping">
<script type="text/x-python" data-part="starter">
def room_for_another(spent, size, budget):
    this_call = size + MAX_OUT                    # what it sends, plus the most it can write
    final_call = ____                             # the last answer, after the list has grown by one round
    return ____ <= budget                         # everything, in the worst case

spent = 0
for turn in range(1, 10):
    size = 110 + 67 * (turn - 1)                  # the invoice job: each round really adds 67 tokens
    print(f"before call {turn}: spent {spent:4}, sends {size:3}, go on: {room_for_another(spent, size, 4000)}")
    spent += size + 25
</script>
<script type="text/x-python" data-part="solution">
def room_for_another(spent, size, budget):
    this_call = size + MAX_OUT                    # what it sends, plus the most it can write
    final_call = size + GROWTH + MAX_OUT          # the last answer, after the list has grown by one round
    return spent + this_call + final_call <= budget      # everything, in the worst case

spent = 0
for turn in range(1, 10):
    size = 110 + 67 * (turn - 1)                  # the invoice job: each round really adds 67 tokens
    print(f"before call {turn}: spent {spent:4}, sends {size:3}, go on: {room_for_another(spent, size, 4000)}")
    spent += size + 25
</script>
<script type="text/x-python" data-part="check">
assert room_for_another(0, 100, 600) is True, "Nothing is spent and the list is 100 tokens. This call costs at most 200 and a final call at most 400. That is 600, and the budget is 600, so it fits. Yours says no. Did you count something twice?"
assert room_for_another(0, 100, 599) is False, "With a budget of 599 the worst case, 200 + 400 = 600, does not fit. Yours says it does. The final call sends size + GROWTH tokens and may write MAX_OUT more."
assert room_for_another(500, 100, 600) is False, "500 of 600 tokens are already spent and yours still says go. Add spent to the two calls."
assert room_for_another(3000, 500, 4400) is True and room_for_another(3000, 500, 4399) is False, "With 3,000 spent and a list of 500: 3000 + 600 + 800 = 4400. Yours draws the line somewhere else."
</script>
<div data-hint>The final call works like this call, but its list is longer by <code>GROWTH</code>.</div>
<div data-hint><code>size + GROWTH + MAX_OUT</code>, and then <code>spent + this_call + final_call</code>.</div>
</py-cell>

Before call 9, 2,956 of 4,000 tokens are spent and the answer is already no. That is the point. The last 1,044 are kept back for an ending. An ordinary budget check would have gone on.

### Step 2: the same thing again

Going in a circle means that nothing new comes in: the same request **and** the same result. If the result changes, the agent is learning something, even if the request does not change.

Turn each round into a text, its fingerprint, and compare the last few. `sort_keys=True` makes the order of the arguments irrelevant.

<py-cell id="s2-stuck" title="Step 2 · a fingerprint per round" uses="stopping">
<script type="text/x-python" data-part="starter">
def fingerprint(name, arguments, result):
    return json.dumps(____, sort_keys=True)       # what must be equal for a round to teach us nothing?

def is_stuck(history, repeats):
    last = history[-repeats:]
    return len(last) == repeats and ____          # all of them are the same

failing = [fingerprint("get_invoice", {"invoice_id": "INV-2291"}, "Error: timed out") for _ in range(3)]
waiting = [fingerprint("job_status", {"job": "export-7"}, f"{p}% done") for p in (20, 40, 60)]
print("a failing invoice:", is_stuck(failing, 3))
print("a job that moves: ", is_stuck(waiting, 3))
</script>
<script type="text/x-python" data-part="solution">
def fingerprint(name, arguments, result):
    return json.dumps([name, arguments, result], sort_keys=True)       # what must be equal for a round to teach us nothing?

def is_stuck(history, repeats):
    last = history[-repeats:]
    return len(last) == repeats and len(set(last)) == 1          # all of them are the same

failing = [fingerprint("get_invoice", {"invoice_id": "INV-2291"}, "Error: timed out") for _ in range(3)]
waiting = [fingerprint("job_status", {"job": "export-7"}, f"{p}% done") for p in (20, 40, 60)]
print("a failing invoice:", is_stuck(failing, 3))
print("a job that moves: ", is_stuck(waiting, 3))
</script>
<script type="text/x-python" data-part="check">
_a = fingerprint("find", {"city": "Pune", "day": 1}, "none")
assert isinstance(_a, str), "fingerprint should return a text."
assert _a == fingerprint("find", {"day": 1, "city": "Pune"}, "none"), "The same arguments in another order are the same request. Pass the dictionary itself to json.dumps and keep sort_keys=True."
assert _a != fingerprint("find", {"city": "Pune", "day": 1}, "3 rooms"), "Same request, different result: something new came in, so the fingerprints must differ. Put the result in the list too: [name, arguments, result]."
assert _a != fingerprint("find", {"city": "Delhi", "day": 1}, "none"), "Two different arguments gave the same fingerprint. Include the arguments."
assert _a != fingerprint("book", {"city": "Pune", "day": 1}, "none"), "Two different tools gave the same fingerprint. Include the name."
assert is_stuck(["x", "x", "x"], 3) is True, "Three equal rounds in a row should count as stuck when repeats is 3. len(set(last)) == 1 tests that all are equal."
assert is_stuck(["x", "x"], 3) is False, "Two rounds cannot be three repeats. Keep the test on the length."
assert is_stuck(["x", "y", "x"], 3) is False, "x, y, x is not three times the same. Compare all of the last rounds, not only the first and the last."
assert is_stuck(["x", "x", "x", "y"], 3) is False, "The last round was different, so the run is moving again. Look only at the last rounds."
</script>
<div data-hint>Three things make a round: the tool's name, its arguments, its result. A set holds each value once.</div>
<div data-hint><code>[name, arguments, result]</code> and <code>len(set(last)) == 1</code>.</div>
</py-cell>

### Step 3: the ending

A guard has said stop. Add a note to the list, switch tools off, and ask once more. With tools off the reply can only be text. In Anthropic's API that is `tool_choice` set to `none`: "Claude can't call tools."

This last call can fail as well. The reply may be empty or cut off. Then your code writes the sentence, because code always works.

<py-cell id="s3-finish" title="Step 3 · one last call, tools off" uses="stopping">
<script type="text/x-python" data-part="starter">
def finish(messages, why, left):
    """Returns (answer, tokens used)."""
    fallback = f"Stopped: {WHY[why]}. There is no final answer."
    note = {"type": "text", "text": f"Stop now: {WHY[why]}. Answer from what is above and say what is missing."}
    closing = messages[:-1] + [{"role": "user", "content": blocks(messages[-1]["content"]) + [note]}]
    if size_of(closing) + MAX_OUT > left:         # it would not fit
        return fallback, 0
    response = ask_model(closing, tools=____)
    if response["stop_reason"] != ____ or not text_of(response):      # cut off, or empty
        return ____, cost_of(response)
    return text_of(response), cost_of(response)

messages = [{"role": "user", "content": "Add up the invoices INV-101 to INV-112."}]
for turn in range(3):                             # three rounds, then we stop
    response = ask_model(messages)
    request = response["content"][0]
    text, failed = run_tool(request["name"], request["input"])
    messages += [{"role": "assistant", "content": response["content"]},
                 {"role": "user", "content": [{"type": "tool_result", "tool_use_id": request["id"], "content": text, "is_error": failed}]}]
print(finish(messages, "turn_limit", left=2000))
print(finish(messages, "token_budget", left=100))
</script>
<script type="text/x-python" data-part="solution">
def finish(messages, why, left):
    """Returns (answer, tokens used)."""
    fallback = f"Stopped: {WHY[why]}. There is no final answer."
    note = {"type": "text", "text": f"Stop now: {WHY[why]}. Answer from what is above and say what is missing."}
    closing = messages[:-1] + [{"role": "user", "content": blocks(messages[-1]["content"]) + [note]}]
    if size_of(closing) + MAX_OUT > left:         # it would not fit
        return fallback, 0
    response = ask_model(closing, tools=False)
    if response["stop_reason"] != "end_turn" or not text_of(response):      # cut off, or empty
        return fallback, cost_of(response)
    return text_of(response), cost_of(response)

messages = [{"role": "user", "content": "Add up the invoices INV-101 to INV-112."}]
for turn in range(3):                             # three rounds, then we stop
    response = ask_model(messages)
    request = response["content"][0]
    text, failed = run_tool(request["name"], request["input"])
    messages += [{"role": "assistant", "content": response["content"]},
                 {"role": "user", "content": [{"type": "tool_result", "tool_use_id": request["id"], "content": text, "is_error": failed}]}]
print(finish(messages, "turn_limit", left=2000))
print(finish(messages, "token_budget", left=100))
</script>
<script type="text/x-python" data-part="check">
_before = json.dumps(messages)
_answer, _cost = finish(messages, "turn_limit", 2000)
assert CALLS[-1] is False, "The last call still allowed tools, so the model may ask for the next invoice and you have no answer. Pass tools=False."
assert "3 of 12" in _answer, f"After three rounds the answer should say that 3 of 12 invoices were read. Yours: {_answer!r}. If that is the fallback sentence, look at the stop reason you test for: a finished reply ends with 'end_turn'."
assert _cost > 0, "The last call costs tokens too. Return cost_of(response)."
assert json.dumps(messages) == _before, "finish changed the run's own list. Build a copy, as the starter does."
_real = ask_model
def _fake(text, reason):
    return lambda m, tools=True: {"content": [{"type": "text", "text": text}] if text else [], "stop_reason": reason, "usage": {"input_tokens": 10, "output_tokens": 5}}
try:
    ask_model = _fake("", "end_turn")
    _empty = finish(messages, "stuck", 2000)
    ask_model = _fake("The total so far is 4", "max_tokens")
    _cut = finish(messages, "stuck", 2000)
finally:
    ask_model = _real
assert _empty == ("Stopped: the same request keeps giving the same result. There is no final answer.", 15), f"I made the last call return an empty reply. The user should get the fallback sentence, and the 15 tokens still count. Yours returned {_empty!r}."
assert _cut[0].startswith("Stopped:"), f"I made the last call return a reply that was cut off: 'The total so far is 4', stop reason max_tokens. Yours passed it on: {_cut[0]!r}. Only 'end_turn' is a finished answer."
</script>
<div data-hint>Two gaps are about this reply: may it ask for tools, and how does a finished reply end? The third is what the user gets when it did not.</div>
<div data-hint><code>False</code>, <code>"end_turn"</code>, <code>fallback</code>.</div>
</py-cell>

### Step 4: the loop with its guards

Now put them at the top of the loop. The rest is the loop you know.

<py-cell id="s4-loop" title="Step 4 · every run ends with a reason" uses="stopping" needs="s1-room,s2-stuck,s3-finish">
<script type="text/x-python" data-part="starter">
def run_safely(question, max_turns=10, budget=8000, repeats=3):
    messages, history, spent, turns = [{"role": "user", "content": question}], [], 0, 0
    while True:
        why = None
        if ____:
            why = "turn_limit"
        elif is_stuck(history, repeats):
            why = "stuck"
        elif not room_for_another(____, size_of(messages), budget):
            why = "token_budget"
        if why:
            answer, cost = finish(messages, why, budget - spent)
            return {"status": ____, "answer": answer, "turns": turns, "tokens": spent + cost}

        response = ask_model(messages)
        spent, turns = spent + cost_of(response), turns + 1
        messages.append({"role": "assistant", "content": response["content"]})
        if response["stop_reason"] != "tool_use":
            status = "done" if response["stop_reason"] == "end_turn" else "not_finished"
            return {"status": status, "answer": text_of(response), "turns": turns, "tokens": spent}
        results = []
        for block in response["content"]:
            if block["type"] == "tool_use":
                text, failed = run_tool(block["name"], block["input"])
                history.append(fingerprint(block["name"], block["input"], text))
                results.append({"type": "tool_result", "tool_use_id": block["id"], "content": text, "is_error": failed})
        messages.append({"role": "user", "content": results})

for question in ["Add up the invoices INV-101 to INV-112.", "What is the total of invoice INV-2291?", "Tell me when export-7 has finished."]:
    reset()
    print(run_safely(question), "\n")
</script>
<script type="text/x-python" data-part="solution">
def run_safely(question, max_turns=10, budget=8000, repeats=3):
    messages, history, spent, turns = [{"role": "user", "content": question}], [], 0, 0
    while True:
        why = None
        if turns >= max_turns:
            why = "turn_limit"
        elif is_stuck(history, repeats):
            why = "stuck"
        elif not room_for_another(spent, size_of(messages), budget):
            why = "token_budget"
        if why:
            answer, cost = finish(messages, why, budget - spent)
            return {"status": why, "answer": answer, "turns": turns, "tokens": spent + cost}

        response = ask_model(messages)
        spent, turns = spent + cost_of(response), turns + 1
        messages.append({"role": "assistant", "content": response["content"]})
        if response["stop_reason"] != "tool_use":
            status = "done" if response["stop_reason"] == "end_turn" else "not_finished"
            return {"status": status, "answer": text_of(response), "turns": turns, "tokens": spent}
        results = []
        for block in response["content"]:
            if block["type"] == "tool_use":
                text, failed = run_tool(block["name"], block["input"])
                history.append(fingerprint(block["name"], block["input"], text))
                results.append({"type": "tool_result", "tool_use_id": block["id"], "content": text, "is_error": failed})
        messages.append({"role": "user", "content": results})

for question in ["Add up the invoices INV-101 to INV-112.", "What is the total of invoice INV-2291?", "Tell me when export-7 has finished."]:
    reset()
    print(run_safely(question), "\n")
</script>
<script type="text/x-python" data-part="check">
_sum = "Add up the invoices INV-101 to INV-112."
reset(); _r = run_safely(_sum)
assert _r["turns"] == 10, f"With max_turns=10 the loop should make 10 calls and then stop for the final answer. Yours made {_r['turns']}. turns counts the calls already made, so stop when turns >= max_turns."
assert _r["status"] == "turn_limit", f"The caller must be able to see why the run ended. The status should be 'turn_limit'. Yours is {_r['status']!r}. Return why."
assert "10 of 12" in _r["answer"], f"The answer should report 10 of 12 invoices. Yours: {_r['answer']!r}"
for _b in (0, 300, 1000, 2500, 4000, 6000):
    reset(); _r = run_safely(_sum, max_turns=20, budget=_b)
    assert _r["tokens"] <= _b, f"With a budget of {_b} your run used {_r['tokens']} tokens. Give room_for_another what has been spent so far: spent."
    assert _r["status"] == "token_budget", f"With a budget of {_b} the run should end with the status 'token_budget'. Yours: {_r['status']!r}."
reset(); _r = run_safely(_sum, max_turns=20, budget=9000)
assert _r["status"] == "done" and "1480" in _r["answer"], f"With enough turns and tokens the run should finish with 1480. Yours: {_r}."
reset(); _r = run_safely("What is the total of invoice INV-2291?")
assert _r["status"] == "stuck" and _r["turns"] == 3, f"The broken archive gives the same error every time. The run should be 'stuck' after 3 turns. Yours: {_r['status']!r} after {_r['turns']}."
</script>
<div data-hint><code>turns</code> counts the calls that were already made. The budget test needs what has been used so far. The status is the reason.</div>
<div data-hint><code>turns >= max_turns</code>, <code>spent</code>, <code>why</code>.</div>
</py-cell>

Three runs, three endings. The invoices: `turn_limit`, 10 of 12, 1350 so far. The archive: `stuck` after 3 turns, and the answer names the error. The export job asked the same question five times and was left alone, because the result changed each time.

## Break it

<break-it id="b1">

**Experiment 1: check the budget the obvious way.** Replace the check by `spent < budget`: go on while there is money left. The job is the 12 invoices, with a budget of 4,000 tokens.

<predict-q id="b1-p" kind="choice">

What changes, compared with your check?

- It reads more invoices and stays within 4,000
- It uses more than 4,000 tokens, but the user gets a better answer
- <span data-correct>It uses more than 4,000 tokens, and the user gets no result</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · spend first, check later" uses="stopping" needs="s4-loop">
<script type="text/x-python" data-part="starter">
question = "Add up the invoices INV-101 to INV-112."
with_reserve = room_for_another

reset()
print("with a reserve:", run_safely(question, max_turns=20, budget=4000), "\n")
room_for_another = lambda spent, size, budget: spent < budget
reset()
print("spent < budget:", run_safely(question, max_turns=20, budget=4000))
room_for_another = with_reserve
</script>
</py-cell>

<div slot="why">

**4,360 tokens, and "There is no final answer."** It read 10 invoices, two more than your version, and could not tell anyone. Your version stopped at 8, used 3,660 tokens and reported that it had read 8 of 12 invoices, which add up to 985 so far.

`spent < budget` notices the limit only after passing it. The overshoot is up to one whole call, and late calls are the largest. Then nothing is left for an ending.

It is like a pilot who turns back when the tank is empty. The reserve is the fuel for landing.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a loop that does not look like one.** Ask for `INV-9999`, which does not exist. The error says "no such invoice, check the spelling", and the stand-in takes the advice: `INV-9999`, `inv-9999`, `INV 9999`, `9999`, and round again. The limits are the defaults: 10 turns, 8,000 tokens, 3 repeats.

<predict-q id="b2-p" kind="number" answer="10">

How many times does the tool run before something stops it?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · four spellings of one mistake" uses="stopping" needs="s4-loop">
<script type="text/x-python" data-part="starter">
question = "What is the total of invoice INV-9999?"
kept = fingerprint

fingerprint = lambda name, arguments, result: json.dumps([name, arguments, result], sort_keys=True)
reset()
run = run_safely(question)
print("exact:      ", [arguments["invoice_id"] for _, arguments in LOG])
print("            ", len(LOG), "tool runs,", run["status"], run["tokens"], "tokens\n")

fingerprint = lambda name, arguments, result: json.dumps([name, re.sub(r"\D", "", str(arguments)), result])     # digits only
reset()
run = run_safely(question)
print("digits only:", [arguments["invoice_id"] for _, arguments in LOG])
print("            ", len(LOG), "tool runs,", run["status"], run["tokens"], "tokens")
fingerprint = kept
</script>
</py-cell>

<div slot="why">

**10.** No two rounds in a row had the same text, so loop detection never fired. The turn limit did the work: 5,564 tokens. Comparing only the digits of the id stops the same run after 3 tool runs and 1,022 tokens.

Real models do this too. OpenRouter, a company that offers many models through one API, tested a billing agent whose tool always failed. After their detector blocked the repeat, some runs changed the argument slightly: "INV-2291", "2291", "inv-2291", "INV2291".

So loop detection is a way to stop early, not a guarantee. Keep the turn limit and the budget behind it. The error text matters too: "check the spelling" invites another attempt. "No invoice has the number 9999" does not.

</div>
</break-it>

## In real models

What we expect to last:

- **The model does not own the ending.** Anthropic's guide to agents: "The task often terminates upon completion, but it's also common to include stopping conditions (such as a maximum number of iterations) to maintain control."
- **Say why you stopped.** OpenAI's function calling guide: "Set a deadline and a maximum number of function calls for the whole task." And: "Tell the caller why you stopped."
- **Count tool calls as well as turns.** The same page: "A single response can request several calls. Count each call before you run it."
- **One clean test proves little.** OpenRouter on their runs: "Looping also changes from run to run".

<right-now checked="2026-12-26">

**What three SDKs do when nobody sets a limit.** <claim-tag kind="documented"></claim-tag>

| | Anthropic, Agent SDK | OpenAI, Agents SDK (Python) | OpenRouter, Agent SDK |
|---|---|---|---|
| Turns | `max_turns`, default "No limit" | `max_turns`, default 10. `None` switches it off | `stopWhen: stepCountIs(n)` |
| Money | `max_budget_usd`, default "No limit" | none on the page we read | `stopWhen: maxCost(n)` |
| Loop detection | none on the page we read | none on the page we read | `doomLoop: true`, off by default |
| At the limit | a result with the subtype `error_max_turns` or `error_max_budget_usd`, and no `result` text. A one-off `query()` in Python then also raises an error, so catch it | raises `MaxTurnsExceeded`, unless a handler returns a final output | one last turn "with tool calling disabled, so the run ends with a written answer" |

- **Anthropic's budget works like `spent < budget`.** The spend is compared after a response arrives, and "can therefore pass the cap by up to the cost of that one response", plus what helper agents that are still running spend before they stop. They advise: "Leave headroom for this when you set the cap."
- **What loops look like in a test.** OpenRouter ran six models three times each with a prompt that said to retry until it worked. "Without it, 4 of 18 runs retried until a 40-step cap. With it, 16 of 18 runs ended after two real tool calls." "It" is their loop detection, a feature of their own SDK. In total it cut tool calls "from 314 to 64 and spend from $0.29 to $0.05". This is 18 runs of one task with a prompt that asks for trouble, so it shows that it happens and not how often.

Sources: [Anthropic: how the agent loop works](https://code.claude.com/docs/en/agent-sdk/agent-loop) · [OpenAI Agents SDK: running agents](https://openai.github.io/openai-agents-python/running_agents/) · [OpenAI: function calling](https://developers.openai.com/api/docs/guides/function-calling) · [OpenRouter: how to stop an AI agent stuck in an infinite loop](https://openrouter.ai/blog/tutorials/ai-agent-infinite-loop/) (12 November 2026) · [OpenRouter: doom loop detection](https://openrouter.ai/docs/agent-sdk/call-model/doom-loop-detection)

</right-now>

<wild-card id="openrouter-doom-loop" ask></wild-card>

**What to do with this as an engineer**

1. Set a turn limit and a budget on every loop, also in tests and scripts. Look up the defaults of your SDK: some have none.
2. Check before the call, with room for a last answer.
3. Return a status and an answer. Never let a stopped run look like a finished one.
4. Compare rounds after cleaning the arguments, and exempt tools whose job is to be asked again.
5. Record which guard ended each run. A rising share of anything but `done` is an alert.

## Go deeper

### Why the budget cannot be passed

The check keeps a promise: *after any round we allow, a final call still fits*. Before the round it proves that

`spent + (size + MAX_OUT) + (size + GROWTH + MAX_OUT) ≤ budget`

The round costs at most the first bracket. After it the list, with the closing note, is at most `size + GROWTH`, so the final call costs at most the second. If the next check fails, or another guard fires, the money for the ending is still there. This holds for every later round by the same argument. We also ran six questions with 244 budgets each, from 0 to 9,000: none went over.

The proof stands on three facts that you must make true:

1. **The reply is capped.** Every request sets the output limit. Hidden thinking counts towards it.
2. **The tool result is capped.** One tool that returns 50,000 tokens breaks `GROWTH`. Cut results inside the tool.
3. **You can count the input.** Our estimate is exact here only because the stand-in uses the same rule. Real tokenizers differ, so count with the vendor's token counting call or keep a margin, and correct `spent` with the usage that comes back.

If a reply may ask for several tools at once, `GROWTH` must allow for all of them, or the loop must refuse the extra ones with a result that says so.

The reserve has a price. Run the 12 invoices with 20 turns and the default budget of 8,000. The status is `token_budget`, and the answer is still "The 12 invoices add up to 1480." The worst case did not fit, although the real cost would have: a full run uses 6,964 tokens. From 8,400 it ends as `done`. So `token_budget` means "we stopped it", not "the answer is incomplete". Let the answer say what is missing.

### Two kinds of circle

`is_stuck` looks for one pattern: the last few rounds are equal. There are others.

- **Two steps that alternate.** Read a file, run the test, read the file, run the test: A, B, A, B. No two neighbours are equal. Count each fingerprint within a window instead: "any fingerprint 3 times in the last 8 rounds" catches both.
- **Aimless work.** Each search is new, and none helps. No fingerprint catches that. Only the turn limit and the budget do.

There is also the opposite mistake: a run that repeats itself for a good reason. Ask your loop to wait for `export-8`. That job says `running` four times and then `finished`. After three equal rounds your guard ends a run that was fine.

The cure is a key for each tool. `None` means "do not compare". OpenRouter's SDK has the same idea in the form of `loopKey: false`, for "a tool whose job is to repeat, like one that polls a job's status".

<py-cell id="d1-keys" title="Exercise · a key for each tool" uses="stopping">
<script type="text/x-python" data-part="starter">
POLLING = {"job_status"}                          # tools whose job is to be asked again

def loop_key(name, arguments, result):
    if ____:
        return None                               # never counts as a repeat
    if name == "get_invoice":
        arguments = ____                          # "INV-9999", "inv-9999" and "9999" should be equal: keep only the digits
    return json.dumps([name, arguments, result], sort_keys=True)

def no_news(history, repeats):
    last = history[-repeats:]
    return len(last) == repeats and len(set(last)) == 1 and ____      # and it is not a None

saved, fingerprint, is_stuck = (fingerprint, is_stuck), loop_key, no_news
for question in ["What is the total of invoice INV-9999?", "Tell me when export-8 has finished."]:
    reset()
    print(run_safely(question))
fingerprint, is_stuck = saved
</script>
<script type="text/x-python" data-part="solution">
POLLING = {"job_status"}                          # tools whose job is to be asked again

def loop_key(name, arguments, result):
    if name in POLLING:
        return None                               # never counts as a repeat
    if name == "get_invoice":
        arguments = re.sub(r"\D", "", arguments["invoice_id"])        # "INV-9999", "inv-9999" and "9999" should be equal: keep only the digits
    return json.dumps([name, arguments, result], sort_keys=True)

def no_news(history, repeats):
    last = history[-repeats:]
    return len(last) == repeats and len(set(last)) == 1 and last[0] is not None      # and it is not a None

saved, fingerprint, is_stuck = (fingerprint, is_stuck), loop_key, no_news
for question in ["What is the total of invoice INV-9999?", "Tell me when export-8 has finished."]:
    reset()
    print(run_safely(question))
fingerprint, is_stuck = saved
</script>
<script type="text/x-python" data-part="check">
def _k(i, r="Error"):
    return loop_key("get_invoice", {"invoice_id": i}, r)
assert loop_key("job_status", {"job": "export-8"}, "running") is None, "job_status is made to be asked again. Return None when name is in POLLING."
assert _k("INV-9999") is not None, "get_invoice is not a polling tool, so it needs a key. Yours is None."
assert len({_k("INV-9999"), _k("inv-9999"), _k("INV 9999"), _k("9999")}) == 1, "The four spellings should give one key. re.sub(r'\\D', '', arguments['invoice_id']) removes everything that is not a digit."
assert _k("INV-101") != _k("INV-102"), "INV-101 and INV-102 are different invoices and got the same key. Keep the digits: \\D (capital) is 'not a digit', \\d is 'a digit'."
assert _k("INV-101", "a") != _k("INV-101", "b"), "The result still belongs in the key."
assert no_news([None, None, None], 3) is False, "Three rounds without a key are not a loop. Add: last[0] is not None."
assert no_news(["x", "x", "x"], 3) is True, "Three equal keys are a loop. Yours says no."
</script>
<div data-hint>The set has the names: <code>name in POLLING</code>. In a regular expression <code>\D</code> means "not a digit".</div>
<div data-hint><code>re.sub(r"\D", "", arguments["invoice_id"])</code>, and <code>last[0] is not None</code>.</div>
</py-cell>

Now `INV-9999` stops after 3 turns, and `export-8` finishes after 6. The polling tool still counts towards the turn limit and the budget, so it cannot run for ever. Better still, make waiting the tool's job: `wait_for_job(job, up_to_seconds)` returns once, and costs one turn and not five.

### Before you stop: say something

Stopping is the last step of a ladder. OpenRouter's recommended settings have three: observe at 2 repeats, block at 3, stop at 6. "Block" means that the tool does not run, and the model gets a result that says so. It then has a chance to change its plan.

That can save a run: the agent reports the outage and does the rest of its task. It costs a few more turns, and the advice may be ignored. In their test, runs that were blocked did not always give up. Our loop goes straight to the last rung. For a short, cheap task that is enough. For a long run with much to lose, add the middle one.

The cheapest rung is lower still: the tool's error text. A result such as "The billing service is down. Tell the user and stop.", which is their example, ends most of the problem at its source.

### Time is a budget too

A run may be cheap in tokens and take an hour. A user, or the service that called yours, has a [[deadline]]: one time for the whole task. It works like the token budget, with a reserve for the last call. OpenAI's guide: "Set a timeout for each call that fits within the remaining time."

The exercise uses a pretend clock. The task has 60 seconds. A tool may take up to 30, and the final answer needs 10.

<py-cell id="d2-deadline" title="Exercise · a timeout that fits the time left" uses="stopping">
<script type="text/x-python" data-part="starter">
def timeout_for(now, deadline, per_tool, reserve):
    """Seconds this tool may take. 0 means: do not start it."""
    left = ____                                   # what is left for tools, with the reserve kept back
    return max(0, ____)                           # never more than the tool's own limit

now = 0
for needs in [12, 25, 30, 8]:                     # how long each tool would really take
    allowed = timeout_for(now, deadline=60, per_tool=30, reserve=10)
    if allowed == 0:
        print(f"{now:3} s: no time for another tool. Final answer now.")
        break
    took = min(needs, allowed)
    print(f"{now:3} s: may take {allowed}, {'ok' if needs <= allowed else 'TIMED OUT'} after {took}")
    now += took
</script>
<script type="text/x-python" data-part="solution">
def timeout_for(now, deadline, per_tool, reserve):
    """Seconds this tool may take. 0 means: do not start it."""
    left = deadline - reserve - now               # what is left for tools, with the reserve kept back
    return max(0, min(per_tool, left))            # never more than the tool's own limit

now = 0
for needs in [12, 25, 30, 8]:                     # how long each tool would really take
    allowed = timeout_for(now, deadline=60, per_tool=30, reserve=10)
    if allowed == 0:
        print(f"{now:3} s: no time for another tool. Final answer now.")
        break
    took = min(needs, allowed)
    print(f"{now:3} s: may take {allowed}, {'ok' if needs <= allowed else 'TIMED OUT'} after {took}")
    now += took
</script>
<script type="text/x-python" data-part="check">
assert timeout_for(0, 60, 30, 10) == 30, f"At the start there is plenty of time, so the tool gets its own limit, 30. Yours gives {timeout_for(0, 60, 30, 10)}. Take the smaller of the two: min(per_tool, left)."
assert timeout_for(37, 60, 30, 10) != 23, "At second 37 yours gives 23: that uses all the time to the deadline and leaves nothing for the final answer. Take the reserve off."
assert timeout_for(37, 60, 30, 10) == 13, f"At second 37, with 10 kept back, tools may run until second 50. That is 13 seconds. Yours gives {timeout_for(37, 60, 30, 10)}."
assert timeout_for(50, 60, 30, 10) == 0 and timeout_for(58, 60, 30, 10) == 0, "From second 50 on, no tool may start. Keep the max(0, …)."
</script>
<div data-hint>Tools must be finished at <code>deadline - reserve</code>. How far away is that from <code>now</code>?</div>
<div data-hint><code>deadline - reserve - now</code>, then <code>min(per_tool, left)</code>.</div>
</py-cell>

The third tool could have worked with its full 30 seconds. It got 13, and the user got an answer on time. In a real loop the calls to the model use the same clock, so give them a timeout in the same way. Measure with a clock that only moves forward, such as Python's `time.monotonic()`.

A timeout stops your waiting. It does not always stop the work. If the tool was sending a payment, you no longer know whether it was sent. [Tool calling](#/l/8-building/tool-calling~the-right-idempotency-key) shows how an [[idempotency key]] makes the second attempt safe.

### Where each guard lives

`run_safely` protects one run. That is not enough for a product.

| Scope | The guard | Why the smaller one is not enough |
|---|---|---|
| One tool call | A timeout, a cap on the size of the result | One hung call blocks a loop that never reaches its check |
| One run | Turns, tokens, repeats, deadline | |
| A run and the agents it starts | One shared budget, handed down | Ten helpers with 5,000 tokens each are 50,000 |
| One user, one day | A quota | A thousand runs, each under its limit |
| The API key | A spending limit at the provider | It still works when your own code has the bug |

OpenRouter makes the point about the second row: a limit on iterations "doesn't cap what you spend, because later turns cost more and many runs under the limit still add up". Anthropic's SDK counts the helpers of a run in its budget. The last row is the only one that does not depend on your code. Set it first.

### Choosing the numbers

Do not guess. "Set both caps from your normal runs", says OpenRouter. Our invoice job shows why. A good run needs 13 turns and 6,964 tokens. A limit of 10 turns looks careful and makes every such run fail.

1. Log turns and tokens for runs that ended well.
2. Take a high value, such as the 99th percentile: 99 of 100 good runs are below it. Add a margin, for example half as much again.
3. Set limits per kind of task. One number for "add up 12 invoices" and "what is the total of INV-103?" (2 turns, 324 tokens) protects neither.
4. Look at the runs that hit a limit. If most of them were doing useful work, raise it or make the task smaller. If most were stuck, fix the tool or the error text.

When both limits would do, which is more useful? Tokens follow the cost, turns are easier to explain. Set both.

### What the last call costs, and when it fails

Three details about the final call.

- **It may miss the cache.** Providers can reuse work on the unchanged start of a request. On Anthropic's API, changing `tool_choice` makes the cached messages unusable, as [Tool calling](#/l/8-building/tool-calling) explains. So the last call of a long run may be billed at the full price. Count it that way in the reserve.
- **It may be empty.** Anthropic documents empty replies after tool results, and names text placed right after the results as one cause. Our closing note is exactly that. It is allowed, and a clear instruction helps the model, but it is a reason to keep the fallback. If you see empty endings, try switching the tools off without the note.
- **It may claim too much.** A model that was cut short can write as if it had finished. Do not trust the prose for that: show the status next to it, as "Partial result". Here the stand-in counts exactly. A real model may not.

If something in the world has changed, the ending has one more duty: say what was done. "I moved 6 of 9 files" is useful. "Stopped" is dangerous, because the user will start again. Keep the list of completed actions in code, and print it from there.

### Going on after a stop

A stopped run is not lost. All of its state is the list, so you can save it, show the partial answer and offer "Continue". Continue with a new allowance on the same list. Two cautions: a run stopped as `stuck` will be stuck again unless something has changed, and each continued run starts with a long list, so its first call is already expensive.

A person can also be the guard. Asking before a risky step is a stop that waits for an answer, and [human approval](#/l/10-agents/human-approval) builds it.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The bill is higher than the budget allows | The check runs after the call, or ignores the output | Log `spent` before and after each call |
| Runs that hit the limit return an empty answer | The last reply was a tool request and has no text | Return the result of `finish`, not of the last call |
| 400 from the API on the final call | The loop stopped between a request and its result | Put the guards at the top of the loop |
| Stopped runs are reported as successes | Only the text is returned | Return a status, and count each value |
| The loop detector never fires | An id, a time or a random value in the arguments or the result | Print two fingerprints in a row and compare them |
| The detector stops good runs | A polling tool, or a key without the result | Give each tool its own key |
| One run uses ten times its budget | Helpers started by the run have budgets of their own | Pass down what is left, not a fresh number |
| The limit works in tests and not in production | An SDK default, or a second loop around yours that retries the whole run | Log the limits at the start of every run |

### In production

- **Log one line per run**: status, turns, tokens, seconds, and the last tool. Make a chart of the statuses.
- **Alert on the rate**, not on single runs. A jump in `stuck` usually means that a tool is down, and it may tell you before that tool's own monitor does.
- **Test the endings on purpose.** A tool that always fails, one that always times out, a budget of 1. A stand-in like ours makes these tests exact and free. [Testing code that calls a model](#/l/8-building/testing-code-that-calls-a-model) shows how.
- **Then test with the real model, several times.** The stand-in proves that your guards work. It says nothing about how often you will need them.
- **Tell the model its limits, but do not rely on it.** "You have about 10 steps" in the prompt may help it to plan. The guard is still the code.

### Harder exercises

1. Write `is_circling(history, repeats, window)` for A, B, A, B. Then find a good run that it stops by mistake.
2. Add the "block" rung: at 3 repeats, do not run the tool, and return a result that says it is blocked. Stop at 6. What does the stand-in do, and what might a real model do?
3. Let replies ask for up to 4 tools at once. What must `GROWTH` be? Find a budget where the old value overspends.
4. Give a run a helper that is also a `run_safely`. Hand down part of the budget, and prove that the total stays below the first number.
5. Turn the token budget into money, with separate prices for input and output. Does the order of the three guards matter?

### Interview questions

1. **An agent has a limit of 20 turns. Why is that not a cost limit?** Each call sends the whole list, so late turns cost more than early ones, and one large tool result is paid for on every later turn. It also says nothing about many runs, or about helper agents.
2. **Where do you check a budget, and against what?** Before the call, against the worst case of this call plus one final call: input you can count, output you have capped. A check after the call can overshoot by one response.
3. **How do you detect that an agent is going in circles?** Fingerprint the tool, its cleaned arguments and its result, and compare the last few. Include the result, so that polling a job that moves is not flagged. Exempt or replace polling tools. Keep hard limits behind it, because rewording defeats it.
4. **What does the caller get when a limit is reached?** A status, a partial answer written with tools off, what is missing, and which actions were completed. If that call fails, a sentence from code.
5. **Your SDK raises an exception at the turn limit. What do you do?** Catch it at the edge of the run, use the messages so far for one final call without tools, and return a result with a status. Do not retry the whole run: it will spend the same again.
6. **Users complain that long tasks stop too early. What do you look at?** The distribution of turns and tokens of good runs against the limit, which guard fired, and whether the stopped runs were still making progress. Then raise the limit for that kind of task, or split it.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Your loop goes on while `spent < budget`. Name the two things that go wrong at the end of an expensive run, and the fix.

<div slot="answer">

It passes the budget by up to one whole call, and nothing is left for a final answer. Check before the call: what is spent, plus the worst case of this call, plus the worst case of a final call on the longer list, must fit in the budget.

</div>
</recall-q>
<recall-q id="r2" answer="the result">

A round's fingerprint holds the tool's name and its arguments. Which third part is missing, and what goes wrong without it?

<div slot="answer">

The result. Without it, an agent that asks for the status of a job and gets 20%, 40%, 60% looks stuck, although each answer is new. With the result in it, only a repeat that teaches nothing counts.

</div>
</recall-q>
<recall-q id="r3">

A guard says stop. What are the steps until the user has an answer, and what if the last one fails?

<div slot="answer">

Every request already has its result, because the check is at the top of the loop. Add a note that says why, make one call with tools off, and return its text with a status. If the reply is empty, cut off or does not fit in the budget, code writes the sentence.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="openrouter-agent-infinite-loop,anthropic-agent-sdk-loop,openai-agents-sdk-running,openai-function-calling-guide,anthropic-building-effective-agents,anthropic-define-tools,anthropic-stop-reasons"></res-list>
