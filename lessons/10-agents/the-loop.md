---
id: 10-agents/the-loop
title: The loop
build: An agent from scratch on the real message format. It keeps every reply whole, returns one result per request under its own id, passes failures back to the model, and can be stopped, saved and continued, because all of its state is one list.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["agent-loop", "tool-calling-basics", "stateless-api", "stop-reason"]
widget: the-loop
sources:
  - Anthropic, Building effective agents | https://www.anthropic.com/engineering/building-effective-agents | 2024-12-19
  - Anthropic, How tool use works | https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works | opened 2026-12-26
  - Anthropic, Handle tool calls | https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls | opened 2026-12-26
  - Anthropic, Stop reasons and fallback | https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons | opened 2026-12-26
  - Anthropic, Agent SDK, How the agent loop works | https://code.claude.com/docs/en/agent-sdk/agent-loop | opened 2026-12-26
  - OpenAI, Unrolling the Codex agent loop | https://openai.com/index/unrolling-the-codex-agent-loop/ | 2026-01-23
  - OpenAI, Function calling | https://developers.openai.com/api/docs/guides/function-calling | opened 2026-12-26
  - OpenAI, Conversation state | https://developers.openai.com/api/docs/guides/conversation-state | opened 2026-12-26
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-26
  - OpenAI, GPT-6 Luna | https://developers.openai.com/api/docs/models/gpt-6-luna | opened 2026-12-26
---

[An agent in 40 lines](#/l/0-start/agent-loop-in-40-lines) showed you the shape of an [[agent]]: call the model, run the tool it asks for, send the result, repeat. A helper called `chat()` hid the message format. Here you take the helper away. You build the loop on the JSON that really travels, and you find out where a running agent lives: in one list that you own.

### What runs on this page

- **The loop is real.** You write it, and the page runs it.
- **The model is a stand-in.** It is about 90 lines of rules written by us, not a neural network. It takes and returns JSON in the shape of Anthropic's Messages API, checks the main pairing rules, and reads nothing but the list you send. Its sentences are ours. They are not what Claude or GPT would say.
- **The tools read a made-up record** of three services: `checkout`, `billing` and `search`.
- **One optional cell**, under "In real models", can call a real model with your key. We had no key, so we have not run that part.

## Predict

An agent on server A is asked "Why is checkout failing?". It calls the model four times, runs four tools and answers. Then server A is switched off. The user asks a second question: "When did it start?". Server B has the same code and the same tools.

<predict-q id="p-state" kind="choice">

What must server B receive to carry on as if nothing had happened?

- The id of the run, so that the model can remember it
- The variables of the loop on server A
- <span data-correct>The list of messages, and nothing else</span>
- Nothing: the model saw the first question

<div slot="reveal">

**The list of messages.** The model keeps nothing between calls, and the loop has no state of its own. Everything the agent has done is in the list: each question, each reply, each tool result. Move the list and you have moved the agent. You will do that in step 4.

Some APIs can store the list for you and give you an id for it. It is still the list that the model reads. Go deeper compares the two.

</div>
</predict-q>

## Play

This is an on-call helper. It has three tools: `error_rate`, `list_deploys` and `read_config`. Three things to try:

1. Press **Ask**. Open messages 2 and 3 in the list. What ties each result to its request?
2. Ask **When did it start?** on the same list. Then press **Start a new list** and ask it again.
3. On a new list, switch the failed tool to **"Error: failed"** and ask about checkout. What is missing from the answer?

<loop-bench id="bench"></loop-bench>

The player shows the last question you asked, one step at a time. Watch the list on the left. Click a message to see its JSON.

<flow-player flow="loop-list" input-from="#bench" title="The list grows, and the model reads all of it"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 290" role="img" aria-label="The state of an agent is the list. The model is a function from the list to a reply. The loop is a function that makes the list longer.">
  <text x="14" y="32" font-size="22">the agent IS the list</text>
  <path class="ink hl" d="M12 42 Q110 49 214 41"/>
  <text x="14" y="84" font-size="19">model:  list</text>
  <path class="ink" d="M124 78 L150 78 M142 72 L152 78 L142 84"/>
  <text x="162" y="84" font-size="19">reply</text>
  <text x="14" y="122" font-size="19">tools:  reply</text>
  <path class="ink" d="M130 116 L156 116 M148 110 L158 116 L148 122"/>
  <text x="168" y="122" font-size="19">results</text>
  <text x="14" y="160" font-size="19">loop:  list</text>
  <path class="ink" d="M112 154 L138 154 M130 148 L140 154 L130 160"/>
  <text x="150" y="160" font-size="19">longer list</text>
  <text x="14" y="206" font-size="16" class="soft">save the list: paused</text>
  <text x="14" y="230" font-size="16" class="soft">load it elsewhere: moved</text>
  <text x="14" y="254" font-size="16" class="soft">copy it: two agents</text>
</svg>
</figure>

<catch-up id="agent-loop">

In this lesson: four calls to the model for one question about `checkout`. The first reply asks for two tools at once, so there are four tool runs, not three.

</catch-up>

Here is the run about checkout, as it is on the wire. Each message has a role and a content. The content is a string, or a list of [[content blocks|content-block]].

| | Role | Content | Written by |
|---|---|---|---|
| 1 | `user` | the question | you |
| 2 | `assistant` | `text`, `tool_use` 01 (`error_rate`), `tool_use` 02 (`list_deploys`) | the model |
| 3 | `user` | `tool_result` for 01, `tool_result` for 02 | your code |
| 4 | `assistant` | `text`, `tool_use` 03 | the model |
| 5 | `user` | `tool_result` for 03, marked as an error | your code |
| 6 | `assistant` | `text`, `tool_use` 04 | the model |
| 7 | `user` | `tool_result` for 04 | your code |
| 8 | `assistant` | `text` | the model |

Tool results travel in a message whose role is `user`. In Anthropic's format there are only two sides: the model, and everything that is not the model.

<predict-q id="p-sent" kind="number" answer="7">

The loop called the model four times. How many messages did the fourth call send?

<div slot="reveal">

**7.** The calls sent 1, 3, 5 and 7 messages. Each round adds two: the reply, and one message with all its results. That is true however many tools a reply asks for.

</div>
</predict-q>

Four rules keep the list valid and useful:

1. **Keep each reply whole.** Append its content unchanged, requests included.
2. **Answer every request, by id, in the very next message.** All results of one reply go in one message.
3. **A failure is a result.** The model reads what went wrong and decides what to do.
4. **Only append.** The list is a log of what happened.

<figure class="hand-note">
<svg viewBox="0 0 460 172" role="img" aria-label="Message 2 holds requests 01 and 02. Message 3 holds the results for 01 and 02. Lines join equal ids. Two requests, one message back.">
  <text x="12" y="36" font-size="19">2  assistant</text>
  <text x="150" y="36" font-size="19">ask 01</text>
  <text x="270" y="36" font-size="19">ask 02</text>
  <path class="ink" d="M174 48 L174 78 M167 69 L174 80 L181 69"/>
  <path class="ink" d="M294 48 L294 78 M287 69 L294 80 L301 69"/>
  <text x="12" y="106" font-size="19">3  user</text>
  <text x="150" y="106" font-size="19">result 01</text>
  <text x="270" y="106" font-size="19">result 02</text>
  <path class="ink hl" d="M10 116 Q180 124 352 115"/>
  <text x="12" y="150" font-size="17" class="soft">two requests, ONE message back, joined by id</text>
</svg>
</figure>

## Code along

Four steps. Replace each gap `____` and press **Run**.

Already loaded: `ask_model(messages)`, one call to the stand-in. `CALLS`, a log of how many messages each call sent. `run_tool(name, arguments)`, which runs one of the three tools and never raises: it returns the text for the model, and whether the tool failed.

### Step 1: keep the reply whole

Make one call by hand and append the reply.

<py-cell id="s1-keep" title="Step 1 · one reply into the list" uses="oncall_agent">
<script type="text/x-python" data-part="starter">
import json

messages = [{"role": "user", "content": "Why is checkout failing?"}]
response = ask_model(messages)
print(json.dumps(response, indent=1))

messages.append({"role": "assistant", "content": ____})     # which part of the response belongs in the list?
print("messages in the list:", len(messages))
</script>
<script type="text/x-python" data-part="solution">
import json

messages = [{"role": "user", "content": "Why is checkout failing?"}]
response = ask_model(messages)
print(json.dumps(response, indent=1))

messages.append({"role": "assistant", "content": response["content"]})     # which part of the response belongs in the list?
print("messages in the list:", len(messages))
</script>
<script type="text/x-python" data-part="check">
_c = messages[-1]["content"]
assert not isinstance(_c, str), f"You kept only text: {_c!r}. The reply also held two tool_use blocks. Without them the next message would answer requests that the list does not contain, and the API would refuse it. Keep response['content']."
assert not isinstance(_c, dict), "You kept the whole response, with its id, stop_reason and usage. Those are for your code. The model's message is response['content'], the list of blocks."
assert _c == response["content"], f"The content should be the reply's list of blocks, unchanged: response['content']. Yours holds {len(_c)} blocks and the reply has {len(response['content'])}."
assert len(messages) == 2 and messages[1]["role"] == "assistant", "The list should hold two messages: your question, then the assistant's reply."
</script>
<div data-hint>The printed response has a field that holds a list of three blocks: one <code>text</code> and two <code>tool_use</code>.</div>
<div data-hint><code>response["content"]</code>, with nothing taken out.</div>
</py-cell>

One reply, three blocks. `stop_reason`, `usage` and `id` are for your code. The blocks are for the list.

### Step 2: one message with every result

Now answer the requests. Any block that is not a request is skipped, and each result copies the id of its request.

<py-cell id="s2-results" title="Step 2 · every request gets a result" uses="oncall_agent">
<script type="text/x-python" data-part="starter">
def run_all(content):
    results = []
    for block in content:
        if ____:                                  # this block is not a request
            continue
        text, failed = run_tool(block["name"], block["input"])
        results.append({"type": "tool_result", "tool_use_id": ____, "content": text, "is_error": failed})
    return {"role": "user", "content": results}   # ONE message, however many results

response = ask_model([{"role": "user", "content": "Why is checkout failing?"}])
for result in run_all(response["content"])["content"]:
    print(result)
</script>
<script type="text/x-python" data-part="solution">
def run_all(content):
    results = []
    for block in content:
        if block["type"] != "tool_use":           # this block is not a request
            continue
        text, failed = run_tool(block["name"], block["input"])
        results.append({"type": "tool_result", "tool_use_id": block["id"], "content": text, "is_error": failed})
    return {"role": "user", "content": results}   # ONE message, however many results

response = ask_model([{"role": "user", "content": "Why is checkout failing?"}])
for result in run_all(response["content"])["content"]:
    print(result)
</script>
<script type="text/x-python" data-part="check">
_test = [{"type": "text", "text": "Two things."},
         {"type": "tool_use", "id": "toolu_A", "name": "error_rate", "input": {"service": "search"}},
         {"type": "tool_use", "id": "toolu_B", "name": "read_config", "input": {"service": "search", "key": "nope"}},
         {"type": "tool_use", "id": "toolu_C", "name": "error_rate", "input": {"service": "billing"}}]
_m = run_all(_test)
assert _m["role"] == "user" and isinstance(_m["content"], list), "Return one user message whose content is the list of results."
assert len(_m["content"]) == 3, f"I gave run_all a reply with one text block and three requests. It should return three results. Yours returned {len(_m['content'])}. Skip a block when its type is not 'tool_use'."
_ids = [r["tool_use_id"] for r in _m["content"]]
assert _ids != ["error_rate", "read_config", "error_rate"], "You used the tool's name. The same tool was asked for twice in this reply, so a name cannot say which request a result answers. Copy block['id']."
assert _ids == ["toolu_A", "toolu_B", "toolu_C"], f"Each result carries the id of its own request, block['id']. Yours carry {_ids}."
assert _m["content"][1]["is_error"] is True and "Keys: " in _m["content"][1]["content"], "The second request fails, and its result should be the error text with is_error True. Keep the values that run_tool returns."
</script>
<div data-hint>Every block has a <code>type</code>. A request has the type <code>"tool_use"</code>, so skip when <code>block["type"] != "tool_use"</code>.</div>
<div data-hint>The id is in the request: <code>block["id"]</code>. Your code only copies it. A <code>KeyError: 'name'</code> means a text block was not skipped.</div>
</py-cell>

The order of the ids does not matter to this function, and it does not care whether a tool worked. [Tool calling](#/l/8-building/tool-calling) goes further into this part: checking arguments, asking a person first, running requests at the same time.

### Step 3: close the loop

`run` takes the list, not a question. It appends to the list as it goes. Two gaps: what the model is sent, and what goes back.

<py-cell id="s3-loop" title="Step 3 · the loop" uses="oncall_agent" needs="s2-results">
<script type="text/x-python" data-part="starter">
def run(messages, max_turns=10):
    for turn in range(max_turns):
        response = ask_model(____)                # what does the model need to see?
        messages.append({"role": "assistant", "content": response["content"]})
        print(f"call {turn + 1}: sent {CALLS[-1]} messages, {response['usage']['input_tokens']} tokens in -> {response['stop_reason']}")
        if response["stop_reason"] != "tool_use":
            return response
        messages.append(____)                     # the results of this reply
    return {"content": [], "stop_reason": "max_turns"}

reset()
messages = [{"role": "user", "content": "Why is checkout failing?"}]
print(text_of(run(messages)))
</script>
<script type="text/x-python" data-part="solution">
def run(messages, max_turns=10):
    for turn in range(max_turns):
        response = ask_model(messages)            # what does the model need to see?
        messages.append({"role": "assistant", "content": response["content"]})
        print(f"call {turn + 1}: sent {CALLS[-1]} messages, {response['usage']['input_tokens']} tokens in -> {response['stop_reason']}")
        if response["stop_reason"] != "tool_use":
            return response
        messages.append(run_all(response["content"]))      # the results of this reply
    return {"content": [], "stop_reason": "max_turns"}

reset()
messages = [{"role": "user", "content": "Why is checkout failing?"}]
print(text_of(run(messages)))
</script>
<script type="text/x-python" data-part="check">
import contextlib, io
reset()
_list = [{"role": "user", "content": "Why is checkout failing?"}]
with contextlib.redirect_stdout(io.StringIO()):
    _r = run(_list)
assert CALLS == [1, 3, 5, 7], f"For this question the four calls should send 1, 3, 5 and 7 messages. Yours sent {CALLS}. Send the whole list every time: ask_model(messages)."
assert len(_list) == 8, f"After the run the list should hold 8 messages. Yours holds {len(_list)}."
assert [m["role"] for m in _list] == ["user", "assistant"] * 4, "The roles should alternate: user, assistant, user, assistant and so on."
assert _r["stop_reason"] == "end_turn" and "300" in text_of(_r), f"The final answer should name the setting's new value, 300. Yours: {text_of(_r)!r}."
assert _list[4]["content"][0]["is_error"] is True, "Message 5 should be the failed read_config, marked as an error."
reset()
_list = [{"role": "user", "content": "Is search failing?"}]
with contextlib.redirect_stdout(io.StringIO()):
    run(_list)
assert CALLS == [1, 3], f"A question about search needs two calls. Yours made {len(CALLS)}."
reset()
</script>
<div data-hint>The model keeps nothing. It needs everything so far: <code>messages</code>. A <code>400</code> that names a <code>tool_use</code> it cannot find means you sent only the newest part.</div>
<div data-hint>Step 2 built the second one: <code>run_all(response["content"])</code>. A <code>400</code> that says a message needs a role and a content means you appended something that is not a message.</div>
</py-cell>

Read request 03, in message 4. It asked for `payment_timeout`, a key that does not exist. The tool raised an exception. Your loop did not crash and did not know what to do about it. It passed the text back, the text listed the real keys, and request 04 used the right one. Nobody wrote that recovery into the loop.

The answer ends: "Look there first. The timing fits, and that is not proof." The tools showed a deploy at 10:55, a jump in errors at 11:00 and a changed setting. None of that proves that the setting caused the errors.

Now read the token column: 190, 374, 488, 596. The stand-in estimates these from the length of the JSON. The bill is the sum, 1,648, because each call pays for the whole list again.

### Step 4: move the agent to another process

The run is over. Save what is needed to continue, and carry on somewhere else.

<py-cell id="s4-state" title="Step 4 · save it, load it, go on" uses="oncall_agent" needs="s2-results,s3-loop">
<script type="text/x-python" data-part="starter">
import json

reset()
messages = [{"role": "user", "content": "Why is checkout failing?"}]
answer = run(messages)
saved = json.dumps(____)                          # everything another server needs

# ----- pretend this is server B: it has the code, the tools and `saved` -----
reset()
restored = json.loads(saved)
restored.append(____)                             # the user's next question: When did it start?
answer = run(restored)
print("server B:", text_of(answer), "| tools run:", len(LOG))

print("empty list:", text_of(run([{"role": "user", "content": "When did it start?"}])))
</script>
<script type="text/x-python" data-part="solution">
import json

reset()
messages = [{"role": "user", "content": "Why is checkout failing?"}]
answer = run(messages)
saved = json.dumps(messages)                      # everything another server needs

# ----- pretend this is server B: it has the code, the tools and `saved` -----
reset()
restored = json.loads(saved)
restored.append({"role": "user", "content": "When did it start?"})     # the user's next question: When did it start?
answer = run(restored)
print("server B:", text_of(answer), "| tools run:", len(LOG))

print("empty list:", text_of(run([{"role": "user", "content": "When did it start?"}])))
</script>
<script type="text/x-python" data-part="check">
_s = json.loads(saved)
assert isinstance(_s, list), f"You saved a {type(_s).__name__}. Server B needs the whole list of messages: json.dumps(messages)."
assert len(_s) == 8, f"The saved list should hold all 8 messages of the first run. Yours holds {len(_s)}."
assert restored[8] == {"role": "user", "content": "When did it start?"}, f"The next question is a message like the first one: a role and a content, with the text 'When did it start?'. Yours is {restored[8]!r}."
assert "11:00" in text_of(answer), f"Server B should answer from the saved list: the jump was at 11:00. It said {text_of(answer)!r}."
assert len(restored) == 10, f"After the second question the list should hold 10 messages. Yours holds {len(restored)}."
reset()
</script>
<div data-hint>What did the first run leave behind? Not the answer: the list it was appending to. An <code>AttributeError</code> about <code>append</code> means that what you saved was not a list.</div>
<div data-hint><code>json.dumps(messages)</code>, then <code>{"role": "user", "content": "When did it start?"}</code>.</div>
</py-cell>

Server B answered without running a tool. The error rates were already in the list, so the stand-in read them there. The last line asked the same words on an empty list, and the stand-in had to ask which service you mean. "It" was never in the model. It was in the list.

That makes an agent as easy to move as any stateless service with its state in a database. The comparison stops at reading. A service reads the rows it needs. A model is sent every message, every time.

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="A common mistake, crossed out: the model remembers the run. The right version: the list remembers, and the model reads it again.">
  <text x="12" y="38" font-size="23">the model remembers the run</text>
  <path class="ink no" d="M6 33 L322 25"/>
  <path class="ink" d="M44 52 L44 78 M37 69 L44 80 L51 69"/>
  <text x="12" y="112" font-size="23">the list remembers.</text>
  <text x="12" y="140" font-size="23">the model reads it again.</text>
  <path class="ink hl" d="M10 147 Q130 153 262 146"/>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: give the ids out in the wrong order.** The user asks "Which is worse, checkout or search?". The reply asks for `error_rate` twice. Your code runs both at the same time, `search` finishes first, and a bug gives the first finished result the first id. In the record, checkout peaks at 44 errors per 1,000 requests and search at 3.

<predict-q id="b1-p" kind="choice">

What happens?

- The API refuses the list, because the ids are wrong
- The stand-in notices that the numbers do not fit the services
- <span data-correct>It answers that search is worse</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · two results, swapped" uses="oncall_agent">
<script type="text/x-python" data-part="starter">
def run_all_buggy(content):
    requests = [b for b in content if b["type"] == "tool_use"]
    finished = [run_tool(b["name"], b["input"]) for b in reversed(requests)]      # the last request finished first
    return {"role": "user", "content": [
        {"type": "tool_result", "tool_use_id": request["id"], "content": text, "is_error": failed}
        for request, (text, failed) in zip(requests, finished)]}                  # the bug: matched by position

good, run_all_good = [{"role": "user", "content": "Which is worse, checkout or search?"}], run_all
print("by id:      ", text_of(run(good)))
run_all = run_all_buggy
bad = [{"role": "user", "content": "Which is worse, checkout or search?"}]
print("by position:", text_of(run(bad)))
run_all = run_all_good
print("rule broken:", broken_rule(bad))
</script>
</py-cell>

<div slot="why">

**"search is worse. It peaked at 44 errors per 1,000 requests, against 3 for checkout."** No pairing rule was broken. Every request had a result and every id was used once, and no check of the list can tell that a result sits under the wrong id. The list is valid, and it says something false.

The stand-in looks a result up by its id, as the format intends, so it believed what the ids said. The result itself does not name its service. A tool that returns `{"service": "search", ...}` gives any reader, a model or you, a way to see the mismatch. That is a cheap habit: let results say what they are about.

In a log, a wrong correlation id gives you one confusing line. Here it becomes a fact that every later call builds on.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: an error that says nothing.** Ask about checkout again. This time the loop hides the details of a failure and sends the model only `Error: failed`. With the full text, the run took four calls.

<predict-q id="b2-p" kind="number" answer="3">

How many calls to the model does it take now?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a useless error" uses="oncall_agent">
<script type="text/x-python" data-part="starter">
full_run_tool = run_tool

def run_tool(name, arguments):
    text, failed = full_run_tool(name, arguments)
    return ("Error: failed" if failed else text), failed        # hide the reason

reset()
messages = [{"role": "user", "content": "Why is checkout failing?"}]
print(text_of(run(messages)))
print("calls to the model:", len(CALLS))
run_tool = full_run_tool
</script>
</py-cell>

<div slot="why">

**3.** The run is shorter, and worse. The stand-in had nothing to try, so it gave up and said it could not read the setting. The value 300, the most useful fact in the first answer, is missing.

The stand-in retries only when a rule finds a key name in the error. A real model can guess without one, and may guess right, guess wrong or repeat itself. In every case the error text is all it has. Anthropic's docs ask for errors that say "what went wrong and what Claude should try next".

Nothing failed loudly here. `stop_reason` was `end_turn`, as in the good run. A loop that ends normally has not always done its job.

</div>
</break-it>

## In real models

What we expect to last:

- **The loop is keyed on the stop reason.** Anthropic calls it "a `while` loop keyed on `stop_reason`": while it is `tool_use`, run the tools and continue. Any other value ends the loop, and your application handles it.
- **The reply goes back unchanged.** Anthropic: "add the response's `content` unchanged as an `assistant` message". Real replies can hold blocks that you did not ask for and must not drop, such as the model's thinking.
- **The list grows by appending.** The Codex team points out that in their loop "the old prompt is an exact prefix of the new prompt. This is intentional". A provider can then reuse the work it did on the earlier part, which is called [[prompt caching]].
- **Results are how an agent stays in touch with the world.** Anthropic's guide: "it's crucial for the agents to gain 'ground truth' from the environment at each step (such as tool call results or code execution)".

<right-now checked="2026-12-26">

**The same loop in two formats, and in one SDK.** <claim-tag kind="documented"></claim-tag>

| | Anthropic, Messages API | OpenAI, Responses API |
|---|---|---|
| The state | a list of messages, each with blocks inside | a flat list of items: messages, calls, outputs |
| A request in it | a `tool_use` block inside an `assistant` message | an item of its own, `function_call` |
| A result in it | a `tool_result` block inside a `user` message | an item of its own, `function_call_output` |
| What must also go back | the content, unchanged | "any reasoning items returned in model responses with tool calls must also be passed back with tool call outputs" |
| The loop goes on when | `stop_reason` is `tool_use` | the output holds a `function_call` |
| Can the provider keep the list | not on the pages we read | yes, with `previous_response_id` |

- **Codex does not use the stored list.** OpenAI's post says Codex avoids `previous_response_id` "primarily to keep requests fully stateless and to support Zero Data Retention (ZDR) configurations". The post is from January 2026.
- **Anthropic's Agent SDK runs the loop for you.** Its docs describe the same steps you wrote: Claude responds, the SDK runs the tools, the results go back, "until it produces a response with no tool calls".
- **"Turn" has two meanings.** In the Agent SDK a turn is "one pass through the loop". In the Codex post, the whole journey from user input to the final reply is one turn. Ask which one a limit counts.

Sources: [Anthropic: how tool use works](https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works) · [Anthropic: handle tool calls](https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls) · [Anthropic: how the agent loop works](https://code.claude.com/docs/en/agent-sdk/agent-loop) · [OpenAI: function calling](https://developers.openai.com/api/docs/guides/function-calling) · [OpenAI: unrolling the Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/)

</right-now>

### The same tools with a real model

This cell is optional and needs your key. Without one it sends nothing. It puts the three tools behind the shared helper `chat()`, which speaks both vendors' formats.

<right-now checked="2026-12-26">

**What it can cost.** At most 8 calls to `claude-haiku-5-5` or `gpt-6-luna`, both listed at $0.10 per million input tokens and $0.50 per million output tokens for requests of this size. Allowing 1,500 tokens in and the maximum 1,024 out per call: 8 × (1,500 × $0.10 + 1,024 × $0.50) ÷ 1,000,000 = $0.0053, about half a cent. Use a personal key with a spending limit. We have not run this cell with a key.

Sources: [Anthropic: pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [OpenAI: GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna)

</right-now>

<api-key provider="anthropic"></api-key>

<py-cell id="m1-real" title="Optional · a real model in your loop" uses="oncall_agent" llm>
<script type="text/x-python" data-part="starter">
question = "Why is checkout failing?"

if _pick_provider(None) == "standin":
    print("No key, so nothing was sent. The rest of the lesson does not need one.")
else:
    messages = [{"role": "user", "content": question}]
    for turn in range(8):
        try:
            reply = chat(messages, tools=TOOLS)
        except LLMError as e:
            print("the call failed:", e.kind, e.message)
            break
        messages.append(reply["message"])                    # whole, with anything the provider added
        if reply["stop_reason"] != "tool_use":
            print(reply["model"], "stopped with", reply["stop_reason"])
            print(reply["text"])
            break
        for call in reply["tool_calls"]:
            text, failed = run_tool(call["name"], call["input"])
            print(f"{call['name']}({call['input']}) -> {'ERROR ' if failed else ''}{text[:90]}")
            messages.append(tool_result(call["id"], text, failed))
    else:
        print("8 calls used and still asking.")
</script>
</py-cell>

If you run it, compare three things with the stand-in: did it ask for two tools in one reply, did it guess the key, and does its answer claim more than the tools showed?

**What to do with this as an engineer**

1. Make the loop a function of the list. Keep nothing about the run anywhere else.
2. Store the list where you store other state, and write it after every append.
3. Append replies whole. Edit nothing in the middle.
4. Let every result say what it is about, and every error say what to try.
5. When a run goes wrong, read the list first. It is the complete record of what the model knew.

## Go deeper

### The loop as a function

Write the loop's one step as a function: it takes a list and returns a longer list. The run is that step, applied until the stop reason says otherwise. If you know event sourcing, this is it: the list is the log of events, and the current state is whatever you get by reading the log from the start.

That gives you several things for free.

- **Pause and resume.** Stop calling the step. Call it later.
- **Branch.** Copy the list at message 5 and try two continuations.
- **Inspect.** Every input the model ever had is a prefix of the list. The input to call 3 is the first five messages, exactly.
- **Test.** Give the step a prepared list and look at what it appends.

The comparison stops at replay. Replaying a log of events gives the same state every time. Calling a model again on the same prefix may give a different reply, so a branch is a new run and not a reproduction. And a tool that changed something in the world is not undone by going back to message 5.

### Where the state can live

| Where | You get | You give up |
|---|---|---|
| A variable in the process | Nothing to set up | A restart loses the run |
| A row or a file you write after each append | Resume, audit, move between servers | You own the storage, and its privacy |
| The provider, by id (`previous_response_id` at OpenAI) | Smaller requests on the network | The record of the run is in someone else's store. And you still pay to have it read |

The last point is easy to miss. OpenAI's guide says: "Even when using `previous_response_id`, all previous input tokens for responses in the chain are billed as input tokens in the API." <claim-tag kind="documented"></claim-tag> An id saves you sending the list. It does not save the model reading it.

Some state is not in the list. The files a coding agent has edited, the rows a tool has written, the email that has gone out: these live in the world, and the list only holds what the tool said about them. When you resume, the list may be old news. A file it describes may have changed since.

### What each round costs

In our run the four calls carried 190, 374, 488 and 596 tokens by the stand-in's estimate. Of the first 190, about 175 are the three tool definitions. They travel in every call.

If every round adds about `a` tokens to a base of `b`, then `n` calls cost `n × b + a × n × (n − 1) ÷ 2` input tokens. The second part grows with the square of `n`. With `b` = 190 and `a` = 135 (our average round), 4 calls come to 1,570, close to the measured 1,648. Forty calls come to 112,900. Ten times the calls, about seventy times the tokens. An earlier lesson [derives this](#/l/0-start/agent-loop-in-40-lines~what-the-growing-list-costs) and lets you build it.

Two consequences for the design:

- **A large tool result is paid for again on every later call.** 5,000 tokens returned in round 2 of a 40-call run are read 38 more times. Cut results inside the tool, and say in the result that you cut them.
- **Editing the past is expensive.** The provider can reuse earlier work only while the start of the request is identical. The Codex post quotes the documentation: "Cache hits are only possible for exact prefix matches within a prompt." Changing message 2 to save a few tokens can make every token after it full price.

### Every way a reply can end

Your loop treats every stop reason except `tool_use` as "finished". That is right for the loop and wrong for the caller: a reply that was cut off is not an answer. Anthropic's page lists more values than most code handles. <claim-tag kind="documented"></claim-tag>

| `stop_reason` | What happened | What the loop does |
|---|---|---|
| `tool_use` | It wants tools | Run them, go round again |
| `end_turn` | It finished | Return the answer |
| `stop_sequence` | It wrote a text you told it to stop at | Return the answer |
| `pause_turn` | A tool that runs on Anthropic's servers reached its own loop limit | Append the reply unchanged, and send the list again with no new user message |
| `max_tokens` | The output limit cut it off | Not an answer. If a request was cut in half, do not run it |
| `model_context_window_exceeded` | The list and the reply filled the model's window | Not an answer |
| `refusal` | It declined | Not an answer. Tell the caller |

Write the decision as a function. Anything you do not recognise is "not finished": vendors add values, and a new one should never look like success.

<py-cell id="d1-stop" title="Exercise · what next?" uses="oncall_agent">
<script type="text/x-python" data-part="starter">
def next_move(response):
    """One of: "run tools", "send again", "done", "not finished"."""
    reason = response["stop_reason"]
    if reason == "tool_use":
        return "run tools"
    if reason == "pause_turn":
        return ____
    if ____:                                      # the values that mean the model chose to stop
        return "done"
    return ____                                   # everything else, known or not

for reason in ["tool_use", "end_turn", "max_tokens", "pause_turn", "refusal", "a_value_from_next_year"]:
    print(f"{reason:24}", next_move({"stop_reason": reason}))
</script>
<script type="text/x-python" data-part="solution">
def next_move(response):
    """One of: "run tools", "send again", "done", "not finished"."""
    reason = response["stop_reason"]
    if reason == "tool_use":
        return "run tools"
    if reason == "pause_turn":
        return "send again"
    if reason in ("end_turn", "stop_sequence"):   # the values that mean the model chose to stop
        return "done"
    return "not finished"                         # everything else, known or not

for reason in ["tool_use", "end_turn", "max_tokens", "pause_turn", "refusal", "a_value_from_next_year"]:
    print(f"{reason:24}", next_move({"stop_reason": reason}))
</script>
<script type="text/x-python" data-part="check">
def _n(reason):
    return next_move({"stop_reason": reason})
assert _n("pause_turn") == "send again", f"pause_turn means the work on the provider's side is not complete. Send the list again. Yours says {_n('pause_turn')!r}."
assert _n("end_turn") == "done", f"end_turn is the normal end. Yours says {_n('end_turn')!r}."
assert _n("stop_sequence") == "done", f"stop_sequence means the model wrote a text that you asked it to stop at. That is a chosen end too. Yours says {_n('stop_sequence')!r}. Test: reason in ('end_turn', 'stop_sequence')."
for _r in ("max_tokens", "refusal", "model_context_window_exceeded"):
    assert _n(_r) == "not finished", f"{_r} is not a finished answer, and yours says {_n(_r)!r}. Name the good values and let everything else fall through."
assert _n("a_value_from_next_year") == "not finished", f"A value you have never seen must not look like success. Yours says {_n('a_value_from_next_year')!r}. The last line should return 'not finished'."
assert _n("tool_use") == "run tools", "Keep the first test as it was given."
</script>
<div data-hint>List the good endings, and let the rest fall through to the last line. The other way round, a new value would count as success.</div>
<div data-hint><code>"send again"</code>, then <code>reason in ("end_turn", "stop_sequence")</code>, then <code>"not finished"</code>.</div>
</py-cell>

One more ending has a normal stop reason. Anthropic documents that Claude sometimes returns an empty reply with `end_turn`, "particularly after tool results". One cause they name is text added right after the results in the same message. So check that an answer has text before you show it.

### Resuming in the middle

Step 4 saved a finished run. A crash is less polite. The worst place is between the two appends: the reply is in the list and the results are not. Call the model with that list and the API refuses it, because two requests have no result.

So a resume has two parts: first answer what is waiting, then carry on.

<py-cell id="d2-resume" title="Exercise · pick up a run that crashed" uses="oncall_agent">
<script type="text/x-python" data-part="starter">
def pending(messages):
    """The requests at the end of the list that have no result yet."""
    last = messages[-1]
    if ____:                                      # a list that ends with a user message has nothing waiting
        return []
    return [b for b in last["content"] if b["type"] == "tool_use"]

def resume(messages):
    if pending(messages):
        messages.append(____)                     # answer them first
    elif messages[-1]["role"] == "assistant":
        return None                               # the run had already finished
    return run(messages)

messages = [{"role": "user", "content": "Why is checkout failing?"}]
reply = ask_model(messages)
messages.append({"role": "assistant", "content": reply["content"]})
# ----- the process dies here -----

try:
    run(list(messages))
except ApiError as error:
    print(error)
print("waiting:", [b["id"] for b in pending(messages)])
print(text_of(resume(messages)))
</script>
<script type="text/x-python" data-part="solution">
def pending(messages):
    """The requests at the end of the list that have no result yet."""
    last = messages[-1]
    if last["role"] != "assistant":               # a list that ends with a user message has nothing waiting
        return []
    return [b for b in last["content"] if b["type"] == "tool_use"]

def resume(messages):
    if pending(messages):
        messages.append(run_all(messages[-1]["content"]))      # answer them first
    elif messages[-1]["role"] == "assistant":
        return None                               # the run had already finished
    return run(messages)

messages = [{"role": "user", "content": "Why is checkout failing?"}]
reply = ask_model(messages)
messages.append({"role": "assistant", "content": reply["content"]})
# ----- the process dies here -----

try:
    run(list(messages))
except ApiError as error:
    print(error)
print("waiting:", [b["id"] for b in pending(messages)])
print(text_of(resume(messages)))
</script>
<script type="text/x-python" data-part="check">
def _start(question):
    m = [{"role": "user", "content": question}]
    m.append({"role": "assistant", "content": ask_model(m)["content"]})
    return m
assert pending([{"role": "user", "content": "Why is checkout failing?"}]) == [], "A list that ends with the user's question has nothing waiting. Test the role of the last message."
_m = _start("Why is checkout failing?")
assert [b["id"] for b in pending(_m)] == ["toolu_01", "toolu_02"], f"This list ends with two requests that have no result. pending found {pending(_m)}. The test for 'nothing waiting' is: last['role'] != 'assistant'."
_r = resume(_m)
assert _r is not None and "300" in text_of(_r), "After a resume the run should reach the same answer as before, with the value 300. Did you append run_all(messages[-1]['content'])?"
assert len(_m) == 8, f"A resumed run should end with the same 8 messages as an uninterrupted one. Yours has {len(_m)}."
_before = len(CALLS)
assert resume(_m) is None and len(CALLS) == _before, "Resuming a finished run should return None and should not call the model."
_q = [{"role": "user", "content": "Is search failing?"}]
assert resume(_q) is not None and len(_q) == 4, "A list that ends with a question should simply run."
</script>
<div data-hint>Only the model writes requests, and its messages have the role <code>assistant</code>. So nothing is waiting when <code>last["role"] != "assistant"</code>. A <code>TypeError</code> about <code>NoneType</code> means the test is the wrong way round: <code>resume</code> took a waiting run for a finished one.</div>
<div data-hint>The waiting requests are in the last message: <code>run_all(messages[-1]["content"])</code>. That returns a whole message, ready to append.</div>
</py-cell>

This works because our three tools only read. Look at what the list cannot tell you: did the tools run before the crash? The list says "asked" and has no "done". For `error_rate` it does not matter. For `issue_refund` it does, and running it again may pay twice. Two defences: write a "started" record before you run a tool that changes something, and give the tool an [[idempotency key]] (a value that names the one action, so that a repeat is not done a second time), as [Tool calling](#/l/8-building/tool-calling~the-right-idempotency-key) builds. If you cannot know, send the model a result that says so: "This may already have run. Check before you repeat it." A later lesson, [checkpoints and resuming](#/l/10-agents/checkpoints-and-resuming), builds the full version.

### Which failures the model should see

"Errors go back to the model" is a rule about tools. A loop meets other failures, and they have other readers.

| Failure | Who should handle it | Why |
|---|---|---|
| Wrong arguments, a missing record, a key that does not exist | The model | It can ask differently |
| A tool's service is down | Your code retries a little, then the model is told | The model can say so, or use another tool |
| The model's own API answers 429 or 500 | Your code, by waiting and retrying | No reply exists, so there is nothing to append. [Errors, timeouts and retries](#/l/8-building/errors-and-retries) builds it |
| The API answers 400 to your list | You | The list is wrong. The same request will fail again |
| Your tool has a bug | You, through an alert. The model gets a short result | It cannot fix your code, and may work around the bug in ways you do not want |
| The user has no permission | The model is told "not allowed", without details | Details help someone who is probing |

One warning about `run_tool` in this lesson: it sends the text of any exception to the model. Exception text can hold a connection string, a file path or another customer's id. What the model reads, it may repeat to the user. In production, choose the text per kind of error, and keep the traceback for your own log.

### The loop at OpenAI

The Responses API keeps a flat list of items. The same run would have one item for the question, one for each request and one for each result, with any reasoning items in between. The loop has the same four rules in other words: append everything in `output`, add one `function_call_output` for each `function_call`, tied by `call_id`, and go round again while the output holds a call. There is no error flag, so the text of a failed result has to say that it failed.

The shapes differ more than the ideas. That is why most code bases convert at the edge. If you do, convert a copy for the request and store the vendor's original items, because the parts you do not understand are the ones that must go back unchanged.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| 400: `tool_use` ids without `tool_result` blocks | A request got no result, or a message came in between | Print each message's role and block types |
| 400: a result with no matching request | Only the text of the reply was kept | Append `response["content"]`, not its text |
| A wrong answer, and no error anywhere | Results under the wrong ids | Make results name their subject. Test with tools that finish in reverse |
| The model asks for the same thing on every call | A reply or its results are not appended | The number of messages sent should go up by two per call |
| It "forgets" what a user said | A new list was started, or an old message was cut | Print the list that was sent, not the one you think was sent |
| Two users see each other's data | One list shared between requests, often a default argument `messages=[]` | Create the list per conversation. In Python a default list is created once and shared |
| An empty answer | `end_turn` with no text, or the text of a cut-off reply | Check `next_move` and that the text is not empty |
| Costs jump after a "small cleanup" | An early message changes on each call, such as a clock in the system prompt | Compare the starts of two requests in a row, byte for byte |

### In production

- **Write the list after every append**, before you act on it. The list on disk is then never ahead of the world by more than one step.
- **One writer per list.** Two processes that continue the same conversation produce two replies to one question. Take a lock, or check a version number when you write, as with any row.
- **Give the run an id** and log it with each call: messages sent, tokens in and out, stop reason, tools and durations.
- **Treat the list as personal data.** It holds everything users typed and everything tools returned. It needs a retention time and a way to delete it.
- **Bound everything.** The `max_turns=10` in your loop is a seat belt. The next lesson, [Stopping safely](#/l/10-agents/stopping-safely), makes it into a design.
- **Version the tools with the list.** A list written last month may mention a tool you have since removed. Decide what a resume does then.

### Harder exercises

1. Make `run_all` run its requests at the same time with `asyncio.gather`. Prove with a slow tool that the ids are still right.
2. Write `branch(messages, n)`: a new list with the first `n` messages. Which values of `n` give a list that the API accepts? Check your rule with `broken_rule` for every `n` from 1 to 8.
3. Add a tool `restart_service(service)` that changes something. Now make `resume` safe: for a waiting request to that tool, send back a result that says it may already have run.
4. Convert a finished list into OpenAI's items: `function_call` with `call_id`, `name` and `arguments` as a JSON string, and `function_call_output`. How many items does the checkout run become?
5. The stand-in believes a swapped result. Change `error_rate` to include its service in the result, and write a check in the loop that compares it with the request. Is the loop the right place for that check?

### Interview questions

**Where does the state of an agent live?**
In the list of messages, plus whatever its tools changed in the world. The model keeps nothing and the loop should keep nothing. Save the list after each append and any server can continue the run. The outside changes need their own record.

**A reply asks for three tools. Describe the next request.**
The earlier messages, then the reply's content unchanged, then one user message with three results. Each carries the id of its request, and a failed tool is a result marked as an error. The same tool definitions go along. In OpenAI's format the results are three separate items.

**A tool throws. What does your loop do?**
It depends on who can act. If other arguments could work, the model gets the reason and what to try. If it is an outage, retry briefly and then tell the model. If it is a bug, alert a person and give the model a short result. In every case the request gets a result, and secrets stay out of it.

**The process died in the middle of a run. How do you continue?**
Load the list and look at the last message. If it holds requests without results, answer those first, or the API refuses the list. Reads can run again. For anything that changes the world, check whether it already happened, with a started record or an idempotency key.

**Your agent gave a confident wrong answer and there is no error in the logs. Where do you look?**
At the list, as the model saw it. Check each result against its request: a swapped id or a stale result gives a valid list with false content. Then ask whether the results supported the claim at all.

**Would you let the provider store the conversation?**
It makes requests smaller and saves some code. It does not reduce the tokens you pay for, it puts the record of the run in another system, and it can conflict with data rules. OpenAI's own coding agent avoided it, for statelessness and zero data retention.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="the list of messages">

An agent must move from one server to another in the middle of a conversation. What do you move, and why is it enough?

<div slot="answer">

The list of messages. The model keeps nothing between calls and reads the whole list every time, and the loop has no other state. The new server needs the same tools and code. What tools changed in the outside world is not in the list and does not move with it.

</div>
</recall-q>
<recall-q id="r2" answer="2">

A reply asks for three tools. In Anthropic's format, how many messages do you append before the next call, and what is in them?

<div slot="answer">

Two. First the reply's whole content as an `assistant` message, requests included. Then one `user` message with three `tool_result` blocks, each carrying the id of its request. A failed tool is still a result, marked with `is_error`.

</div>
</recall-q>
<recall-q id="r3">

Two results were given each other's ids. What does the API say, and what does the model do?

<div slot="answer">

The API says nothing: every request has a result and every id is used once. The stand-in believed the ids and named the wrong service. The list is valid and false. Give a result its id where it is made, and let it say what it is about.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-how-tool-use-works,anthropic-handle-tool-calls,openai-unrolling-codex-agent-loop,anthropic-building-effective-agents,anthropic-stop-reasons,anthropic-agent-sdk-loop,openai-conversation-state"></res-list>
