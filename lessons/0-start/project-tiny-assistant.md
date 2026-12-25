---
id: 0-start/project-tiny-assistant
title: Project: a tiny assistant
build: A command-line assistant of about 120 lines that keeps a conversation, uses two tools, stays inside a token budget, shows what each turn cost, stops at a spending limit and saves the chat.
minutes: 20
moving: true
checked: 2026-12-25
review_after: 2027-01-24
needs: ["messages-list", "agent-loop", "tool-calling-basics", "max-output-tokens", "context-window", "system-prompt", "token-pricing", "python-classes-dunder", "token"]
widget: project-tiny-assistant
sources:
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-25
  - OpenAI, GPT-6 Luna model page | https://developers.openai.com/api/docs/models/gpt-6-luna | opened 2026-12-25
  - Reserve Bank of India, Reference Rate Archive | https://www.rbi.org.in/scripts/ReferenceRateArchive.aspx | 2026-12-24
  - Anthropic, Handle tool calls | https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls | opened 2026-12-25
  - Anthropic, Handling stop reasons | https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons | opened 2026-12-25
  - Anthropic, Preserved thinking: prefix checks | https://platform.claude.com/docs/en/build-with-claude/preserved-thinking/prefix-checks | opened 2026-12-25
  - Anthropic, API migration 2026-10-21 | https://platform.claude.com/docs/en/api/migration-2026-10-21 | opened 2026-12-25
  - Anthropic, Compaction threshold | https://platform.claude.com/docs/en/build-with-claude/compaction-threshold | opened 2026-12-25
  - Anthropic, How Claude Code works | https://code.claude.com/docs/en/how-claude-code-works | opened 2026-12-25
  - Anthropic, Claude Code: CLI reference | https://code.claude.com/docs/en/cli-reference | opened 2026-12-25
  - Anthropic, Claude Code: Manage costs effectively | https://code.claude.com/docs/en/costs | opened 2026-12-25
  - Anthropic, Claude Code: Configure permissions | https://code.claude.com/docs/en/permissions | opened 2026-12-25
  - OpenAI, Unrolling the Codex agent loop | https://openai.com/index/unrolling-the-codex-agent-loop/ | 2026-01-23
  - OpenAI, Codex: Developer commands | https://learn.chatgpt.com/docs/developer-commands?surface=cli | opened 2026-12-25
  - OpenAI, Codex: Agent approvals & security | https://learn.chatgpt.com/docs/agent-approvals-security | opened 2026-12-25
  - OpenAI, openai/codex repository | https://github.com/openai/codex | opened 2026-12-25
---

You have met the parts of a chat program one at a time: a list of messages, a loop that runs tools, a token budget, a bill. This project joins them into one program of about 120 lines that you can run in a terminal and show to a colleague. Nothing here is new theory. Each part comes with a card that catches you up if you skipped its lesson.

## Predict

<predict-q id="p-cut" kind="choice">

A chat has grown too long to send, so your program must leave out the oldest part. The list holds six messages:

```
0  user        "What is the total of order 17?"
1  assistant   asks for the tool get_order("17")
2  tool        the result: total 1250
3  assistant   "The total is 1250 rupees."
4  user        "And what is 17 * 23?"
5  assistant   "391."
```

Your program will send the list from one of these positions to the end. Which starting position is safe?

- 2: drop only the two oldest messages
- 3: start at the first complete answer
- <span data-correct>4: start at a message from the user</span>
- Any of them: the list is only text

<div slot="reveal">

**4.** A list that starts at 2 begins with a tool result whose request is gone, and the API refuses it. A list that starts at 3 begins with an answer to a question the model can no longer see.

So cut only at a message from the user. Everything from one user message up to the next is one turn, and your program will drop whole turns, oldest first. You write that rule in step 2.

</div>
</predict-q>

## Play

This is the finished program, running in the page. Below the chat you can see inside it: the list it keeps, how full the budget is, and the bill.

With no key the replies come from **the stand-in**: a few hundred lines of rules, not a neural network. It can do arithmetic, repeat a sentence after `Say:`, and call a tool when your words match its description. Two tools are connected: an order lookup (orders 17 and 42 exist) and a calculator.

<tiny-assistant-play id="ta"></tiny-assistant-play>

Two things to try, in this order:

1. Send `My name is Ada.` Then send `Look up the total of order 17, then multiply it by 1.18.` The second message makes three calls to the model, and the list grows by six.
2. Send `What is 17 * 23?` and look at the list: the two messages of the first turn are now marked **not sent**. Then send `What is my name?`

**Save**, **New chat** and **Load** work too: a loaded chat comes back with its bill.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="The assistant as five parts around one list. The list of messages is in the middle. Around it: the loop sends it and runs tools, the budget chooses what is sent, the ledger counts money, a file keeps it between runs.">
  <path class="ink hl" d="M96 96 h108 v56 h-108 Z"/>
  <text x="112" y="120" font-size="19">the list</text>
  <text x="108" y="142" font-size="14" class="soft">(the record)</text>
  <text x="112" y="30" font-size="19">the loop</text>
  <text x="74" y="50" font-size="14" class="soft">sends it, runs the tools</text>
  <path class="ink" d="M150 58 L150 90 M143 81 L150 92 L157 81"/>
  <text x="8" y="118" font-size="19">budget</text>
  <text x="8" y="138" font-size="14" class="soft">what is sent</text>
  <path class="ink" d="M72 124 L92 124"/>
  <text x="220" y="118" font-size="19">ledger</text>
  <text x="220" y="138" font-size="14" class="soft">what it cost</text>
  <path class="ink" d="M208 124 L218 124"/>
  <text x="124" y="206" font-size="19">a file</text>
  <text x="76" y="226" font-size="14" class="soft">keeps it between runs</text>
  <path class="ink" d="M150 158 L150 186 M143 177 L150 188 L157 177"/>
</svg>
</figure>

## The idea

The assistant is five small parts around one list.

1. **The list** is the whole conversation, kept by your program, because the model keeps nothing.
2. **The loop** sends the list, and runs a tool when the model asks for one.
3. **The budget** decides how much of the list is sent.
4. **The ledger** turns each reply's token counts into money, and can say "stop".
5. **A file** holds the list and the bill between runs.

<catch-up id="messages-list">

In this project: the assistant keeps one list for the whole chat, in `self.messages`. Every question, reply, tool request and tool result is appended to it.

</catch-up>

A **turn**, in this project, is one message from you and everything the program does until it has an answer for you. A **step** is one call to the model inside a turn. [An agent in 40 lines](#/l/0-start/agent-loop-in-40-lines) called one trip round the loop a turn. Here that is a step.

<catch-up id="agent-loop">

In this project: one message from you can take several calls to the model. `Look up the total of order 17, then multiply it by 1.18.` takes three: the model asks for `get_order`, then for `calculator`, then it answers.

</catch-up>

One decision holds the design together: **trim the request, never the record.** The list your program keeps and the list it sends are two different things. The record keeps every message. The budget picks the newest whole turns that fit, and only those are sent.

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="A common mistake, crossed out: delete old messages from the list. The right version: keep the whole record, and send only the newest whole turns that fit. A row of six boxes shows three turns. The oldest turn is kept in the record but not sent.">
  <text x="12" y="30" font-size="20">too long? delete old messages from the list</text>
  <path class="ink no" d="M6 26 L372 18"/>
  <text x="384" y="30" font-size="16" class="soft">no</text>
  <text x="12" y="74" font-size="20">keep the record. send what fits.</text>
  <path class="ink hl" d="M10 84 Q150 92 300 83"/>
  <path class="ink" d="M14 112 h52 v34 h-52 Z M70 112 h52 v34 h-52 Z"/>
  <path class="ink" d="M150 112 h52 v34 h-52 Z M206 112 h52 v34 h-52 Z M290 112 h52 v34 h-52 Z M346 112 h52 v34 h-52 Z"/>
  <text x="32" y="135" font-size="16" class="soft">u1</text><text x="88" y="135" font-size="16" class="soft">a1</text>
  <text x="168" y="135" font-size="16">u2</text><text x="224" y="135" font-size="16">a2</text>
  <text x="308" y="135" font-size="16">u3</text><text x="364" y="135" font-size="16">a3</text>
  <text x="14" y="172" font-size="15" class="soft">kept, not sent</text>
  <text x="206" y="172" font-size="15">sent this turn</text>
  <path class="ink" d="M140 104 L140 154"/>
</svg>
</figure>

Now watch one turn go through all five parts. The player replays the last turn you sent in the box above, and stops twice to ask what happens next.

<flow-player flow="assistant-turn" input-from="#ta" title="One turn through the whole program"></flow-player>

## Code along

Four steps that grow one program. Fill each `____` gap and press **Run**. A check tells you what it saw, and **Hint** gives one hint at a time. The two tools and `run_tool`, which runs one tool call safely, are supplied from [An agent in 40 lines](#/l/0-start/agent-loop-in-40-lines).

<right-now checked="2026-12-25">

**A key is optional. With one, running every cell once costs about $0.002**, a fifth of one US cent.

- About 70 model calls, with each experiment run twice. That counts the calls a cell repeats: step 2 runs step 1 again first, and step 4 runs steps 1 to 3. Every further **Run** costs again, and the Play box adds about 7 calls.
- By the stand-in's count that is about 16,000 tokens in and 900 out (an estimate: 4 characters per token).
- The default models, `claude-haiku-5-5` and `gpt-6-luna`, both cost $0.10 per million tokens in and $0.50 per million out: $0.0016 + $0.00045, or ₹0.19 at ₹92.83 to the dollar.

A real model uses more (Go deeper lists why): allow ten times the estimate, about two cents. Use a personal key with a spending limit, never a work key. No one had run these cells with a real key when this was written: if one fails, remove the key and carry on.

Sources: [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna) · [RBI reference rate, 24 December 2026](https://www.rbi.org.in/scripts/ReferenceRateArchive.aspx)

</right-now>

<api-key provider="anthropic"></api-key>

### Step 1: the turn

One turn: append your message, send the whole list, append what comes back, and read the stop reason.

<catch-up id="tool-calling-basics">

In this project: when the reply's stop reason is `tool_use`, the turn is not over. `run_tool` runs the function the model named, and the result is appended for the next call.

</catch-up>

<py-cell id="c1-turn" title="Step 1 · the turn" llm uses="agent_tools,agent_loop">
<script type="text/x-python" data-part="starter">
def run_turn(messages, text, tools, functions, max_steps=6):
    """One turn of a chat. Appends to messages. Returns (text, why it stopped)."""
    messages.append({"role": "user", "content": text})
    for step in range(max_steps):                    # never loop forever
        reply = chat(____, tools=tools)              # send: the whole list, every time
        messages.append(____)                        # append: the model's message, as it came back
        if ____:                                     # the stop reason: anything but a tool request ends the turn
            for call in reply["tool_calls"]:         # cut off inside a tool request: give it a result, and do not run it
                messages.append(tool_result(call["id"], "Not run: the reply stopped early.", is_error=True))
            return reply["text"], reply["stop_reason"]
        for call in reply["tool_calls"]:
            result, failed = run_tool(call, functions)       # supplied: runs your function, and never raises
            messages.append(tool_result(call["id"], result, is_error=failed))
    return "", "step_limit"                          # our own reason: the model never gave a final answer

messages = []                                        # one list for the whole chat
for text in ["My name is Ada.", "Look up the total of order 17, then multiply it by 1.18.", "What is my name?"]:
    answer, why = run_turn(messages, text, TOOLS[:2], FUNCTIONS)
    print(f"you> {text}\n{answer}\n   [{why}] the list now holds {len(messages)} messages")
</script>
<script type="text/x-python" data-part="solution">
def run_turn(messages, text, tools, functions, max_steps=6):
    """One turn of a chat. Appends to messages. Returns (text, why it stopped)."""
    messages.append({"role": "user", "content": text})
    for step in range(max_steps):                    # never loop forever
        reply = chat(messages, tools=tools)          # send: the whole list, every time
        messages.append(reply["message"])            # append: the model's message, as it came back
        if reply["stop_reason"] != "tool_use":       # the stop reason: anything but a tool request ends the turn
            for call in reply["tool_calls"]:         # cut off inside a tool request: give it a result, and do not run it
                messages.append(tool_result(call["id"], "Not run: the reply stopped early.", is_error=True))
            return reply["text"], reply["stop_reason"]
        for call in reply["tool_calls"]:
            result, failed = run_tool(call, functions)       # supplied: runs your function, and never raises
            messages.append(tool_result(call["id"], result, is_error=failed))
    return "", "step_limit"                          # our own reason: the model never gave a final answer

messages = []                                        # one list for the whole chat
for text in ["My name is Ada.", "Look up the total of order 17, then multiply it by 1.18.", "What is my name?"]:
    answer, why = run_turn(messages, text, TOOLS[:2], FUNCTIONS)
    print(f"you> {text}\n{answer}\n   [{why}] the list now holds {len(messages)} messages")
</script>
<script type="text/x-python" data-part="check">
import contextlib, io
_live_messages, _live_answer, _live_why = list(messages), answer, why

def _run(_scripted, _list, _text, **kw):
    # Runs YOUR run_turn against a scripted model: no real call, the same replies every time.
    global chat
    _real, chat = chat, _scripted
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            return run_turn(_list, _text, TOOLS[:2], FUNCTIONS, **kw)
    except AssertionError:
        raise
    except Exception as _e:
        return _e
    finally:
        chat = _real

# Test 1: two turns on one list. The second reply carries text AND a tool request, as real models often do.
_fake = fake_chat(fake_say("Hello."), fake_ask(("get_order", {"order_id": "42"}), text="Let me check."), fake_say("It is 480."))
_list = []
_first = _run(_fake, _list, "Hi")
assert not isinstance(_first, Exception), f"I ran your turn against a scripted model and it raised {type(_first).__name__}: {_first}. Append the whole message, reply['message'], not reply['text'] and not reply."
assert _fake.requests and len(_fake.requests[0]) == 1, "The first request should carry one message: the user's."
assert isinstance(_first, tuple) and _first == ("Hello.", "end"), f"A plain reply should end the turn and return its text and its stop reason: ('Hello.', 'end'). Yours returned {_first!r}. If it returned nothing or went round again, check the condition: reply['stop_reason'] != 'tool_use'."
LOG.clear()
_second = _run(_fake, _list, "What is the total of order 42?")
_sizes = [len(r) for r in _fake.requests]
assert _sizes[:2] != [1, 1], "Your second turn sent only one message, so the model never saw the first turn. Send the whole list: chat(messages, tools=tools)."
assert not isinstance(_second, Exception), f"The second turn raised {type(_second).__name__}: {_second}. Two usual causes: the request carried only part of the list (send all of messages), or the model's message was not appended as it came back (append reply['message'])."
assert _second != ("Let me check.", "tool_use"), "The scripted reply said 'Let me check.' and asked for a tool in the same reply. Your turn ended there, before the tool ran. End the turn only when the reply is NOT a tool request: reply['stop_reason'] != 'tool_use'. Do not test the text."
assert [n for n, _a in LOG] == ["get_order"], f"The scripted model asked for get_order once. Your turn ran {[n for n, _a in LOG]}."
assert _sizes == [1, 3, 5], f"Over two turns the three requests should carry 1, 3 and 5 messages: everything so far, every time. Yours carried {_sizes}."
assert _second == ("It is 480.", "end"), f"The second turn should return the final text and its stop reason, ('It is 480.', 'end'). Yours returned {_second!r}."
assert [m["role"] for m in _list] == ["user", "assistant", "user", "assistant", "tool", "assistant"], f"After the two turns the list should hold: user, assistant, user, assistant, tool, assistant. Yours: {[m['role'] for m in _list]}."

# Test 2: a reply that was cut off. It is not a tool request, so the turn must end, and say why.
_cut = _run(fake_chat(fake_say("The refund is", stop_reason="max_tokens")), [], "Can I get a refund?")
assert not isinstance(_cut, Exception), "I sent your turn a reply that was cut off (stop reason 'max_tokens') and no tool request. Your turn did not end there: it called the model again. Testing for 'end' misses this case. End the turn on anything that is not 'tool_use'."
assert _cut == ("The refund is", "max_tokens"), f"A cut-off reply should come back with its own stop reason, so the caller can label it: ('The refund is', 'max_tokens'). Yours returned {_cut!r}."

# Test 3: a model that asks for a tool for ever.
_loop = fake_chat(then=lambda n: fake_ask(("calculator", {"expression": f"{n} + 1"})))
_stuck = _run(_loop, [], "Count for ever.", max_steps=3)
assert _stuck == ("", "step_limit") and len(_loop.requests) == 3, f"With max_steps=3 and a model that always asks for a tool, the turn should make 3 calls and return ('', 'step_limit'). Yours made {len(_loop.requests)} calls and returned {_stuck!r}. Leave the last line and the for line as they were given."

# Test 4: a reply that was cut off INSIDE a tool request. The request must get a result, and must not run.
def _cut_inside(_messages, **_kw):
    _reply = fake_chat(fake_ask(("get_order", {"order_id": "42"})))(_messages, **_kw)
    _reply["stop_reason"] = "max_tokens"
    return _reply
_list = []
LOG.clear()
_half = _run(_cut_inside, _list, "What is the total of order 42?")
assert not LOG, "I sent your turn a reply that was cut off in the middle of a tool request: its stop reason was 'max_tokens', and it held half a request for get_order. Your turn ran the tool. A request that was cut off is not complete and must not run. End the turn on the stop reason, reply['stop_reason'] != 'tool_use', not on whether the reply holds tool calls."
assert _half == ("", "max_tokens") and [m["role"] for m in _list] == ["user", "assistant", "tool"], f"A reply cut off inside a tool request should end the turn as 'max_tokens', and leave an error result for the request, so that the list is user, assistant, tool. Yours returned {_half!r} and left {[m['role'] for m in _list]}. Leave the two lines under your condition as they were given."

# Your own run, above. A real model may use fewer tools than the stand-in, so the list may be shorter than 10.
assert len(_live_messages) >= 6 and _live_messages[0] == {"role": "user", "content": "My name is Ada."}, f"Your own three turns should leave at least 6 messages in the list (10 with the stand-in: 2, then 6 more, then 2 more). Yours has {len(_live_messages)}. Keep the three questions as they were given."
assert _live_why == "end" and "Ada" in _live_answer, f"The third answer should contain 'Ada', because the first turn is still in the list. It was {_live_answer!r} (stop reason {_live_why!r})."
</script>
<div data-hint><code>chat</code> takes the list of messages. Not the newest message: all of it. An <code>LLMError</code> that says "Every tool call needs exactly one tool result" means a request went out with only part of the list.</div>
<div data-hint>The reply has the model's message ready to append, with its role: <code>reply["message"]</code>. An error that says each message needs a "role" means you appended <code>reply["text"]</code> or <code>reply</code>. Do not build the message yourself from the text: a tool request would be lost.</div>
<div data-hint>The turn ends on any reply that is not a tool request: <code>reply["stop_reason"] != "tool_use"</code>. An <code>LLMError</code> that says "The last message must come from the user or a tool" means your loop went round again after a final answer.</div>
</py-cell>

The second turn added six messages, and the third could still use the name: all three turns share one list.

**A turn can end for five reasons, and the caller is told which.** Three come from the model: it finished (`end`), it was cut off at its output limit (`max_tokens`), or it declined (`refusal`). Two are your program's own: the step limit and, from step 4 on, the spending limit. Only `end` is a finished answer.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 232" role="img" aria-label="Five reasons a turn ends. From the model: end, which is the only finished answer, max_tokens and refusal. From your code: the step limit and the spending limit. Say which one it was.">
  <text x="12" y="28" font-size="19">why did the turn end?</text>
  <text x="12" y="62" font-size="16" class="soft">the model says:</text>
  <text x="28" y="88" font-size="19">end</text>
  <path class="ink hl" d="M24 96 Q44 101 66 95"/>
  <text x="80" y="88" font-size="15" class="soft">the only finished answer</text>
  <text x="28" y="114" font-size="19">max_tokens · refusal</text>
  <text x="12" y="150" font-size="16" class="soft">your code says:</text>
  <text x="28" y="176" font-size="19">step limit · spending limit</text>
  <text x="12" y="216" font-size="17">always tell the user which</text>
</svg>
</figure>

<catch-up id="max-output-tokens">

In this project: `chat()` calls a finished reply `end`. A reply with `max_tokens` is half an answer, so the program prints `[cut off: the reply reached its output limit]` under it and never shows it as finished.

</catch-up>

The check sent your turn two cut-off replies. One was half an answer, and had to come back as `max_tokens`. The other stopped in the middle of a tool request: the two lines under your condition give that request an error result, and do not run it.

### Step 2: the budget

The list grows with every turn, and every call sends all of it. So the program sets a budget, in tokens, for one request.

<catch-up id="context-window">

In this project: the budget is your own, much smaller limit on the input of one request. It keeps each request cheap and far away from the model's real window.

</catch-up>

The system prompt and the tool descriptions travel with every request and are never dropped. What is left of the budget is the room for messages. `fit` gives back the newest whole turns that fit in that room, cutting only at a message from the user.

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="A row of seven messages in three turns: user, a tool request, its result, an answer; then user, answer; then a new user message. Cuts are marked only in front of each user message. The tool request and its result are tied together and are never cut apart.">
  <path class="ink" d="M10 50 h54 v32 h-54 Z M68 50 h54 v32 h-54 Z M126 50 h54 v32 h-54 Z M184 50 h54 v32 h-54 Z"/>
  <path class="ink" d="M262 50 h54 v32 h-54 Z M320 50 h54 v32 h-54 Z M398 50 h54 v32 h-54 Z"/>
  <text x="20" y="72" font-size="16">user</text><text x="78" y="72" font-size="16">asks</text><text x="132" y="72" font-size="16">result</text><text x="188" y="72" font-size="15">answer</text>
  <text x="272" y="72" font-size="16">user</text><text x="324" y="72" font-size="15">answer</text><text x="408" y="72" font-size="16">user</text>
  <path class="ink hl" d="M250 38 L250 94 M386 38 L386 94"/>
  <text x="222" y="28" font-size="16">cut here</text><text x="366" y="28" font-size="16">or here</text>
  <path class="ink" d="M82 90 Q124 108 168 90"/>
  <text x="60" y="126" font-size="16" class="soft">a request and its result:</text>
  <text x="60" y="146" font-size="16" class="soft">together, or not at all</text>
  <text x="300" y="134" font-size="17">never inside a turn</text>
</svg>
</figure>

<catch-up id="system-prompt">

In this project: the system prompt is `"You are the help desk assistant of a small shop. Keep answers short."` It is not in the list of messages, so trimming the list can never remove it.

</catch-up>

<py-cell id="c2-budget" title="Step 2 · the budget" llm uses="agent_tools,agent_loop" needs="c1-turn">
<script type="text/x-python" data-part="starter">
import json, math

SYSTEM = "You are the help desk assistant of a small shop. Keep answers short."

def count(x):
    """Estimated tokens of anything that is sent: its JSON, at about 4 characters a token."""
    if isinstance(x, list):       # a real model's message also holds "original", the provider's copy of it: count it once
        x = [{k: v for k, v in m.items() if k != "original"} if isinstance(m, dict) else m for m in x]
    return math.ceil(len(json.dumps(x, ensure_ascii=False, default=str)) / 4)

def fit(messages, system, tools, budget):
    """The newest whole turns that fit the budget. Returns (kept, turns_dropped)."""
    room = budget - ____                              # minus what travels with EVERY request: count([system, tools])
    starts = [i for i, m in enumerate(messages) if ____]      # the safe places to cut: each message from the user
    for dropped, start in enumerate(starts):          # try dropping 0 turns, then 1, then 2 ...
        if count(messages[start:]) <= room or start == starts[-1]:    # it fits, or it is the newest turn
            return messages[start:], dropped
    return messages, 0

# `messages` is the list from step 1: three turns, ten messages. Add a fourth question and see what can be sent.
messages.append({"role": "user", "content": "What is my name?"})
print("always sent:", count([SYSTEM, TOOLS[:2]]), "tokens | the four turns:", count(messages), "tokens")
for budget in [500, 400, 100]:
    kept, dropped = fit(messages, SYSTEM, TOOLS[:2], budget)
    reply = chat(kept, system=SYSTEM, tools=TOOLS[:2])          # is the shorter list still a legal request?
    print(f"budget {budget}: {dropped} turns dropped, {len(kept)} messages sent -> {reply['text']}")
</script>
<script type="text/x-python" data-part="solution">
import json, math

SYSTEM = "You are the help desk assistant of a small shop. Keep answers short."

def count(x):
    """Estimated tokens of anything that is sent: its JSON, at about 4 characters a token."""
    if isinstance(x, list):       # a real model's message also holds "original", the provider's copy of it: count it once
        x = [{k: v for k, v in m.items() if k != "original"} if isinstance(m, dict) else m for m in x]
    return math.ceil(len(json.dumps(x, ensure_ascii=False, default=str)) / 4)

def fit(messages, system, tools, budget):
    """The newest whole turns that fit the budget. Returns (kept, turns_dropped)."""
    room = budget - count([system, tools])            # minus what travels with EVERY request
    starts = [i for i, m in enumerate(messages) if m["role"] == "user"]    # the safe places to cut: each message from the user
    for dropped, start in enumerate(starts):          # try dropping 0 turns, then 1, then 2 ...
        if count(messages[start:]) <= room or start == starts[-1]:    # it fits, or it is the newest turn
            return messages[start:], dropped
    return messages, 0

# `messages` is the list from step 1: three turns, ten messages. Add a fourth question and see what can be sent.
messages.append({"role": "user", "content": "What is my name?"})
print("always sent:", count([SYSTEM, TOOLS[:2]]), "tokens | the four turns:", count(messages), "tokens")
for budget in [500, 400, 100]:
    kept, dropped = fit(messages, SYSTEM, TOOLS[:2], budget)
    reply = chat(kept, system=SYSTEM, tools=TOOLS[:2])          # is the shorter list still a legal request?
    print(f"budget {budget}: {dropped} turns dropped, {len(kept)} messages sent -> {reply['text']}")
</script>
<script type="text/x-python" data-part="check">
def _say(letter, n):                                  # a message of about n tokens
    return letter * (4 * n)
_sys, _tools = "s" * 1400, [{"name": "t", "description": "d" * 1200, "input_schema": {}}]    # about 350 and 320 tokens
_fixed = count([_sys, _tools])
_h = [
    {"role": "user", "content": _say("a", 60)},
    {"role": "assistant", "content": [{"type": "tool_use", "id": "c1", "name": "t", "input": {"x": _say("b", 60)}}]},
    {"role": "tool", "content": [{"type": "tool_result", "tool_use_id": "c1", "content": _say("c", 60), "is_error": False}]},
    {"role": "assistant", "content": [{"type": "text", "text": _say("d", 60)}]},
    {"role": "user", "content": _say("e", 60)},
    {"role": "assistant", "content": [{"type": "text", "text": _say("f", 60)}]},
    {"role": "user", "content": _say("g", 60)},
]
_CUT = "A cut is safe only at a message from the user: m['role'] == 'user'."
def _try(budget):
    try:
        _out = fit(_h, _sys, _tools, budget)
    except Exception as _e:
        raise AssertionError(f"fit raised {type(_e).__name__}: {_e}. count takes ONE thing, so wrap the two in a list: count([system, tools]). The condition for `starts` reads one message: m['role'] == 'user'.") from None
    assert isinstance(_out, tuple) and len(_out) == 2, f"fit should return two things: the kept messages and the number of turns dropped. Yours returned {_out!r}."
    assert _out[0], "fit returned an empty list. Leave the lines after `starts` as they were given."
    return _out

# A budget that is far too small: only the newest turn is sent.
_kept, _dropped = _try(10)
assert len(_kept) != 7, f"The budget was 10 tokens and you still kept all 7 messages, so your `starts` list is empty: the condition never matched. m is one message, a dictionary. Test its role: m['role'] == 'user'."
assert _kept[0]["role"] == "user", f"Your shortened list begins with a message from {_kept[0]['role']!r}. " + _CUT
assert _kept == _h[6:], "Even when the budget is far too small, the newest turn is still sent, and nothing else: without it there is no question to answer. Leave the `or start == starts[-1]` part as it was given."

# Room for the tool result onward, but not for the whole first turn: the first turn must go as one piece.
_kept, _dropped = _try(_fixed + count(_h[2:]) + 20)
_first = _kept[0]["role"]
assert len(_kept) != 7, "The budget had no room for the first turn, and you kept all three turns. Your `room` is too big: it must give up the tokens of the system prompt AND of the tool descriptions, because both are sent with every request. Use count([system, tools])."
assert _first != "tool", "Your shortened list begins with a tool result. Its request was cut off, and an API refuses that. A request and its result stay together or go together. " + _CUT + " (Not 'anything but the assistant': a tool result is not a safe place either.)"
assert _first != "assistant", "Your shortened list begins with a message from the assistant: an answer to a question that was cut off. " + _CUT
_SMALL = "Your `room` is too small. Did you subtract len(...), a number of characters? Use count([system, tools]), a number of tokens."
assert _kept != _h[6:], "The budget had room for the last two turns, and you kept only the newest. " + _SMALL
assert (_kept, _dropped) == (_h[4:], 1), f"When a turn does not fit whole, all of it is dropped. Expected the last 3 messages and 1 turn dropped. Yours kept {len(_kept)} messages and reported {_dropped}."

# Room for the last two turns (three messages) with a little to spare.
_kept, _dropped = _try(_fixed + count(_h[4:]) + 20)
assert _kept != _h[6:], "The budget had room for the last two turns, and you kept only the newest. " + _SMALL
assert (_kept, _dropped) == (_h[4:], 1), f"With room for the last two turns, fit should keep the last 3 messages and report 1 turn dropped. Yours kept {len(_kept)} messages and reported {_dropped}."

_kept, _dropped = _try(_fixed + count(_h) + 20)
assert _kept and _kept[0]["role"] == "user", f"With room for everything, your list still begins with a message from {_kept[0]['role']!r}. " + _CUT
assert fit(_h, _sys, _tools, 10)[1] == 2, f"With a budget of 10 tokens, two whole turns are dropped and the newest is sent, so the count should be 2. Yours is {fit(_h, _sys, _tools, 10)[1]}. `starts` must hold one position for each TURN, which means each message from the user."
assert (_kept, _dropped) == (_h, 0), f"With room for everything, nothing should be dropped. Yours dropped {_dropped} turns and kept {len(_kept)} of 7 messages. Check `room`: budget - count([system, tools])."
</script>
<div data-hint>The system prompt and the tool descriptions are sent every time. Their size is <code>count([system, tools])</code>: one call, with the two in a list. <code>count(system, tools)</code> raises a <code>TypeError</code>, because <code>count</code> takes one thing.</div>
<div data-hint>A cut is safe at a message whose role is <code>"user"</code>: <code>m["role"] == "user"</code>.</div>
<div data-hint>If the cell stops with an <code>LLMError</code> that says "Every tool call needs exactly one tool result", your list was cut between a tool request and its result. That is the bug this step prevents.</div>
</py-cell>

At 500 everything is sent. At 400 the first turn is gone, and so is the name. A budget of 100 is less than the 141 tokens that are always sent, so there is no room at all, and the newest message is sent anyway: without it there is no question to answer. No tool request was separated from its result, so each shorter list was still a legal request.

`count` is an estimate made before sending. The count you are billed for comes back with the reply.

### Step 3: the ledger

Every reply reports what it used, in `reply["usage"]`. The ledger turns that into money and keeps a running total for the chat.

<catch-up id="token-pricing">

In this project: both default models cost $0.10 per million tokens in and $0.50 per million out. A call with 300 tokens in and 20 out costs (300 × 0.10 + 20 × 0.50) ÷ 1,000,000 = $0.00004.

</catch-up>

The stand-in is free. So that there is a bill to read, the ledger prices it as the default Claude model.

<py-cell id="c3-ledger" title="Step 3 · the ledger" llm>
<script type="text/x-python" data-part="starter">
# US dollars per million tokens (in, out), read from the vendors' pricing pages on 2026-12-25.
PRICES = {"claude-haiku-5-5": (0.10, 0.50), "gpt-6-luna": (0.10, 0.50)}
PRICED_AS = "claude-haiku-5-5"     # the stand-in is free: its bill uses this model's prices
USD_INR = 92.83     # rupees per US dollar: Reserve Bank of India reference rate, 2026-12-24

def price_of(reply):
    """(dollars per million tokens in, out) for the model that answered."""
    if reply["provider"] not in ("anthropic", "openai"):
        return PRICES[PRICED_AS]                      # the stand-in: priced as the default Claude model
    for name, price in PRICES.items():
        if reply["model"].startswith(name):
            return price
    raise KeyError(f"No price for the model {reply['model']!r}. Add it to PRICES.")

class Ledger:
    """What the chat has cost so far, and the most it may cost."""
    def __init__(self, limit_usd):
        self.limit_usd, self.usd = limit_usd, 0.0

    def add(self, reply):
        price_in, price_out = price_of(reply)
        usage = reply["usage"]                        # the provider's own count: this is what is billed
        cost = ____                                   # dollars for this one call: two lines, and the prices are per MILLION tokens
        self.usd += cost
        return cost

    def over(self):
        return ____                                   # True once the chat has cost as much as the limit, or more

def money(usd):
    return f"${usd:.6f} (Rs {usd * USD_INR:.4f})"

ledger = Ledger(limit_usd=0.00003)                    # tiny on purpose: three thousandths of a US cent
history = []
for n in range(1, 9):
    if ledger.over():                                 # asked BEFORE the call
        print(f"call {n}: not made. Spent {money(ledger.usd)}, and the limit is ${ledger.limit_usd:.6f}")
        break
    history.append({"role": "user", "content": f"Say: this is call number {n}"})
    reply = chat(history)
    history.append(reply["message"])
    cost = ledger.add(reply)
    print(f"call {n}: {reply['usage']['input_tokens']:3} tokens in, {reply['usage']['output_tokens']} out -> {money(cost)} | chat {money(ledger.usd)}")
</script>
<script type="text/x-python" data-part="solution">
# US dollars per million tokens (in, out), read from the vendors' pricing pages on 2026-12-25.
PRICES = {"claude-haiku-5-5": (0.10, 0.50), "gpt-6-luna": (0.10, 0.50)}
PRICED_AS = "claude-haiku-5-5"     # the stand-in is free: its bill uses this model's prices
USD_INR = 92.83     # rupees per US dollar: Reserve Bank of India reference rate, 2026-12-24

def price_of(reply):
    """(dollars per million tokens in, out) for the model that answered."""
    if reply["provider"] not in ("anthropic", "openai"):
        return PRICES[PRICED_AS]                      # the stand-in: priced as the default Claude model
    for name, price in PRICES.items():
        if reply["model"].startswith(name):
            return price
    raise KeyError(f"No price for the model {reply['model']!r}. Add it to PRICES.")

class Ledger:
    """What the chat has cost so far, and the most it may cost."""
    def __init__(self, limit_usd):
        self.limit_usd, self.usd = limit_usd, 0.0

    def add(self, reply):
        price_in, price_out = price_of(reply)
        usage = reply["usage"]                        # the provider's own count: this is what is billed
        cost = (usage["input_tokens"] * price_in + usage["output_tokens"] * price_out) / 1_000_000
        self.usd += cost
        return cost

    def over(self):
        return self.usd >= self.limit_usd             # True once the chat has cost as much as the limit, or more

def money(usd):
    return f"${usd:.6f} (Rs {usd * USD_INR:.4f})"

ledger = Ledger(limit_usd=0.00003)                    # tiny on purpose: three thousandths of a US cent
history = []
for n in range(1, 9):
    if ledger.over():                                 # asked BEFORE the call
        print(f"call {n}: not made. Spent {money(ledger.usd)}, and the limit is ${ledger.limit_usd:.6f}")
        break
    history.append({"role": "user", "content": f"Say: this is call number {n}"})
    reply = chat(history)
    history.append(reply["message"])
    cost = ledger.add(reply)
    print(f"call {n}: {reply['usage']['input_tokens']:3} tokens in, {reply['usage']['output_tokens']} out -> {money(cost)} | chat {money(ledger.usd)}")
</script>
<script type="text/x-python" data-part="check">
def _reply(tokens_in, tokens_out):
    return {"provider": "scripted", "model": "scripted", "usage": {"input_tokens": tokens_in, "output_tokens": tokens_out}}
_near = lambda a, b: abs(a - b) < 1e-9
_l = Ledger(limit_usd=1.0)
try:
    _c = _l.add(_reply(1_000_000, 0))
except Exception as _e:
    raise AssertionError(f"add raised {type(_e).__name__}: {_e}. The counts are usage['input_tokens'] and usage['output_tokens'], and the prices are price_in and price_out.") from None
assert isinstance(_c, (int, float)) and not isinstance(_c, bool), f"add should return the cost of the call in dollars, a number. Yours returned {_c!r}."
assert not _near(_c, 100_000), "A million input tokens came out at $100,000. The prices are per MILLION tokens: divide the whole sum by 1_000_000. If you do divide, put brackets around the sum first: without them only the output line is divided, because division happens before addition."
assert not _near(_c, 100), "A million input tokens came out at $100. The prices are per million tokens, not per thousand: divide by 1_000_000."
assert not _near(_c, 0.5), "A million input tokens came out at $0.50. That is the output price. Input tokens are charged at price_in."
assert _near(_c, 0.10), f"A million input tokens at $0.10 per million should cost $0.10. Yours: {_c!r}."
_c = _l.add(_reply(0, 1_000_000))
assert not _near(_c, 0), "A million output tokens cost nothing. Add the second line of the bill: usage['output_tokens'] * price_out."
assert not _near(_c, 0.10), "A million output tokens came out at $0.10. Output has its own price, price_out, five times the input price here."
assert _near(_c, 0.50), f"A million output tokens at $0.50 per million should cost $0.50. Yours: {_c!r}."
_c = _l.add(_reply(1000, 300))
assert _near(_c, 0.00025), f"1,000 tokens in and 300 out should cost (1000 × 0.10 + 300 × 0.50) ÷ 1,000,000 = $0.00025. Yours: {_c!r}."
assert _near(_l.usd, 0.60025), f"The ledger should hold the total of the three calls, $0.60025. It holds {_l.usd!r}. Leave the line self.usd += cost as it was given."
_o = _l.over()
assert _o is not None, "over() returned None. It should return True or False: self.usd >= self.limit_usd."
assert not _o, "The chat has cost $0.60 and the limit is $1.00, so over() should be False. Is the comparison the wrong way round? It is self.usd >= self.limit_usd."
_l.add(_reply(5_000_000, 0))
assert _l.over(), "The chat has now cost $1.10 and the limit is $1.00, so over() should be True: self.usd >= self.limit_usd. Compare the running total, self.usd, not the cost of one call."
assert not Ledger(0.01).over(), "A new ledger has spent nothing, so over() should be False."
assert Ledger(0).over(), "With a limit of $0, over() should be True before anything is spent: the limit is reached when the total is EQUAL to it, not only above it. Use >=, not >."
assert ledger.over() and ledger.usd >= ledger.limit_usd, "In your own run above the loop should have gone on until the limit was reached. Keep the limit and the loop as they were given."
</script>
<div data-hint>Two lines, added: input tokens times <code>price_in</code>, plus output tokens times <code>price_out</code>. Then divide the whole sum by <code>1_000_000</code>. The counts are <code>usage["input_tokens"]</code> and <code>usage["output_tokens"]</code>.</div>
<div data-hint><code>cost = (usage["input_tokens"] * price_in + usage["output_tokens"] * price_out) / 1_000_000</code></div>
<div data-hint><code>over</code> compares the running total with the limit: <code>self.usd &gt;= self.limit_usd</code>.</div>
</py-cell>

The amounts are tiny and the arithmetic is real: a short call on these models costs about a thousandth of a cent. The input column rises with every call, because every call resends the calls before it.

The last line is the limit at work: the call that crossed it was made, and the next one was not. A check before a call cannot know what the call will cost, because the model decides how much it writes. So this kind of limit overshoots, by at most one call.

### Step 4: the assistant

Now join the parts. `send` is the loop from step 1 with three new lines, one for each gap: ask the ledger before a call, send only what fits, and add the reply to the bill. `save` and `load` write and read one file.

The ledger is asked just before a call because every tool request then has its result: a chat that stops there can be saved and continued.

<catch-up id="python-classes-dunder">

In this project: `Assistant(...)` runs `__init__`, which makes the empty list and the ledger. `self.messages` and `self.ledger` then live as long as the object does, from one `send` to the next.

</catch-up>

<py-cell id="c4-assistant" title="Step 4 · the assistant" llm uses="agent_tools,agent_loop" needs="c2-budget,c3-ledger">
<script type="text/x-python" data-part="starter">
import json, tempfile
from pathlib import Path

class Assistant:
    """A chat that uses tools, stays inside a token budget and a spending limit, and can be saved."""
    def __init__(self, system, tools, functions, budget=2000, limit_usd=0.05, max_steps=6):
        self.system, self.tools, self.functions = system, tools, functions
        self.budget, self.max_steps = budget, max_steps
        self.messages = []                            # the whole record. Trimming never deletes from it
        self.ledger = Ledger(limit_usd)

    def send(self, text):
        """One turn. Returns a dict: text, why it stopped, steps, usd, dropped, model."""
        turn = {"text": "", "why": "spend_limit", "steps": 0, "usd": 0.0, "dropped": 0, "model": None}
        if self.ledger.over():
            return turn                               # nothing is appended and nothing is sent
        self.messages.append({"role": "user", "content": text})
        for step in range(self.max_steps):            # never loop forever
            if ____:                                  # the ledger says stop. Asked BEFORE a call, where no request waits for a result
                return turn
            fitted, turn["dropped"] = ____            # the budget: only the newest whole turns that fit are sent
            reply = chat(fitted, system=self.system, tools=self.tools)
            self.messages.append(reply["message"])    # the record keeps everything
            turn["steps"] += 1
            turn["usd"] += ____                       # the ledger prices this call, and returns what it cost
            turn["model"] = reply["model"]
            if reply["stop_reason"] != "tool_use":    # finished, cut off or refused: the turn is over
                for call in reply["tool_calls"]:      # cut off inside a tool request: give it a result, and do not run it
                    self.messages.append(tool_result(call["id"], "Not run: the reply stopped early.", is_error=True))
                turn["text"], turn["why"] = reply["text"], reply["stop_reason"]
                return turn
            for call in reply["tool_calls"]:
                result, failed = run_tool(call, self.functions)
                self.messages.append(tool_result(call["id"], result, is_error=failed))
        turn["why"] = "step_limit"
        return turn

    def save(self, path):
        state = {"system": self.system, "messages": self.messages, "usd": self.ledger.usd}
        Path(path).write_text(json.dumps(state, ensure_ascii=False, indent=1), encoding="utf-8")

    def load(self, path):
        state = json.loads(Path(path).read_text(encoding="utf-8"))
        self.messages, self.ledger.usd = state["messages"], state["usd"]   # the bill travels with the chat

WHY = {"end": "", "max_tokens": "[cut off: the reply reached its output limit]",
       "refusal": "[the model declined to answer]",
       "step_limit": "[stopped: the step limit was reached before a final answer]",
       "spend_limit": "[stopped: the spending limit is reached]"}

def show(bot, turn):
    """Prints one turn the way the command-line program does."""
    note = WHY.get(turn["why"], f"[stopped: {turn['why']}]")
    print("\n".join(part for part in (turn["text"], note) if part))
    print(f"   {turn['steps']} model calls | old turns not sent: {turn['dropped']} | this turn {money(turn['usd'])}"
          f" | chat {money(bot.ledger.usd)} of ${bot.ledger.limit_usd:.6f}")

bot = Assistant(SYSTEM, TOOLS[:2], FUNCTIONS, budget=420, limit_usd=0.0003)
for text in ["My name is Ada.", "Look up the total of order 17, then multiply it by 1.18.", "What is 17 * 23?", "What is my name?"]:
    print("you>", text)
    show(bot, bot.send(text))

path = Path(tempfile.gettempdir()) / "tiny-assistant-chat.json"
bot.save(path)
later = Assistant(SYSTEM, TOOLS[:2], FUNCTIONS, budget=420, limit_usd=0.0003)     # a new process, another day
later.load(path)
print(f"loaded {len(later.messages)} messages, {money(later.ledger.usd)} already spent")
for text in ["Say: the shop opens at nine", "Say: and it closes at six", "hello"]:
    print("you>", text)
    show(later, later.send(text))
</script>
<script type="text/x-python" data-part="solution">
import json, tempfile
from pathlib import Path

class Assistant:
    """A chat that uses tools, stays inside a token budget and a spending limit, and can be saved."""
    def __init__(self, system, tools, functions, budget=2000, limit_usd=0.05, max_steps=6):
        self.system, self.tools, self.functions = system, tools, functions
        self.budget, self.max_steps = budget, max_steps
        self.messages = []                            # the whole record. Trimming never deletes from it
        self.ledger = Ledger(limit_usd)

    def send(self, text):
        """One turn. Returns a dict: text, why it stopped, steps, usd, dropped, model."""
        turn = {"text": "", "why": "spend_limit", "steps": 0, "usd": 0.0, "dropped": 0, "model": None}
        if self.ledger.over():
            return turn                               # nothing is appended and nothing is sent
        self.messages.append({"role": "user", "content": text})
        for step in range(self.max_steps):            # never loop forever
            if self.ledger.over():                    # the ledger says stop. Asked BEFORE a call, where no request waits for a result
                return turn
            fitted, turn["dropped"] = fit(self.messages, self.system, self.tools, self.budget)    # the budget
            reply = chat(fitted, system=self.system, tools=self.tools)
            self.messages.append(reply["message"])    # the record keeps everything
            turn["steps"] += 1
            turn["usd"] += self.ledger.add(reply)     # the ledger prices this call, and returns what it cost
            turn["model"] = reply["model"]
            if reply["stop_reason"] != "tool_use":    # finished, cut off or refused: the turn is over
                for call in reply["tool_calls"]:      # cut off inside a tool request: give it a result, and do not run it
                    self.messages.append(tool_result(call["id"], "Not run: the reply stopped early.", is_error=True))
                turn["text"], turn["why"] = reply["text"], reply["stop_reason"]
                return turn
            for call in reply["tool_calls"]:
                result, failed = run_tool(call, self.functions)
                self.messages.append(tool_result(call["id"], result, is_error=failed))
        turn["why"] = "step_limit"
        return turn

    def save(self, path):
        state = {"system": self.system, "messages": self.messages, "usd": self.ledger.usd}
        Path(path).write_text(json.dumps(state, ensure_ascii=False, indent=1), encoding="utf-8")

    def load(self, path):
        state = json.loads(Path(path).read_text(encoding="utf-8"))
        self.messages, self.ledger.usd = state["messages"], state["usd"]   # the bill travels with the chat

WHY = {"end": "", "max_tokens": "[cut off: the reply reached its output limit]",
       "refusal": "[the model declined to answer]",
       "step_limit": "[stopped: the step limit was reached before a final answer]",
       "spend_limit": "[stopped: the spending limit is reached]"}

def show(bot, turn):
    """Prints one turn the way the command-line program does."""
    note = WHY.get(turn["why"], f"[stopped: {turn['why']}]")
    print("\n".join(part for part in (turn["text"], note) if part))
    print(f"   {turn['steps']} model calls | old turns not sent: {turn['dropped']} | this turn {money(turn['usd'])}"
          f" | chat {money(bot.ledger.usd)} of ${bot.ledger.limit_usd:.6f}")

bot = Assistant(SYSTEM, TOOLS[:2], FUNCTIONS, budget=420, limit_usd=0.0003)
for text in ["My name is Ada.", "Look up the total of order 17, then multiply it by 1.18.", "What is 17 * 23?", "What is my name?"]:
    print("you>", text)
    show(bot, bot.send(text))

path = Path(tempfile.gettempdir()) / "tiny-assistant-chat.json"
bot.save(path)
later = Assistant(SYSTEM, TOOLS[:2], FUNCTIONS, budget=420, limit_usd=0.0003)     # a new process, another day
later.load(path)
print(f"loaded {len(later.messages)} messages, {money(later.ledger.usd)} already spent")
for text in ["Say: the shop opens at nine", "Say: and it closes at six", "hello"]:
    print("you>", text)
    show(later, later.send(text))
</script>
<script type="text/x-python" data-part="check">
import contextlib, io
_live_bot, _live_later = bot, later

def _with(_scripted, _do):
    # Runs YOUR Assistant against a scripted model: no real call, the same replies every time.
    global chat
    _real, chat = chat, _scripted
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            return _do()
    except AssertionError:
        raise
    except Exception as _e:
        raise AssertionError(f"I ran your assistant against a scripted model and it raised {type(_e).__name__}: {_e}. The three gaps are: self.ledger.over(), then fit(self.messages, self.system, self.tools, self.budget) with the arguments in that order, then self.ledger.add(reply).") from None
    finally:
        chat = _real

# Test 1: a turn with a tool. Every call is priced, and the turn's cost is the ledger's.
_fake = fake_chat(fake_ask(("get_order", {"order_id": "42"})), fake_say("It is 480."), tokens=1000)
_bot = Assistant(SYSTEM, TOOLS[:2], FUNCTIONS)
_turn = _with(_fake, lambda: _bot.send("What is the total of order 42?"))
assert _turn["why"] != "spend_limit" or _turn["steps"], "Your assistant stopped for the spending limit before its first call, with nothing spent. The condition is the wrong way round: stop when self.ledger.over() is True."
assert (_turn["text"], _turn["why"], _turn["steps"]) == ("It is 480.", "end", 2), f"A turn with one tool should make 2 calls and end with the final text. Yours: text {_turn['text']!r}, why {_turn['why']!r}, steps {_turn['steps']}."
_two = 2 * (1000 * 0.10 + 10 * 0.50) / 1_000_000
assert _bot.ledger.usd > 0, "Two calls were made and the ledger still says $0. Each reply must go to the ledger: turn['usd'] += self.ledger.add(reply)."
assert abs(_bot.ledger.usd - _two) < 1e-12, f"Two calls of 1,000 tokens in and 10 out should leave ${_two:.6f} in the ledger. It holds ${_bot.ledger.usd:.6f}. Call self.ledger.add(reply) once for each reply."
assert abs(_turn["usd"] - _two) < 1e-12, f"The turn should report what its own two calls cost, ${_two:.6f}. It reports ${_turn['usd']:.6f}. Add what add() returns, the cost of ONE call: turn['usd'] += self.ledger.add(reply). Not self.ledger.usd, which is the total so far."

# Test 2: a long chat in a small budget. The request shrinks and the record does not.
_fake = fake_chat(then=lambda n: fake_say(f"Reply number {n}, with a few more words to give it some size."))
_bot = Assistant(SYSTEM, TOOLS[:2], FUNCTIONS, budget=count([SYSTEM, TOOLS[:2]]) + 60)
def _five():
    for _n in range(5):
        _t = _bot.send(f"This is message number {_n} of a long chat, with a few more words.")
    return _t
_turn = _with(_fake, _five)
assert len(_bot.messages) == 10, f"After five turns the record should hold all 10 messages. It holds {len(_bot.messages)}. Trimming must not change self.messages: fit returns a new, shorter list, and only that one is sent."
assert len(_fake.requests[-1]) < 9, f"The budget had room for about one turn, but your fifth request carried {len(_fake.requests[-1])} of the 9 messages. Send what fit returns: fitted, turn['dropped'] = fit(self.messages, self.system, self.tools, self.budget)."
assert _turn["dropped"] >= 3 and _fake.requests[-1][0]["role"] == "user", f"The turn should report how many old turns were not sent (at least 3 here). It reports {_turn['dropped']}."

# Test 3: an expensive model that asks for a tool for ever. The spending limit must stop it, between calls.
_fake = fake_chat(then=lambda n: fake_ask(("calculator", {"expression": f"{n} + 1"})), tokens=1_000_000)
_bot = Assistant(SYSTEM, TOOLS[:2], FUNCTIONS, limit_usd=0.15)
_turn = _with(_fake, lambda: _bot.send("Keep going."))
assert len(_fake.requests) != 6, "A scripted model cost $0.10 a call and asked for a tool every time. The limit was $0.15, and your assistant made all 6 calls. Ask the ledger before every call: if self.ledger.over(): return turn. And make sure every reply reaches the ledger: self.ledger.add(reply)."
assert (len(_fake.requests), _turn["why"]) == (2, "spend_limit"), f"At $0.10 a call and a limit of $0.15 there should be 2 calls, then a stop with why 'spend_limit'. Yours made {len(_fake.requests)} calls and stopped with {_turn['why']!r}."
assert _bot.messages[-1]["role"] == "tool", "After a stop for the spending limit, the list should end with a tool result: every request answered, so the chat can be saved and continued."
_before = len(_bot.messages)
_again = _with(_fake, lambda: _bot.send("One more?"))
assert (_again["steps"], len(_bot.messages)) == (0, _before), "Once the limit is reached, send() should return at once: no call, and nothing appended. Leave the first three lines of send as they were given."

# Test 4: a reply cut off inside a tool request. It gets a result and does not run, and the next turn is a legal request.
def _cut_inside(_messages, **_kw):
    _reply = fake_chat(fake_ask(("get_order", {"order_id": "42"})))(_messages, **_kw)
    _reply["stop_reason"] = "max_tokens"
    return _reply
_bot = Assistant(SYSTEM, TOOLS[:2], FUNCTIONS)
LOG.clear()
_turn = _with(_cut_inside, lambda: _bot.send("What is the total of order 42?"))
assert not LOG and _turn["why"] == "max_tokens" and [m["role"] for m in _bot.messages] == ["user", "assistant", "tool"], f"A reply that is cut off inside a tool request should end the turn as 'max_tokens', run nothing, and leave an error result for the request: user, assistant, tool. Yours ran {[n for n, _a in LOG]}, stopped with {_turn['why']!r} and left {[m['role'] for m in _bot.messages]}. Leave the lines from `if reply[\"stop_reason\"]` to `return turn` as they were given."
_turn = _with(fake_chat(fake_say("Hello.")), lambda: _bot.send("hello"))
assert _turn["why"] == "end", "After a reply that was cut off inside a tool request, the next message should be answered as usual."

# Your own run, above. With a real model the limit can be reached before the saved turns are over, so no exact count is asked for.
assert len(_live_later.messages) >= len(_live_bot.messages) > 0 and _live_later.ledger.usd >= _live_bot.ledger.usd > 0, "In your own run, the loaded assistant should hold the saved turns, and a bill that starts where the saved one ended. Keep the demonstration lines as they were given."
</script>
<div data-hint>The ledger answers the question "must I stop?" with <code>self.ledger.over()</code>.</div>
<div data-hint>The budget is your <code>fit</code> from step 2, given the record: <code>fit(self.messages, self.system, self.tools, self.budget)</code>. It returns two things, and the line already unpacks them. A <code>TypeError</code> about <code>-</code> means the four arguments are in the wrong order.</div>
<div data-hint><code>self.ledger.add(reply)</code> adds the call to the chat's total and returns the cost of that one call. It takes the whole reply, not only its <code>usage</code>.</div>
</py-cell>

Read the run. With the stand-in, the third turn reports one old turn not sent, and the fourth cannot say the name. The chat is saved, and a second `Assistant` loads it with its bill. Two turns later the bill passes $0.0003, and the last message gets `[stopped: the spending limit is reached]` and 0 model calls. A real model uses more tokens, so it gets there sooner.

That is the program. In a terminal the same class sits under a loop that reads your input: `code/0-start/project-tiny-assistant/` has it, with a test file and a README.

## Break it

Two experiments on the finished program. Predict, then run.

<break-it id="b1">

**Experiment 1: a tool that keeps failing.** `check_stock` raises an error every time, and its message always suggests one more thing to try. The step limit is 6 and the spending limit is 5 cents.

<predict-q id="b1-p" kind="choice">

With the stand-in, what does the user see?

- A Python traceback: `RuntimeError` ends the program
- An apology after the first failure: the model gives up
- <span data-correct>No answer text, and the program's own line saying a limit stopped it</span>
- Nothing: it retries until the 5 cents are spent

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a tool that keeps failing" llm uses="agent_tools,agent_loop,tiny_assistant">
<script type="text/x-python" data-part="starter">
def check_stock(sku):
    LOG.append(("check_stock", {"sku": sku}))
    raise RuntimeError(f'Warehouse system is busy. Try "{sku}-retry".')    # fails every time, and suggests one more go

stock_tool = {"name": "check_stock",
              "description": "Check how many units of an item are in stock, by its sku code.",
              "input_schema": {"type": "object", "properties": {"sku": {"type": "string"}}, "required": ["sku"]}}

bot = Assistant("You are the help desk assistant of a small shop.", [stock_tool], {"check_stock": check_stock},
                limit_usd=0.05)                       # Go deeper has a second run: change 0.05 to 0.0001
show(bot, bot.send('How many units of item "A7" are in stock?'))
print("check_stock ran", len(LOG), "times. The list ends with a message from:", bot.messages[-1]["role"])
show(bot, bot.send("hello"))                          # is the chat still usable?
</script>
</py-cell>

<div slot="why">

**With the stand-in, the step limit stopped it, after six tries.** Nothing crashed, because `run_tool` turns a failure into text for the model. The text said what to try, so the model tried. The last reply was a tool request with no text, so the program prints its own line: `[stopped: the step limit was reached before a final answer]`. A real model may give up sooner and say so.

The list ends with a tool result. Every request has its answer, so `hello` still works.

It is a retry storm, with one difference: the model decides to retry, and the only policy you own is the limit. Go deeper has the run where the spending limit gets there first.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a fact that must survive.** The user gives a name, talks for three turns, then asks for it. With a budget of 260 tokens the first turn is no longer sent by then, and step 4 showed the result: the assistant does not know the name. This time the name is also in the system prompt.

<predict-q id="b2-p" kind="choice">

With the stand-in, what happens at the last question?

- It does not know: the turn with the name is not sent
- An error says the conversation is too long
- <span data-correct>It answers Ada, and the status line still counts old turns not sent</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a fact that must survive" llm uses="agent_tools,agent_loop,tiny_assistant">
<script type="text/x-python" data-part="starter">
SYSTEM = "You are the help desk assistant of a small shop. Keep answers short."
SYSTEM += " The user's name is Ada."                  # outside the list, where trimming cannot reach it

bot = Assistant(SYSTEM, TOOLS[:2], FUNCTIONS, budget=260)
for text in ["My name is Ada.", "Say: the parcel leaves the warehouse on Friday", "Look up the status of order 42.",
             "Say: returns are free for thirty days", "What is my name?"]:
    print("you>", text)
    show(bot, bot.send(text))

first = bot.messages[0]                               # "My name is Ada."
sent, dropped = fit(bot.messages, bot.system, bot.tools, bot.budget)
print("the first message is in the record:", first in bot.messages, "| in what would be sent next:", first in sent)
</script>
</py-cell>

<div slot="why">

**With the stand-in it answers, and the turn with the name was still not sent.** The last line shows the two lists apart: the first message is in the record, `True`, and not in what would be sent next, `False`.

The answer says where the name came from: `Your name is Ada. It is in the system prompt you sent.` The system prompt is outside the list and travels with every request. A fact that must survive a long chat belongs there, at the price of its tokens on every request: 147 always sent here, in place of 141.

To see the chat without it, put a `#` in front of the `SYSTEM +=` line and run again.

</div>
</break-it>

## In real models

The agent products you may already use are built from these same parts. What lasts:

- **Something keeps the list, and something decides what is sent.** OpenAI's engineers call it "context window management" and list it among their agent's responsibilities.
- **Your program, not the model, decides when a chat is shortened.** Your program drops whole turns. The two products below replace old turns with a summary written by a model, which is called [[compaction]]. When your program drops turns, nothing tells the model. A summary stands in for them, but whatever it leaves out is gone from the request.
- **A tool request and its result are one unit.** Anthropic's rule: "Tool result blocks must immediately follow their corresponding tool use blocks in the message history." Any trimmer has to respect it.
- **The meter is `usage`.** Claude Code computes the cost it shows from token counts and list prices, like your ledger. The invoice is the provider's.
- **Limits belong in code.** A step limit, a spending limit and a question to the user before a risky tool are checks your program makes. A prompt cannot guarantee any of them.

<right-now checked="2026-12-25">

**The same five parts in two coding agents**, as their own pages describe them. The pages were opened on 25 December 2026, and the Codex post is from 23 January 2026. Codex CLI is open source (Apache-2.0): the client's code is public, and this lesson did not read it.

| Part of your program | Codex CLI (OpenAI) | Claude Code (Anthropic) |
|---|---|---|
| The loop | "This process repeats until the model stops emitting tool calls and instead produces a message for the user" | "three phases: gather context, take action, and verify results", and: "Claude Code is the layer around the model that provides the tools and manages the context the model sees." |
| A list that is too long | "Codex automatically uses this endpoint [`/responses/compact`] to compact the conversation when the `auto_compact_limit` is exceeded." (post of January 2026) `/compact`: "Summarize the visible chat to free tokens." | "It compacts the conversation into a summary. The summary keeps your requests and key code snippets, but detailed instructions from early in the conversation may be lost." |
| Asking before a tool runs | "By default, the agent runs with network access turned off." In a version-controlled folder it recommends "`Auto` (workspace write + on-request approvals)", where "Codex asks for approval to edit files outside the workspace or to run commands that require network access." | Interactive sessions now start in Auto mode, where a classifier reviews most actions instead of asking you (v2.1.283 and later). In Manual mode, reading files in the working directories needs no approval, and shell commands and file edits do, with listed exceptions. Rules "are evaluated in order: deny, then ask, then allow." |
| What it cost | `/status`: "Display session configuration and token usage." | `/usage`: "Claude Code computes the dollar figure locally from token counts at list price", and "The figure is an estimate". |
| The saved chat | `codex resume`: "Continue a previous interactive session by ID or resume the most recent chat." | "Each message, tool use, and result is written to a plaintext JSONL file under `~/.claude/projects/`". |

Every quotation in the table: <claim-tag kind="documented"></claim-tag>

- Your program drops old turns and both products summarise them. Summarising keeps the gist at the price of one more model call, and loses details that nobody chose. Claude Code's page says so itself, in the row above. <claim-tag kind="documented"></claim-tag>
- That the five rows are the same five parts as yours is our reading of those pages. Neither vendor describes its product this way. <claim-tag kind="inferred"></claim-tag>
- The Codex page we opened shows token counts for a session and no dollar figure. Whether another Codex screen shows money was not checked. <claim-tag kind="inferred"></claim-tag>
- The words Claude Code itself uses to ask a model for the summary are not on the pages we opened. Anthropic does publish the default summary prompt of its API's own compaction feature. <claim-tag kind="not-public"></claim-tag>
- Claude Code also has a spending limit of the kind you built, for scripted runs: `--max-budget-usd` works in print mode (`claude -p`) and checks Claude Code's own cost estimate. Its page says "Spend can pass the cap". This lesson did not test it. <claim-tag kind="documented"></claim-tag>

Sources: [OpenAI: Unrolling the Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/) (23 January 2026) · [Codex: Developer commands](https://learn.chatgpt.com/docs/developer-commands?surface=cli) · [Codex: Agent approvals & security](https://learn.chatgpt.com/docs/agent-approvals-security) · [openai/codex on GitHub](https://github.com/openai/codex) · [How Claude Code works](https://code.claude.com/docs/en/how-claude-code-works) · [Claude Code: Manage costs effectively](https://code.claude.com/docs/en/costs) · [Claude Code: Configure permissions](https://code.claude.com/docs/en/permissions) · [Claude Code: CLI reference](https://code.claude.com/docs/en/cli-reference) · [Anthropic: Compaction threshold](https://platform.claude.com/docs/en/build-with-claude/compaction-threshold) · [Anthropic: Handle tool calls](https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls)

</right-now>

**What to do with this as an engineer**

1. When a chat product "forgets", ask what was sent, not what was said. Those are two lists.
2. Put every limit in code, give each one a name, and show the user which one stopped the turn.
3. Record `usage` for every call, including the ones inside a turn. One message from a user can be many calls.
4. Save the conversation exactly as it was sent and received. You need it to resume, to debug and to test.
5. Before you add a feature to this program, check the table in Go deeper: most of what is missing is a lesson later in the course.

## Go deeper

### The finished program, line by line

This is the supplied version, the same as yours from steps 2 to 4. Line numbers are for this listing only.

```python
 1  def fit(messages, system, tools, budget):
 2      room = budget - count([system, tools])
 3      starts = [i for i, m in enumerate(messages) if m["role"] == "user"]
 4      for dropped, start in enumerate(starts):
 5          if count(messages[start:]) <= room or start == starts[-1]:
 6              return messages[start:], dropped
 7      return messages, 0
 8
 9  class Ledger:
10      def __init__(self, limit_usd):
11          self.limit_usd, self.usd = limit_usd, 0.0
12      def add(self, reply):
13          price_in, price_out = price_of(reply)
14          usage = reply["usage"]
15          cost = (usage["input_tokens"] * price_in + usage["output_tokens"] * price_out) / 1_000_000
16          self.usd += cost
17          return cost
18      def over(self):
19          return self.usd >= self.limit_usd
20
21  class Assistant:
22      def send(self, text):
23          turn = {"text": "", "why": "spend_limit", "steps": 0, "usd": 0.0, "dropped": 0, "model": None}
24          if self.ledger.over():
25              return turn
26          self.messages.append({"role": "user", "content": text})
27          for step in range(self.max_steps):
28              if self.ledger.over():
29                  return turn
30              fitted, turn["dropped"] = fit(self.messages, self.system, self.tools, self.budget)
31              reply = chat(fitted, system=self.system, tools=self.tools)
32              self.messages.append(reply["message"])
33              turn["steps"] += 1
34              turn["usd"] += self.ledger.add(reply)
35              turn["model"] = reply["model"]
36              if reply["stop_reason"] != "tool_use":
37                  for call in reply["tool_calls"]:
38                      self.messages.append(tool_result(call["id"], "Not run: the reply stopped early.", is_error=True))
39                  turn["text"], turn["why"] = reply["text"], reply["stop_reason"]
40                  return turn
41              for call in reply["tool_calls"]:
42                  result, failed = run_tool(call, self.functions)
43                  self.messages.append(tool_result(call["id"], result, is_error=failed))
44          turn["why"] = "step_limit"
45          return turn
```

- **Line 2.** The fixed part comes out of the budget first. With a long system prompt and many tools, `room` can be zero or less. Line 5 then keeps only the newest turn.
- **Line 3.** The only safe cuts. A tool result has the role `tool`, so it is never a cut point, and a request can never lose its result.
- **Lines 4 to 6.** The first cut that fits is the one that drops the fewest turns. `messages[start:]` is a new list: the record is not changed.
- **Line 5, after `or`.** The newest turn is sent even when it is too big. The alternative is to send nothing, and then there is no question to answer. A single turn can outgrow the budget when a tool returns something huge. The step limit and the spending limit still hold.
- **Line 15.** The provider's count, not your estimate. With a real model the output count includes thinking you were not shown.
- **Line 19.** `>=`, so a limit of 0 means "make no call at all".
- **Lines 24 and 25.** Asked before anything is appended. When the limit is reached, `send` changes nothing: you can call it a hundred times and the saved chat stays the same.
- **Line 28.** Asked again before every later call. At this point the list ends with your message or with tool results, never with an unanswered request.
- **Line 30.** `fit` runs before every call, not once per turn, because the list grows inside a turn too.
- **Line 32.** The record gets the whole message, including blocks you do not display. With a real model that includes its private thinking, which `llm.py` sends back only while everything before it is unchanged ("Trimming and a real model's thinking", below).
- **Line 36.** "Not a tool request" covers `end`, `max_tokens` and `refusal`. Line 39 keeps the reason, and the caller decides what to print.
- **Lines 37 and 38.** A reply can be cut off at its output limit in the middle of a tool request. Its stop reason is then `max_tokens`, and the half request is still in the message. Running it would run a tool with arguments that are not complete. Leaving it alone would leave a request with no result, and the next call would be refused. So it gets an error result and is not run. [Anthropic's advice](https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons) for this case is to send the request again with a higher `max_tokens`. This program does not retry: it reports `max_tokens`, and the user can ask again.
- **Line 44.** Reached only when the loop ran out of steps. The last reply was a tool request, so there is no text to show.

### Why the cut is at a user message

Here is the trimmer most people write first: drop messages from the front, one at a time, until the rest fits. Run it on the list from step 1.

<py-cell id="d0-naive" title="A trimmer that cuts anywhere" llm uses="agent_tools,agent_loop,tiny_assistant" needs="c1-turn" expect-error>
<script type="text/x-python" data-part="starter">
def naive_fit(messages, room):
    kept = list(messages)
    while kept and count(kept) > room:
        kept.pop(0)                                   # drop the oldest message, whatever it is
    return kept

kept = naive_fit(messages, 200)
print([m["role"] for m in kept])
print(chat(kept, tools=TOOLS[:2])["text"])
</script>
</py-cell>

The list it keeps begins `['tool', 'assistant', 'tool', 'assistant', 'user', 'assistant']`: a result whose request was dropped. The stand-in refuses it with `LLMError`, "Every tool call needs exactly one tool result, in the very next message", and a real API answers with status 400. The program worked for every chat without tools and broke on the first long one with them.

There is a second, quieter failure. Had the cut landed one message later, the list would begin with an assistant message: legal for some APIs, and an answer to a question the model cannot see.

### Trimming and a real model's thinking

Cutting at a user message is not the whole story with a real Claude model. A reply from Claude can carry blocks of its private thinking, and they are tied to everything that came before them. Anthropic's page on this says: "A prefix check fails if `system`, `tools`, or an earlier message changed after Claude produced a block." For Claude Haiku 5.5, the default model here, it lists the result as "Possible 400 error", and for Opus 5.6 and Sonnet 5.6 as "400 error" (opened 25 December 2026). Trimming changes the earlier messages of every reply you keep.

You do not have to handle this in `fit`. The supplied `llm.py` handles it once, for every lesson:

1. `chat()` stores a fingerprint with each real reply: a hash of the system prompt, the tool descriptions and all the messages that were sent before it.
2. When a message is sent again, `llm.py` computes the same hash from what comes before it now.
3. If the two are equal, the reply goes back as the provider's own blocks, thinking included.
4. If they differ, the reply goes back as its text and tool requests only, without the thinking. That happens when older turns were cut, and also when the system prompt or the tools changed.

The fingerprint is part of the message, so `save` writes it to the file and the rule still holds after `load`.

This has not been tested with a real key: neither Anthropic's check nor this code path was run against the API for this lesson. The stand-in has no thinking, so it cannot show you either.

Source: [Anthropic: prefix checks for preserved thinking](https://platform.claude.com/docs/en/build-with-claude/preserved-thinking/prefix-checks)

### An estimate is not the bill

`count` runs before a request, and `usage` comes back after it. Compare them.

<py-cell id="d1-estimate" title="Your estimate against the reply's usage" llm uses="agent_tools,agent_loop,tiny_assistant">
<script type="text/x-python" data-part="starter">
system = "You are the help desk assistant of a small shop. Keep answers short."
messages = [{"role": "user", "content": "What is the status of order 42?"}]
estimate = count([system, TOOLS[:2]]) + count(messages)
reply = chat(messages, system=system, tools=TOOLS[:2])
print("estimated before sending:", estimate)
print("reported after:          ", reply["usage"]["input_tokens"], "from", reply["model"])
</script>
</py-cell>

With the stand-in the two numbers agree, 157 and 157: it counts the way you do, 4 characters to a token. With a real model they differ, and the bill is higher than the cost box in Code along estimates. A real model's private thinking is billed as tokens out, and the input differs for three reasons.

- A real tokenizer does not cut text every 4 characters. On code, JSON and most languages other than English, it makes more tokens than the estimate ([Tokens and cost](#/l/0-start/tokens-and-cost)).
- When tools are sent, Anthropic's API adds a system prompt of its own that enables tool use: 286 tokens on Claude Haiku 5.5, by its pricing page.
- Thinking from earlier turns can stay in the conversation and be billed as input. `count` does not see it. A real reply's message holds two copies of its content: the plain blocks, and `original`, the provider's own blocks with the thinking. Only one of the two is sent, so `count` leaves `original` out. When the copy with the thinking is the one that goes back, the request is bigger than the estimate.

So treat the budget as a rough fence, and the ledger as the truth. A production program replaces `count` with the provider's own counter and keeps a margin.

<catch-up id="token">

In this project: the budget, the bill and the limits are all counted in tokens. `count` guesses them from characters. `usage` reports them.

</catch-up>

### A limit that is checked before the call

<predict-q id="p-check" kind="number" answer="2">

The spending limit is $0.15. Every call to the model costs $0.10. Before each call the program asks one question: has the chat already cost $0.15 or more? If yes, it stops. How many calls are made?

<div slot="reveal">

**2.** Before call 1 the bill is $0. Before call 2 it is $0.10, still under the limit. After call 2 it is $0.20, so call 3 is never made.

The limit was passed by five cents. A check before a call cannot know what the call will cost, because the model decides how much it writes. So a limit of this kind overshoots by at most one call.

</div>
</predict-q>

Two ways to watch it happen:

- **In Experiment 1**, change `0.05` to `0.0001` and run again. With the stand-in, the spending limit now gets there before the step limit: the turn stops after 4 calls, with $0.000110 spent of $0.000100. `hello` then gets `[stopped: the spending limit is reached]` and 0 model calls.
- **In the Play box**, keep sending `hello` until the bill reaches the limit. Then send once more, and look at the list: was your last message added?

It was not. Once the limit is reached, `send` returns before it appends anything, so the saved chat stays as it was.

### The shape: a request handler with middleware

The whole program is shaped like a request handler with middleware: a quota check, a size limit, the handler, metering, storage. The comparison stops in two places. The cost of this handler is not known until it has run. And a smaller request can change the answer, because the model cannot use what it was not sent.

### Testing code that calls a model

The checks in this lesson, and the file `test_assistant.py` in the project folder, never call a model. They replace `chat` with a function that returns prepared replies in order, and then look at what your program did:

```python
def test_the_spending_limit_stops_before_the_next_call(self):
    dear = (1_000_000, 0)                                               # a million tokens in: $0.10 a call
    bot = self.bot(forever=lambda n: ask("calculator", {"expression": "1 + 1"}, f"c{n}", tokens=dear), limit_usd=0.15)
    turn = bot.send("Keep going.")
    self.assertEqual((turn["why"], turn["steps"]), ("spend_limit", 2))  # $0.10, then $0.20: over, so no third call
```

This works because everything you wrote is ordinary code. Given the same replies, it does the same thing every time, and a unit test can pin it down: the list after a turn, the number of calls, the reason for stopping, the bill.

What such a test cannot tell you is whether a real model picks the right tool, or answers well. That needs real calls, many of them, and a way to score the answers. It is a different kind of test with a different name, an eval.

The split is the useful habit: test your program with a scripted model, and test the model's behaviour with an eval. [Testing code that calls a model](#/l/8-building/testing-code-that-calls-a-model) builds both sides, and module 11 is about the second.

Four things worth a scripted test in any program like this one:

1. A reply that carries text and a tool request together.
2. A reply that is cut off or refused.
3. A reply that is cut off in the middle of a tool request.
4. A model that never stops asking.

### What is missing before anyone else could use it

The program is honest about what it is: one user, one process, one file. Each gap below is a lesson later in the course.

| The program cannot yet | What goes wrong | Where it is built |
|---|---|---|
| Retry a failed call | A rate limit or a network error is shown to the user and the turn is lost | [Errors, timeouts and retries](#/l/8-building/errors-and-retries) |
| Show the reply as it is written | The user waits for the whole answer | [Streaming](#/l/8-building/streaming) |
| Ask before a risky tool | A tool that pays, deletes or sends would run as soon as the model asks | [Patterns 6: human approval](#/l/10-agents/human-approval), [Long-running 2: permissions](#/l/10-agents/permissions) |
| Keep the gist of what it drops | Trimmed turns are simply not sent | [Compaction 1: build it](#/l/10-agents/compaction-build-it) |
| Remember across chats | Every new file starts from nothing | [Memory](#/l/10-agents/memory) |
| Resist text that gives it orders | A tool result or a pasted document can tell the model what to do | [Prompt attacks](#/l/8-building/prompt-attacks) |
| Serve two users at once | One list, one file, no lock | [Ship 1: a containerised API](#/l/12-production/a-containerised-api) |
| Count tokens exactly | The budget is an estimate | [Context engineering 1: what fills the window](#/l/10-agents/context-engineering-what-fills-the-window) |
| Price a new model | The price table has two rows, and the rate is fixed | [Measure 2: cost per request and per successful task](#/l/12-production/cost-per-successful-task) |
| Fail well when the money is gone | The chat just ends | [Survive 4: budgets and graceful failure](#/l/12-production/budgets-and-graceful-failure) |
| Show afterwards what happened | The file has the messages but no timings and no per-call usage | [Long-running 4: tracing](#/l/10-agents/tracing-an-agent) |
| Prove that its answers are good | Nothing measures them | [Your first eval](#/l/8-building/first-eval) |

The same assistant comes back as the project of later modules: it becomes an agent in module 10, gets an eval suite in module 11 and goes to production in module 12.

### Extension 1: keep the task

Dropping the oldest turn first has one bad case: the first message often states the task. Write a version of `fit` that always keeps the first turn, and fills the rest of the room with the newest turns.

<py-cell id="e1-pinned" title="Exercise · keep the first turn" llm uses="agent_tools,agent_loop,tiny_assistant">
<script type="text/x-python" data-part="starter">
def fit_pinned(messages, system, tools, budget):
    """Like fit, but the first turn is always sent. Returns (kept, turns_dropped)."""
    starts = [i for i, m in enumerate(messages) if m["role"] == "user"]
    if len(starts) < 2:
        return messages, 0
    first = messages[:starts[1]]                      # the first turn: everything before the second user message
    room = budget - count([system, tools]) - ____     # the first turn takes room too
    for dropped, start in enumerate(starts[1:]):      # the cuts that are left: from the second turn on
        if count(messages[start:]) <= room or start == starts[-1]:
            return ____, dropped                      # the first turn, then the newest turns that fit
    return messages, 0

chat_so_far = []
for n, text in enumerate(["Our task: plan the stock count for Friday.", "Say: step one is done", "Say: step two is done",
                          "Say: step three is done", "Say: step four is done"]):
    chat_so_far += [{"role": "user", "content": text}, {"role": "assistant", "content": [{"type": "text", "text": f"Reply {n}."}]}]
chat_so_far.append({"role": "user", "content": "What was our task?"})

system = "You are the help desk assistant of a small shop."
for trim in (fit, fit_pinned):
    kept, dropped = trim(chat_so_far, system, TOOLS[:2], 230)
    print(f"{trim.__name__:10} dropped {dropped}: starts with {kept[0]['content']!r}")
</script>
<script type="text/x-python" data-part="solution">
def fit_pinned(messages, system, tools, budget):
    """Like fit, but the first turn is always sent. Returns (kept, turns_dropped)."""
    starts = [i for i, m in enumerate(messages) if m["role"] == "user"]
    if len(starts) < 2:
        return messages, 0
    first = messages[:starts[1]]                      # the first turn: everything before the second user message
    room = budget - count([system, tools]) - count(first)     # the first turn takes room too
    for dropped, start in enumerate(starts[1:]):      # the cuts that are left: from the second turn on
        if count(messages[start:]) <= room or start == starts[-1]:
            return first + messages[start:], dropped  # the first turn, then the newest turns that fit
    return messages, 0

chat_so_far = []
for n, text in enumerate(["Our task: plan the stock count for Friday.", "Say: step one is done", "Say: step two is done",
                          "Say: step three is done", "Say: step four is done"]):
    chat_so_far += [{"role": "user", "content": text}, {"role": "assistant", "content": [{"type": "text", "text": f"Reply {n}."}]}]
chat_so_far.append({"role": "user", "content": "What was our task?"})

system = "You are the help desk assistant of a small shop."
for trim in (fit, fit_pinned):
    kept, dropped = trim(chat_so_far, system, TOOLS[:2], 230)
    print(f"{trim.__name__:10} dropped {dropped}: starts with {kept[0]['content']!r}")
</script>
<script type="text/x-python" data-part="check">
_sys, _tools = "s" * 40, []
def _u(letter): return {"role": "user", "content": letter * 160}
def _a(letter): return {"role": "assistant", "content": [{"type": "text", "text": letter * 160}]}
_h = [_u("a"), _a("b"), _u("c"), _a("d"), _u("e"), _a("f"), _u("g")]
_fixed = count([_sys, _tools])
try:
    _all = fit_pinned(_h, _sys, _tools, _fixed + count(_h) + 20)
    _kept, _dropped = fit_pinned(_h, _sys, _tools, _fixed + count(_h[:2]) + count(_h[4:]) + 20)
    _tiny = fit_pinned(_h, _sys, _tools, 10)
except Exception as _e:
    raise AssertionError(f"fit_pinned raised {type(_e).__name__}: {_e}. The first gap is a size in tokens, count(first). The second is a list: first + messages[start:].") from None
_letters = [str(m["content"])[0] if isinstance(m["content"], str) else m["content"][0]["text"][0] for m in _kept]
assert _letters != ["e", "f", "g"], "The first turn is missing from the result. Return it in front of the newest turns: first + messages[start:]."
assert _letters != ["a", "b", "c", "d", "e", "f", "g"], "The budget had room for the first turn and the last two turns, and you kept everything. The first turn takes room too: subtract count(first)."
assert _all == (_h, 0), f"With room for everything, nothing should be dropped. Yours returned {len(_all[0])} messages and dropped {_all[1]}."
assert _letters == ["a", "b", "e", "f", "g"] and _dropped == 1, f"With room for the first turn and the last two, expected the messages a, b, e, f, g and 1 turn dropped. Yours: {_letters}, dropped {_dropped}."
assert [m["role"] for m in _tiny[0]] == ["user", "assistant", "user"] and _tiny[1] == 2, "Even with a budget that is far too small, the first turn and the newest turn are both sent."
assert fit_pinned(_h[:1], _sys, _tools, 10) == (_h[:1], 0), "A chat with one turn is returned as it is."
</script>
<div data-hint>The first turn is sent as well, so its size comes out of the room: <code>count(first)</code>.</div>
<div data-hint>Two lists joined: <code>first + messages[start:]</code>.</div>
</py-cell>

Both leave out three turns. Plain `fit` leaves out the task, and begins at step three of the work. `fit_pinned` keeps the task and gives up one more step from the middle. The price is a hole in the conversation: the model sees the task, then turns from much later, with nothing to say that something was removed. Compaction fills that hole with a summary.

### Extension 2: ask before a risky tool

A tool that only reads can run as soon as the model asks. A tool that changes something should wait for a person. Write the gate: a wrapper around `run_tool` that asks first.

<py-cell id="e2-approve" title="Exercise · a permission gate" llm uses="agent_tools,agent_loop,tiny_assistant">
<script type="text/x-python" data-part="starter">
RISKY = {"cancel_order"}                              # the tools that change something

def guarded(run_tool, approve):
    """Wraps run_tool. A risky call runs only if approve(call) returns True."""
    def run(call, functions):
        if ____:                                      # a risky tool, and the person said no
            return f"The user declined to run {call['name']}. Do not try again.", ____     # is this a failure, for the model?
        return run_tool(call, functions)
    return run

cancelled = []
def cancel_order(order_id):
    cancelled.append(order_id)
    return f"Order {order_id} is cancelled."

functions = {"get_order": get_order, "cancel_order": cancel_order}
asked = []
def say_no(call):                                     # in a terminal this would be input("Run it? [y/n] ")
    asked.append(call["name"])
    return False

run = guarded(run_tool, approve=say_no)
print(run({"id": "c1", "name": "get_order", "input": {"order_id": "42"}}, functions))
print(run({"id": "c2", "name": "cancel_order", "input": {"order_id": "42"}}, functions))
print("asked about:", asked, "| cancelled:", cancelled)
</script>
<script type="text/x-python" data-part="solution">
RISKY = {"cancel_order"}                              # the tools that change something

def guarded(run_tool, approve):
    """Wraps run_tool. A risky call runs only if approve(call) returns True."""
    def run(call, functions):
        if call["name"] in RISKY and not approve(call):      # a risky tool, and the person said no
            return f"The user declined to run {call['name']}. Do not try again.", True     # a failure, for the model
        return run_tool(call, functions)
    return run

cancelled = []
def cancel_order(order_id):
    cancelled.append(order_id)
    return f"Order {order_id} is cancelled."

functions = {"get_order": get_order, "cancel_order": cancel_order}
asked = []
def say_no(call):                                     # in a terminal this would be input("Run it? [y/n] ")
    asked.append(call["name"])
    return False

run = guarded(run_tool, approve=say_no)
print(run({"id": "c1", "name": "get_order", "input": {"order_id": "42"}}, functions))
print(run({"id": "c2", "name": "cancel_order", "input": {"order_id": "42"}}, functions))
print("asked about:", asked, "| cancelled:", cancelled)
</script>
<script type="text/x-python" data-part="check">
_asked, _done = [], []
def _cancel(order_id):
    _done.append(order_id)
    return "cancelled"
_f = {"get_order": get_order, "cancel_order": _cancel}
def _answer(value):
    def approve(call):
        _asked.append(call["name"])
        return value
    return approve
_read = {"id": "c1", "name": "get_order", "input": {"order_id": "42"}}
_write = {"id": "c2", "name": "cancel_order", "input": {"order_id": "42"}}
try:
    _no, _yes = guarded(run_tool, _answer(False)), guarded(run_tool, _answer(True))
    _r1 = _no(_read, _f)
    _r2 = _no(_write, _f)
except Exception as _e:
    raise AssertionError(f"Your gate raised {type(_e).__name__}: {_e}. The condition is: call['name'] in RISKY and not approve(call). The second gap is True or False.") from None
assert _r1 == ({"total": 480, "items": 1, "status": "packed"}, False), f"A tool that only reads should run as before. For get_order your gate returned {_r1!r}. Decline only when the tool is in RISKY and the person said no: call['name'] in RISKY and not approve(call)."
assert "get_order" not in _asked, "Your gate asked the person about get_order, which only reads. Ask only for the tools in RISKY: test call['name'] in RISKY first. Nobody keeps reading a question that is asked every time."
assert _done == [], "The person said no and cancel_order ran anyway. Return before run_tool when the tool is risky and approve(call) is False."
assert _asked == ["cancel_order"], f"The person should be asked once, about cancel_order. They were asked about {_asked}."
assert isinstance(_r2, tuple) and len(_r2) == 2 and "declined" in str(_r2[0]), f"A declined call should still return a result for the model: the sentence that says the user declined, and a flag. Yours returned {_r2!r}."
assert _r2[1] is True, "Mark the declined call as a failure, True. Every tool request needs a result, and this one tells the model that nothing was done."
_r3 = _yes(_write, _f)
assert _done == ["42"] and _r3 == ("cancelled", False), f"When the person says yes, the tool should run and its result go back as usual. Yours returned {_r3!r} and cancelled {_done}."
</script>
<div data-hint>Two conditions joined with <code>and</code>: the tool's name, <code>call["name"]</code>, is in <code>RISKY</code>, and <code>approve(call)</code> is not true.</div>
<div data-hint>The declined call goes back to the model as an error result: the second gap is <code>True</code>.</div>
</py-cell>

Three things in those few lines carry over to real products. The model still gets a result for its request, because every request needs one. The question is asked only for the tools on a list, because a prompt that appears on every call stops being read. And the list is in code: the model cannot talk its way past it. To use the gate in your assistant, replace the name `run_tool` with `guarded(run_tool, approve)` before the chat starts.

### More extensions

Not checked. Each is an hour or less, and the README in the project folder lists the first three.

1. **A `/cost` command** in the terminal program that prints the bill per turn. Keep a list of the `turn` dictionaries.
2. **A warning before the limit**, at 80% of it, so that the chat does not end without notice.
3. **Your own tool**: a function, a description and one entry in `FUNCTIONS`. Start with one that only reads.
4. **Summarise instead of dropping**: before turns are dropped, ask the model for five lines about them and send those in their place. What does that do to the bill?
5. **Stop on a repeated request**: if the model asks for the same tool with the same arguments twice in a row, end the turn with its own reason.
6. **A budget in the status line**: print `count` of what was sent beside the provider's `input_tokens`, and watch how far apart they are with a real key.

### From `hello` to the reply

The whole module, as one trace. You type `hello` into your assistant and press Enter.

1. **Your program appends** `{"role": "user", "content": "hello"}` to its list. The model has no copy of the conversation. That is why `send` passes the list on every call, and why `save` can stop a chat and `load` can continue it on another day: all of the conversation is in your file. ([Messages: the desk is cleared](#/l/0-start/messages~the-desk-is-cleared))
2. **The budget chooses** the newest whole turns that fit. The ledger is asked whether the chat may still spend.
3. **One HTTP request leaves**: the system prompt, the tool descriptions, the chosen messages and an output limit. Nothing in it says "continue the earlier chat".
4. **The provider turns the request into one sequence of tokens**, with markers between the messages, ending where the assistant's reply should begin.
5. **The model runs once and gives a probability to every token it knows.** Code around the model picks one token, adds it to the sequence, and runs the model again. The reply to `hello` and a request for `get_order` are produced the same way, as tokens: the API reads a tool request out of that text and hands it to you as a name and arguments. ([What an LLM is](#/l/0-start/what-an-llm-is~the-idea))

So there are three loops, one inside the other. The one in step 5 runs once per token, at the provider. Your `for step` loop runs once per call to the model. The `while` loop of the terminal program runs once per message you type. ([Run a tiny model: the loop is your code](#/l/0-start/run-a-tiny-model~the-loop-is-your-code))

One part of this module is missing from the program on purpose: [[temperature]] and the other sampling settings, which the pick in step 5 uses. In Anthropic's current API version (2026-10-21), a request that sets any of them is refused, so the assistant sends none. [Sampling](#/l/0-start/sampling~in-real-models) says where that setting went, and [the temperature section](#/l/0-start/sampling~temperature-stretch-or-shrink-the-gaps) what it does. Source: [Anthropic: API migration 2026-10-21](https://platform.claude.com/docs/en/api/migration-2026-10-21).

6. **Writing stops** when the model produces its end marker, or asks for a tool, or reaches the output limit, or declines. The reply says which, in the stop reason.
7. **The reply comes back** with the text, the stop reason and `usage`. Your program appends the message, and the ledger prices the call.
8. **If the model asked for a tool**, your code runs the function and appends the result, and steps 2 to 7 happen again. For `hello` it does not.
9. **Your program prints** the text, a label if the turn did not finish, and the bill. Then it writes the file.

Where this module's knowledge ends: what happens inside the single run of step 5. How a pile of numbers turns a sequence of tokens into probabilities is modules 1 to 3. How those numbers were found is module 5. Why step 4's exact text is not published for Claude or GPT, and what each product adds around your message, is module 13.

### In production

- **Dropping or summarising** is a product decision. Dropping is free, exact and silent. Summarising costs a call and loses details nobody chose. Tell the user which one happened.
- **A spending limit per chat is the smallest unit.** Real systems also limit per user, per day and per feature, and the provider's console holds the last line of defence: a hard monthly cap.
- **The check-before-call rule overshoots by one call.** To tighten it, estimate the next call first: the input you are about to send, plus the output limit, at their prices. That turns "stop after" into "refuse before".
- **The file is the product's memory.** It holds everything users typed. Treat it as personal data: where it is stored, who can read it, when it is deleted.
- **Write the file safely.** The terminal program saves after every turn. A crash during the write can leave half a file: write to a temporary file and rename it.
- **Version the system prompt with the chat.** The same messages under a different system prompt are a different input. The saved file keeps the prompt for that reason.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Error about `tool_use` and `tool_result` after a long chat | The trimmer cut between a request and its result | Print the roles of what is sent. The first must be `user` |
| The assistant forgets early facts | They are in the record and not in the request | Compare `self.messages` with what `fit` returns |
| A half answer is shown as an answer | The stop reason is not read | Print `turn["why"]` beside every reply |
| The bill is lower than the provider's | Only the last call of each turn is priced | Count calls to `ledger.add`. One user message can be several calls |
| The spending limit is passed by a wide margin | It is checked once per turn, not before each call | Run Experiment 1 with a small limit |
| A reloaded chat can spend the limit again | The bill was not saved with the messages | Open the file: it needs the total as well as the list |
| After a stop, the next request is refused | The program stopped between a request and its result, or kept a cut-off tool request without giving it a result | Stop only before a call, and answer a cut-off request with an error result. Check the role of the last message |
| The first reply after a reload behaves differently | The file was loaded into a program with a different system prompt. With a Claude model, `llm.py` then also sends the saved replies without their thinking | Compare the saved `system` with the one in use |
| `KeyError: No price for the model` | A model that is not in `PRICES` | Add its row, with the date you read it. Do not guess |
| Costs look too small with a real key | The estimate is being shown, not `usage` | Price `reply["usage"]`, never `count` |

### Interview questions

**Design a command-line chat assistant that can use tools. What are the parts?**
A list of messages that the program owns. A loop that sends it with the tool descriptions, runs requested tools and appends results. A budget that decides what part of the list is sent. A meter that prices each reply's `usage` and enforces a limit. Storage for the list and the bill. Limits on steps and spending, each with a message for the user.

**How do you trim a conversation that contains tool calls?**
In whole turns, cutting only at a user message. A tool request and its result must stay together, and the list must not begin with an answer to a missing question. Keep the system prompt outside the list. Keep the full record, and trim only the copy that is sent.

**Where do you check a spending limit, and what can still go wrong?**
Before every call to the model, not once per user message, because one message can cause many calls. A check before the call overshoots by at most one call, since the cost is known only afterwards. Estimating the next call's worst case first closes that gap.

**A user says the assistant stopped in the middle of an answer. What do you look at?**
The stop reason of the last reply, and the program's own reason for ending the turn. `max_tokens` is the output limit. A step or spending limit is the program's decision. A network error is neither. Each has a different fix, and the user should have been told which.

**How do you test this program without paying for model calls?**
Replace the function that calls the model with a scripted one that returns prepared replies. Assert on the list, the number of calls, the stop reason and the bill. That tests the program. Whether the model behaves well is tested separately, with real calls and a scoring method.

**Why keep the full conversation when only part of it is sent?**
To resume, to audit and to debug: the first question about any bad answer is what was in the request. Also to change the trimming policy later, or to summarise what was dropped. Storage is cheap, and input tokens are not.

**The provider's dashboard shows three times the cost your app logged. Why?**
The app logged one `usage` per user message, and each message caused several calls: tool steps, retries. Or it priced an estimate, not `usage`. Or thinking tokens, which are billed as output. Log every call.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="at a user message">

A conversation with tool calls is too long to send. Where may your program cut it, and why not anywhere else?

<div slot="answer">

Only at a message from the user, dropping whole turns, oldest first. A cut anywhere else either separates a tool request from its result, which the API refuses, or begins the list with an answer to a question that is gone. The system prompt is outside the list and is always sent. The full record is kept: only the request is trimmed.

</div>
</recall-q>
<recall-q id="r2" answer="2">

A spending limit of $0.15 is checked before every call to the model, and each call costs $0.10. How many calls are made, what has been spent, and why can the program not stop exactly at the limit?

<div slot="answer">

2 calls and $0.20. Before the third call the bill is already over the limit. A check before a call cannot know what that call will cost, because the model decides how much it writes, so this kind of limit overshoots by at most one call.

</div>
</recall-q>
<recall-q id="r3">

Name the five reasons a turn of your assistant can end. Which come from the model and which from your program?

<div slot="answer">

From the model, in the reply's stop reason: it finished (`end`), it was cut off at the output limit (`max_tokens`), or it declined (`refusal`). From your program: the step limit and the spending limit. Only the first is a finished answer, and the user should be told which of the others happened.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="openai-unrolling-codex-agent-loop,claude-code-how-it-works,claude-code-costs,claude-code-permissions,codex-developer-commands,codex-approvals-security,openai-codex-repo,anthropic-handle-tool-calls,anthropic-pricing,rbi-reference-rate"></res-list>
