---
id: 0-start/context-window-and-limits
title: Context window and token limits
build: A budget function for one request, a trimmer that keeps the system prompt, and a rate limiter counted in tokens per minute.
minutes: 20
moving: true
checked: 2026-12-25
review_after: 2027-01-24
needs: ["messages-list", "token"]
widget: context-window-and-limits
sources:
  - Anthropic, Context windows | https://platform.claude.com/docs/en/build-with-claude/context-windows | opened 2026-12-25
  - Anthropic, Models overview | https://platform.claude.com/docs/en/models/overview | opened 2026-12-25
  - Anthropic, Stop reasons and fallback | https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons | opened 2026-12-25
  - Anthropic, Rate limits | https://platform.claude.com/docs/en/api/rate-limits | opened 2026-12-25
  - Anthropic, Claude API errors | https://platform.claude.com/docs/en/api/errors | opened 2026-12-25
  - Anthropic, Change tools or instructions (trimming and thinking) | https://platform.claude.com/docs/en/build-with-claude/preserved-thinking/change-tools-or-instructions | opened 2026-12-25
  - Anthropic, Compaction overview | https://platform.claude.com/docs/en/build-with-claude/compaction | opened 2026-12-25
  - Anthropic, Token counting | https://platform.claude.com/docs/en/build-with-claude/token-counting | opened 2026-12-25
  - Anthropic, Handle tool calls | https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls | opened 2026-12-25
  - Claude Code, Create custom subagents | https://code.claude.com/docs/en/sub-agents | opened 2026-12-25
  - Vaswani et al., Attention Is All You Need | https://arxiv.org/abs/1706.03762 | 2017-06-12
  - OpenAI, Models | https://developers.openai.com/api/docs/models | opened 2026-12-25
  - OpenAI, GPT-6.3 Astra | https://developers.openai.com/api/docs/models/gpt-6.3-astra | opened 2026-12-25
  - OpenAI, GPT-6.2 Sol | https://developers.openai.com/api/docs/models/gpt-6.2-sol | opened 2026-12-25
  - OpenAI, GPT-6 Luna | https://developers.openai.com/api/docs/models/gpt-6-luna | opened 2026-12-25
  - OpenAI, Reasoning models | https://developers.openai.com/api/docs/guides/reasoning | opened 2026-12-25
  - OpenAI, Conversation state | https://developers.openai.com/api/docs/guides/conversation-state | opened 2026-12-25
  - OpenAI, Create a model response (API reference) | https://developers.openai.com/api/reference/resources/responses/methods/create | opened 2026-12-25
  - OpenAI, Compaction | https://developers.openai.com/api/docs/guides/compaction | opened 2026-12-25
  - OpenAI, Rate limits | https://developers.openai.com/api/docs/guides/rate-limits | opened 2026-12-25
  - OpenAI, Error codes | https://developers.openai.com/api/docs/guides/error-codes | opened 2026-12-25
  - OpenAI, Prompt caching | https://developers.openai.com/api/docs/guides/prompt-caching | opened 2026-12-25
  - Google, Gemini 4 Carbon | https://aistudio.google.com/docs/models/gemini-4-carbon | opened 2026-12-25
  - Google, Long context | https://aistudio.google.com/docs/long-context | opened 2026-12-25
  - Google, Thinking | https://aistudio.google.com/docs/thinking | opened 2026-12-25
  - Google, Rate limits | https://aistudio.google.com/docs/rate-limits | opened 2026-12-25
  - Google, Interactions API reference | https://aistudio.google.com/api-reference/interactions-api | opened 2026-12-25
  - Google, API errors | https://aistudio.google.com/docs/api-errors | opened 2026-12-25
  - Liu et al., Lost in the Middle: How Language Models Use Long Contexts | https://arxiv.org/abs/2307.03172 | 2023-07-06
  - Modarressi et al., NoLiMa: Long-Context Evaluation Beyond Literal Matching | https://arxiv.org/abs/2502.05167 | 2025-02-07
  - Hong, Troynikov, Huber, Context Rot: How Increasing Input Tokens Impacts LLM Performance (Chroma technical report) | https://www.trychroma.com/research/context-rot | 2025-07-14
  - Zeng, Huang, He, LOCA-bench: Benchmarking Language Agents Under Controllable and Extreme Context Growth (preprint) | https://arxiv.org/abs/2602.07962 | 2026-02-08
  - Cursor, Dynamic context discovery | https://cursor.com/blog/dynamic-context-discovery | 2026-01-06
  - Grab, LLM-powered data classification for data entities at scale | https://engineering.grab.com/llm-powered-data-classification | 2024-07-15
---

A model can read only a fixed number of [[tokens|token]] at once. That number is its [[context window|context-window]]. Your instructions, the whole conversation, your question and the model's answer all have to fit inside it together. When it is full, something must go. In this lesson you fill a window until it overflows, write the budget for one request, and build a trimmer and a rate limiter.

## Predict

<predict-q id="p-room" kind="number" answer="300" accept="300|three hundred">

A model has a context window of 1,000 tokens. Your request (instructions plus the conversation so far) is 700 tokens. You allow an answer of up to 500 tokens.

What is the longest answer the model can write, in tokens?

<div slot="reveal">

**300.** The window holds what you send and what the model writes, together: 1,000 − 700 = 300.

Your limit of 500 never comes into play. At 300 tokens the window is full and the answer stops, possibly mid-sentence. The model did not decide to stop there: it ran out of room.

</div>
</predict-q>

## Play

This bar is a context window, small on purpose so that you can fill it by hand. Each block is one part of a request, and its width is its size in tokens. Three labels may be new. The **system prompt** is the developer's standing instructions. **Tools** are descriptions of functions the model may ask your program to run. **Thinking** is text the model writes for itself before it answers.

Sizes start as an estimate: characters ÷ 4. **Load the real tokenizer** gives real counts from `o200k_base`, OpenAI's published rules for cutting text into tokens for GPT-4o. Claude and Gemini count a little differently.

<window-fill id="win"></window-fill>

Three things to try, in this order:

1. Type a long question of your own. Watch **Room left for the answer** fall as you type.
2. Press **Add a turn** until the line under the bar says **Over**. The part past the window's edge turns red.
3. Choose what goes: **Refuse**, **Drop the oldest**, **Summarise** or **Shrink the answer**. Read what each one costs you.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 320 190" role="img" aria-label="One bar split into parts: system prompt, tools, history, question, then thinking and answer. A brace over the whole bar says: one window, shared.">
  <text x="10" y="24" font-size="17" class="soft">what you send</text>
  <text x="212" y="24" font-size="17" class="soft">what it writes</text>
  <path class="ink" d="M10 36 h300 v44 h-300 Z M52 36 v44 M92 36 v44 M168 36 v44 M206 36 v44 M252 36 v44"/>
  <text x="16" y="64" font-size="15">sys</text>
  <text x="56" y="64" font-size="15">tools</text>
  <text x="104" y="64" font-size="15">history</text>
  <text x="176" y="64" font-size="15">q</text>
  <text x="212" y="64" font-size="15">think</text>
  <text x="258" y="64" font-size="15">answer</text>
  <path class="ink hl" d="M10 96 Q160 120 310 96"/>
  <text x="62" y="140" font-size="20">one window, shared</text>
  <text x="34" y="170" font-size="16" class="soft">more input = less room to answer</text>
</svg>
</figure>

Now watch it one turn at a time. The player replays the conversation from the box above until it no longer fits (in a smaller window, if yours still fits), then shows what each choice leaves the model to read. It stops to ask you a question, usually twice.

<flow-player flow="overflow" input-from="#win" title="A conversation fills the window"></flow-player>

## The idea

### One window, and everything is in it

<catch-up id="token">

In this lesson: every limit is counted in tokens, not in words or characters.

</catch-up>

Six things share the window. Four are [[input|input-tokens]], sent again on every turn: the [[system prompt|system-prompt]], the tool descriptions, the [[history|conversation-history]] (earlier messages and replies) and the new question. Two are [[output|output-tokens]], written by the model: its thinking and its answer. Many APIs do not show you the thinking. It takes room all the same.

<catch-up id="messages-list">

In this lesson: because the whole list is sent again on every turn, the input grows with every turn. The window does not.

</catch-up>

<predict-q id="p-turn" kind="number" answer="7" accept="7|seven|turn 7">

A window of 1,000 tokens, with 250 kept free for each answer: the input may be at most 750. The system prompt is 150. Each turn, the user writes 40 tokens and the model replies with 60.

Turn 1 sends 150 + 40 = 190. On which turn is the input too big for the first time?

<div slot="reveal">

**Turn 7.** Every turn adds a reply and a new message: 100 tokens. Turn 6 sends 190 + 5 × 100 = 690, which fits. Turn 7 sends 790.

The user typed the same 40 tokens as always. A chat that works six times and fails on the seventh has outgrown its window.

</div>
</predict-q>

This is a fixed-size buffer. The comparison stops when it is full: a buffer rejects the write, but here someone has to choose what to throw away, and the model never learns that anything is missing.

### Three limits, three symptoms

People say "I hit the token limit" for three different things.

<figure class="hand-note">
<svg viewBox="0 0 460 214" role="img" aria-label="Three limits. Context window: per request, input plus output, shows as an error before anything is written or an answer cut short. Output limit: per reply, shows as an answer cut short with stop reason max_tokens. Rate limit: per minute across all your requests, shows as error 429, wait.">
  <text x="10" y="26" font-size="19">context window</text>
  <text x="176" y="26" font-size="16" class="soft">one request: in + out</text>
  <text x="30" y="52" font-size="17">→ error before a word is written</text>
  <path class="ink" d="M10 66 H450"/>
  <text x="10" y="96" font-size="19">output limit</text>
  <text x="176" y="96" font-size="16" class="soft">one reply: thinking + answer</text>
  <text x="30" y="122" font-size="17">→ answer cut off, stop reason says so</text>
  <path class="ink hl" d="M222 128 Q300 136 372 127"/>
  <path class="ink" d="M10 136 H450"/>
  <text x="10" y="166" font-size="19">rate limit</text>
  <text x="176" y="166" font-size="16" class="soft">one minute: all your requests</text>
  <text x="30" y="192" font-size="17">→ error 429: wait, then retry</text>
</svg>
</figure>

- **Context window.** One request, input and output together. If the input alone is too big, the API refuses and the model writes nothing.
- **Output limit.** A cap on one reply, thinking included. You set it (`max_tokens` or `max_output_tokens`), and each model has a ceiling of its own. When it is reached the call still succeeds: you get half an answer, and a field called the [[stop reason|stop-reason]] says why.
- **[[Rate limit|rate-limit]].** About time, not size: requests and tokens per minute, for your whole account. Over it, the API answers with HTTP status 429 and you wait.

<predict-q id="p-which" kind="choice">

You ask a model to rewrite a long file. The call succeeds. The reply is the first half of the file and stops in the middle of a line. Its stop reason is `max_tokens`. Which limit was it?

- The context window: the file was too big to read
- <span data-correct>The output limit: the reply reached its cap</span>
- The rate limit: you sent too much this minute

<div slot="reveal">

**The output limit.** The model read the whole file, or it could not have rewritten half of it. It was stopped while writing, and the stop reason names the cap.

An input that is too big gives an error and no text. So does a rate limit.

</div>
</predict-q>

### When it is full, something must go

You tried the choices in Play.

- **Refuse.** An error: nothing is lost and nothing is answered. Anthropic's and OpenAI's APIs do this by default.
- **Drop the oldest.** Cheap and silent. It is why a long chat "forgets" your name.
- **Summarise.** A model writes a short summary of the old messages. The gist stays and details go. This is called [[compaction]].

Play's fourth button, **Shrink the answer**, drops nothing: it trades the overflow for a shorter reply.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 200" role="img" aria-label="A common mistake, crossed out: it fits, so the model will use it. The right version: fits is not the same as used well, so test it.">
  <text x="12" y="36" font-size="20">it fits, so the model</text>
  <text x="12" y="62" font-size="20">will use all of it</text>
  <path class="ink no" d="M6 30 L226 22 M6 58 L196 50"/>
  <text x="236" y="50" font-size="16" class="soft">no</text>
  <path class="ink" d="M40 78 L40 106 M33 98 L40 108 L47 98"/>
  <text x="12" y="138" font-size="20">fits ≠ used well</text>
  <path class="ink hl" d="M10 148 Q80 156 168 146"/>
  <text x="12" y="180" font-size="17" class="soft">long inputs get read less reliably</text>
</svg>
</figure>

A bigger window only postpones the choice: every token in it is paid for on every turn, and a long input is read less reliably than a short one. In real models has the evidence.

## Code along

Three steps. Fill each `____` gap and press **Run**. A check tells you what it saw, and **Hint** gives one hint at a time. Token counts are the estimate from Play: characters ÷ 4.

### Step 1: the budget for one request

Work out, before sending, how much the model will be able to write.

<py-cell id="s1-budget" title="Step 1 · budget">
<script type="text/x-python" data-part="starter">
import math

def count(text):
    return math.ceil(len(text) / 4)      # an estimate: about 4 characters of English per token

def budget(window, max_output, input_tokens, reasoning=0):
    """What one request can still write. Every number is a count of tokens."""
    if input_tokens >= window:
        raise ValueError(f"The input is {input_tokens} tokens and the window is {window}. Nothing can be written.")
    free = ____                          # space left in the window once the input is in it
    output = ____                        # the model may write up to max_output, but never more than the free space
    answer = max(0, output - reasoning)  # hidden thinking is output too, and it is written first
    return {"free": free, "output": output, "answer": answer}

print(budget(window=1000, max_output=500, input_tokens=700))                  # the Predict question
print(budget(window=1000, max_output=500, input_tokens=200))
print(budget(window=1000, max_output=500, input_tokens=200, reasoning=450))
</script>
<script type="text/x-python" data-part="solution">
import math

def count(text):
    return math.ceil(len(text) / 4)      # an estimate: about 4 characters of English per token

def budget(window, max_output, input_tokens, reasoning=0):
    """What one request can still write. Every number is a count of tokens."""
    if input_tokens >= window:
        raise ValueError(f"The input is {input_tokens} tokens and the window is {window}. Nothing can be written.")
    free = window - input_tokens         # space left in the window once the input is in it
    output = min(free, max_output)       # the model may write up to max_output, but never more than the free space
    answer = max(0, output - reasoning)  # hidden thinking is output too, and it is written first
    return {"free": free, "output": output, "answer": answer}

print(budget(window=1000, max_output=500, input_tokens=700))                  # the Predict question
print(budget(window=1000, max_output=500, input_tokens=200))
print(budget(window=1000, max_output=500, input_tokens=200, reasoning=450))
</script>
<script type="text/x-python" data-part="check">
_a = budget(1000, 500, 700)
assert _a["free"] != -300, "With a window of 1,000 and an input of 700 you returned free = -300. The subtraction is the wrong way round: window - input_tokens."
assert _a["free"] != -200, "With a window of 1,000 and an input of 700 you returned free = -200. You subtracted max_output as well. `free` is only the window minus the input: window - input_tokens. The cap comes in on the next line."
assert _a["free"] != 500, "With a window of 1,000 and an input of 700 you returned free = 500. That is window - max_output. The space left is the window minus what is already in it: window - input_tokens."
assert _a["free"] == 300, f"With a window of 1,000 and an input of 700, 300 tokens are free. You returned free = {_a['free']}. Use window - input_tokens."
assert _a["output"] != 500, "Only 300 tokens are free, but you say the model can write 500. max_output is a cap, not a promise. Take the smaller of the two: min(free, max_output)."
assert _a["output"] == 300, f"With 300 tokens free and a cap of 500, the model can write 300. You returned output = {_a['output']}. Use min(free, max_output)."
_b = budget(1000, 500, 200)
assert _b["output"] != 800, "With 800 tokens free and max_output = 500 you returned 800. The cap still applies when there is room to spare: min(free, max_output)."
assert _b["output"] == 500, f"With 800 tokens free and a cap of 500, the model can write 500. You returned {_b['output']}."
_c = budget(1000, 500, 200, reasoning=450)
assert _c["free"] == 800, f"With a window of 1,000 and an input of 200, 800 tokens are free, however much the model thinks. You returned free = {_c['free']}. Thinking is output: leave `reasoning` out of `free` and `output`. The `answer` line already subtracts it."
assert _c["output"] == 500, f"With 800 tokens free and a cap of 500, the model can write 500, thinking included. You returned output = {_c['output']}. Leave `reasoning` out of this line: the `answer` line already subtracts it."
assert _c["answer"] == 50, "With 500 tokens of output and 450 of thinking, 50 are left for the answer. Leave the `answer` line as it was given."
</script>
<div data-hint><code>free</code> is a subtraction: the size of the window, minus what the request already puts in it. Do not subtract <code>max_output</code> here.</div>
<div data-hint><code>free = window - input_tokens</code>. For <code>output</code> you want the smaller of two numbers. Python's <code>min(a, b)</code> returns it.</div>
<div data-hint><code>output = min(free, max_output)</code></div>
</py-cell>

Read the third line: `'output': 500, 'answer': 50`. The model spent 450 of its 500 tokens thinking. You see a 50-token answer and pay for 500. [[Reasoning tokens|reasoning-tokens]] come out of the same allowance as the answer.

### Step 2: trim, without losing the system prompt

The simplest fix for a history that no longer fits is to send only the newest part. Two rules make that safe. The system prompt always stays, so it comes out of the room first: that is your line. And the list must not begin with a reply whose question was cut: the `while` loop at the end sees to that.

<py-cell id="s2-trim" title="Step 2 · trim" needs="s1-budget">
<script type="text/x-python" data-part="starter">
def trim(system, history, window, reserve):
    """The newest messages that fit, oldest first. The system prompt is never dropped."""
    room = ____                          # tokens for the history: the window, minus the reserve for the answer, minus the system prompt
    kept, used = [], 0
    for m in reversed(history):          # walk back from the newest message
        cost = count(m["content"])
        if used + cost > room:
            break                        # this one does not fit: stop, and drop everything older
        kept.insert(0, m)
        used += cost
    while kept and kept[0]["role"] != "user":    # while the first message kept is not from the user...
        kept.pop(0)                      # ...remove it: it answers a question that is gone
    return kept

system = "You are a travel assistant. Keep answers short."
history = [
    {"role": "user", "content": "My name is Ada and I am flying to Pune on Friday."},
    {"role": "assistant", "content": "Noted, Ada. Pune on Friday."},
    {"role": "user", "content": "What should I pack for warm weather?"},
    {"role": "assistant", "content": "Light cotton clothes, a hat, sunscreen and a refillable water bottle."},
    {"role": "user", "content": "And when is my flight?"},
]
for window in [90, 70, 60]:
    kept = trim(system, history, window, reserve=20)
    print(window, [m["role"] for m in kept], "| name still there:", any("Ada" in m["content"] for m in kept))
</script>
<script type="text/x-python" data-part="solution">
def trim(system, history, window, reserve):
    """The newest messages that fit, oldest first. The system prompt is never dropped."""
    room = window - reserve - count(system)      # tokens for the history
    kept, used = [], 0
    for m in reversed(history):          # walk back from the newest message
        cost = count(m["content"])
        if used + cost > room:
            break                        # this one does not fit: stop, and drop everything older
        kept.insert(0, m)
        used += cost
    while kept and kept[0]["role"] != "user":    # while the first message kept is not from the user...
        kept.pop(0)                      # ...remove it: it answers a question that is gone
    return kept

system = "You are a travel assistant. Keep answers short."
history = [
    {"role": "user", "content": "My name is Ada and I am flying to Pune on Friday."},
    {"role": "assistant", "content": "Noted, Ada. Pune on Friday."},
    {"role": "user", "content": "What should I pack for warm weather?"},
    {"role": "assistant", "content": "Light cotton clothes, a hat, sunscreen and a refillable water bottle."},
    {"role": "user", "content": "And when is my flight?"},
]
for window in [90, 70, 60]:
    kept = trim(system, history, window, reserve=20)
    print(window, [m["role"] for m in kept], "| name still there:", any("Ada" in m["content"] for m in kept))
</script>
<script type="text/x-python" data-part="check">
_sys = "s" * 40                                   # 10 tokens
_h = [
    {"role": "user", "content": "a" * 20},        # 5 tokens
    {"role": "assistant", "content": "b" * 20},   # 5
    {"role": "user", "content": "c" * 40},        # 10
    {"role": "assistant", "content": "d" * 80},   # 20
    {"role": "user", "content": "e" * 40},        # 10
]
_every = ["a", "b", "c", "d", "e"]
def _first(msgs):
    return [m["content"][0] for m in msgs]
_all = _first(trim(_sys, _h, 1000, 100))
assert _all == _every, f"With a huge window nothing should be dropped. You kept {_all}. Check `room`: window - reserve - count(system). If you changed the `while` line, press Reset and fill only the gap."
_a = _first(trim(_sys, _h, 100, 50))              # room = 100 - 50 - 10 = 40: e (10) + d (20) + c (10)
_b = _first(trim("S" * 160, _h, 60, 10))          # a 40-token system prompt: room = 60 - 10 - 40 = 10: only e
if _a == _every and _b == _every:
    raise AssertionError("Window 100, reserve 50, system prompt 10: only 40 tokens are left for the history, but you kept all 50. Your `room` does not subtract the system prompt. It is sent with every request, so it takes room too: window - reserve - count(system).")
if _a == _every:
    raise AssertionError("Window 100, reserve 50, system prompt 10: only 40 tokens are left for the history, but you kept all 50. Your `room` does not subtract the reserve. Without it the window is full before the model writes a word: window - reserve - count(system).")
assert _a != ["e"], "Window 100, reserve 50, system prompt 10 leaves 40 tokens, and you kept only the newest message. Your `room` is too small. Did you subtract len(system), the number of characters? Use count(system), the size in tokens."
assert _a == ["c", "d", "e"], f"Window 100, reserve 50, system prompt 10 leaves 40 tokens: the last three messages (10 + 20 + 10). You kept {_a}. Check `room`: window - reserve - count(system)."
assert _b == ["e"], f"With a 40-token system prompt, a window of 60 and a reserve of 10, only 10 tokens are left: the newest message. You kept {_b}. Check `room`: window - reserve - count(system)."
_c = _first(trim(_sys, _h, 100, 60))              # room = 30: e (10) + d (20) fit, then d must go
assert _c == ["e"], f"Window 100, reserve 60, system prompt 10 leaves 30 tokens: the newest message (10) and the reply before it (20) fit, and then the reply has to go because the list would begin with it. Expected only the last message. You kept {_c}. If you changed the `while` line, press Reset and fill only the gap."
assert trim(_sys, _h, 30, 15) == [], "If even the newest message does not fit, return an empty list."
</script>
<div data-hint><code>room</code> is one subtraction with three terms. Start from <code>window</code>. Take away <code>reserve</code>. Take away the size of the system prompt in tokens.</div>
<div data-hint>The size of the system prompt in tokens is <code>count(system)</code>. If Python says "unsupported operand type(s) for -: 'int' and 'str'", you subtracted the text itself and not its size.</div>
<div data-hint><code>room = window - reserve - count(system)</code></div>
</py-cell>

The output is the whole story of a chat that forgets:

```
90 ['user', 'assistant', 'user', 'assistant', 'user'] | name still there: True
70 ['user', 'assistant', 'user'] | name still there: False
60 ['user'] | name still there: False
```

At 70 the name is gone, and no error was raised. At 60 the walk back stopped at a reply, so the `while` loop removed that too.

### Step 3: a rate limit in tokens per minute

You have probably met a limiter that counts requests: 100 per minute, reset on the minute. A per-minute limit like Anthropic's differs in two ways. It counts tokens, so one large request can use what fifty small ones would. And it does not reset on the minute: it refills a little every second, like a bucket under a dripping tap. That design is a [[token bucket|token-bucket]].

The clock is simulated: you pass the time in as `now`, in seconds.

<py-cell id="s3-bucket" title="Step 3 · a token bucket">
<script type="text/x-python" data-part="starter">
class TokenBucket:
    """A rate limit in tokens per minute. `now` is a time in seconds, passed in by the caller."""
    def __init__(self, per_minute):
        self.capacity = per_minute       # the most the bucket can hold
        self.level = per_minute          # it starts full
        self.rate = per_minute / 60      # how much flows back in each second
        self.last = 0.0                  # the last time we looked

    def allow(self, tokens, now):
        self.level = min(self.capacity, ____)    # refill for the seconds that passed, but never above capacity
        self.last = now
        if tokens > self.level:
            return False                 # a real API answers 429 here
        ____                             # spend: take this request's tokens out of the bucket
        return True

    def wait(self, tokens):
        return max(0, (tokens - self.level) / self.rate)    # seconds until `tokens` would fit

bucket = TokenBucket(per_minute=600)     # 600 tokens a minute is 10 a second
for now in [0, 1, 2, 3, 15, 16]:
    ok = bucket.allow(250, now)
    note = "" if ok else f"   retry after {bucket.wait(250):.0f}s"
    print(f"t={now:>2}s  {'sent   ' if ok else 'refused'}  left: {bucket.level:3.0f}{note}")
</script>
<script type="text/x-python" data-part="solution">
class TokenBucket:
    """A rate limit in tokens per minute. `now` is a time in seconds, passed in by the caller."""
    def __init__(self, per_minute):
        self.capacity = per_minute       # the most the bucket can hold
        self.level = per_minute          # it starts full
        self.rate = per_minute / 60      # how much flows back in each second
        self.last = 0.0                  # the last time we looked

    def allow(self, tokens, now):
        self.level = min(self.capacity, self.level + self.rate * (now - self.last))    # refill, never above capacity
        self.last = now
        if tokens > self.level:
            return False                 # a real API answers 429 here
        self.level -= tokens             # spend: take this request's tokens out of the bucket
        return True

    def wait(self, tokens):
        return max(0, (tokens - self.level) / self.rate)    # seconds until `tokens` would fit

bucket = TokenBucket(per_minute=600)     # 600 tokens a minute is 10 a second
for now in [0, 1, 2, 3, 15, 16]:
    ok = bucket.allow(250, now)
    note = "" if ok else f"   retry after {bucket.wait(250):.0f}s"
    print(f"t={now:>2}s  {'sent   ' if ok else 'refused'}  left: {bucket.level:3.0f}{note}")
</script>
<script type="text/x-python" data-part="check">
_b = TokenBucket(600)
assert _b.allow(600, 0) is True, "A full bucket of 600 should allow a request of 600 tokens at time 0. If yours refused it, the refill threw away what was already in the bucket. Start from self.level: self.level + self.rate * (now - self.last)."
assert _b.level != 599, "After a 600-token request the bucket still holds 599. You took out 1, as a limiter that counts requests would. This one counts tokens: self.level -= tokens."
assert _b.level == 0, f"After spending 600 of 600 the bucket should be empty. Its level is {_b.level}. The spend line is self.level -= tokens."
assert _b.allow(100, 5) is False, "Five seconds after emptying a 600-per-minute bucket it holds only 50 tokens, so a 100-token request must be refused."
assert abs(_b.level - 10) > 1e-6, "After 5 seconds the bucket holds 10 tokens. You added one second's worth however long it had been. Multiply the rate by the time that passed: self.rate * (now - self.last)."
assert abs(_b.level - 5) > 1e-6, "After 5 seconds the bucket holds 5 tokens. You added the seconds, not the tokens. Each second brings self.rate tokens: self.rate * (now - self.last)."
assert abs(_b.level - 50) < 1e-6, f"Five seconds at 10 tokens a second should refill 50 tokens. The level is {_b.level}. The refill is self.level + self.rate * (now - self.last)."
assert _b.allow(100, 10) is True, "Ten seconds after emptying, the bucket holds 100 tokens, so a 100-token request should pass."
assert abs(_b.level) < 1e-6, f"The bucket was looked at at second 5 and again at second 10, so the second look should add 5 seconds' worth: 50 + 50 = 100, and spending 100 leaves 0. Yours holds {_b.level}. Refill for the time since the last look, now - self.last, not since time 0."
_c = TokenBucket(600)
_c.allow(600, 0)
_c.allow(1, 30)
assert abs(_c.level - 299) < 1e-6, f"Thirty seconds after emptying, a 600-per-minute bucket holds 300, and spending 1 leaves 299. Yours holds {_c.level}. If it holds 300 or 301, your refill forgot what was already in the bucket: start from self.level."
_d = TokenBucket(600)
_d.allow(10, 0)
_d.allow(10, 600)
assert _d.level <= 600, "After ten idle minutes the bucket held more than its capacity. Keep the min(self.capacity, ...) around the refill."
</script>
<div data-hint>The refill is what was in the bucket, plus the rate times the seconds since the last look. The seconds are <code>now - self.last</code>.</div>
<div data-hint><code>self.level + self.rate * (now - self.last)</code> goes inside the <code>min(...)</code>.</div>
<div data-hint>Spending is one line: <code>self.level -= tokens</code>. Not <code>1</code>: this limiter counts tokens, not requests.</div>
</py-cell>

Two requests pass and the third is refused: it does not fit in what is left. Each refusal says how long to wait, which is what a real 429 usually puts in its `retry-after` header. At 15 seconds the bucket has refilled enough.

## Break it

Both experiments call a model through `chat(messages)`. With no key that is **the stand-in**: a few hundred lines of rules, not a neural network. It can repeat a sentence, and tell you your name if it is in the request.

<right-now checked="2026-12-25">

**A key is optional.** With your own key the two cells below call Claude Haiku 5.5 or GPT-6 Luna, both at **$0.10 per million input tokens and $0.50 per million output tokens** for requests of this size. Running both cells twice makes 9 calls. In the worst case every call in the second cell writes its full limit of 1,024 output tokens, thinking included: about 7,000 output tokens, or **under half a cent** by our arithmetic.

No one had run this lesson with a real key when it was written.

Sources: [Anthropic: Models overview](https://platform.claude.com/docs/en/models/overview) · [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna)

</right-now>

<api-key provider="anthropic"></api-key>

<break-it id="b1">

**Experiment 1: a cap that is too small.** The cell asks for one sentence of about 27 tokens and allows 16.

<predict-q id="b1-p" kind="choice">

What comes back?

- An error: the answer does not fit
- A shorter sentence: the model writes to fit its limit
- <span data-correct>The first 16 tokens of the sentence, and a stop reason that says why</span>

</predict-q>

<py-cell id="b1-cell" llm>
<script type="text/x-python" data-part="starter">
question = "Say: the context window is shared by the input and the output, so a long prompt leaves less room for the answer"

reply = chat([{"role": "user", "content": question}], max_tokens=16)     # second run: change 16 to 64
print(repr(reply["text"]))
print("stop_reason:", reply["stop_reason"])
print("usage:", reply["usage"])
</script>
</py-cell>

<div slot="why">

**It is cut off, and the call succeeds.** With the stand-in the text ends at `so a l` and the stop reason is `max_tokens`. Change 16 to 64 and run again: the whole sentence, and `end`.

The cap is applied from outside: the serving code counts tokens as they are written and stops at your number. The model did not plan a shorter answer. (A real model with a cap this small may return no text at all: thinking can use the whole allowance.)

So **read the stop reason before you use the text**. In this course's `chat()` it is `end` (finished), `max_tokens` (cut off), `tool_use` (it wants a tool run) or `refusal`. A program that ignores it saves half a file and reports success.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the window forgets, quietly.** This chat uses your `trim` from step 2 with a window of 100 tokens. The user gives their name, talks about a trip for three turns, then asks for the name.

<predict-q id="b2-p" kind="choice">

What happens at the last question?

- The model answers Ada: it was told in the first message
- An error says the conversation is too long
- <span data-correct>The model says it does not know, and no error is raised</span>

</predict-q>

<py-cell id="b2-cell" llm needs="s2-trim">
<script type="text/x-python" data-part="starter">
POLICY = "drop"                # second run: change "drop" to "error"
WINDOW, RESERVE = 100, 30      # a tiny window, so that it overflows within five turns
system = "You are a helpful assistant."
history = []

def send(text):
    history.append({"role": "user", "content": text})
    fitted = trim(system, history, WINDOW, RESERVE)
    dropped = len(history) - len(fitted)
    if dropped and POLICY == "error":
        raise ValueError(f"context window exceeded: {dropped} messages do not fit in {WINDOW} tokens")
    reply = chat(fitted, system=system)
    history.append({"role": "assistant", "content": reply["text"]})
    print(f"sent {len(fitted)} of {len(history) - 1} messages | {text!r} -> {reply['text']!r}")

send("My name is Ada.")
send("Say: the hotel is booked for three nights from Friday")
send("Say: the train to the airport leaves every twenty minutes")
send("Say: pack light cotton clothes and a hat")
send("What is my name?")
</script>
</py-cell>

<div slot="why">

**It does not know, and nothing warned you.** Read the start of each line: 3 of 5 messages, then 3 of 7, then 5 of 9. The message with the name stopped being sent at turn 3.

Change `"drop"` to `"error"` and run again. The chat stops at the third turn with `context window exceeded`: the same overflow, made loud.

An error is honest and ends the conversation. Dropping keeps the chat alive and loses what was said first. When a user says "it forgot", look at the request that produced the bad answer. If the fact is not in it, the model never saw it.

</div>
</break-it>

## In real models

Three things here are unlikely to change, whatever the numbers become.

- **Every model has a window, and input and output share it.** In 2023 a common window was 4,000 to 8,000 tokens. Today it is about a million. The arithmetic of step 1 has not changed.
- **A limit shows itself in one of three ways:** an error before anything is written, a reply that ends early with a stop reason, or a 429. Code that calls a model should handle all three, each differently.
- **Fitting is not the same as being used well.** Anthropic and Google both say so in their own documentation.

<right-now checked="2026-12-25">

**Window and output ceiling**

| Model | Context window | Most it can write in one reply |
|---|---|---|
| Claude Fable 5.2, Opus 5.6, Sonnet 5.6, Haiku 5.5 | 1M tokens | 128K tokens |
| GPT-6.3 Astra, GPT-6.2 Sol, GPT-6 Luna | 1,050,000, of which at most 922,000 input | 128,000 |
| Gemini 4 Carbon | 1,048,576, shared by input, thinking and output | 65,536 by default (32,768 without streaming); up to 1,048,576 with "long decode", which runs in the background |

All from each vendor's model pages. <claim-tag kind="documented"></claim-tag> OpenAI's numbers show the budget of step 1 written into the product: 922,000 + 128,000 = 1,050,000. Anthropic's pages give "1M" and "128K" and no exact figure. A million tokens is, by Anthropic's estimate, "roughly 555k words".

**How thinking counts**

- Anthropic: "Thinking tokens are a subset of your `max_tokens` parameter, are billed as output tokens, and count toward rate limits." How much a model thinks is not fixed: "Claude determines its thinking allocation dynamically, so thinking token usage varies from request to request." On current models, thinking from earlier turns is kept in the conversation and counts as input from then on. <claim-tag kind="documented"></claim-tag>
- OpenAI: "While reasoning tokens are not visible via the API, they still occupy space in the model's context window and are billed as output tokens." `max_output_tokens` is "an upper bound for the number of tokens that can be generated for a response, including visible output tokens and reasoning tokens". Models "may generate anywhere from a few hundred to tens of thousands of reasoning tokens", so OpenAI "recommends reserving at least 25,000 tokens for reasoning and outputs when you start experimenting with these models". <claim-tag kind="documented"></claim-tag>
- Google: `max_output_tokens` "sets the maximum number of tokens a response can generate, including thought tokens". It "acts as a hard cutoff enforced by the infrastructure without changing how the model allocates its thinking budget". For Gemini 4, "Input, thinking, and output tokens share a single 1M-token context window." <claim-tag kind="documented"></claim-tag>

**What happens on overflow**

- Anthropic. Input alone too big: "the API returns a 400 `invalid_request_error` (“prompt is too long”) on every model." Input fits but input plus `max_tokens` does not: on Claude 4.5 models and newer "the API accepts the request. If generation then reaches the context window limit, it stops with `stop_reason: "model_context_window_exceeded"`." Earlier models return a validation error instead. Old messages are not dropped for you unless you turn on a feature such as compaction, which is in beta. <claim-tag kind="documented"></claim-tag>
- OpenAI. The `truncation` setting defaults to `disabled`: "If the input size will exceed the context window size for a model, the request will fail with a 400 error." Set to `auto`, "the model will truncate the response to fit the context window by dropping items from the beginning of the conversation." The reference marks the setting as deprecated today. Compaction is offered through `context_management`. <claim-tag kind="documented"></claim-tag>
- Google, on Gemini 4 models. If input plus `max_output_tokens` is more than the window, "the API automatically caps the output limit to the remaining space in the context window". What it returns when the input alone is too big is not stated on the pages we opened. <claim-tag kind="not-public"></claim-tag>
- Chat apps are a different matter. Anthropic's page notes that "Chat interfaces such as claude.ai can also manage the context window on a rolling “first in, first out” basis." <claim-tag kind="documented"></claim-tag> That is the "drop the oldest" of Break it. How any chat app decides what to drop, and when, is not published in detail. <claim-tag kind="not-public"></claim-tag>

**Stop reasons**

| What happened | Anthropic `stop_reason` | OpenAI Responses API | Google Interactions API |
|---|---|---|---|
| Finished | `end_turn` | `status: "completed"` | `status: completed` |
| Hit your output cap | `max_tokens` | `status: "incomplete"`, `incomplete_details.reason: "max_output_tokens"` | `status: incomplete` ("e.g. hitting max_tokens") |
| The window filled while writing | `model_context_window_exceeded` | the same `incomplete` / `max_output_tokens` | not stated |
| Wants something from you, such as a tool run | `tool_use` | not checked | `status: requires_action` |
| Declined, or stopped by a filter | `refusal` | `incomplete_details.reason: "content_filter"` | not checked |

From the three API references. <claim-tag kind="documented"></claim-tag> Anthropic lists more values (`stop_sequence`, `pause_turn` and two newer ones). Its page says of a cut-off reply: "Raise `max_tokens` or continue the response." OpenAI warns that a cap can be reached "before any visible output tokens are produced, meaning you could incur costs for input and reasoning tokens without receiving a visible response".

**Rate limits**

| | Anthropic | OpenAI | Google (Gemini API) |
|---|---|---|---|
| Measured in | requests per minute, input tokens per minute, output tokens per minute | requests and tokens per minute and per day | requests per minute, input tokens per minute, requests per day |
| Counted per | organisation, for each model class | organisation and project, by model | project |
| Cached input | reads from the cache do not count toward the input limit | counts toward tokens per minute | counts, "at a 1:1 ratio" |
| A high output cap | "has no rate limit downside" | "An output limit that’s too high can cause rate limit errors." | not stated |
| Over the limit | 429 `rate_limit_error`, usually with a `retry-after` header in seconds | 429, with codes such as `rate_limit_exceeded` | 429 `rate_limit_exceeded`, or `quota_exceeded` for the daily quota (Interactions API) |

From the three rate-limit pages, OpenAI's prompt caching guide and Google's list of API errors. <claim-tag kind="documented"></claim-tag> Anthropic says how it counts: "The API uses the token bucket algorithm to do rate limiting. This means that your capacity is continuously replenished up to your maximum limit, rather than being reset at fixed intervals." As one example of size, its Start tier allows Claude Opus 5.6 4,000 requests, 2,000,000 input tokens and 400,000 output tokens per minute. OpenAI's Build tier allows GPT-6.2 Sol 5,000 requests and 1,000,000 tokens per minute. Your own account's numbers are in each provider's console.

Two warnings from the same pages. A 429 does not always mean "slow down for a few seconds": at Anthropic a monthly spend cap also answers 429, with "no `retry-after` header", and retrying "fails until access resumes". And both Anthropic and OpenAI can refuse a sudden jump in traffic even under the limit.

Sources: [Anthropic: Context windows](https://platform.claude.com/docs/en/build-with-claude/context-windows) · [Anthropic: Models overview](https://platform.claude.com/docs/en/models/overview) · [Anthropic: Stop reasons](https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons) · [Anthropic: Rate limits](https://platform.claude.com/docs/en/api/rate-limits) · [OpenAI: GPT-6.3 Astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra) · [OpenAI: GPT-6.2 Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol) · [OpenAI: GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna) · [OpenAI: Reasoning models](https://developers.openai.com/api/docs/guides/reasoning) · [OpenAI: Create a model response](https://developers.openai.com/api/reference/resources/responses/methods/create) · [OpenAI: Rate limits](https://developers.openai.com/api/docs/guides/rate-limits) · [OpenAI: Prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching) · [Google: Gemini 4 Carbon](https://aistudio.google.com/docs/models/gemini-4-carbon) · [Google: Long context](https://aistudio.google.com/docs/long-context) · [Google: Thinking](https://aistudio.google.com/docs/thinking) · [Google: Rate limits](https://aistudio.google.com/docs/rate-limits) · [Google: Interactions API reference](https://aistudio.google.com/api-reference/interactions-api) · [Google: API errors](https://aistudio.google.com/docs/api-errors)

</right-now>

### Fits is not the same as used well

A window of a million tokens says what a model will accept. It does not say how well the model uses what is in it. The evidence, oldest first:

- **Lost in the Middle** (Liu and six co-authors, 2023, published in the journal TACL). They tested GPT-3.5-Turbo, Claude-1.3 and two open models on two tasks: answering a question from a pile of documents, and looking up a value by its key. In each they moved the one relevant item through a long input and measured accuracy at each position. From the abstract: "performance is often highest when relevant information occurs at the beginning or end of the input context, and significantly degrades when models must access relevant information in the middle of long contexts, even for explicitly long-context models." With 20 or 30 documents and the right one in the middle, GPT-3.5-Turbo scored below its own score with no documents at all (56.1%).
- **NoLiMa** (Modarressi and six co-authors, 2025, presented at the conference ICML). The fact to find shares almost no words with the question, so the model cannot simply match text. Of 13 models that claimed windows of at least 128K tokens: "At 32K, for instance, 11 models drop below 50% of their strong short-length baselines." GPT-4o fell from 99.3% to 69.7%.
- **Context Rot** (Hong, Troynikov and Huber, July 2025). A technical report from Chroma, a company that works on retrieval for AI applications, so it has an interest in the answer. It was not published in a journal. It tested 18 models. On questions about a long chat history, the models did better when given only the relevant part (about 300 tokens) than when given the full 113,000-token history: "Across all models, we see significantly higher performance on focused prompts compared to full prompts."
- **LOCA-bench** (Zeng, Huang and He, February 2026, a preprint). It tests agents whose context grows as they work, and reports that "advanced context management techniques can substantially improve the overall success rate".

The vendors agree in their own words. Anthropic: "As token count grows, accuracy and recall degrade, a phenomenon known as *context rot*." Google: with several facts to find in a long input, "the model does not perform with the same accuracy", and "if you don't need tokens to be passed to the model, it is best to avoid passing them." The same page says a single fact can be pulled out of a long input with "up to 99% accuracy in many cases". Finding one sentence is the easy case.

**What this evidence does not show.** The first study used models from 2023 with windows of 4,000 to 100,000 tokens. The second and third used models from early and mid 2025. None of the four tested the models in the table above. Most tasks are synthetic: find a planted sentence. So the direction is well supported: longer inputs are used less reliably. Position mattered in the 2023 study and much less in two of the newer tests. NoLiMa found that as the task needs more reasoning, "performance depends more on context length than needle position", and Chroma found "no notable variation" across 11 positions on its own find-the-sentence task. The size of the effect on today's models, on your task, is something you have to measure. <claim-tag kind="inferred"></claim-tag>

### Two teams and their limits

Read the first problem and write what you would do before you open it.

<wild-card id="cursor-context-files" ask></wild-card>

<wild-card id="grab-limits-shaped-design"></wild-card>

**What to do with this as an engineer**

1. Write the budget down: window, reserve for output and thinking, fixed parts (system prompt and tools), and what is left for history. Check it before every request, with the provider's token counter.
2. Decide what happens on overflow before it happens: refuse, drop or summarise. Tell the user which one happened.
3. Check the stop reason on every reply. Treat anything but "finished" as an incomplete result.
4. Handle 429 on its own path: wait for the time the response gives, and limit retries. [Errors, timeouts and retries](#/l/8-building/errors-and-retries) builds that.
5. Do not fill the window because you can. Send what the task needs, and test with long inputs, not only short ones.

## Go deeper

### The budget, as one inequality

Everything in this lesson is one line:

```
system + tools + history + question + thinking + answer  ≤  window
└──────────── input ─────────────┘   └──── output ────┘
```

with a second, separate rule: `thinking + answer ≤ max_output`, where `max_output` is the smaller of your setting and the model's ceiling.

Take real numbers. A window of 1,000,000 and an output ceiling of 128,000. If you want the model always able to write its maximum, the input may be at most 872,000. An agent with a 20,000-token system prompt and 15,000 tokens of tool descriptions has 837,000 for history. If each step of the agent adds 9,000 tokens (a tool call and its result), the history is full after 93 steps. A million tokens is a lot, and a long agent run still spends it.

Things that are easy to leave out of the sum:

- **Tool descriptions.** They are text, sent with every request. By our estimate, twenty tools with long descriptions can be several thousand tokens before the user says anything.
- **Tool results.** A file, a web page or a database dump returned by a tool becomes part of the history and is sent again on every later turn. Tool results are often the largest thing in an agent's window.
- **Images and documents.** They are counted in tokens too, by rules each vendor publishes.
- **Earlier thinking.** On current Claude models, thinking blocks from earlier turns stay in the conversation and count as input. Older Claude models strip them. OpenAI's models differ by generation. Check the page for your model.
- **Markers.** The markers that separate one message from the next are tokens too ([Chat templates and special tokens](#/l/5-training/chat-templates-and-special-tokens)).

To know the real input size, do not estimate. Anthropic's counting endpoint takes the same system prompt, tools and messages as a request and returns a count, which the docs call an estimate. After the request, `usage` in the response is the true number.

### Why there is a window at all

A full answer needs the Transformer, which is Module 3. Three facts are enough for now.

A model does not read left to right and forget. To write each new token it looks back at every token before it. So the work per token grows with the length of the input, and in the original design the total work grows with the square of the length. The paper that introduced the Transformer gives the cost of one attention layer as n² · d, where n is the number of tokens ([Why full attention is expensive](#/l/4-architectures/why-attention-is-expensive)).

The model also has to keep something in memory for every token in the window while it writes ([The KV cache](#/l/7-inference/kv-cache)). A longer window means more memory per request, and fewer requests per machine.

And a model is trained on sequences up to some length. Beyond what it has practised on, its behaviour is not reliable, whatever the hardware could hold. <claim-tag kind="inferred"></claim-tag>

So the window is partly a hardware limit, partly a cost decision by the provider, and partly a statement about what the model was trained to handle. That is also why "fits" and "used well" come apart: the limit is where the provider stops accepting input, not where quality starts to fall.

### Which limit was it?

You will be asked this at work, usually as "why did it stop?". Write the lookup once. The function gets the HTTP status and, for a successful call, the stop reason in this course's vocabulary.

<py-cell id="d1-which" title="Exercise · name the limit">
<script type="text/x-python" data-part="starter">
def which_limit(status, stop_reason=None, message=""):
    """Name the limit behind a refused or cut-off request. Returns a short string."""
    if status == 429:
        return ____                              # too much in a short time (or a spend cap: check the error code)
    if status == 413:
        return "request size in bytes"
    if status == 400 and "too long" in message:
        return ____                              # the input alone did not fit
    if status == 200 and stop_reason == "max_tokens":
        return ____                              # the reply reached its cap
    if status == 200 and stop_reason == "model_context_window_exceeded":
        return "context window, while writing"
    if status == 200:
        return "none"
    return "not a limit"

cases = [
    (200, "end", ""),
    (200, "max_tokens", ""),
    (200, "model_context_window_exceeded", ""),
    (400, None, "prompt is too long"),
    (400, None, "messages: roles must alternate"),
    (429, None, "rate limit"),
]
for status, stop, message in cases:
    print(status, stop, "->", which_limit(status, stop, message))
</script>
<script type="text/x-python" data-part="solution">
def which_limit(status, stop_reason=None, message=""):
    """Name the limit behind a refused or cut-off request. Returns a short string."""
    if status == 429:
        return "rate limit"                      # too much in a short time (or a spend cap: check the error code)
    if status == 413:
        return "request size in bytes"
    if status == 400 and "too long" in message:
        return "context window, before writing"  # the input alone did not fit
    if status == 200 and stop_reason == "max_tokens":
        return "output limit"                    # the reply reached its cap
    if status == 200 and stop_reason == "model_context_window_exceeded":
        return "context window, while writing"
    if status == 200:
        return "none"
    return "not a limit"

cases = [
    (200, "end", ""),
    (200, "max_tokens", ""),
    (200, "model_context_window_exceeded", ""),
    (400, None, "prompt is too long"),
    (400, None, "messages: roles must alternate"),
    (429, None, "rate limit"),
]
for status, stop, message in cases:
    print(status, stop, "->", which_limit(status, stop, message))
</script>
<script type="text/x-python" data-part="check">
_r = str(which_limit(429)).lower()
assert "rate" in _r, f"A 429 means too much in a short time: return a string that contains \"rate limit\". You returned {which_limit(429)!r}."
_o = str(which_limit(200, "max_tokens")).lower()
assert "window" not in _o, f"A successful call that stops with max_tokens hit the cap on the reply, not the context window. The model read everything. You returned {which_limit(200, 'max_tokens')!r}."
assert "output" in _o, f"For status 200 and stop reason max_tokens, return a string that contains \"output limit\". You returned {which_limit(200, 'max_tokens')!r}."
_c = str(which_limit(400, None, "prompt is too long")).lower()
assert "output" not in _c and "rate" not in _c, f"A 400 that says the prompt is too long was refused before the model wrote anything, so it cannot be the output limit or the rate limit. You returned {which_limit(400, None, 'prompt is too long')!r}."
assert "window" in _c or "context" in _c, f"A 400 that says the prompt is too long means the input alone did not fit the context window. Return a string that contains \"context window\". You returned {which_limit(400, None, 'prompt is too long')!r}."
assert which_limit(200, "end") == "none", "A call that finished normally hit no limit. Leave that line as it was given."
assert which_limit(400, None, "messages: roles must alternate") == "not a limit", "A 400 for another reason is not a size limit. Leave that line as it was given."
</script>
<div data-hint>The three answers are the three limits of this lesson: the rate limit, the context window and the output limit.</div>
<div data-hint>429 is <code>"rate limit"</code>. A 400 with "too long" is <code>"context window, before writing"</code>. Status 200 with <code>max_tokens</code> is <code>"output limit"</code>.</div>
</py-cell>

The table behind the function, with what to do next:

| What you see | Limit | What tells you | What to do |
|---|---|---|---|
| Error 400, "prompt is too long" (Anthropic) or `context_length_exceeded` (OpenAI); nothing written | Context window, input side | The error message. `usage` does not exist | Trim, summarise, or send less |
| HTTP 200, text ends mid-sentence, stop reason `max_tokens` (OpenAI: `incomplete`) | Output limit | Output tokens in `usage` equal your cap | Raise the cap, or ask for the rest in a new turn |
| HTTP 200, no text at all, stop reason `max_tokens` | Output limit, used up by thinking | Output tokens equal the cap, and the text is empty | Raise the cap, or lower the effort setting |
| HTTP 200, stop reason `model_context_window_exceeded` | Context window, output side | Input plus output tokens in `usage` equal the window | Trim the input: raising the cap will not help |
| Error 429 with `retry-after` | Rate limit | The status and the header | Wait that long, then retry. Smooth your traffic |
| Error 429 that never clears | Spend cap or quota | The error code in the body | A person has to raise the limit |
| Error 413 | Request size in bytes | The status | Send fewer or smaller images and files |
| The stream stops, no stop reason arrives | Not a token limit | Your client saw a network error or its own timeout | Check your timeout settings ([Streaming](#/l/8-building/streaming)) |

The second and fourth rows look identical to a user: the answer just stops. Only the stop reason and `usage` tell them apart, and the fixes are opposite.

### Continuing after a cut

A reply that ended with `max_tokens` is half an answer. There are two ways on.

**Raise the cap and ask again.** It is simple and it pays for the first half twice. If the model's own ceiling was the cap (128,000 tokens on the current Claude models), this does not help.

**Ask for the rest.** Append the half answer as an assistant message, then a user message such as "Continue exactly where you stopped. Do not repeat anything." Join the two texts. This works for prose and is fragile for structured output: the seam can land in the middle of a JSON string or a line of code, and the model may restart the line or add a remark. For a tool call that was cut off, Anthropic's guidance is to retry with a higher cap, because half a tool call cannot be run.

A better design avoids the cut. Do not ask for a 3,000-line file in one reply. Ask for one function at a time, or give the model a tool that applies a small edit to the file, so that no single reply has to hold the whole file.

### Three policies, compared

| | Refuse | Drop the oldest | Summarise |
|---|---|---|---|
| Cost | none | none | one more model call, each time |
| What the user notices | the chat ends | nothing, until a missing fact matters | nothing, until a missing detail matters |
| What is lost | the rest of the conversation | everything before the cut, exactly | details, unpredictably |
| Can you say what was lost? | nothing was | yes: you have the list | only by comparing with the original |
| Works with prompt caching | yes | no: the start of the request changes on every trim | partly: the start changes at each summary |
| Good for | batch jobs, strict pipelines | chit-chat, where recent turns matter most | long tasks with a goal set at the start |

Real systems mix them. A common shape: pin the system prompt and the first user message (the task), keep the newest turns word for word, and summarise the middle. Cursor's post in In real models adds a fourth move: keep the full history in a file outside the window and let the agent search it.

**One more rule when you cut.** On recent Claude models (Haiku 5.5, Sonnet and Opus from 5.5, Fable from 5.1), a reply can come back with thinking blocks that are tied to everything before them: the system prompt, the tools and the earlier messages. Cut or reword any of that and those blocks no longer fit, and the request can be refused with status 400. Anthropic's advice, if your own code cuts older turns, is to remove the thinking from the turns you keep, and to "cut rarely, in large steps" ([trimming older turns](https://platform.claude.com/docs/en/build-with-claude/preserved-thinking/change-tools-or-instructions#trim-or-summarize-older-turns)). <claim-tag kind="documented"></claim-tag> The course's `chat()` removes it for you. The stand-in has no thinking, so it cannot show you this error, and we have not tested it with a real key.

Write the summarising policy. The summariser is passed in as a function, so the cell can use a fake one and you can check exactly what it did.

<py-cell id="d2-compact" title="Exercise · summarise what does not fit" needs="s2-trim">
<script type="text/x-python" data-part="starter">
def compact(system, history, window, reserve, summarise, summary_tokens=20):
    """Keep the newest messages that fit, and replace the rest by one summary message."""
    kept = trim(system, history, window, reserve + summary_tokens)    # leave room for the summary itself
    dropped = history[:____]                     # everything that trim did not keep: the first len(history) - len(kept) messages
    if not dropped:
        return history
    note = {"role": "user", "content": "Summary of the conversation so far: " + summarise(dropped)}
    return ____                                  # the summary first, then the messages that were kept

def first_words(messages, n=4):
    """A fake summariser: the first n words of each message. A real one is a model call."""
    return " / ".join(" ".join(m["content"].split()[:n]) for m in messages)

system = "You are a travel assistant. Keep answers short."
history = [
    {"role": "user", "content": "My name is Ada and I am flying to Pune on Friday."},
    {"role": "assistant", "content": "Noted, Ada. Pune on Friday."},
    {"role": "user", "content": "What should I pack for warm weather?"},
    {"role": "assistant", "content": "Light cotton clothes, a hat, sunscreen and a refillable water bottle."},
    {"role": "user", "content": "And when is my flight?"},
]
for m in compact(system, history, 90, 20, first_words):
    print(m["role"], "|", m["content"])
</script>
<script type="text/x-python" data-part="solution">
def compact(system, history, window, reserve, summarise, summary_tokens=20):
    """Keep the newest messages that fit, and replace the rest by one summary message."""
    kept = trim(system, history, window, reserve + summary_tokens)    # leave room for the summary itself
    dropped = history[:len(history) - len(kept)] # everything that trim did not keep
    if not dropped:
        return history
    note = {"role": "user", "content": "Summary of the conversation so far: " + summarise(dropped)}
    return [note] + kept                         # the summary first, then the messages that were kept

def first_words(messages, n=4):
    """A fake summariser: the first n words of each message. A real one is a model call."""
    return " / ".join(" ".join(m["content"].split()[:n]) for m in messages)

system = "You are a travel assistant. Keep answers short."
history = [
    {"role": "user", "content": "My name is Ada and I am flying to Pune on Friday."},
    {"role": "assistant", "content": "Noted, Ada. Pune on Friday."},
    {"role": "user", "content": "What should I pack for warm weather?"},
    {"role": "assistant", "content": "Light cotton clothes, a hat, sunscreen and a refillable water bottle."},
    {"role": "user", "content": "And when is my flight?"},
]
for m in compact(system, history, 90, 20, first_words):
    print(m["role"], "|", m["content"])
</script>
<script type="text/x-python" data-part="check">
_sys = "s" * 40
_h = [
    {"role": "user", "content": "alpha one two three four five"},
    {"role": "assistant", "content": "beta one two three four five"},
    {"role": "user", "content": "gamma one two three four five"},
    {"role": "assistant", "content": "delta one two three four five"},
    {"role": "user", "content": "omega one two"},
]
_seen = []
def _fake(msgs):
    _seen.append([m["content"].split()[0] for m in msgs])
    return "S"
assert compact(_sys, _h, 1000, 10, _fake) == _h, "When everything fits, return the history unchanged. If you returned a summary here, your `dropped` slice is wrong: when trim keeps everything, len(history) - len(kept) is 0 and nothing is dropped. The slice is history[:len(history) - len(kept)]."
assert _seen == [], "When everything fits, the summariser should not be called at all."
_out = compact(_sys, _h, 60, 10, _fake)          # room = 60 - 30 - 10 = 20: keeps omega (4) + delta (8) + gamma (8)
assert _seen, "Something was dropped, so the summariser should have been called with the dropped messages."
assert _seen[-1] == ["alpha", "beta"], f"The summariser should get the dropped messages, alpha and beta. It got {_seen[-1]}. The slice is history[:len(history) - len(kept)]."
assert isinstance(_out, list) and _out and _out[0]["content"].startswith("Summary of the conversation so far:"), "The result should begin with the summary message: [note] + kept."
assert [m["content"].split()[0] for m in _out[1:]] == ["gamma", "delta", "omega"], f"After the summary should come the kept messages, in order: gamma, delta, omega. You returned {[m['content'].split()[0] for m in _out[1:]]}. Return [note] + kept."
_seen.clear()
_every5 = ["alpha", "beta", "gamma", "delta", "omega"]
_none = compact(_sys, _h, 30, 10, _fake)         # room = 30 - 30 - 10 is below zero: trim keeps nothing
assert _seen and _seen[-1] == _every5, f"When trim keeps nothing, all five messages are dropped and the summariser should get all of them. It got {_seen[-1] if _seen else 'no call'}. If you wrote history[:-len(kept)], that is history[:0] when kept is empty: an empty list. Count from the front: history[:len(history) - len(kept)]."
assert len(_none) == 1 and _none[0]["content"].startswith("Summary of the conversation so far:"), "When trim keeps nothing, the result is the summary message alone: [note] + kept, with kept empty."
</script>
<div data-hint>If <code>trim</code> kept the last 3 of 5 messages, the dropped ones are the first 2. In general, the first <code>len(history) - len(kept)</code>.</div>
<div data-hint><code>dropped = history[:len(history) - len(kept)]</code>, and the result is a new list: <code>[note] + kept</code>.</div>
</py-cell>

The printed summary reads `My name is Ada / Noted, Ada. Pune on`. The name survived. The day of the flight did not, and the last message asks for exactly that. A model writes a better summary than four words per message, and it has the same weakness: it has to guess, at the moment of summarising, what a later question will need.

A production version has more rules. A tool call and its result must stay together or go together. Anthropic's rule: "Tool result blocks must immediately follow their corresponding tool use blocks in the message history." The summary costs a model call, and that call has its own window and its own latency. And every summary changes the start of the request, which resets any prompt cache built on it ([Prompt caching](#/l/7-inference/prompt-caching)).

### Rate limits, in more depth

**Three meters at once.** Anthropic limits requests, input tokens and output tokens per minute, separately. A job that sends few, huge prompts hits the input meter. A job that asks for long answers hits the output meter. A job of many tiny calls hits the request meter. The 429 says which one. Size your worker pool for the meter you will hit first.

**A fixed window lets a burst through.** The limiter many services use counts within clock minutes and resets on the minute. Build one and send a full minute's allowance at second 59 and another at second 60.

<py-cell id="d3-fixed" title="Exercise · fixed window against token bucket" needs="s3-bucket">
<script type="text/x-python" data-part="starter">
class FixedWindow:
    """The limiter you may know: count within each clock minute, reset on the minute."""
    def __init__(self, per_minute):
        self.capacity = per_minute
        self.minute = 0                  # which clock minute we are counting in
        self.used = 0                    # tokens used in that minute

    def allow(self, tokens, now):
        minute = int(now // 60)
        if minute != self.minute:        # a new clock minute has begun
            self.minute = minute
            ____                         # the counter starts again
        if self.used + tokens > self.capacity:
            return False
        ____                             # count this request
        return True

fixed, bucket = FixedWindow(600), TokenBucket(600)
for now in [59, 60]:
    print(f"t={now}s   fixed window: {fixed.allow(600, now)}   token bucket: {bucket.allow(600, now)}")
</script>
<script type="text/x-python" data-part="solution">
class FixedWindow:
    """The limiter you may know: count within each clock minute, reset on the minute."""
    def __init__(self, per_minute):
        self.capacity = per_minute
        self.minute = 0                  # which clock minute we are counting in
        self.used = 0                    # tokens used in that minute

    def allow(self, tokens, now):
        minute = int(now // 60)
        if minute != self.minute:        # a new clock minute has begun
            self.minute = minute
            self.used = 0                # the counter starts again
        if self.used + tokens > self.capacity:
            return False
        self.used += tokens              # count this request
        return True

fixed, bucket = FixedWindow(600), TokenBucket(600)
for now in [59, 60]:
    print(f"t={now}s   fixed window: {fixed.allow(600, now)}   token bucket: {bucket.allow(600, now)}")
</script>
<script type="text/x-python" data-part="check">
_f = FixedWindow(600)
assert _f.allow(400, 10) is True, "400 of 600 tokens in the first minute should pass."
assert _f.used != 1, "After a 400-token request, `used` is 1. Count tokens, not requests: self.used += tokens."
assert _f.used == 400, f"After a 400-token request, `used` should be 400. It is {_f.used}. The line is self.used += tokens."
assert _f.allow(400, 20) is False, "A second 400 in the same minute would make 800 of 600, so it must be refused."
assert _f.allow(400, 61) is True, "At second 61 a new clock minute has begun, so 400 should pass again. Reset the counter when the minute changes: self.used = 0."
assert _f.used == 400, f"After the reset and one 400-token request, `used` should be 400. It is {_f.used}. Did the reset set it to 0?"
_g = FixedWindow(600)
_g.allow(200, 1)
_g.allow(200, 2)
assert _g.used == 400, f"After two 200-token requests in the same minute, `used` should be 400. It is {_g.used}. Add to the counter, do not overwrite it: self.used += tokens."
_f2, _b2 = FixedWindow(600), TokenBucket(600)
assert [_f2.allow(600, 59), _f2.allow(600, 60)] == [True, True], "The fixed window should let both requests through: they fall in different clock minutes."
assert [_b2.allow(600, 59), _b2.allow(600, 60)] == [True, False], "The token bucket should refuse the second request: one second refills only 10 tokens."
</script>
<div data-hint>Resetting is <code>self.used = 0</code>.</div>
<div data-hint>Counting is <code>self.used += tokens</code>.</div>
</py-cell>

The fixed window passes 1,200 tokens in two seconds, twice its "per minute" limit. The token bucket refuses the second request. That is the reason to prefer a bucket on the provider's side. On your side it means something else: you cannot wait for the top of the minute and send a burst. Anthropic's page says the same in its own example: "a rate of 60 requests per minute (RPM) might be enforced as 1 request per second."

A bucket still allows one burst, of its whole capacity, after a quiet period. What it never does is reset. In step 3 the first minute could pass up to 600 (the full bucket) plus 600 (the refill): 1,200 tokens. Over a long run the average cannot exceed the rate.

**Throughput arithmetic.** A limit of 400,000 output tokens per minute and answers of about 2,000 tokens gives at most 200 answers a minute, however many workers you start. If each answer takes 40 seconds to write, 200 a minute needs about 133 requests in flight at once. More workers than that only produce 429s.

**What a 429 carries.** At Anthropic, usually a `retry-after` header with a number of seconds, and on every response a set of headers that say how much of each meter is left and when it is full again, such as `anthropic-ratelimit-input-tokens-remaining`. OpenAI sends `x-ratelimit-remaining-tokens` and similar, and asks clients to prefer `retry-after-ms`, then `Retry-After`. Read the remaining counts on successful responses and slow down before you are refused.

**Retries are traffic.** OpenAI's guide notes that "Each unsuccessful request can count toward your per-minute limit." A client that retries at once, in a tight loop, keeps itself rate-limited. Wait at least what the header says, add a random extra delay so that many workers do not all return at the same instant, and stop after a few attempts.

**Caching changes the meter.** At Anthropic, input read from the prompt cache does not count toward input tokens per minute. Their example: with a 2,000,000 limit and 80% of input read from cache, "you could effectively process 10,000,000 total input tokens per minute". At Google, cached input counts in full, and OpenAI says cached input tokens "still count toward tokens-per-minute limits". The same design has five times the headroom at Anthropic and none at the other two.

**Where the queue comparison stops.** A rate-limited API looks like any throttled dependency: put a queue in front, pull at the allowed rate. Two things differ. The cost of a job is not known when you enqueue it, because output length is decided by the model while it writes. And a slow job is not a stuck job: a long answer can take minutes, so timeouts tuned for ordinary web calls will cancel work you are paying for.

### Common mistakes, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Answers end mid-sentence | The output cap is lower than the answer needs | Stop reason is `max_tokens`. Compare output tokens with the cap |
| Empty answer, but output tokens were billed | Thinking used the whole output cap | Output tokens equal the cap and the text is empty. Raise the cap or lower the effort |
| The chat forgets early facts | Old messages were trimmed or summarised | Log the exact request of the bad turn and search it for the fact |
| The assistant stops following its instructions late in a chat | The system prompt was trimmed with the history | Look for the system prompt in a late request. Pin it |
| Error 400 after many good turns | The input outgrew the window | Plot input tokens per turn. It rises every turn |
| Error about a tool result after trimming | A tool call and its result were separated | Trim in whole turns. Never keep one without the other |
| 429s although average usage is far under the limit | Bursts, or a ramp limit on sudden growth | Look at usage per second, not per minute |
| 429s that never clear | A spend cap, not a rate limit | Read the error code, not only the status |
| Bills jump after "fixing" overflow with a bigger model | The whole history is now sent, and billed, every turn | Input tokens per turn, before and after |
| Works in tests, fails for real users | Tests used short inputs | Add test cases at 50% and 90% of the window |
| Token estimate says it fits, the API says it does not | Characters ÷ 4 undercounts code, JSON and non-English text | Use the provider's counter for the exact model |

### In production

- **Budget in code, not in your head.** One function owns the window arithmetic, and every request goes through it.
- **Keep a margin.** Counts are estimates before the call, tokenizers change between model versions, and thinking varies from request to request. Aim to use 80 to 90% of the input budget, not all of it.
- **Do not set the output cap "as high as it goes" by reflex.** At Anthropic a high cap has no rate-limit cost. At OpenAI it can cause rate-limit errors, by their own page. A cap is also your protection against a runaway answer.
- **Log three numbers on every call:** input tokens, output tokens and the stop reason. Alert on the share of replies that did not finish.
- **Show the user what happened.** "This conversation is long, so older messages are no longer included" is better than a chat that silently forgets.
- **Start a new conversation on purpose.** For a new task, a fresh window with a short hand-over note can serve better than a long history. Claude Code does a version of this: its documentation says "Each subagent runs in its own context window".
- **Use the batch interface for work nobody is waiting for.** It has separate limits, and it is half price ([Tokens and cost](#/l/0-start/tokens-and-cost)).

### Harder exercises

1. Extend `trim` so that it always keeps the first user message (the task) as well as the system prompt, and drops from the second message on. Check that the result still alternates sensibly.
2. Make `trim` treat a tool call and its result as one unit. Represent them as an assistant message and the `tool` message after it, and never keep one without the other.
3. Give `TokenBucket` a second bucket for requests per minute. `allow` passes only if both have room, and must not spend from one when the other refuses.
4. Write `schedule(sizes, bucket)`: given a list of request sizes in tokens, return the earliest time each can be sent, in order, using `wait`. With 600 per minute and ten requests of 250 tokens, when does the last one go?
5. A request larger than the bucket's capacity can never pass. Make `allow` raise a clear error in that case, and say what a caller should do about it.
6. Use `budget` to find the largest `max_output` you can promise on every turn of a 50-turn chat with a 2,000-token system prompt and 500 tokens per turn, in a 200,000-token window.
7. With a key: send the same long document with one fact planted at the start, the middle and the end, twenty times each, and count correct answers. This is the Lost in the Middle design. How many runs do you need before a difference means anything? ([Your first eval](#/l/8-building/first-eval))

### Interview questions

**What is a context window, and what counts against it?**
The most tokens a model can work with in one request: the system prompt, tool descriptions, every message so far, the new message, and the output including hidden thinking. Input and output share it, so a larger input leaves less room to answer.

**A user reports that the model's answer stopped halfway. How do you find the cause?**
Look at the response, not the model. If the call failed with 400 the input was too big, and with 429 it was rate-limited: in both cases there is no partial text. If it succeeded, read the stop reason. `max_tokens` means the output cap, and output tokens in `usage` will equal the cap. A reason that names the context window means input plus output filled it. If there is no stop reason at all, the client lost the connection or timed out. Each has a different fix.

**Context limit, output limit, rate limit: what is the difference?**
The context limit is the size of one request, input and output together. The output limit caps one reply. The rate limit caps requests and tokens per minute over all requests of an account. The first usually shows as an error before generation, the second as a truncated reply with a stop reason, the third as a 429.

**Why does a chat assistant forget the start of a long conversation?**
The model has no memory between requests: the app resends the conversation each turn. When that no longer fits the window, or the app's own budget, the app drops or summarises the oldest messages. The model then never sees them. It is a decision in the application, and usually a silent one.

**We have a million-token window. Why not send the whole knowledge base on every request?**
Cost and latency grow with every token, on every request. Rate limits are counted in tokens, so throughput falls. And accuracy is not flat across a long input: published tests show worse recall for longer inputs in general and, in a 2023 study, for facts in the middle, though those tests are on older models. Send what the task needs and measure.

**How would you rate-limit your own calls to a model API?**
With a token bucket per meter the provider enforces (requests, input tokens, output tokens), sized a little under the account's limits. Estimate input before sending and reserve the output cap, then correct with the real `usage`. Read the remaining-capacity headers. On a 429, wait at least the `retry-after`, add jitter, cap retries, and separate rate limits from spend caps, which do not clear by waiting.

**Reasoning models "think" before answering. How does that change your budget?**
Thinking is output: it comes out of the output cap, it takes room in the window, and it is billed. A cap sized for the visible answer alone can be consumed by thinking and return nothing. Reserve for both, and watch for empty replies with a `max_tokens` stop reason.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="input and output share the window">

A model has a window of 8,000 tokens and you set the output cap to 2,000. Your request is 7,000 tokens. How much can the model write, and what does the reply look like when it reaches that point?

<div slot="answer">

1,000 tokens: the window minus the input, because input and output share it. The cap of 2,000 is never reached. The reply stops at 1,000 tokens, possibly mid-sentence, and its stop reason says why. (An older API may refuse the request instead, because 7,000 + 2,000 is more than 8,000.)

</div>
</recall-q>
<recall-q id="r2" answer="three limits, three symptoms">

Name the three limits a request to a model can hit, and how each one shows itself.

<div slot="answer">

The context window: the input is too big, so the API returns an error (400) and writes nothing. The output limit: the call succeeds, the answer is cut off, and the stop reason is `max_tokens`. The rate limit: too many requests or tokens per minute, so the API returns 429 and you wait.

</div>
</recall-q>
<recall-q id="r3" answer="something must go">

A conversation no longer fits the window. What are the three things a program can do, and what does each lose?

<div slot="answer">

Refuse with an error: nothing is lost, and the conversation ends. Drop the oldest messages (keeping the system prompt): cheap and silent, and everything said early is gone, which is why chats "forget". Summarise the old messages: the gist stays and details go, unpredictably, and it costs another model call.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-context-windows,anthropic-stop-reasons,anthropic-rate-limits,openai-reasoning-guide,openai-rate-limits,gemini-long-context,anthropic-token-counting,lost-in-the-middle-paper,nolima-paper,chroma-context-rot-report,loca-bench-paper,cursor-dynamic-context-post,grab-llm-classification-post"></res-list>
