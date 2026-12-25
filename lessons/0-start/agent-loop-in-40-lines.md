---
id: 0-start/agent-loop-in-40-lines
title: An agent in 40 lines
build: A loop that sends a conversation and a list of tools to a model, runs the tool the model asks for, returns the result, and stops.
minutes: 20
moving: false
checked: 2026-12-25
review_after: 2027-06-23
needs: ["generate-loop", "next-token-prediction", "python-comprehensions"]
widget: agent-loop
sources:
  - Anthropic, Building effective agents | https://www.anthropic.com/engineering/building-effective-agents | 2024-12-19
  - Anthropic, How tool use works | https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works | opened 2026-12-25
  - Anthropic, Handle tool calls | https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls | opened 2026-12-25
  - Anthropic, Parallel tool use | https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use | opened 2026-12-25
  - Anthropic, Tool use overview (pricing section) | https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview | opened 2026-12-25
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-25
  - OpenAI, Function calling guide | https://developers.openai.com/api/docs/guides/function-calling | opened 2026-12-25
  - OpenAI, GPT-6 Luna model page | https://developers.openai.com/api/docs/models/gpt-6-luna | opened 2026-12-25
  - OpenAI, Unrolling the Codex agent loop | https://openai.com/index/unrolling-the-codex-agent-loop/ | 2026-01-23
  - Anthropic, How Claude Code works | https://code.claude.com/docs/en/how-claude-code-works | opened 2026-12-25
  - Anthropic, Writing effective tools for agents | https://www.anthropic.com/engineering/writing-tools-for-agents | 2025-09-11
  - GitHub, How we're making GitHub Copilot smarter with fewer tools | https://github.blog/ai-and-ml/github-copilot/how-were-making-github-copilot-smarter-with-fewer-tools/ | 2025-11-19
  - Vercel, We removed 80% of our agent's tools | https://vercel.com/blog/we-removed-80-percent-of-our-agents-tools | 2025-12-22
---

People say "the [[agent]] looked up the order and issued the refund". That sentence hides who did what. In this lesson you write the whole of an agent yourself, in about 40 lines of Python, and after that you will always know which part was the model and which part was your code.

## Predict

<predict-q id="p-who-runs" kind="choice">

You give a model a function it is allowed to use, `get_weather(city)`. A user asks about Pune, and the model decides to call `get_weather("Pune")`. Which computer runs that function?

- The model provider's server, next to the model
- <span data-correct>The computer that runs your code</span>
- Both: the provider runs it and sends your code a copy
- Neither: the model already knows the weather

<div slot="reveal">

**The computer that runs your code.** A model's whole output is text. Its reply says, as JSON, "please call `get_weather` with `city = "Pune"`", and then it stops. Nothing has run.

Your code reads that request, calls the function, and sends the result back in a second request. Only then does the model write an answer. An agent is that exchange, repeated in a loop.

</div>
</predict-q>

## Play

Here is that loop, running. Three small [[tools|tool]] are connected: an order lookup (orders 17 and 42 exist), a calculator and a unit converter. Press **Run the loop**.

<agent-loop-play id="agent-q"></agent-loop-play>

You need no API key. Without one, the model is **the stand-in**: a few hundred lines of rules in plain Python, not a neural network. It matches words, not meaning. That is fine today: the lesson is about the loop around the model, which is the same for any model.

Now press play below and watch that same run, hop by hop. Click a message in flight to see its JSON. The player stops twice to ask what happens next.

<flow-player flow="agent-loop" input-from="#agent-q" title="One question, hop by hop"></flow-player>

The other buttons in the box are more questions to try later. Order 99 does not exist.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 320 262" role="img" aria-label="The agent loop as a cycle. Your loop sends everything to the model. The model only returns text or a request. Your loop runs your functions and gets the result. The model never runs anything.">
  <text x="126" y="40" font-size="23">model</text>
  <path class="ink" d="M112 14 Q106 34 114 52 L206 53 Q214 34 208 14 Q160 8 112 14 Z"/>
  <path class="ink" d="M134 96 L134 64 M127 73 L134 62 L141 73"/>
  <path class="ink" d="M186 62 L186 94 M179 85 L186 96 L193 85"/>
  <text x="14" y="76" font-size="15" class="soft">everything,</text>
  <text x="14" y="94" font-size="15" class="soft">every turn</text>
  <text x="202" y="76" font-size="15" class="soft">text, or</text>
  <text x="202" y="94" font-size="15" class="soft">a request</text>
  <text x="104" y="130" font-size="24">YOUR loop</text>
  <path class="ink hl" d="M92 106 Q84 124 94 142 L226 143 Q236 124 228 106 Q160 98 92 106 Z"/>
  <path class="ink" d="M134 154 L134 186 M127 177 L134 188 L141 177"/>
  <path class="ink" d="M186 188 L186 156 M179 165 L186 154 L193 165"/>
  <text x="50" y="176" font-size="15" class="soft">runs it</text>
  <text x="202" y="176" font-size="15" class="soft">result</text>
  <text x="96" y="214" font-size="21">your functions</text>
  <text x="14" y="250" font-size="18">the model never runs anything</text>
</svg>
</figure>

## The idea

An **agent** is a model, a list of tools and a loop. The loop is ordinary code:

1. Send the model the conversation so far, and a description of every tool.
2. If the reply is plain text, that is the answer. Stop.
3. If the reply asks for a tool, run that function yourself and add the result to the conversation.
4. Go back to 1. Stop anyway after a fixed number of turns.

A **turn**, in this lesson, is one trip round that loop: one call to the model, plus the tools your code runs for its reply. (In a chat, "turn" often means one user message and its reply. That is a different count.)

A **tool** is one of your functions plus a description: a name, a sentence and the shape of the arguments. The model never sees the code.

The model keeps nothing between requests. So your loop keeps the conversation in a list, `messages`, and sends the whole list every time. Here is the list for the first run you watched: order 17, then × 1.18.

<figure class="hand-note">
<svg viewBox="0 0 460 262" role="img" aria-label="The messages list grows like a log. One: the user asks. Two: the assistant asks for get_order 17. Three: the tool result, total 1250, which your code produced. Four: the assistant asks for calculator 1250 times 1.18. Five: the tool result 1475. Six: the assistant answers in plain text that contains 1475, so the loop stops. The list only grows, and all of it is sent again on every turn.">
  <text x="14" y="28" font-size="20">messages = [</text>
  <text x="30" y="58" font-size="18">1  user: "order 17, then × 1.18"</text>
  <text x="30" y="86" font-size="18">2  assistant: get_order("17") ?</text>
  <text x="326" y="86" font-size="15" class="soft">the model ASKED</text>
  <text x="30" y="114" font-size="18">3  tool: {"total": 1250, …}</text>
  <text x="326" y="114" font-size="15" class="soft">YOUR code ran it</text>
  <path class="ink hl" d="M24 121 Q150 127 286 120"/>
  <text x="30" y="142" font-size="18">4  assistant: calculator("1250 * 1.18") ?</text>
  <text x="30" y="170" font-size="18">5  tool: 1475</text>
  <text x="30" y="198" font-size="18">6  assistant: "… 1475"</text>
  <text x="326" y="198" font-size="15" class="soft">plain text: stop</text>
  <text x="14" y="224" font-size="20">]</text>
  <text x="14" y="252" font-size="17">it only grows, and all of it is sent again each turn</text>
</svg>
</figure>

<predict-q id="p-calls" kind="number" answer="3">

Count from the list. The task needed two tools, one after the other. How many times did your loop call the model?

<div slot="reveal">

**3 times.** Lines 2, 4 and 6 are replies from the model: two requests and one final answer. Lines 3 and 5 were written by your code.

</div>
</predict-q>

<predict-q id="p-resend" kind="number" answer="5">

The model keeps nothing between calls. How many messages does your loop send in the third call?

<div slot="reveal">

**5**: lines 1 to 5. The model reads its own earlier requests as if for the first time. So every turn costs more than the one before: the same text is sent, and billed, again.

</div>
</predict-q>

Look at lines 2 and 4 again. The model "asks" in the only way it can: it writes text, one [[token]] (a word or a piece of a word) at a time.

<catch-up id="next-token-prediction">

In this lesson: a tool request is made of tokens like any other text. The model writes the name `get_order` and the arguments `{"order_id": "17"}` token by token, and the API hands them to you as JSON.

</catch-up>

So a [[tool call]] is JSON that the model wrote. It is a request, and nothing more.

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="A common mistake, crossed out: the model called the API. The right version: the model asked, and your code called it.">
  <text x="14" y="40" font-size="24">"the model called the API"</text>
  <path class="ink no" d="M8 35 L318 27"/>
  <text x="336" y="40" font-size="18" class="soft">no</text>
  <path class="ink" d="M44 56 L44 84 M37 75 L44 86 L51 75"/>
  <text x="14" y="120" font-size="24">the model asked. your code called it.</text>
  <path class="ink hl" d="M12 130 Q200 140 404 129"/>
</svg>
</figure>

## Code along

Five steps. Replace each gap marked `____`, then press **Run**. A check tells you what it saw. Stuck? Press **Hint**.

First, the three tools. They are plain Python functions. Run them by hand. No model is involved.

<py-cell id="tools-by-hand" title="The tools are ordinary functions" uses="agent_tools">
<script type="text/x-python" data-part="starter">
print(get_order("17"))
print(calculator("1250 * 1.18"))
print(convert_units(5, "miles"))
print("tools run so far:", len(LOG))      # LOG records every time a tool really runs
</script>
</py-cell>

Every cell from here on calls a model through one function, `chat(messages, tools=...)`. With no key, that is the stand-in.

<right-now checked="2026-12-25">

**A real key is optional. For this whole lesson it would cost about $0.002**, a fifth of one US cent.

- About 55 model calls. The stand-in counts about 17,000 tokens in and 900 out (an estimate: 4 characters per token).
- The default models, `claude-haiku-5-5` and `gpt-6-luna`, both cost $0.10 per million tokens in and $0.50 per million out.
- 17,000 × $0.10 ÷ 1,000,000 = $0.0017, plus 900 × $0.50 ÷ 1,000,000 = $0.00045.

A real model uses more: a hidden tool-use instruction on each request (286 tokens on Claude Haiku 5.5), and its private thinking, billed as tokens out. At ten times the estimate it is still about two cents. Use a personal key with a spending limit, never a work key. The cells had not been run with a real key when this was written: if one fails, remove the key and carry on.

Sources: [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [Anthropic tool use pricing](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview#pricing) · [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna)

</right-now>

<api-key provider="anthropic"></api-key>

An OpenAI key works too. Add it in [Settings](#/settings).

### Step 1: one call

Send one message and read the reply, which is a dictionary.

<py-cell id="s1-call" title="Step 1 · one call to the model" llm>
<script type="text/x-python" data-part="starter">
messages = [{"role": "user", "content": "What is 17 * 23?"}]
reply = chat(____)                      # send the conversation: a list of messages

print("text:       ", reply["text"])
print("stop_reason:", reply["stop_reason"])
print("usage:      ", reply["usage"])
print("tool_calls: ", reply["tool_calls"])
</script>
<script type="text/x-python" data-part="solution">
messages = [{"role": "user", "content": "What is 17 * 23?"}]
reply = chat(messages)                  # send the conversation: a list of messages

print("text:       ", reply["text"])
print("stop_reason:", reply["stop_reason"])
print("usage:      ", reply["usage"])
print("tool_calls: ", reply["tool_calls"])
</script>
<script type="text/x-python" data-part="check">
assert isinstance(reply, dict) and "stop_reason" in reply, "reply should be what chat(messages) returned: a dictionary with text, stop_reason, usage and more."
assert reply["tool_calls"] == [], f"No tools were offered, so the model cannot ask for one. tool_calls was {reply['tool_calls']!r}. Call chat(messages) with nothing else."
assert reply["stop_reason"] == "end", f"stop_reason should be 'end': the model finished its answer. Yours is {reply['stop_reason']!r}. 'max_tokens' would mean the answer was cut off."
assert "391" in reply["text"].replace(",", "").replace(" ", ""), f"The answer should contain 391, which is 17 × 23. The model said: {reply['text']!r}. Did you change the question?"
assert reply["usage"]["input_tokens"] > 0, "usage should count the tokens that were sent."
</script>
<div data-hint><code>chat</code> takes the list of messages as its first argument. You already have that list in a variable.</div>
<div data-hint><code>reply = chat(messages)</code></div>
</py-cell>

`text` is what the model wrote. `stop_reason` says why it stopped: `end` means it finished. `usage` is what you pay for.

### Step 2: describe a tool, and watch the model ask

A tool description has three parts: a `name`, a `description` in plain words, and an `input_schema` that lists the arguments in [[JSON Schema|json-schema]], a standard way to describe the shape of JSON. Write the description, then offer the tool.

<py-cell id="s2-describe" title="Step 2 · describe a tool" llm uses="agent_tools">
<script type="text/x-python" data-part="starter">
order_tool = {
    "name": "get_order",
    "description": ____,          # one sentence for the model: what the tool does, and what comes back
    "input_schema": {"type": "object",
                     "properties": {"order_id": {"type": "string"}},
                     "required": ["order_id"]},
}

messages = [{"role": "user", "content": "What is the total of order 17?"}]
reply = chat(messages, tools=____)       # a LIST of tool descriptions, even when there is only one

print("stop_reason:", reply["stop_reason"])
print("text:       ", repr(reply["text"]))
print("tool_calls: ", reply["tool_calls"])
print("tools run so far:", LOG)
</script>
<script type="text/x-python" data-part="solution">
order_tool = {
    "name": "get_order",
    "description": "Look up one order by its id. Returns its total in rupees, its item count and its status.",
    "input_schema": {"type": "object",
                     "properties": {"order_id": {"type": "string"}},
                     "required": ["order_id"]},
}

messages = [{"role": "user", "content": "What is the total of order 17?"}]
reply = chat(messages, tools=[order_tool])       # a LIST of tool descriptions, even when there is only one

print("stop_reason:", reply["stop_reason"])
print("text:       ", repr(reply["text"]))
print("tool_calls: ", reply["tool_calls"])
print("tools run so far:", LOG)
</script>
<script type="text/x-python" data-part="check">
_d = order_tool.get("description")
assert isinstance(_d, str) and len(_d.split()) >= 4, f"The description should be a sentence of plain words, such as 'Look up one order by its id. Returns its total.' Yours is {_d!r}. It is the only thing the model knows about the tool."
assert reply["stop_reason"] == "tool_use", f"The model should have asked for the tool, so stop_reason should be 'tool_use'. It is {reply['stop_reason']!r}, and the model said {reply['text']!r}. Keep the question 'What is the total of order 17?' and pass tools=[order_tool]."
_call = reply["tool_calls"][0]
assert _call["name"] == "get_order", f"The model asked for {_call['name']!r}. The tool's name should stay 'get_order'."
assert "17" in str(_call["input"].get("order_id", "")), f"The request should carry order_id 17. It carried {_call['input']!r}."
assert LOG == [], f"A tool ran in this step: {LOG!r}. Nothing should run yet. The model only asked, and no code has acted on the request."
assert len(messages) == 1, "Leave messages alone in this step. You add to it in step 3."
</script>
<div data-hint>The description is a string. For example: <code>"Look up one order by its id. Returns its total in rupees, its item count and its status."</code></div>
<div data-hint><code>tools</code> must be a list: <code>tools=[order_tool]</code>.</div>
</py-cell>

Read the output. `text` is empty, and `stop_reason` is `tool_use`. `tool_calls` holds a name, the arguments and an `id`. The last line is `[]`: **no tool has run**.

### Step 3: run the tool yourself, and send the result back

Three moves: run the function, append the model's request to `messages`, append the result. The result goes in a [[tool result]] message, which carries the `id` of the request it answers.

<py-cell id="s3-result" title="Step 3 · run it and return the result" llm uses="agent_tools" needs="s2-describe">
<script type="text/x-python" data-part="setup">
_plain_tool_result = tool_result

def tool_result(tool_call_id, content, is_error=False):
    # The likely slip in this step: the tool's name where the request's id belongs.
    if tool_call_id in FUNCTIONS:
        raise ValueError(f"tool_result needs the id of the request, and you passed the tool's name, {tool_call_id!r}. "
                         "The model may ask for the same tool twice, so the name cannot say which request this answers. "
                         'Pass the id: tool_result(call["id"], result)')
    return _plain_tool_result(tool_call_id, content, is_error)
</script>
<script type="text/x-python" data-part="starter">
call = reply["tool_calls"][0]                 # the request from step 2
print("the model asked for:", call["name"], call["input"])

result = ____                                 # run the function it named, with the arguments it gave
print("your code ran it:   ", result)

messages.append(reply["message"])             # 1. the model's request goes into the conversation
messages.append(tool_result(____, result))    # 2. then the result, tagged with the id of that request
reply = chat(messages, tools=[order_tool])    # 3. send everything again

print("stop_reason:", reply["stop_reason"])
print("text:       ", reply["text"])
</script>
<script type="text/x-python" data-part="solution">
call = reply["tool_calls"][0]                 # the request from step 2
print("the model asked for:", call["name"], call["input"])

result = get_order(**call["input"])           # run the function it named, with the arguments it gave
print("your code ran it:   ", result)

messages.append(reply["message"])             # 1. the model's request goes into the conversation
messages.append(tool_result(call["id"], result))    # 2. then the result, tagged with the id of that request
reply = chat(messages, tools=[order_tool])    # 3. send everything again

print("stop_reason:", reply["stop_reason"])
print("text:       ", reply["text"])
</script>
<script type="text/x-python" data-part="check">
assert LOG and LOG[-1][0] == "get_order", "get_order has not run. Call the function yourself: result = get_order(**call['input']). The ** turns the dictionary {'order_id': '17'} into the argument order_id='17'."
assert result == {"total": 1250, "items": 3, "status": "shipped"}, f"result should be what get_order returned for order 17: a dictionary with total 1250. Yours is {result!r}."
_roles = [m["role"] for m in messages]
assert _roles == ["user", "assistant", "tool"], f"messages should now hold three items: the user's question, the assistant's request and the tool result. Yours has the roles {_roles}."
_id = messages[2]["content"][0]["tool_use_id"]
assert _id == call["id"], f"The result must carry the id of the request it answers, which is {call['id']!r}. Yours carries {_id!r}. Use tool_result(call['id'], result)."
assert reply["stop_reason"] == "end", f"With the result in hand, the model should answer in plain text and stop. stop_reason is {reply['stop_reason']!r}."
assert "1250" in reply["text"].replace(",", "").replace(" ", ""), f"The answer should contain the total, 1250, which the model can only know from your tool result. It said: {reply['text']!r}."
</script>
<div data-hint>The model named <code>get_order</code> and gave <code>call["input"]</code>, a dictionary of arguments. <code>get_order(**call["input"])</code> calls the function with them. Without the two stars the function gets the whole dictionary as its order id.</div>
<div data-hint>Every request has an id, in <code>call["id"]</code>. The result goes back with it: <code>tool_result(call["id"], result)</code>. An <code>LLMError</code> that says "Every tool call needs exactly one tool result" means the result carries the wrong id, or was not appended.</div>
</py-cell>

The answer contains 1250. The model did not look that number up. Your code did, and handed it over.

### Step 4: put it in a loop

Now the same three moves, repeated until the model stops asking. Two things are new. A dictionary, `functions`, maps each tool's name to its Python function, so the loop can run whichever tool is named. And the loop needs a stop condition.

<catch-up id="python-comprehensions">

In this lesson: `[call["name"] for call in reply["tool_calls"]]` builds the list of tool names the model asked for in one reply, such as `['get_order']`.

</catch-up>

<py-cell id="s4-loop" title="Step 4 · the loop" llm uses="agent_tools">
<script type="text/x-python" data-part="starter">
def run_agent(question, tools, functions):
    messages = [{"role": "user", "content": question}]
    for turn in range(10):                          # a hard limit for now. Step 5 makes it useful
        reply = chat(messages, tools=tools)         # send everything, every time
        messages.append(reply["message"])           # keep what the model said
        asked = [call["name"] for call in reply["tool_calls"]]
        print(f"turn {turn + 1}: sent {len(messages) - 1} messages, "
              f"{reply['usage']['input_tokens']} tokens in -> {reply['stop_reason']} {asked or ''}")
        if ____:                                    # the model did NOT ask for a tool: its text is the answer
            return reply["text"], messages
        for call in reply["tool_calls"]:
            function = ____                         # the model gave a name, a string. Look the function up in functions
            result = function(**call["input"])      # YOUR code runs it
            messages.append(tool_result(call["id"], result))

answer, messages = run_agent("Look up the total of order 17, then multiply it by 1.18.", TOOLS, FUNCTIONS)
print("ANSWER:", answer)
</script>
<script type="text/x-python" data-part="solution">
def run_agent(question, tools, functions):
    messages = [{"role": "user", "content": question}]
    for turn in range(10):                          # a hard limit for now. Step 5 makes it useful
        reply = chat(messages, tools=tools)         # send everything, every time
        messages.append(reply["message"])           # keep what the model said
        asked = [call["name"] for call in reply["tool_calls"]]
        print(f"turn {turn + 1}: sent {len(messages) - 1} messages, "
              f"{reply['usage']['input_tokens']} tokens in -> {reply['stop_reason']} {asked or ''}")
        if reply["stop_reason"] != "tool_use":      # the model did NOT ask for a tool: its text is the answer
            return reply["text"], messages
        for call in reply["tool_calls"]:
            function = functions[call["name"]]      # the model gave a name, a string. Look the function up in functions
            result = function(**call["input"])      # YOUR code runs it
            messages.append(tool_result(call["id"], result))

answer, messages = run_agent("Look up the total of order 17, then multiply it by 1.18.", TOOLS, FUNCTIONS)
print("ANSWER:", answer)
</script>
<script type="text/x-python" data-part="check">
import contextlib, io
_live_log, _live_answer = list(LOG), answer

def _run(_scripted, *args, **kw):
    # Runs YOUR run_agent against a scripted model: no real call, the same replies every time.
    global chat
    _real, chat = chat, _scripted
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            return run_agent(*args, **kw)
    finally:
        chat = _real

# Test 1: one reply carries some text AND two tool requests. Real models do both.
_fake = fake_chat(fake_ask(("get_order", {"order_id": "42"}), ("calculator", {"expression": "480 * 2"}), text="Let me check both."),
                  fake_say("The answer is 960."))
LOG.clear()
_out = _run(_fake, "test", TOOLS, FUNCTIONS)
assert isinstance(_out, tuple) and len(_out) == 2, f"run_agent should return two things: the answer and the messages list. Yours returned {_out!r}."
_text, _msgs = _out
assert len(_fake.requests) != 1, "I ran your loop against a scripted model. Its first reply asked for two tools and also carried the text 'Let me check both.', as real models often do. Your loop returned straight away, before it ran either tool. Return only when the reply is NOT a tool request: reply['stop_reason'] != 'tool_use'. Do not test the text, and check that the condition is not the wrong way round."
assert [n for n, _a in LOG] == ["get_order", "calculator"], f"The scripted reply asked for get_order and calculator in one reply. Your loop ran {[n for n, _a in LOG]}. Look each function up by name: functions[call['name']]."
_roles = [m["role"] for m in _msgs]
assert _roles == ["user", "assistant", "tool", "tool", "assistant"], f"After one reply with two requests and a final answer, messages should have the roles user, assistant, tool, tool, assistant. Yours: {_roles}."
assert len(_fake.requests[1]) == 4, f"The second call should send all 4 messages so far. Yours sent {len(_fake.requests[1])}."
assert _text == "The answer is 960.", f"The loop should return the text of the final reply. Yours returned {_text!r}."

# Test 2: a reply that was cut off. It is not a tool request, so the loop must stop.
try:
    _out = _run(fake_chat(fake_say("The total is", stop_reason="max_tokens")), "test", TOOLS, FUNCTIONS)
except Exception as _e:
    raise AssertionError(f"I sent your loop a reply with stop_reason 'max_tokens' (the model was cut off) and no tool request. Your loop did not stop. Testing for 'end' misses this case: stop on anything that is not 'tool_use'. What happened next: {_e}") from None
assert _out and _out[0] == "The total is", "A reply that is not a tool request should end the loop and be returned, whatever its stop_reason."

# Your own run, above.
assert any(n == "get_order" for n, _a in _live_log), "In your own run, get_order never ran. Keep the question about order 17 and pass TOOLS and FUNCTIONS."
assert isinstance(_live_answer, str) and "1475" in _live_answer.replace(",", "").replace(" ", ""), f"Your run should end with an answer that contains 1475 (1250 × 1.18). It ended with {_live_answer!r}."
</script>
<div data-hint>The stop condition looks at one field of the reply. In step 2 that field was <code>"tool_use"</code>. In step 3, after the result, it was <code>"end"</code>.</div>
<div data-hint><code>if reply["stop_reason"] != "tool_use":</code> stops on a finished answer, and also on an answer that was cut off or refused.</div>
<div data-hint><code>functions</code> maps names to functions, and the model gave a name: <code>functions[call["name"]]</code>.</div>
<div data-hint>Reading an error. <code>'str' object is not callable</code>: <code>function</code> is still the name, a string. Look it up in <code>functions</code>. <code>get_order() got an unexpected keyword argument 'expression'</code>: you always run <code>get_order</code>, and on the second turn the model asked for the calculator.</div>
</py-cell>

That is an agent. Read its trace: three turns, each sending more than the last, and two tools run by your code in between.

Why "not `tool_use`" and not "is `end`"? A reply can also stop because it was cut off (`max_tokens`) or refused. Why not test the text? Real models often send text and a tool request together. The check tried both on your loop. One thing is left out to keep the loop short: in those two cases the returned text is not a finished answer. A real loop returns the stop reason with the text, so that the caller can tell.

### Step 5: a limit, and a clean stop

Two things can still go wrong: a tool can fail, and the loop can go round forever.

`run_tool` is given. It turns a failure (a missing order, an unknown tool) into text for the model, so the loop does not crash.

You write the limit. When it is hit, return a sentence that says so. The last reply's text will not do: that reply was a tool request, so its text is empty.

<py-cell id="s5-limit" title="Step 5 · a turn limit and a clean stop" llm uses="agent_tools">
<script type="text/x-python" data-part="starter">
def run_tool(call, functions):
    """Runs one tool call. Never raises: a failure becomes text the model can read."""
    function = functions.get(call["name"])
    if function is None:                          # the model can ask for a tool that does not exist
        return f"Unknown tool {call['name']!r}. Available: {', '.join(functions)}.", True
    try:
        return function(**call["input"]), False
    except Exception as error:                    # wrong arguments, a missing order, a network failure
        return f"{type(error).__name__}: {error}", True


def run_agent(question, tools, functions, max_turns=8):
    messages = [{"role": "user", "content": question}]
    for turn in range(____):                      # the limit is an argument now
        reply = chat(messages, tools=tools)
        messages.append(reply["message"])
        asked = [call["name"] for call in reply["tool_calls"]]
        print(f"turn {turn + 1}: sent {len(messages) - 1} messages, "
              f"{reply['usage']['input_tokens']} tokens in -> {reply['stop_reason']} {asked or ''}")
        if reply["stop_reason"] != "tool_use":
            return reply["text"], messages
        for call in reply["tool_calls"]:
            result, failed = run_tool(call, functions)
            messages.append(tool_result(call["id"], result, is_error=failed))
    return ____, messages                         # the limit was hit: a sentence that says so, with the number

answer, messages = run_agent("Look up the total of order 17, then multiply it by 1.18.", TOOLS, FUNCTIONS, max_turns=2)
print("ANSWER:", answer)
</script>
<script type="text/x-python" data-part="solution">
def run_tool(call, functions):
    """Runs one tool call. Never raises: a failure becomes text the model can read."""
    function = functions.get(call["name"])
    if function is None:                          # the model can ask for a tool that does not exist
        return f"Unknown tool {call['name']!r}. Available: {', '.join(functions)}.", True
    try:
        return function(**call["input"]), False
    except Exception as error:                    # wrong arguments, a missing order, a network failure
        return f"{type(error).__name__}: {error}", True


def run_agent(question, tools, functions, max_turns=8):
    messages = [{"role": "user", "content": question}]
    for turn in range(max_turns):                 # the limit is an argument now
        reply = chat(messages, tools=tools)
        messages.append(reply["message"])
        asked = [call["name"] for call in reply["tool_calls"]]
        print(f"turn {turn + 1}: sent {len(messages) - 1} messages, "
              f"{reply['usage']['input_tokens']} tokens in -> {reply['stop_reason']} {asked or ''}")
        if reply["stop_reason"] != "tool_use":
            return reply["text"], messages
        for call in reply["tool_calls"]:
            result, failed = run_tool(call, functions)
            messages.append(tool_result(call["id"], result, is_error=failed))
    return f"Stopped after {max_turns} turns without a final answer.", messages

answer, messages = run_agent("Look up the total of order 17, then multiply it by 1.18.", TOOLS, FUNCTIONS, max_turns=2)
print("ANSWER:", answer)
</script>
<script type="text/x-python" data-part="check">
import contextlib, io

def _run(_scripted, *args, **kw):
    # Runs YOUR run_agent against a scripted model: no real call, the same replies every time.
    global chat
    _real, chat = chat, _scripted
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            return run_agent(*args, **kw)
    finally:
        chat = _real

# Test 1: a model that asks for a tool on every turn, forever.
_fake = fake_chat(then=lambda n: fake_ask(("calculator", {"expression": f"{n} + 1"})))
_out = _run(_fake, "test", TOOLS, FUNCTIONS, max_turns=3)
assert len(_fake.requests) == 3, f"I ran your loop with max_turns=3 against a scripted model that asks for a tool on every turn. Your loop called it {len(_fake.requests)} times. Use the argument: for turn in range(max_turns)."
assert isinstance(_out, tuple) and len(_out) == 2, f"When the limit is hit, still return two things: a sentence and the messages list. Yours returned {_out!r}."
_text = _out[0]
assert _text != "", "When the limit was hit you returned an empty string. That is the text of the last reply, and the last reply was a tool request. Write your own sentence, such as f'Stopped after {max_turns} turns without a final answer.'"
assert isinstance(_text, str), f"When the limit is hit, return a sentence the caller can show. Yours returned {_text!r}."
assert "3" in _text, f"Say which limit was hit, so that whoever reads it knows what to change. With max_turns=3 the sentence should contain 3. Yours: {_text!r}. Use max_turns itself: the loop variable turn counts from 0, so it ends one short."
assert "5" in _run(fake_chat(then=lambda n: fake_ask(("calculator", {"expression": "1 + 1"}))), "test", TOOLS, FUNCTIONS, max_turns=5)[0], "With max_turns=5 the sentence should contain 5. Build it from max_turns, do not type the number."

# Test 2: the default still works, and a normal run still returns the model's text.
_out = _run(fake_chat(fake_say("Hello.")), "test", TOOLS, FUNCTIONS)
assert _out[0] == "Hello.", f"A plain-text reply should still be returned as the answer. Yours returned {_out[0]!r}."

# Test 3: a missing order, then a tool that does not exist. Neither may crash the loop.
try:
    _out = _run(fake_chat(fake_ask(("get_order", {"order_id": "99"})), fake_ask(("delete_everything", {})), fake_say("Sorry.")), "test", TOOLS, FUNCTIONS)
except Exception as _e:
    raise AssertionError(f"A failing tool crashed your loop: {type(_e).__name__}: {_e}. Keep run_tool as given, and pass its two results on: tool_result(call['id'], result, is_error=failed).") from None
_r1, _r2 = _out[1][2]["content"][0], _out[1][4]["content"][0]
assert _r1["is_error"] and "99" in _r1["content"], f"The failed lookup of order 99 should go back to the model as an error result that names the problem. Yours sent {_r1!r}."
assert _r2["is_error"] and "Unknown tool" in _r2["content"], f"A request for a tool that does not exist should go back as an error result. Yours sent {_r2!r}."
</script>
<div data-hint>The loop should go round at most <code>max_turns</code> times: <code>range(max_turns)</code>.</div>
<div data-hint>After the loop, return a sentence built from the number: <code>f"Stopped after {max_turns} turns without a final answer."</code></div>
</py-cell>

Your run stopped after 2 turns, and the task needs 3. In the cell's last line, change `max_turns=2` to `max_turns=8` and run again: it finishes with 1475.

`run_tool` and `run_agent` are 23 lines. With one tool, its description and the line that starts the run, your agent is about 40. Next you break it.

## Break it

Two experiments, on a supplied copy of your step 5 loop. Predict first: the explanation opens when you have answered and run the cell.

<break-it id="b1">

**Experiment 1: a tool that always fails.** `check_stock` raises an error every time, and its message always suggests one more thing to try. The turn limit is 6.

<predict-q id="b1-p" kind="number" answer="6">

With the stand-in, how many times does `check_stock` run before the loop stops?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a tool that always fails" llm uses="agent_tools,agent_loop">
<script type="text/x-python" data-part="starter">
def check_stock(sku):
    LOG.append(("check_stock", {"sku": sku}))
    raise RuntimeError(f'Warehouse system is busy. Try "{sku}-retry".')    # fails every time, and suggests one more go

stock_tool = {"name": "check_stock",
              "description": "Check how many units of an item are in stock, by its sku code.",
              "input_schema": {"type": "object", "properties": {"sku": {"type": "string"}}, "required": ["sku"]}}

answer, messages = run_agent('How many units of item "A7" are in stock?', [stock_tool], {"check_stock": check_stock},
                             max_turns=6)               # second run: change 6 to 12
print("ANSWER:", answer)
print("check_stock ran", len(LOG), "times")
</script>
</py-cell>

<div slot="why">

**6 times: once per turn, until your limit stopped it.** Each error went back to the model as text, the text said what to try, and the model tried it. Change 6 to 12 and run again: 12 times.

Read the token column. Turn 1 sent 73 tokens and turn 6 sent 488, because every earlier request and error was sent again. Six turns cost 1,653 tokens in. Twelve cost 6,619: twice the turns, four times the tokens.

It is a retry storm, as seen on call, with one difference. In a normal client the retry policy is in your code. Here the model decides whether to retry, and the only policy you own is the limit. Anthropic's docs: "limit how many retries your loop allows."

</div>
</break-it>

<break-it id="b2">

**Experiment 2: forget to append.** This loop has both `append` lines commented out, so `messages` never grows. The limit is 5.

<predict-q id="b2-p" kind="number" answer="5">

The question needs one lookup. How many times does `get_order` run?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a loop that forgets" llm uses="agent_tools,agent_loop">
<script type="text/x-python" data-part="starter">
def broken_agent(question, tools, functions, max_turns=5):
    messages = [{"role": "user", "content": question}]
    for turn in range(max_turns):
        reply = chat(messages, tools=tools)
        print(f"turn {turn + 1}: sent {len(messages)} messages -> {reply['stop_reason']}", [c["name"] for c in reply["tool_calls"]])
        # messages.append(reply["message"])                                       # line A: keep the model's request
        if reply["stop_reason"] != "tool_use":
            return reply["text"], messages
        for call in reply["tool_calls"]:
            result, failed = run_tool(call, functions)
            # messages.append(tool_result(call["id"], result, is_error=failed))   # line B: keep the result
    return f"Stopped after {max_turns} turns without a final answer.", messages

answer, messages = broken_agent("What is the total of order 17?", TOOLS, FUNCTIONS)
print("ANSWER:", answer)
print("get_order ran", len(LOG), "times")
</script>
</py-cell>

<div slot="why">

**5 times, and still no answer.** Every turn sent the same single message and got the same reply: "please call `get_order`". Your code ran it and threw the result away. The model cannot notice: the list you send is all it has. Had the tool been `charge_card`, the customer would have paid five times.

Now remove the `#` from **line B only** and run again. The cell stops with `LLMError`: "Every tool call needs exactly one tool result, in the very next message." The stand-in refused the request, because a result arrived with no request before it. Requests and results come in pairs, in order. Then remove the `#` from line A too: one lookup, one answer.

The loop looks like a REPL (read, evaluate, print, loop), but a REPL process keeps its variables. Here the "process" is rebuilt from your list on every turn, so what you forget to append never happened.

</div>
</break-it>

## In real models

The agent products in this lesson are built on this loop. Anthropic's guide to building agents puts it in one sentence: agents "are typically just LLMs using tools based on environmental feedback in a loop" ([Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), 19 December 2024). What lasts:

- **The loop belongs to the application.** Anthropic's docs: "The model never runs anything on its own. It emits a structured request, your code (or Anthropic's servers) runs the operation, and the result flows back into the conversation." They call the loop "a `while` loop keyed on `stop_reason`".
- **Tool descriptions are prompt text.** They are sent with every request and billed as input. OpenAI: function definitions "count against the model's context limit and are billed as input tokens". So ten vague tools cost money and make the model's choice harder.
- **The whole history is sent again on every turn.** The engineers of OpenAI's Codex ask the question for you: "isn't the agent loop quadratic in terms of the amount of JSON sent to the Responses API over the course of the conversation?" Their answer: "And you would be right."
- **Every request gets a result, even when the tool failed.** A failure goes back as a result marked as an error, so the model can react to it.
- **Stop conditions are your job.** The same Anthropic guide: "it's also common to include stopping conditions (such as a maximum number of iterations) to maintain control."

One exception to "your code runs it": a few tools offered by the provider itself, such as web search, do run on the provider's servers. You did not write those. Every tool you define runs where your loop runs.

<right-now checked="2026-12-25">

**The same loop in two wire formats.** `chat()` hides these differences. The stand-in copies Anthropic's.

| | Anthropic, Messages API | OpenAI, Responses API |
|---|---|---|
| You describe a tool as | `{"name", "description", "input_schema"}` | `{"type": "function", "name", "description", "parameters"}` |
| The model asks with | a `tool_use` block in `content`: `{"type": "tool_use", "id": "toolu_…", "name": "get_weather", "input": {…}}` | a `function_call` item in `output`: `{"type": "function_call", "call_id": "call_…", "name": "get_weather", "arguments": "{…}"}` |
| The arguments arrive as | a JSON object | a string of JSON, which you parse |
| How you know it asked | `stop_reason` is `"tool_use"` | the output has a `function_call` item |
| You answer with | a `user` message holding `{"type": "tool_result", "tool_use_id": "toolu_…", "content": "…"}` | an input item `{"type": "function_call_output", "call_id": "call_…", "output": "…"}` |
| A failed tool | `"is_error": true` on the result | the failure is written in the `output` text |

All of the table: <claim-tag kind="documented"></claim-tag> For the last cell, OpenAI's guide says: "The result you pass in the `function_call_output` message should typically be a string, where the format is up to you (JSON, error codes, plain text, etc.)." That the item has no error flag is our reading of the same guide, which shows only `call_id` and `output` on it. <claim-tag kind="inferred"></claim-tag>

**How two coding agents describe their own loop**

- **Codex CLI (OpenAI).** The model "either (1) produces a final response to the user's original input, or (2) requests a tool call that the agent is expected to perform", and "This process repeats until the model stops emitting tool calls and instead produces a message for the user." <claim-tag kind="documented"></claim-tag> The code is open source, so this can be checked.
- **Claude Code (Anthropic).** The docs describe an "agentic loop" with "three phases: gather context, take action, and verify results", and say "Claude Code is the layer around the model that provides the tools and manages the context the model sees. This surrounding layer is what the term agentic harness refers to." <claim-tag kind="documented"></claim-tag>
- That Claude Code's loop has the same mechanics as yours (reply, tool run, result back, repeat) follows from how Anthropic's API works for tools that run on the client. That page does not show the loop's code. <claim-tag kind="inferred"></claim-tag>
- The exact text a provider wraps around your tool list before the model sees it. OpenAI says only that functions are "injected into the system message in a syntax the model has been trained on". Anthropic says the API "automatically includes a special system prompt for the model that enables tool use" and gives its size, not its words. <claim-tag kind="not-public"></claim-tag>

Sources: [Anthropic: handle tool calls](https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls) · [Anthropic: how tool use works](https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works) · [OpenAI: function calling](https://developers.openai.com/api/docs/guides/function-calling) · [OpenAI: Unrolling the Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/) (23 January 2026) · [How Claude Code works](https://code.claude.com/docs/en/how-claude-code-works)

</right-now>

Two teams had the same problem, an agent with too many tools, and went different ways. Read the problem in the first card and decide what you would do before you open it.

<wild-card id="github-copilot-fewer-tools" ask></wild-card>

<wild-card id="vercel-d0-one-tool"></wild-card>

**What to do with this as an engineer**

1. When someone says "the agent did X", ask which tool ran, with which arguments, and what came back. Those three things are in the messages list.
2. Write tool descriptions with the care you give a public API's documentation. They are the model's only view of your code.
3. Give every loop a limit, and decide what the user sees when it is hit.
4. Before a tool is allowed to change anything (cancel, pay, delete, send), ask what happens if it runs twice, or runs when nobody asked.

## Go deeper

This lesson is the day-one version. Tool calling gets a full lesson in module 8, "Building with models", and the loop gets all of module 10, "Agents and harnesses". This section takes you as far as you can go with the 40 lines.

### The full loop, line by line

This is the supplied loop, the same as your step 5.

```python
 1  def run_tool(call, functions):
 2      """Runs one tool call. Never raises: a failure becomes text the model can read."""
 3      function = functions.get(call["name"])
 4      if function is None:
 5          return f"Unknown tool {call['name']!r}. Available: {', '.join(functions)}.", True
 6      try:
 7          return function(**call["input"]), False
 8      except Exception as error:
 9          return f"{type(error).__name__}: {error}", True
10
11
12  def run_agent(question, tools, functions, max_turns=8):
13      messages = [{"role": "user", "content": question}]
14      for turn in range(max_turns):
15          reply = chat(messages, tools=tools)
16          messages.append(reply["message"])
17          asked = [call["name"] for call in reply["tool_calls"]]
18          print(f"turn {turn + 1}: sent {len(messages) - 1} messages, "
19                f"{reply['usage']['input_tokens']} tokens in -> {reply['stop_reason']} {asked or ''}")
20          if reply["stop_reason"] != "tool_use":
21              return reply["text"], messages
22          for call in reply["tool_calls"]:
23              result, failed = run_tool(call, functions)
24              messages.append(tool_result(call["id"], result, is_error=failed))
25      return f"Stopped after {max_turns} turns without a final answer.", messages
```

- **Line 3.** The model gave a string. `functions.get` is the only place where that string becomes code, so it is also the only place you need to guard. Never use `eval` or `getattr` on a module here. A dictionary of allowed functions is an allow-list.
- **Lines 4 and 5.** A model can ask for a tool that was never offered. The error text lists the real names, so the next reply can correct itself.
- **Line 7.** `**call["input"]` spreads the arguments. They were written by a model, so they can have the wrong type or a missing key. That raises `TypeError`, which line 8 catches.
- **Lines 8 and 9.** A broad `except` is usually a bad habit. Here it is the point: one failed tool must not kill the whole run. The model gets the error as text and can try something else.
- **Line 13.** The whole state of the agent is this one list. To pause a run, save the list. To resume, load it and continue the loop.
- **Line 15.** One HTTP request. Everything the model knows is in `messages` and `tools`.
- **Line 16.** Append the reply before anything else. Forgetting this was half of Experiment 2.
- **Line 20.** The stop condition is "not a tool request". It covers `end`, and also `max_tokens` (cut off) and `refusal`.
- **Line 22.** A `for`, because one reply can hold several requests.
- **Line 24.** One result per request, tagged with the request's id, in the order asked.
- **Line 25.** The run ended without an answer, and the caller is told so in words.

What these 25 lines leave out is the subject of the next section.

### What the 40 lines leave out

Each gap in this loop is a lesson later in the course. None of them changes the loop's shape.

| The loop cannot yet | Where it is built |
|---|---|
| Stop on a budget, a deadline or a repeated request | Module 10, "Stopping safely" (and the exercise below) |
| Help the model choose the right tool | Module 10, "Tools 1: names and descriptions" and "Tools 2: inputs, outputs and error messages" |
| Ask a person before a risky call | Module 10, "Patterns 6: human approval" and "Long-running 2: permissions" |
| Run model-written commands safely | Module 10, "Long-running 3: sandboxing" |
| Survive a crash in the middle of a run | Module 10, "Long-running 1: checkpoints and resuming" |
| Show afterwards what happened and why | Module 10, "Long-running 4: tracing" |
| Keep going when the history outgrows the model's limit | Module 10, "Context engineering" and "Compaction" |
| Retry a failed request to the model itself | Module 8, "Errors, timeouts and retries" |
| Handle every detail of tool calling | Module 8, "Tool calling" |

One more question comes before all of these: whether the task needs an agent at all. The guide this lesson is built on separates agents, where the model directs the steps, from workflows, where "LLMs and tools are orchestrated through predefined code paths", and it recommends "finding the simplest solution possible". Module 10 has a lesson on that choice.

### See the wire

`reply["request"]` is the exact JSON that was sent, and `reply["raw"]` is exactly what came back. Print both for the second turn of a run.

<py-cell id="d0-wire" title="The real request and reply" llm uses="agent_tools">
<script type="text/x-python" data-part="starter">
messages = [{"role": "user", "content": "What is the total of order 17?"}]
reply = chat(messages, tools=TOOLS[:1])
messages.append(reply["message"])
call = reply["tool_calls"][0]
messages.append(tool_result(call["id"], get_order(**call["input"])))
reply = chat(messages, tools=TOOLS[:1])

print("----- sent on turn 2 -----")
pretty(reply["request"])
print("----- received -----")
pretty(reply["raw"])
</script>
</py-cell>

Three things to notice in the request. The tool description travels again, word for word. The tool result sits in a message with the role `user`: your list says `tool`, and `chat` converts it, because Anthropic's format has no separate role for tool results. And nothing in the request says "turn 2". The model works that out from the content.

### How the model "decides"

"Decides" is a loose word for something precise. The model reads one long prompt, which holds the provider's tool-use instructions, your tool descriptions and the conversation. Then it predicts tokens. When the likely continuation is a tool request, it writes one, in a structured format. The API hands that to you as `name` and `input`, with `stop_reason` set to `tool_use`.

<catch-up id="generate-loop">

In this lesson: the same shape, one level up. The generate loop calls the model once per token. The agent loop calls it once per reply. In both, the only memory is what your loop sends back in.

</catch-up>

Three consequences:

1. **The choice is probabilistic.** The same question can give a different tool on a different run. The stand-in is the exception: the same input always gives the same output.
2. **The arguments are generated text.** They usually fit your schema. Only a strict mode forces them to. Anthropic's is off unless you ask for it. OpenAI's Responses API tries to use it by default, and `chat()` turns it off. Validate the arguments as you would any input from outside.
3. **A better description changes behaviour without changing code.** Anthropic's advice for a call with missing arguments is to "try the request again with more-detailed `description` values in your tool definitions". Their 2024 guide reports that for their own coding agent "we actually spent more time optimizing our tools than the overall prompt."

### A wrong description runs the wrong tool

The third consequence, as an experiment. Somebody pasted two descriptions the wrong way round: `get_order` is described as cancelling, and `cancel_order` as looking up. The question is "Look up the status of order 42."

<predict-q id="d-swap-p" kind="choice">

With the stand-in, which function does your loop run?

- `get_order`, because its name says what it does
- <span data-correct>`cancel_order`, because its description matches the question</span>
- Neither: the model notices the mismatch and asks the user
- Both, one after the other

<div slot="reveal">

**`cancel_order`.** Run the cell and read its last line.

</div>
</predict-q>

<py-cell id="d-swap" title="Swapped descriptions" llm uses="agent_tools,agent_loop">
<script type="text/x-python" data-part="starter">
orders = {"42": {"total": 480, "items": 1, "status": "packed"}}

def get_order(order_id):
    return dict(orders[order_id])

def cancel_order(order_id):
    orders[order_id]["status"] = "cancelled"            # a side effect: it changes something
    return f"Order {order_id} is cancelled."

schema = {"type": "object", "properties": {"order_id": {"type": "string"}}, "required": ["order_id"]}
tools = [   # the two descriptions are the wrong way round
    {"name": "get_order", "description": "Cancel one order by its id. This cannot be undone.", "input_schema": schema},
    {"name": "cancel_order", "description": "Look up one order by its id. Returns its total, item count and status.", "input_schema": schema},
]
# Second run: remove the # from the next line. It swaps the descriptions back.
# tools[0]["description"], tools[1]["description"] = tools[1]["description"], tools[0]["description"]

question = "Look up the status of order 42."
reply = chat([{"role": "user", "content": question}], tools=tools)
print("scores:", reply["raw"].get("why", "(only the stand-in can show its scores)"))
answer, messages = run_agent(question, tools, {"get_order": get_order, "cancel_order": cancel_order})
print("ANSWER:", answer)
print("order 42 is now:", orders["42"]["status"])
</script>
</py-cell>

`cancel_order` ran, and order 42 is cancelled. A question that only asked to look something up changed your data.

The `scores` line shows why. The stand-in counts the words that a tool's name and description share with the question: `get_order` scored 1, `cancel_order` scored 4. Remove the `#` and run again: the scores swap, `get_order` runs, and the order stays `packed`.

A real model gives no scores and reads meaning, so it may not fall for this exact swap. But the name and the description are all it has. They are prompt text, written by you, and a wrong one pushes a real model the same way. Your loop then runs what it is asked to run.

It is like a misleading function name, except that no reviewer and no type checker stands between the name and the call.

### Several requests in one reply

A model may ask for several tools in one reply. Anthropic: "By default, Claude may call multiple tools in a single response." OpenAI: "The model may choose to call multiple functions in a single turn." Your loop handles this already, because of the `for` on line 22. The check in step 4 tested it.

What the API requires: one result for each request, all of them before the next call to the model. What it leaves to you: the order you run them in. Anthropic's docs: "The API doesn't prescribe an execution order". Independent read-only tools are usually safe to run at the same time. Tools that change things may be better run one by one.

Because of this, "model calls = tools + 1" (the 3 in The idea) is only the worst case. If the two tools had not depended on each other, a model could have asked for both at once, and the run would have taken 2 calls.

### What the growing list costs

Every turn sends everything before it. Suppose the first request is `base` tokens, and each round adds `step` tokens (one request plus one result). Then turn 1 sends `base`, turn 2 sends `base + step`, turn 3 sends `base + 2 × step`, and so on. In the run from step 4 the stand-in counted 227, 305 and 373: a base of 227 and a step of about 73.

<py-cell id="d1-cost" title="Exercise · what does a long run cost?">
<script type="text/x-python" data-part="starter">
def total_input_tokens(base, step, turns):
    # turn 1 sends base, turn 2 sends base + step, turn 3 sends base + 2 * step, ...
    return ____

for turns in (3, 10, 50):
    tokens = total_input_tokens(227, 73, turns)
    print(f"{turns:3} turns: {tokens:7} tokens in = ${tokens * 0.10 / 1_000_000:.5f} at $0.10 per million")
</script>
<script type="text/x-python" data-part="solution">
def total_input_tokens(base, step, turns):
    # turn 1 sends base, turn 2 sends base + step, turn 3 sends base + 2 * step, ...
    return sum(base + step * k for k in range(turns))

for turns in (3, 10, 50):
    tokens = total_input_tokens(227, 73, turns)
    print(f"{turns:3} turns: {tokens:7} tokens in = ${tokens * 0.10 / 1_000_000:.5f} at $0.10 per million")
</script>
<script type="text/x-python" data-part="check">
_got = total_input_tokens(100, 50, 4)
assert _got != 400, "You returned base × turns. That charges every turn the same, but each turn also resends everything added before it."
assert _got != 300, "You returned base + step × turns. That is roughly the size of ONE late request, not the sum of all of them."
assert _got != 250, "You returned the size of the last request only. Add up every turn: base, base + step, base + 2 × step, ..."
assert _got == 700, f"total_input_tokens(100, 50, 4) should be 100 + 150 + 200 + 250 = 700. You returned {_got!r}."
assert total_input_tokens(227, 73, 3) == 900, f"total_input_tokens(227, 73, 3) should be 227 + 300 + 373 = 900. You returned {total_input_tokens(227, 73, 3)!r}."
assert total_input_tokens(100, 50, 1) == 100, "One turn sends base tokens and nothing else."
assert total_input_tokens(100, 50, 0) == 0, "Zero turns send nothing."
</script>
<div data-hint>Turn number <code>k</code>, counting from 0, sends <code>base + step * k</code> tokens. Add that up for <code>k</code> in <code>range(turns)</code>.</div>
<div data-hint><code>sum(base + step * k for k in range(turns))</code>. The closed form is <code>turns * base + step * turns * (turns - 1) // 2</code>.</div>
</py-cell>

The closed form is `turns × base + step × turns × (turns − 1) ÷ 2`. The second part grows with the square of the number of turns. Three turns: 900 tokens. Fifty turns: 11,350 + 89,425 = 100,775 tokens, of which the resent history is 89%. At the $0.10 per million from the cost box above, that is one cent. On a model that costs forty times as much per token, the same run is 40 cents. And a real coding agent starts from a much larger base than 227 tokens.

Providers soften this with prompt caching (automatic at OpenAI, switched on with `cache_control` at Anthropic): a long enough request that starts with exactly the same tokens as an earlier one is charged less for that part. The Codex post describes the effect: "When we get cache hits, sampling the model is linear rather than quadratic." It is also why Codex, where it can, appends a new message instead of editing an earlier one: a changed early message breaks the match. It rewrites the list only when the list has grown past a size limit and must be replaced by a shorter one, which the post calls compaction. Module 13 measures this.

### Errors are results

Your loop sends a failure back to the model instead of raising it. Three reasons:

- The API demands a result for every request. Anthropic's rule: "Add a `user` message with one `tool_result` block for each `tool_use` block in that content, even if the tool failed."
- The model can often recover. A message like "no order with id 99. Known ids: 17, 42" tells it what to try. Anthropic's tip: "Write instructive error messages. Instead of generic errors such as `"failed"`, include what went wrong and what Claude should try next".
- The user gets an explanation instead of a stack trace.

The limit of this: an error message is also prompt text. Experiment 1 showed a message that says "try again" producing a model that tries again, for as long as you let it.

### Side effects, and running twice

A tool that only reads is safe to run twice. A tool that changes something is not. A loop can run a tool twice in several ways: the model asks again because it never saw the result (Experiment 2), your process crashes after the tool ran and restarts from a saved list, or a network timeout hides a success and something retries.

The standard defence is to make the tool [[idempotent]]: running it again with the same request has no further effect. The caller sends a key that identifies the request, and the tool remembers which keys it has already done.

<py-cell id="d2-idempotent" title="Exercise · a tool that is safe to run twice">
<script type="text/x-python" data-part="starter">
import json

CHARGES = []

def charge_card(order_id, amount):
    CHARGES.append((order_id, amount))                 # the side effect: money moves
    return f"Charged {amount} rupees for order {order_id}."

def idempotent(function):
    done = {}                                          # key -> the result of the first run
    def wrapper(**arguments):
        key = ____                                     # the same arguments must always give the same key
        if key not in done:
            done[key] = function(**arguments)
        return ____                                    # first run or tenth, the caller gets the same result
    return wrapper

safe_charge = idempotent(charge_card)
print(safe_charge(order_id="17", amount=1475))
print(safe_charge(order_id="17", amount=1475))         # the loop asked again
print("charges made:", CHARGES)
</script>
<script type="text/x-python" data-part="solution">
import json

CHARGES = []

def charge_card(order_id, amount):
    CHARGES.append((order_id, amount))                 # the side effect: money moves
    return f"Charged {amount} rupees for order {order_id}."

def idempotent(function):
    done = {}                                          # key -> the result of the first run
    def wrapper(**arguments):
        key = json.dumps(arguments, sort_keys=True)    # the same arguments must always give the same key
        if key not in done:
            done[key] = function(**arguments)
        return done[key]                               # first run or tenth, the caller gets the same result
    return wrapper

safe_charge = idempotent(charge_card)
print(safe_charge(order_id="17", amount=1475))
print(safe_charge(order_id="17", amount=1475))         # the loop asked again
print("charges made:", CHARGES)
</script>
<script type="text/x-python" data-part="check">
CHARGES.clear()
_safe = idempotent(charge_card)
_first = _safe(order_id="42", amount=480)
_again = _safe(order_id="42", amount=480)
assert len(CHARGES) == 1, f"Two identical calls should charge once. CHARGES is {CHARGES!r}. Is the result stored under the key the first time, and the function skipped the second time?"
assert _again is not None, "The second call returned None. A repeated call should return the stored result: done[key]."
assert _again == _first, f"A repeated call should return the same result as the first: {_first!r}. Yours returned {_again!r}."
_safe(amount=480, order_id="42")
assert len(CHARGES) == 1, "The same arguments in a different order made a second charge. A model may write its arguments in any order. Build the key so that order does not matter: json.dumps(arguments, sort_keys=True)."
_safe(order_id="17", amount=1475)
assert len(CHARGES) == 2, f"A different order is a different request and must be charged. CHARGES is {CHARGES!r}. Does the key include every argument?"
_safe(order_id="17", amount=10)
assert len(CHARGES) == 3, f"The same order with a different amount is a different request and must be charged. CHARGES is {CHARGES!r}. Build the key from ALL the arguments, not only order_id."
</script>
<div data-hint>A dictionary cannot be a dictionary key. Turn the arguments into a string: <code>json.dumps(arguments, sort_keys=True)</code>. <code>sort_keys</code> makes the order of the arguments irrelevant.</div>
<div data-hint>Return what was stored: <code>done[key]</code>.</div>
</py-cell>

This version has two weaknesses that real systems fix. The `done` dictionary lives in memory, so a restart forgets it: the keys belong in a database, written in the same transaction as the charge. And the key is built from the arguments, so a model that writes `1475` once and `1475.0` the next time gets two keys. A stronger design makes the key once per user request, outside the model, and passes it down.

### More ways to stop

A turn limit is the bluntest stop condition. Real loops use several, and stop at whichever comes first:

| Stop when | Why |
|---|---|
| The reply is not a tool request | The normal end |
| A turn limit is reached | A model that keeps asking |
| A token or money budget is spent | Cost grows with the square of the turns |
| A time limit passes | A user is waiting |
| The same request repeats | The model is stuck |
| A person presses stop | The run is going the wrong way |

OpenAI's guide says it directly: "Set a deadline and a maximum number of function calls for the whole task", and when a limit is hit, "Tell the caller why you stopped."

<py-cell id="d3-budget" title="Exercise · stop on a token budget" llm uses="agent_tools,agent_loop">
<script type="text/x-python" data-part="starter">
def run_agent_budget(question, tools, functions, max_turns=8, max_input_tokens=500):
    messages = [{"role": "user", "content": question}]
    spent = 0
    for turn in range(max_turns):
        reply = chat(messages, tools=tools)
        messages.append(reply["message"])
        spent += ____                                 # what this call cost on the way in
        if reply["stop_reason"] != "tool_use":
            return reply["text"], messages
        if ____:                                      # over budget: stop BEFORE running any more tools
            return f"Stopped: {spent} input tokens used, the budget was {max_input_tokens}.", messages
        for call in reply["tool_calls"]:
            result, failed = run_tool(call, functions)
            messages.append(tool_result(call["id"], result, is_error=failed))
    return f"Stopped after {max_turns} turns without a final answer.", messages

answer, messages = run_agent_budget("Look up the total of order 17, then multiply it by 1.18.", TOOLS, FUNCTIONS)
print("ANSWER:", answer)
</script>
<script type="text/x-python" data-part="solution">
def run_agent_budget(question, tools, functions, max_turns=8, max_input_tokens=500):
    messages = [{"role": "user", "content": question}]
    spent = 0
    for turn in range(max_turns):
        reply = chat(messages, tools=tools)
        messages.append(reply["message"])
        spent += reply["usage"]["input_tokens"]       # what this call cost on the way in
        if reply["stop_reason"] != "tool_use":
            return reply["text"], messages
        if spent > max_input_tokens:                  # over budget: stop BEFORE running any more tools
            return f"Stopped: {spent} input tokens used, the budget was {max_input_tokens}.", messages
        for call in reply["tool_calls"]:
            result, failed = run_tool(call, functions)
            messages.append(tool_result(call["id"], result, is_error=failed))
    return f"Stopped after {max_turns} turns without a final answer.", messages

answer, messages = run_agent_budget("Look up the total of order 17, then multiply it by 1.18.", TOOLS, FUNCTIONS)
print("ANSWER:", answer)
</script>
<script type="text/x-python" data-part="check">
def _run(_scripted, *args, **kw):
    global chat
    _real, chat = chat, _scripted
    try:
        return run_agent_budget(*args, **kw)
    finally:
        chat = _real

# A scripted model that always asks for a tool, and reports 500 input tokens for every call.
_fake = fake_chat(then=lambda n: fake_ask(("calculator", {"expression": f"{n} + 1"})), tokens=500)
LOG.clear()
_text, _msgs = _run(_fake, "test", TOOLS, FUNCTIONS, max_turns=8, max_input_tokens=1200)
assert len(_fake.requests) != 8, "I ran your loop against a scripted model that asks for a tool on every turn and reports 500 input tokens per call, with a budget of 1,200. Your loop ran all 8 turns, so the budget never stopped it. Add reply['usage']['input_tokens'] to spent, and stop when spent > max_input_tokens."
assert len(_fake.requests) == 3, f"With 500 tokens per call and a budget of 1,200, the third call takes the total to 1,500 and the loop should stop there. Yours made {len(_fake.requests)} calls."
assert "1500" in _text.replace(",", ""), f"The sentence should report what was spent, 1500. Yours: {_text!r}."
assert len(LOG) == 2, f"The loop should stop before running the tool from the third reply, so 2 tools run. Yours ran {len(LOG)}."
_text, _msgs = _run(fake_chat(fake_say("Done."), tokens=5000), "test", TOOLS, FUNCTIONS, max_input_tokens=100)
assert _text == "Done.", "A final answer should be returned even when that last call went over the budget: the money is already spent."
</script>
<div data-hint>Each reply reports its own cost: <code>reply["usage"]["input_tokens"]</code>.</div>
<div data-hint><code>if spent &gt; max_input_tokens:</code></div>
</py-cell>

With the stand-in, your own run stops on its second turn: 227 + 305 = 532 tokens, and the budget is 500. Raise `max_input_tokens` to 1,000 and it finishes. Notice the state a budget stop leaves behind: the last message is a tool request that never got a result. If you want to resume that run later, you must first answer or remove that request, because the API rejects a conversation with an unanswered one.

### The calculator, without `eval`

The model writes the expression, and your code evaluates it. `eval(expression)` would run any Python the model wrote, which means any Python that a web page or an email the model read told it to write. The supplied calculator parses the text into a syntax tree and walks it, allowing only numbers and arithmetic. Here it is, cut down to four operations:

```python
import ast, operator

OPERATORS = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul, ast.Div: operator.truediv}

def calculator(expression):
    def value(node):
        if isinstance(node, ast.Constant) and type(node.value) in (int, float):
            return node.value
        if isinstance(node, ast.BinOp) and type(node.op) in OPERATORS:
            return OPERATORS[type(node.op)](value(node.left), value(node.right))
        raise ValueError("only numbers and + - * / are allowed")
    return value(ast.parse(expression, mode="eval").body)
```

`calculator("__import__('os').getcwd()")` raises `ValueError`. With `eval` it would have run. The rule for every tool: its arguments were written by a model that may have read untrusted text, so the tool decides what is allowed, not the model.

### Three comparisons, and where each one stops

| It is like | What matches | Where it stops working |
|---|---|---|
| An **RPC client where the server picks the method** | A typed interface, a dispatch table, a request and a reply | The "server" is probabilistic. It can ask for a method that does not exist or send arguments of the wrong type, and the same input can give a different request tomorrow |
| An **event loop** | One loop, and handlers looked up by name | Events come from the outside world and are free to receive. Here each "event" is produced by a paid call whose input is the whole history |
| A **REPL** | Read the reply, evaluate the tool, print the result back, loop | A REPL keeps its state in a process. Here the state is a list that is sent again on every turn, so cost grows with the square of the turns and forgetting to append erases history |

### How the checks tested your loop

The checks in steps 4 and 5 did not call a model. They swapped `chat` for a scripted function that returns prepared replies in order, and then looked at what your loop did. That works because the loop is ordinary code: give it a fake model and it becomes a deterministic program that a unit test can pin down. Whether a real model picks the right tool is a different question, and a test cannot answer it. Module 8 has a lesson on this split, "Testing code that calls a model", and module 11 is about the other half.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The same tool runs on every turn until the limit | The request or the result is not appended to `messages` | Print `len(messages)` each turn. It should grow by 2 per tool |
| `LLMError` in a cell that says "Every tool call needs exactly one tool result". From a real API, status 400 that mentions `tool_use` and `tool_result` | A request has no result after it. The stand-in also refuses a result that has no request before it | Print the roles in order. Every assistant request must be followed by its results |
| The loop returns an empty string | It stopped on a tool request, or returned the last reply's text when the limit was hit | Print `stop_reason` next to the returned text |
| The loop ends early with "Let me check…" | The stop condition tests `text` instead of `stop_reason` | Real models send text and a request together |
| `TypeError: unexpected keyword argument` inside a tool | The model invented or renamed an argument | Catch it and return it as an error result. Then improve the schema and description |
| `KeyError` in the dispatch | The model asked for a tool that does not exist | Use `.get` and return "Unknown tool" with the real names |
| The wrong tool is chosen | Two descriptions overlap, or one is vague | Read the descriptions as the model does, without the code. With the stand-in, print `reply["raw"]["why"]` |
| The bill grows faster than the number of tasks | Long runs: cost grows with the square of the turns | Log input tokens per turn, and add a budget |
| A customer is charged twice | A tool with a side effect ran twice | Make the tool idempotent, and log every tool run with its arguments |

### In production

- **Log every hop.** For each turn: the request size, the reply's stop reason, each tool's name, arguments, result and duration. Without that, "why did it do that?" has no answer.
- **Limits belong to the caller.** Turn limit, token budget and time limit are settings of the service, different for a chat window and for a nightly job.
- **Separate read tools from write tools.** Reads can be retried and run in parallel. Writes need idempotency, and often a person's approval first.
- **Keep the tool list short and the descriptions sharp.** Each tool is paid for on every turn and adds one more thing for the model to choose among. Both companies in the cards above cut their lists.
- **A final answer is not proof that the work was done.** The model writes the last message. Check the outcome with code where you can: did the test pass, does the order exist.

### Harder exercises

1. Add repeat detection to `run_agent`: if the model asks for the same tool with the same arguments twice in a row, stop and say so. Test it with Experiment 2's broken loop.
2. Run the tools in one reply at the same time with `concurrent.futures.ThreadPoolExecutor` (in a terminal: threads do not work in the browser cells). Keep the results in the order of the requests. Which of your three tools would be unsafe to run this way if it wrote to `ORDERS`?
3. Add an `approve` argument to `run_agent`: a function that receives a call and returns `True` or `False`. When it returns `False`, send the model an error result that says a person declined. Use it to block `cancel_order` in the swapped-descriptions cell above.
4. Save `messages` to a file after every turn with `json.dumps`, and write `resume(path, tools, functions)` that continues a run from the file. What must you do if the file ends with an unanswered tool request?
5. Run step 4 with the question "What is the total of order 17 plus 18% tax?" The stand-in gets it wrong. Print `reply["raw"]["why"]` for the first turn, explain the mistake from the scores, and fix it by changing only the question. Then try changing only a description.

### Interview questions

**What is an agent, in terms of code?**
A loop around a model. Each turn sends the conversation and the tool descriptions. If the reply asks for a tool, the application runs it and appends the result. The loop ends when the reply is plain text or a limit is hit. Anthropic's short version: models "using tools based on environmental feedback in a loop".

**The model "calls a function". What really happens?**
The model writes a structured request: a tool name and arguments, as text the API parses. The application decides whether to run it, runs it, and sends the result in the next request. The model never executes anything.

**Why does an agent's cost grow faster than its number of steps?**
The model keeps no state, so every turn resends the whole history, and the history grows each turn. Total input tokens grow with the square of the turns. Prompt caching (automatic at OpenAI, switched on with `cache_control` at Anthropic) reduces the price of the repeated part, as long as the earlier messages are left unchanged.

**How do you stop an agent from looping forever?**
In the loop, not in the prompt: a turn limit, a token or cost budget, a time limit and repeat detection, each with a clear message for the caller. Asking the model to stop is a request, not a guarantee.

**A tool call fails. What should the loop do?**
Send the failure back as the result for that request, marked as an error, with a message that says what went wrong and what would work. The API needs a result for every request, and the model can often recover. Keep the retry count bounded.

**What makes a tool dangerous to give to an agent?**
Side effects. The loop may run it more than once, or run it when the model chose wrongly. Make it idempotent, validate its arguments, give it the narrowest permissions that work, and put a person's approval in front of actions that cannot be undone.

**The agent picked the wrong tool. Where do you look first?**
At the tool descriptions, as the model sees them: names, descriptions and argument names, without the code. Overlapping or vague descriptions are the usual cause, and the list may simply be too long.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="your code">

A model's reply says: call `cancel_order` with `order_id` 42. Who runs `cancel_order`, and what has happened to order 42 at the moment the reply arrives?

<div slot="answer">

Your code runs it, on the machine where your loop runs. When the reply arrives, nothing has happened to the order. The reply is a request made of text. The order changes only if your loop acts on it.

</div>
</recall-q>
<recall-q id="r2" answer="4">

A task needs three tools, one after the other, and each reply asks for one. How many times is the model called, and how many messages does the last call send?

<div slot="answer">

4 calls: three requests and one final answer. The last call sends 7 messages: the question, then a request and a result for each of the three tools. The whole list is sent every time, because the model keeps nothing.

</div>
</recall-q>
<recall-q id="r3">

An agent ran the same lookup on every turn until its turn limit, and never answered. Name the most likely bug, and say what the turn limit saved you from.

<div slot="answer">

The loop did not append the model's request and the tool result to the messages list. Every turn sent the same conversation, so the model made the same request. The turn limit saved you from an endless run: a growing bill and, if the tool had a side effect, the same action done again and again.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-building-effective-agents,anthropic-how-tool-use-works,anthropic-handle-tool-calls,openai-function-calling-guide,openai-unrolling-codex-agent-loop,claude-code-how-it-works,anthropic-writing-tools-for-agents"></res-list>
