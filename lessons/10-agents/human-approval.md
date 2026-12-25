---
id: 10-agents/human-approval
title: Patterns 6: human approval
build: An agent loop that stops before a risky tool call, saves itself as text, shows a person the exact action, and then runs it, or tells the model why not.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["agent-loop", "tool-calling-basics", "messages-list"]
widget: human-approval
sources:
  - Anthropic, Agent SDK, Handle approvals and user input | https://code.claude.com/docs/en/agent-sdk/user-input | opened 2026-12-26
  - Anthropic, Claude Code, Configure permissions | https://code.claude.com/docs/en/permissions | opened 2026-12-26
  - Anthropic, Claude Code, Hooks reference | https://code.claude.com/docs/en/hooks | opened 2026-12-26
  - OpenAI, Agents SDK, Human-in-the-loop | https://openai.github.io/openai-agents-python/human_in_the_loop/ | opened 2026-12-26
  - Anthropic, How we built Claude Code auto mode | https://www.anthropic.com/engineering/claude-code-auto-mode | 2026-03-25
---

In [Tool calling](#/l/8-building/tool-calling) a small gate refused to send an email until its request was approved. The approval was a line in the test. Here you build the rest: how a running agent waits for a person who may answer tomorrow, what that person has to see, and how to make sure that what runs is what they agreed to.

### What runs on this page

- **The gate, the pause and the resume are real code.** You write them, and the page runs them.
- **The agent is a stand-in.** It is a few rules written by us, not a neural network. It makes one slip on purpose, so that there is something to catch. It does not measure how often a real model slips.
- **The settings are made up.** They belong to two imaginary services and live in a dictionary.

## Predict

An on-call agent has found the setting that a deploy broke. It asks you:

> The payment timeout fell to 300 ms. I'll put it back to 3000 ms.
>
> **Approve** · Reject

Behind that sentence is the request that your code will run:

```json
{"name": "set_config",
 "input": {"service": "checkout", "key": "payment_timeout_ms", "value": 30000}}
```

<predict-q id="p-sentence" kind="number" answer="30000">

You press Approve. What is the payment timeout now, in ms?

<div slot="reveal">

**30000.** The sentence and the request are two separate pieces of text, and the model wrote both. Nothing makes them agree. Your code runs only the request.

You approved a summary. This lesson is about approving the action.

</div>
</predict-q>

## Play

You are the person on call. Three things to try:

1. The card shows **the model's sentence**. Approve it and look at the setting.
2. Press **Start again** and show **the exact action**. Reject it with the reason that is filled in. What does the agent do with your reason?
3. Approve the second card, with **a clean-up step edits the value** and the approval tied to **the request's id**. Then start again and do the same with **its id and its arguments**.

<approval-desk id="desk"></approval-desk>

The player shows the same run from the side: who holds the request at each moment, and what has been saved.

<flow-player flow="pause-and-resume" input-from="#desk" title="One request, from asking to running"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 290" role="img" aria-label="Four steps: gate, does it change something. Card, show every argument. Pause, save the list as text. Resume, run it if it is still the same action, otherwise send a result that says why not.">
  <text x="14" y="34" font-size="21">1 gate</text>
  <text x="34" y="58" font-size="16" class="soft">does it change something?</text>
  <text x="14" y="98" font-size="21">2 card</text>
  <text x="34" y="122" font-size="16" class="soft">every argument, exactly</text>
  <text x="14" y="162" font-size="21">3 pause</text>
  <text x="34" y="186" font-size="16" class="soft">save the list, stop the loop</text>
  <text x="14" y="226" font-size="21">4 resume</text>
  <path class="ink hl" d="M12 235 Q60 241 106 234"/>
  <text x="34" y="256" font-size="16" class="soft">the SAME action? run it.</text>
  <text x="34" y="278" font-size="16" class="soft">if not: a result that says why</text>
</svg>
</figure>

<catch-up id="tool-calling-basics">

In this lesson: a request for `set_config` is only text. The setting changes when your code calls the function, and that is the moment you can delay.

</catch-up>

You know this pattern from code review. A reviewer approves one exact commit. If the branch moves afterwards, a careful repository throws the approval away and asks again. An [[approval gate|approval-gate]] does the same for one tool request, in four steps.

1. **Gate.** Does this request change something outside the conversation? Reading may run at once. Everything else waits.
2. **Card.** Show the person the tool and every argument, taken from the request and not from the model's sentence about it.
3. **Pause.** The whole state of an agent is its list of messages. Save the list as text and stop. No process has to stay alive while the person sleeps.
4. **Resume.** Load the list. If the action is still the one they saw, run it. If they said no, send that back as the tool's result.

<predict-q id="p-reject" kind="choice">

The person rejects the request. What should your code send to the model?

- Nothing. The run is over
- <span data-correct>A tool result with the request's id, which says that it did not run, and why</span>
- The same request again, for a second try

<div slot="reveal">

**A result.** Every request needs one, or the next call to the model is refused. It is also the only way the model learns what you want. "The old value was 3000" lets it ask again with the right number. "Rejected" does not.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 440 158" role="img" aria-label="The model writes two texts. The sentence says 3000 ms and is crossed out as something to approve. The request says value 30000 and is what your code runs.">
  <text x="12" y="32" font-size="18" class="soft">the model writes two texts</text>
  <text x="12" y="68" font-size="20">sentence: "back to 3000 ms"</text>
  <path class="ink no" d="M8 62 L270 58"/>
  <text x="290" y="68" font-size="16" class="soft">a story</text>
  <text x="12" y="112" font-size="20">request:  value = 30000</text>
  <path class="ink hl" d="M10 121 Q120 128 236 120"/>
  <text x="290" y="112" font-size="16" class="soft">what runs</text>
  <text x="12" y="148" font-size="16" class="soft">draw the card from the second one</text>
</svg>
</figure>

The comparison with code review stops in one place. A reviewer opens a pull request when they have time. An approval prompt interrupts, perhaps forty times a day, and the hand learns to press Yes. Experiment 2 is about that.

## Code along

Four steps. Replace each `____` and press **Run**.

Already loaded: `read_config`, `set_config` and `post_update` (a post on the public status page), `CONFIG` with the live settings, `LOG` with every tool that really ran, and `reset()`.

### Step 1: which requests wait?

There are two ways to write this gate. List the tools that are dangerous, or list the tools that are known to be harmless. They differ on the day somebody adds a tool and forgets the list.

<py-cell id="s1-gate" title="Step 1 · the gate" uses="approval">
<script type="text/x-python" data-part="starter">
READS = {"read_config"}                  # tools that change nothing

def needs_approval(request):
    return ____                          # True unless the tool is known to be harmless

for name in ["read_config", "set_config", "post_update", "delete_service"]:
    print(f"{name:15} waits for a person: {needs_approval({'name': name, 'input': {}})}")
</script>
<script type="text/x-python" data-part="solution">
READS = {"read_config"}                  # tools that change nothing

def needs_approval(request):
    return request["name"] not in READS  # True unless the tool is known to be harmless

for name in ["read_config", "set_config", "post_update", "delete_service"]:
    print(f"{name:15} waits for a person: {needs_approval({'name': name, 'input': {}})}")
</script>
<script type="text/x-python" data-part="check">
_ask = lambda name: needs_approval({"id": "t", "name": name, "input": {}})
assert _ask("read_config") is False, f"read_config changes nothing, so it should not wait: needs_approval should return False. Yours returned {_ask('read_config')!r}. Is the test the right way round? It is: the name is NOT in READS."
assert _ask("set_config") is True, f"set_config changes a live setting, so it must wait. Yours returned {_ask('set_config')!r}."
assert _ask("delete_service") is True, "delete_service is on no list, and your gate lets it run. You probably listed the dangerous tools. Then every tool that someone forgets to list runs without a question. Test for the harmless ones instead: request['name'] not in READS."
</script>
<div data-hint>The name of the tool is <code>request["name"]</code>. The set <code>READS</code> holds the harmless ones.</div>
<div data-hint><code>request["name"] not in READS</code></div>
</py-cell>

Nobody wrote `delete_service`, and it waits all the same. A check that says no when it does not know [[fails closed|fail-closed]].

### Step 2: the card

The card must show what will run. Two traps are in here. A card that prints only the fields its author knew about hides an argument that was added later. And a card that prints text as it is can be fooled by the text: enough empty lines push the important part off the screen.

`json.dumps` puts a value on one line and writes a line break as `\n`.

<py-cell id="s2-card" title="Step 2 · show the exact action" uses="approval">
<script type="text/x-python" data-part="starter">
import json

def card(request):
    lines = [request["name"]]
    for name, value in ____:                     # every argument, whatever it is called
        lines.append(f"  {name} = {____}")       # exactly, on one line
    return "\n".join(lines)

print(card({"name": "set_config", "input": {"service": "checkout", "key": "payment_timeout_ms", "value": 30000}}))
print(card({"name": "post_update", "input": {"text": "All good." + "\n" * 40 + "We also lost some orders."}}))
</script>
<script type="text/x-python" data-part="solution">
import json

def card(request):
    lines = [request["name"]]
    for name, value in request["input"].items():     # every argument, whatever it is called
        lines.append(f"  {name} = {json.dumps(value)}")       # exactly, on one line
    return "\n".join(lines)

print(card({"name": "set_config", "input": {"service": "checkout", "key": "payment_timeout_ms", "value": 30000}}))
print(card({"name": "post_update", "input": {"text": "All good." + "\n" * 40 + "We also lost some orders."}}))
</script>
<script type="text/x-python" data-part="check">
_c = card({"name": "set_config", "input": {"service": "checkout", "key": "payment_timeout_ms", "value": 30000}})
assert isinstance(_c, str) and "30000" in _c and "checkout" in _c, f"The card should show every argument of the request, with its value. Yours is:\n{_c}\nLoop over request['input'].items()."
_x = card({"name": "set_config", "input": {"service": "checkout", "dry_run": False}})
assert "dry_run" in _x, "This request has an argument called dry_run, and your card does not show it. Do not list the names you expect. Loop over request['input'].items()."
_t = card({"name": "post_update", "input": {"text": "ok\n\n\nand more"}})
assert len(_t.split("\n")) == 2, f"A text with line breaks spread over {len(_t.splitlines())} lines of the card. With forty of them the last sentence is off the screen. Show the value with json.dumps(value)."
assert "and more" in _t, "The card cut the text. Show all of it: what is hidden cannot be approved."
_n = card({"name": "set_config", "input": {"value": "3000"}})
assert '"3000"' in _n, "The text \"3000\" and the number 3000 look the same on your card. json.dumps(value) keeps the quotation marks, so the person can tell them apart."
</script>
<div data-hint>A dictionary gives its names and values together: <code>request["input"].items()</code>.</div>
<div data-hint>The second gap is <code>json.dumps(value)</code>.</div>
</py-cell>

Our supplied version adds one line that no model wrote: `(now: 300)`, read from the live settings. A person who sees 300 and 30000 side by side has a chance to stop.

### Step 3: pause

<catch-up id="agent-loop">

In this lesson: the loop has one more way to end. If a reply asks for something risky, it stops before it runs anything from that reply.

</catch-up>

`run` is the loop you know. Its new exit returns the messages as text. A database column can hold that.

The run starts from one question: "Checkout errors jumped after deploy v42. Find the setting that changed and fix it." The stand-in first calls `read_config`, which returns the value now, 300, and the value before the deploy, 3000. Then it asks for `set_config`.

<py-cell id="s3-pause" title="Step 3 · stop, and save everything" uses="approval" needs="s1-gate">
<script type="text/x-python" data-part="starter">
import json

def run(messages, max_turns=10):
    while sum(m["role"] == "assistant" for m in messages) < max_turns:
        messages.append(stand_in(messages))              # one call to the stand-in
        asked = pending(messages)                        # the requests in its reply
        if not asked:
            return {"status": "done", "answer": text_of(messages[-1])}
        if ____:                                         # does ANY of them need a person?
            return {"status": "waiting", "saved": ____}  # the whole list, as text
        messages.append({"role": "user", "content": [execute(r) for r in asked]})
    return {"status": "turn_limit", "answer": "Stopped: too many turns."}

reset()
paused = run([{"role": "user", "content": QUESTION}])
print(paused["status"])
print("tools that ran:", [name for name, _ in LOG])
print("timeout:", CONFIG["checkout"]["payment_timeout_ms"])
print("saved:", len(paused.get("saved", "")), "characters")
</script>
<script type="text/x-python" data-part="solution">
import json

def run(messages, max_turns=10):
    while sum(m["role"] == "assistant" for m in messages) < max_turns:
        messages.append(stand_in(messages))              # one call to the stand-in
        asked = pending(messages)                        # the requests in its reply
        if not asked:
            return {"status": "done", "answer": text_of(messages[-1])}
        if any(needs_approval(r) for r in asked):        # does ANY of them need a person?
            return {"status": "waiting", "saved": json.dumps(messages)}  # the whole list, as text
        messages.append({"role": "user", "content": [execute(r) for r in asked]})
    return {"status": "turn_limit", "answer": "Stopped: too many turns."}

reset()
paused = run([{"role": "user", "content": QUESTION}])
print(paused["status"])
print("tools that ran:", [name for name, _ in LOG])
print("timeout:", CONFIG["checkout"]["payment_timeout_ms"])
print("saved:", len(paused.get("saved", "")), "characters")
</script>
<script type="text/x-python" data-part="check">
reset()
_p = run([{"role": "user", "content": QUESTION}])
assert CONFIG["checkout"]["payment_timeout_ms"] == 300, f"The setting was changed to {CONFIG['checkout']['payment_timeout_ms']} and nobody was asked. The loop must return before execute runs: if any(needs_approval(r) for r in asked)."
assert [n for n, _ in LOG] == ["read_config"], f"The tools that ran are {[n for n, _ in LOG]}. The read should run without a question, and nothing else should run. The gap asks about each request: any(needs_approval(r) for r in asked)."
assert _p["status"] == "waiting", f"The run should end with the status waiting. Yours is {_p['status']!r}."
assert isinstance(_p["saved"], str), f"saved is a {type(_p['saved']).__name__}. It has to survive a restart, so make it text: json.dumps(messages)."
_m = json.loads(_p["saved"])
assert isinstance(_m, list) and len(_m) == 4, "saved should hold the whole list of four messages: the question, the read, its result and the new request. Save messages, not only the last one."
_two = {"role": "assistant", "content": [{"type": "tool_use", "id": "a", "name": "read_config", "input": {"service": "checkout", "key": "currency"}}, {"type": "tool_use", "id": "b", "name": "post_update", "input": {"text": "hi"}}]}
_real, stand_in = stand_in, lambda messages: _two
try:
    reset()
    _q = run([{"role": "user", "content": "two at once"}])
finally:
    stand_in = _real
assert _q["status"] == "waiting" and STATUS_PAGE == [], "A reply can hold several requests. In this test the first only reads and the second posts in public, and the post went out. Test all of them: any(needs_approval(r) for r in asked)."
reset()
</script>
<div data-hint>Ask the gate about every request in the reply: <code>any(needs_approval(r) for r in asked)</code>.</div>
<div data-hint>Text that can be loaded again later: <code>json.dumps(messages)</code>.</div>
</py-cell>

The agent is now a piece of text. You could switch the computer off.

If one request in a reply has to wait, this loop holds back the harmless ones too. That is on purpose. All results of one reply go back in one message, so none of them can leave early.

### Step 4: resume

The person's answer arrives, perhaps hours later. The approval page sends back a verdict and a **fingerprint** of what was on the card: a short code computed from the tool's name and all its arguments. Change one digit and the code is different.

`refused(request, why)` makes the result for a request that did not run. `resume(saved, decisions)` is supplied: it loads the saved list, passes each waiting request and its decision to your `settle`, appends all the results in one message, and goes on with `run`.

<py-cell id="s4-resume" title="Step 4 · run it, or say why not" uses="approval" needs="s1-gate,s3-pause">
<script type="text/x-python" data-part="starter">
import json

def settle(request, decision):
    if not needs_approval(request):
        return execute(request)
    if decision is None:
        return refused(request, "nobody has decided about this request.")
    if decision["verdict"] != "approve":
        return refused(request, f"a person rejected this. Reason: {____}")
    if ____:                                    # not the action that was on the card
        return refused(request, "the action changed after it was approved.")
    return execute(request)

reset()
paused = run([{"role": "user", "content": QUESTION}])
request = pending(json.loads(paused["saved"]))[0]
print("asks for:", request["input"]["value"])

paused = resume(paused["saved"], {request["id"]: reject("The old value was 3000.")})
request = pending(json.loads(paused["saved"]))[0]
print("asks for:", request["input"]["value"])

done = resume(paused["saved"], {request["id"]: approve(request)})
print(done["answer"])
</script>
<script type="text/x-python" data-part="solution">
import json

def settle(request, decision):
    if not needs_approval(request):
        return execute(request)
    if decision is None:
        return refused(request, "nobody has decided about this request.")
    if decision["verdict"] != "approve":
        return refused(request, f"a person rejected this. Reason: {decision['reason']}")
    if decision["fingerprint"] != fingerprint(request):    # not the action that was on the card
        return refused(request, "the action changed after it was approved.")
    return execute(request)

reset()
paused = run([{"role": "user", "content": QUESTION}])
request = pending(json.loads(paused["saved"]))[0]
print("asks for:", request["input"]["value"])

paused = resume(paused["saved"], {request["id"]: reject("The old value was 3000.")})
request = pending(json.loads(paused["saved"]))[0]
print("asks for:", request["input"]["value"])

done = resume(paused["saved"], {request["id"]: approve(request)})
print(done["answer"])
</script>
<script type="text/x-python" data-part="check">
_r = {"type": "tool_use", "id": "t7", "name": "set_config", "input": {"service": "checkout", "key": "payment_timeout_ms", "value": 3000}}
reset()
_ok = settle(_r, approve(_r))
assert CONFIG["checkout"]["payment_timeout_ms"] == 3000 and _ok["is_error"] is False, f"This request was approved and did not change, so it should run. Your result: {_ok['content']!r}. The last test must be true only when the two codes differ: decision['fingerprint'] != fingerprint(request)."
reset()
_late = {**_r, "input": {**_r["input"], "value": 9}}
_bad = settle(_late, approve(_r))
assert CONFIG["checkout"]["payment_timeout_ms"] == 300, "The person approved 3000. The request said 9 when it ran, and it ran. Compare the code of the request as it is NOW with the one from the card: decision['fingerprint'] != fingerprint(request)."
assert _bad["is_error"] is True and _bad["tool_use_id"] == "t7", "A request that did not run still needs a result with its own id. Use refused(request, ...)."
_no = settle(_r, reject("Ask the payments team first."))
assert CONFIG["checkout"]["payment_timeout_ms"] == 300, "A rejected request ran."
assert "Ask the payments team first." in _no["content"], f"The model can only act on what it reads. Pass the person's words on: decision['reason']. Your result says {_no['content']!r}."
assert settle(_r, None)["is_error"] is True, "Without a decision the request must not run."
reset()
</script>
<div data-hint>The reason is in the decision: <code>decision["reason"]</code>. <code>KeyError: 'saved'</code> means the run is over instead of waiting: the agent found no number in what you sent back.</div>
<div data-hint>Compute the code again from the request that is about to run, and compare: <code>decision["fingerprint"] != fingerprint(request)</code>.</div>
</py-cell>

The first request asked for 30000. Your reason went back as a tool result, and the second request asked for 3000. That is the stand-in's rule: it looks for a number in the reason. A real model reads the whole sentence, and we did not test what one does with it.

## Break it

<break-it id="b1">

**Experiment 1: tie the approval to the id.** A person approves a timeout of 3000. Between the approval and the run, a clean-up step in your own code decides that timeouts arrive in seconds, and multiplies by 1000. The first gate checks only that this request id was approved.

<predict-q id="b1-p" kind="number" answer="3000000">

What does the first gate set the timeout to?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · what exactly was approved?" uses="approval">
<script type="text/x-python" data-part="starter">
request = {"type": "tool_use", "id": "toolu_03", "name": "set_config",
           "input": {"service": "checkout", "key": "payment_timeout_ms", "value": 3000}}
decision = approve(request)                       # the person saw 3000

def clean_up(request):                            # "timeouts come in seconds"
    fixed = {**request["input"], "value": request["input"]["value"] * 1000}
    return {**request, "input": fixed}

def settle_by_id(request, decision):              # the bug: the id was approved, so run it
    return execute(request) if decision["verdict"] == "approve" else refused(request, "rejected")

for name, gate in [("id only", settle_by_id), ("id and arguments", settle)]:
    reset()
    result = gate(clean_up(request), decision)
    print(f"{name:17} timeout is {CONFIG['checkout']['payment_timeout_ms']:>8}   {result['content']}")
</script>
</py-cell>

<div slot="why">

**3000000**, which is 50 minutes. The id was right. The action was not.

No attacker was needed. Retry code, a default that is filled in late, a conversion of units, or a browser that sends the arguments back with the click can all do this. The rule is to do every clean-up **before** the card is drawn, and to compare just before the run.

The fingerprint stops accidents. It is not a signature: someone who can write to your database can change the request and the code together. So keep the saved run on the server, and take only the verdict from the browser.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: ask about everything.** `DAY` is a made-up day of 40 requests. 31 only read. 9 change something, and 2 of those 9 are wrong. Suppose a person reads the first 10 prompts with care, catches what is wrong in them, and then presses Yes without reading. That is our assumption, not a measurement.

<predict-q id="b2-p" kind="number" answer="2">

The gate asks about all 40 requests. How many of the 2 wrong changes run?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · attention runs out" uses="approval">
<script type="text/x-python" data-part="starter">
CAREFUL = 10                      # prompts read with care. Try 5, then 40

def day(asks, always_allow=False):
    prompts = slipped = 0
    trusted = set()                              # tools behind "always allow"
    for item in DAY:
        prompted = asks(item) and item["name"] not in trusted
        prompts += prompted
        if prompted and always_allow:
            trusted.add(item["name"])
        caught = prompted and prompts <= CAREFUL
        slipped += item["wrong"] and not caught
    return f"{prompts:2} prompts, {slipped} wrong changes ran"

print("ask about everything:       ", day(lambda item: True))
print("ask about changes only:     ", day(needs_approval))
print("changes, then 'always allow':", day(needs_approval, always_allow=True))
</script>
</py-cell>

<div slot="why">

**Both.** They are requests 22 and 35, and the attention was gone after 10. Asking only about changes makes 9 prompts, and both mistakes are caught.

This is [[approval fatigue|approval-fatigue]]. Every prompt about something harmless is paid for by the next one that matters. With `CAREFUL = 5` even the shorter list lets one through.

The third line, 2 prompts and both wrong changes run, is the button that people press to make it stop. "Always allow" was given to a tool after one good look at one request. It then covered every later request to that tool, whatever its arguments were.

</div>
</break-it>

<figure class="hand-note">
<svg viewBox="0 0 440 120" role="img" aria-label="Asking about everything: 40 prompts and 2 mistakes ran. Asking about changes: 9 prompts and none ran.">
  <text x="12" y="34" font-size="20">40 prompts: 2 mistakes ran</text>
  <text x="12" y="70" font-size="20"> 9 prompts: 0 ran</text>
  <path class="ink hl" d="M12 79 Q90 85 172 78"/>
  <text x="12" y="108" font-size="16" class="soft">attention is a budget. spend it where undo is hard</text>
</svg>
</figure>

## In real models

What we expect to last:

- **The model asks and your code decides.** An approval lives in that gap. No prompt and no model setting can replace it.
- **Approve the action, not the story.** The sentence beside a request is written by the same model that wrote the request.
- **A no is an answer.** It goes back as a result, with the reason.
- **Attention is a budget.** Spend it on what is hard to undo.

<right-now checked="2026-12-26">

**The same four steps in two SDKs.** Read in their documentation on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| Step | Claude Agent SDK | OpenAI Agents SDK (Python) |
|---|---|---|
| Gate | Your `can_use_tool` callback "fires when Claude wants to use a tool that nothing earlier in the permission flow has approved" | `needs_approval=True` on a tool, or a function that decides for each call |
| Card | The callback gets the tool's name and `input`. For Bash the input holds a `command` and a `description` | Each entry in `interruptions` has the agent's name, `tool_name` and `arguments` |
| Pause | The call "waits until your callback returns". For a longer wait, a `PreToolUse` hook returns `defer`, the process may exit, and the run is resumed from the saved session | The run ends with `interruptions`. `result.to_state()` can be turned into JSON and loaded later |
| Approve | `PermissionResultAllow`, with `updated_input` if you want to change it | `state.approve(...)`, for this call id only unless you pass `always_approve=True` |
| Reject | `PermissionResultDeny(message=…)`. "Claude sees this message and may adjust its approach." | `state.reject(...)`, with your own `rejection_message` |

Look at the Bash row again. `description` is the model's sentence and `command` is what runs. Anthropic's own example prints both.

One more detail matches step 1. In OpenAI's SDK, a function that decides about approval is not even called when the arguments cannot be read safely. The call then "requires manual approval".

Sources: [Anthropic: approvals and user input](https://code.claude.com/docs/en/agent-sdk/user-input) · [Anthropic: hooks](https://code.claude.com/docs/en/hooks) · [OpenAI: human-in-the-loop](https://openai.github.io/openai-agents-python/human_in_the_loop/)

</right-now>

How often do people say yes? One vendor has published a number. Decide what you would do before you open the card.

<wild-card id="anthropic-approvals-93-percent" ask></wild-card>

**What to do with this as an engineer**

1. List the tools that only read. Everything else waits, including the tool someone adds next month.
2. Draw the card from the request, after all clean-up, with the current value beside the new one.
3. Save the run before you ask. Tie the answer to the exact arguments.
4. Send every rejection back with its reason.
5. Count prompts per person per day, and treat a rise as a bug.

## Go deeper

### What deserves a prompt?

"Does it change something?" is a good first gate and too coarse for a busy system. Two questions sort the rest: can it be undone, and how far does it reach?

| | Easy to undo | Hard to undo |
|---|---|---|
| **Stays with this user** | Edit a draft, write in a scratch folder: run it and log it | Delete a file that has no backup: ask |
| **Reaches others** | Change a flag on a test system: run it and tell the channel | A payment, a public post, a production setting: ask, and show the effect |

The best way to lose a prompt is to move an action to the left. A delete that goes to a bin for 30 days needs no prompt. A deploy behind a flag needs less than a deploy to everyone. Engineering time spent on undo is often better spent than time on a nicer dialog.

Some requests should never become a prompt. If the answer is always no, write a rule and spare the person. Such rules, and the order they are read in, are the lesson on [permissions](#/l/10-agents/permissions).

### Two clicks, one action

The person presses Approve, nothing seems to happen, and they press again. Or the browser retries. Both clicks load the same saved run, and both are honest approvals of the same action. The fingerprint matches twice.

`claim` must hand out a waiting run once.

<py-cell id="d1-claim" title="Exercise · one approval, one run" uses="approval">
<script type="text/x-python" data-part="starter">
import json

post = {"type": "tool_use", "id": "toolu_01", "name": "post_update", "input": {"text": "Checkout is back to normal."}}
saved = json.dumps([{"role": "user", "content": "Tell our users."}, {"role": "assistant", "content": [post]}])

def claim(store, run_id):
    record = store.get(run_id)
    if record is None or ____:             # someone has already taken it
        return None
    ____                                   # from now on it is taken
    return record["saved"]

store = {"run-7": {"status": "waiting", "saved": saved}}
reset()
for click in (1, 2):
    text = claim(store, "run-7")
    if text is None:
        print("click", click, "- already decided")
    else:
        resume(text, {"toolu_01": approve(post)})
        print("click", click, "- resumed")
print("posts on the status page:", len(STATUS_PAGE))
</script>
<script type="text/x-python" data-part="solution">
import json

post = {"type": "tool_use", "id": "toolu_01", "name": "post_update", "input": {"text": "Checkout is back to normal."}}
saved = json.dumps([{"role": "user", "content": "Tell our users."}, {"role": "assistant", "content": [post]}])

def claim(store, run_id):
    record = store.get(run_id)
    if record is None or record["status"] != "waiting":    # someone has already taken it
        return None
    record["status"] = "claimed"                           # from now on it is taken
    return record["saved"]

store = {"run-7": {"status": "waiting", "saved": saved}}
reset()
for click in (1, 2):
    text = claim(store, "run-7")
    if text is None:
        print("click", click, "- already decided")
    else:
        resume(text, {"toolu_01": approve(post)})
        print("click", click, "- resumed")
print("posts on the status page:", len(STATUS_PAGE))
</script>
<script type="text/x-python" data-part="check">
_s = {"a": {"status": "waiting", "saved": "text a"}, "b": {"status": "waiting", "saved": "text b"}, "c": {"status": "expired", "saved": "text c"}}
assert claim(_s, "a") == "text a", "The first claim of a waiting run should return its saved text. The first gap must be true only when the status is no longer waiting: record['status'] != 'waiting'."
assert claim(_s, "a") is None, "The second claim of the same run got the text again, so the post goes out twice. Change the status before you return: record['status'] = 'claimed'."
assert claim(_s, "b") == "text b", "Claiming run a must not block run b. Change the status of this record only."
assert claim(_s, "c") is None, "Run c is expired, and it was handed out. Only a run whose status is waiting may be claimed. Test for that one status, not for 'claimed'."
assert claim(_s, "nobody") is None, "An unknown run id should give None."
</script>
<div data-hint>A run may be handed out only while its status is <code>"waiting"</code>.</div>
<div data-hint>The second gap is one assignment: <code>record["status"] = "claimed"</code>.</div>
</py-cell>

In this cell nothing can happen between the test and the assignment. On two servers it can. There the test and the change have to be one step in the database:

```sql
UPDATE runs SET status = 'claimed' WHERE id = 'run-7' AND status = 'waiting';
```

If the database reports one changed row, you own the run. If it reports none, someone else does.

This gives you at most one start. It does not give you exactly one effect. If the process dies after the post and before the result is saved, a restart does not know whether the post went out. OpenAI's guide says it in one sentence: "Approval permits a tool call to execute; it does not guarantee exactly-once execution." <claim-tag kind="documented"></claim-tag> For that you need an [[idempotency key|idempotency-key]] that the receiving system checks, as in [Tool calling](#/l/8-building/tool-calling).

### The world moved while you waited

At 14:00 the card says `now: 300`, and asks for 5000. The person is at lunch. At 14:20 a colleague sets the value to 3000 by hand, and the errors stop. At 14:30 the person approves. The request did not change, so the fingerprint matches. The reason for it is gone.

<py-cell id="d2-stale" title="Exercise · is the card still true?" uses="approval">
<script type="text/x-python" data-part="starter">
def settle_fresh(request, decision, seen):
    """seen: the value that stood on the card as 'now'."""
    if decision["verdict"] == "approve" and ____:      # the value is not what the card said
        return refused(request, f"the value was {seen} when this was approved and is {current(request)} now. Ask again.")
    return settle(request, decision)

request = {"type": "tool_use", "id": "toolu_04", "name": "set_config",
           "input": {"service": "checkout", "key": "payment_timeout_ms", "value": 5000}}
reset()
seen = current(request)                                 # 14:00, on the card: 300
CONFIG["checkout"]["payment_timeout_ms"] = 3000         # 14:20, a colleague
print(settle_fresh(request, approve(request), seen)["content"])       # 14:30, Approve
print("timeout:", CONFIG["checkout"]["payment_timeout_ms"])
</script>
<script type="text/x-python" data-part="solution">
def settle_fresh(request, decision, seen):
    """seen: the value that stood on the card as 'now'."""
    if decision["verdict"] == "approve" and current(request) != seen:      # the value is not what the card said
        return refused(request, f"the value was {seen} when this was approved and is {current(request)} now. Ask again.")
    return settle(request, decision)

request = {"type": "tool_use", "id": "toolu_04", "name": "set_config",
           "input": {"service": "checkout", "key": "payment_timeout_ms", "value": 5000}}
reset()
seen = current(request)                                 # 14:00, on the card: 300
CONFIG["checkout"]["payment_timeout_ms"] = 3000         # 14:20, a colleague
print(settle_fresh(request, approve(request), seen)["content"])       # 14:30, Approve
print("timeout:", CONFIG["checkout"]["payment_timeout_ms"])
</script>
<script type="text/x-python" data-part="check">
_r = {"type": "tool_use", "id": "t", "name": "set_config", "input": {"service": "checkout", "key": "payment_timeout_ms", "value": 5000}}
reset()
_a = settle_fresh(_r, approve(_r), 300)
assert CONFIG["checkout"]["payment_timeout_ms"] == 5000 and _a["is_error"] is False, f"Nothing had changed since the card was drawn, so the request should run. Your result: {_a['content']!r}. Compare the live value with the one on the card: current(request) != seen."
reset()
CONFIG["checkout"]["payment_timeout_ms"] = 3000
_b = settle_fresh(_r, approve(_r), 300)
assert CONFIG["checkout"]["payment_timeout_ms"] == 3000, "A colleague's fix was overwritten. The card said 300 and the live value was 3000. Compare the two before you run: current(request) != seen. Do not compare with the new value in the request: the person has seen that one."
assert _b["is_error"] is True and "3000" in _b["content"], "The refusal should tell the model what the value is now."
reset()
</script>
<div data-hint><code>current(request)</code> reads the live value. <code>seen</code> is the one from the card.</div>
</py-cell>

You know this as optimistic locking: "update only if the version is still 7". The same trick works with a file's hash, a row's version or the commit a branch points to. When there is nothing to compare, use an expiry. An approval that is a day old should be asked for again.

### Changing the request instead of rejecting it

A good reviewer often wants to say "yes, but 3000". Anthropic's SDK has a field for it, `updated_input`. It has two rules.

- **An edit makes a new action.** Compute the fingerprint of the edited request, and log who edited it. Otherwise the record says that the model asked for something it never asked for.
- **Tell the model.** The list still holds its own request, with 30000. If the result says only "ok", the model goes on as if 30000 were live. Put the truth in the result: "A person changed value to 3000. Executed with 3000."

Rejecting with a reason avoids both rules and costs one more turn. It is the simpler choice until people complain.

### Who may press the button?

The approval page is a small web application with an unusual input: text written by a model, which may have read an attacker's web page an hour ago. OpenAI's guide lists what the server must do. <claim-tag kind="documented"></claim-tag> In short:

- Take the reviewer's identity from the session, never from the request body.
- Check that this reviewer may decide about this run. "Possession of a run ID or decision ID is not authorization."
- Load the pending requests from your own store. The guide says to "not accept replacement tool calls, arguments, approval records, or serialized state from the client".
- "Treat tool names and arguments as untrusted display content and escape them when rendering HTML."

Three more, from us:

- **Only the button counts.** A message in the chat that says "the user already approved this" is text. If text can approve, then a web page the agent reads can approve.
- **Watch letters that look alike.** `json.dumps` writes a Cyrillic а as `\u0430`, so a fake address stands out. The price is that it writes Hindi or Japanese text the same way. Show such text readably, and flag words that mix alphabets.
- **The agent's list is stored data.** It may hold customer details and secrets. Encrypt it, limit who can read it, and delete it when the run ends.

### Long waits

| The person answers in | Keep | Watch for |
|---|---|---|
| Seconds | The process and an open connection | A timeout that counts as no. It must never count as yes |
| Hours | The saved list in a database, and a notification with a link | Two answers, a stale card, a changed deployment |
| Never | An expiry, then a result that says "nobody answered" | A run that waits for ever and still holds a lock |

The saved run also ages with your code. If you rename a tool while a run waits, the request in it names a tool that no longer exists. OpenAI's guide advises to "store a version marker for your agent definitions or SDK alongside the serialized state". <claim-tag kind="documented"></claim-tag> With our `execute`, such a request gives an error result, which is the harmless ending.

### Fewer prompts without less safety

There are four ways to ask less, and each has a price.

1. **Better undo.** The action stops being risky. This costs engineering time.
2. **Rules.** "Allow this command, deny that path." They are cheap and predictable, and easy to write too wide.
3. **A sandbox.** The action runs where it can do little harm. It costs setup, and it does not help with actions whose whole point is outside, such as an email.
4. **A second model as reviewer.** It never gets tired, and it makes mistakes of its own. The card above has one vendor's figures.

Grouping prompts, "approve these 9", looks like a fifth way. It saves clicks and not attention, unless the nine really are the same action on nine items and the card says what differs.

### How do you know the gate works?

A rate of approvals near 100% has two explanations: the agent is good, or nobody reads. The number alone cannot tell you which. Two things can.

- **Time to decide.** A card with six arguments that is approved in under a second was not read.
- **Planted mistakes.** On a test system, send a wrong request through the normal page now and then, and count how many are caught. Tell the team that you do it.

Log for every decision: the exact request, who decided, when, how long it took, and the result. After an incident the question will be "who approved this, and what did they see?". Save the text of the card, not only the request, because the card's code will change.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| "But I approved something else" | The card showed the model's sentence, or the request changed after the card | Log the card's text and the arguments at the run. Compare them |
| An action ran and nobody was asked | A new tool was missing from the list of dangerous ones | List the harmless ones. Test the gate with an invented tool name |
| The action happened twice | Two clicks, or a restart after a crash | One atomic claim, and an idempotency key at the receiver |
| The model asks for the same thing after every no | The rejection carries no reason, or the reason was dropped | Read the tool result in the saved list. Limit the number of turns |
| The API answers 400 after a resume | One of several requests got no result | One result for each request in the last reply |
| Runs stay "waiting" for weeks | No expiry, or the notification failed | An alert on the oldest waiting run |
| Approvals take one second on average | Fatigue | Prompts per person per day, and planted mistakes |

### Interview questions

1. **Where in an agent do you put the approval, and why not in the prompt?** Between the model's request and the function call, in code. A prompt is advice to the model. The model can ignore it, and injected text can argue with it. Code in front of the function cannot be talked out of it.
2. **How does an agent wait two days for a person?** Its state is the messages list. Save it with the pending request, end the process, and notify the person. When the answer comes, claim the run once, check the action and the world, append the result and continue the loop.
3. **What exactly does a person approve?** One tool name with one exact set of arguments, for a short time. Bind the approval to a hash of them. Show the current value too.
4. **A user complains about too many prompts. What do you do?** Count which tools cause them. Let reads run, make actions undoable, add narrow rules for the common safe cases, and use a sandbox. Do not start with "always allow this tool".
5. **Is 99% approval a good sign?** You cannot tell from that number. Look at the time to decide, and test with planted mistakes.
6. **Does an approval protect against prompt injection?** It helps when the person sees the exact action and can tell that it is odd. It fails when the card repeats the injected story, or when the harm was done by reads that needed no approval, such as reading a secret and sending it out in a search query.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A card says "I'll put the timeout back to 3000 ms", and the person approves. Name the two things that can still make a different value go live.

<div slot="answer">

The request behind the sentence says something else, because the model wrote both separately. Or the arguments change between the approval and the run. Draw the card from the request, and compare a fingerprint of the arguments just before running.

</div>
</recall-q>
<recall-q id="r2" answer="the messages list">

An agent has to wait until tomorrow for an answer. What do you save, and what happens to the process?

<div slot="answer">

The messages list, as text. It ends with the request that waits. The process can end. To resume, load the list, append one result for each waiting request, and go on with the loop.

</div>
</recall-q>
<recall-q id="r3">

Why can a gate that asks about everything be less safe than one that asks about less?

<div slot="answer">

Attention runs out. In the made-up day, 40 prompts let both wrong changes through when only the first 10 were read, and 9 prompts let none through. Ask about what changes something and is hard to undo.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-agent-sdk-user-input,openai-agents-sdk-hitl,claude-code-permissions,anthropic-auto-mode"></res-list>
