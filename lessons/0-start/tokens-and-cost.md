---
id: 0-start/tokens-and-cost
title: Tokens and cost
build: A token counter and a price calculator for your own text, checked against a real tokenizer.
minutes: 20
moving: true
checked: 2026-12-25
review_after: 2027-01-24
needs: ["messages-list"]
widget: tokens-and-cost
sources:
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-25
  - Anthropic, Thinking pricing | https://platform.claude.com/docs/en/build-with-claude/thinking/pricing | opened 2026-12-25
  - Anthropic, Thinking | https://platform.claude.com/docs/en/build-with-claude/thinking | opened 2026-12-25
  - Anthropic, Prompt caching | https://platform.claude.com/docs/en/build-with-claude/prompt-caching | opened 2026-12-25
  - Anthropic, Token counting | https://platform.claude.com/docs/en/build-with-claude/token-counting | opened 2026-12-25
  - Anthropic, Models overview | https://platform.claude.com/docs/en/models/overview | opened 2026-12-25
  - Anthropic, Rate limits | https://platform.claude.com/docs/en/api/rate-limits | opened 2026-12-25
  - OpenAI, Pricing | https://developers.openai.com/api/docs/pricing | opened 2026-12-25
  - OpenAI, Reasoning models | https://developers.openai.com/api/docs/guides/reasoning | opened 2026-12-25
  - OpenAI, Prompt caching | https://developers.openai.com/api/docs/guides/prompt-caching | opened 2026-12-25
  - OpenAI, Latency optimization | https://developers.openai.com/api/docs/guides/latency-optimization | opened 2026-12-25
  - OpenAI, Understanding and counting tokens | https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them | 2026-12
  - OpenAI, tiktoken model.py | https://github.com/openai/tiktoken/blob/main/tiktoken/model.py | 2026-08-17
  - OpenAI, tiktoken issue 608, Update for gpt-6 models | https://github.com/openai/tiktoken/issues/608 | 2026-09-24
  - Google, Gemini Developer API pricing | https://aistudio.google.com/docs/pricing | opened 2026-12-25
  - Google, Understand and count tokens | https://aistudio.google.com/docs/tokens | opened 2026-12-25
  - Google, Billing | https://aistudio.google.com/docs/billing | opened 2026-12-25
  - Google, Context caching | https://aistudio.google.com/docs/caching | opened 2026-12-25
  - Reserve Bank of India, Reference Rate Archive | https://www.rbi.org.in/scripts/ReferenceRateArchive.aspx | 2026-12-24
  - Arimbur, Ghosh, Sam, The Indic Token Tax in 2026 (preprint) | https://arxiv.org/abs/2611.13058 | 2026-11-09
  - Vanta, The cache miss that made our agent faster | https://www.vanta.com/resources/the-cache-miss-that-made-our-agent-faster | 2026-09-16
  - ProjectDiscovery, How We Cut LLM Costs by 59% With Prompt Caching | https://projectdiscovery.io/blog/how-we-cut-llm-cost-with-prompt-caching | 2026-04-10
  - Cursor, Clarifying our pricing | https://cursor.com/blog/june-2025-pricing | 2025-07-04
  - Karpathy, Let's build the GPT Tokenizer | https://www.youtube.com/watch?v=zduSFxRajkE | 2024-02-20
---

Every model in this course is metered in [[tokens|token]]. A token is a small piece of text: a short word, or part of a longer one. Price, speed and limits are all counted in tokens. A token is not a word and not a character, so you cannot estimate a bill until you have counted, with the right counter. Here you build the arithmetic of a bill: one request, a ten-turn chat and a month of traffic, in dollars and in rupees. By the end you can estimate what a feature costs in a month and say which part of the bill to attack first. You only *use* tokens here. [Tokenization: build BPE](#/l/2-language-models/tokenization-bpe) is where you build the thing that makes tokens.

## Predict

<predict-q id="p-turn10" kind="number" answer="2800">

A chat app. Every message the user types is 100 tokens. Every reply from the model is 200 tokens. On turn 1 the app sends the model 100 tokens. How many tokens does it send on turn 10? Type a number.

<div slot="reveal">

**2,800.** A model keeps nothing between requests. To make it "remember", the app sends the whole conversation again on every turn: all 10 user messages (1,000 tokens) and the 9 replies so far (1,800 tokens). You pay for all 2,800, although 2,700 of them were sent before.

If you typed 100, you are in good company. It is an easy mistake, and an expensive one.

</div>
</predict-q>

## Play

Type or paste anything: an email, a stack trace, a config file. Every number is computed from your text. A *tokenizer* is the program that cuts text into tokens, and each model family has its own.

<cost-play id="cost"></cost-play>

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 190" role="img" aria-label="A common mistake, crossed out: 1,000 words equals 1,000 tokens. The right version: 1,000 English words is about 1,300 to 1,800 tokens, and more for Hindi, code and JSON. Count it.">
  <text x="12" y="34" font-size="19">1,000 words = 1,000 tokens</text>
  <path class="ink no" d="M6 30 L238 23"/>
  <text x="250" y="34" font-size="16" class="soft">no</text>
  <path class="ink" d="M40 48 L40 74 M33 66 L40 76 L47 66"/>
  <text x="12" y="104" font-size="20">1,000 English words ≈</text>
  <text x="12" y="130" font-size="20">1,300 to 1,800 tokens</text>
  <path class="ink hl" d="M10 139 Q110 146 214 138"/>
  <text x="12" y="170" font-size="16" class="soft">more for Hindi, code, JSON. count it.</text>
</svg>
</figure>

Four things to try, in order:

1. Press **Load the real tokenizer**. Then press **English**, **Hindi** and **Code**, and each time compare the row **characters ÷ 4** with the real count. English and Hindi are the same customer message. A table of all three appears below the counts: the rule of thumb is 6% too high on English, 23% too low on Hindi and 16% too low on code.
2. Look at **Price a request**. It starts at 1,000 tokens in, 300 out and 10,000 requests a day, on Claude Sonnet 5.6. Read the cost per request, per day and per month. Then type your own product's traffic into **requests per day**.
3. Tick **This is turn N of a chat** and drag the turn from 1 to 10. Watch the input line of the receipt.
4. Tick **Reasoning tokens**, then **Cached input**, then **Batch**, one at a time. Which one moves the total most?

**Use this count** copies the count of your text into **input tokens**, when you want to price your own prompt. "Real" means `o200k_base`, the tokenizer OpenAI publishes for GPT-4o and the GPT-5 family. Other models count differently, as the note in the box says.

Now follow one request as money. The player uses whatever the calculator shows right now, and stops twice to ask you something.

<flow-player flow="bill" input-from="#cost" title="One request, as money"></flow-player>

## The idea

A [[token]] is a piece of text that a model reads or writes as one unit. A common English word is usually one token. A long or rare word is several: for GPT-4o, `hello` is 1 token and `strawberry` is 3. To pay for tokens you need three facts.

**1. A bill has two lines.** [[Input tokens|input-tokens]] are everything you send. [[Output tokens|output-tokens]] are everything the model writes. Prices are in US dollars per million tokens (written "per MTok"), with a different price for each line. Every response reports both counts in a field called [[usage]], and that is what you are billed on.

```
cost = input tokens  × input price  ÷ 1,000,000
     + output tokens × output price ÷ 1,000,000
```

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 236" role="img" aria-label="A receipt for one request to Claude Sonnet 5.6. Input: 1,000 tokens at 2 dollars per million is 0.002 dollars. Output: 300 tokens at 10 dollars per million is 0.003 dollars. Total: 0.005 dollars. The output line has fewer tokens and is the bigger line.">
  <path class="ink" d="M16 8 L284 8 L284 214 L262 226 L240 214 L218 226 L196 214 L174 226 L152 214 L130 226 L108 214 L86 226 L64 214 L42 226 L16 214 Z"/>
  <text x="30" y="38" font-size="18">1 request · Sonnet 5.6</text>
  <path class="ink" d="M30 50 L270 50"/>
  <text x="30" y="82" font-size="17">in</text>
  <text x="72" y="82" font-size="17">1,000 × $2/M</text>
  <text x="270" y="82" font-size="17" text-anchor="end">$0.002</text>
  <text x="30" y="112" font-size="17">out</text>
  <text x="72" y="112" font-size="17">300 × $10/M</text>
  <text x="270" y="112" font-size="17" text-anchor="end">$0.003</text>
  <path class="ink hl" d="M210 119 Q240 125 272 118"/>
  <path class="ink" d="M30 134 L270 134"/>
  <text x="30" y="162" font-size="19">total</text>
  <text x="270" y="162" font-size="19" text-anchor="end">$0.005</text>
  <text x="30" y="194" font-size="15" class="soft">fewer tokens out, bigger line</text>
</svg>
</figure>

Take Claude Sonnet 5.6: today, $2 per million input tokens and $10 per million output tokens. You send 1,000 tokens and get 300 back.

```
input    1,000 × $2  ÷ 1,000,000 = $0.002
output     300 × $10 ÷ 1,000,000 = $0.003
total                              $0.005
```

The line with fewer tokens is the bigger one. On all ten models in this lesson's price table, an output token costs 5 times an input token.

<predict-q id="p-month" kind="number" answer="1500">

That request costs $0.005. Your feature makes 10,000 such requests a day. What does a 30-day month cost, in dollars?

<div slot="reveal">

**$1,500.** $0.005 × 10,000 is $50 a day, and 30 days of that is $1,500. At ₹92.83 to the dollar (the Reserve Bank of India's reference rate for 24 December 2026) that is ₹1,39,245, about ₹1.39 lakh a month.

Half a cent sounded like nothing. A cost estimate is mostly multiplication by traffic, so the count for one request has to be right.

</div>
</predict-q>

**2. The whole conversation is sent again on every turn.** A model is [[stateless]]: it keeps nothing between requests. The app keeps the conversation as a list of messages and sends the full list every time.

<catch-up id="messages-list">

In this lesson: on turn 3 the list holds five messages (user, assistant, user, assistant, user). All five are sent, and all five are billed as input, although four of them were sent before.

</catch-up>

So the input grows every turn. With 100-token messages and 200-token replies:

<figure class="hand-note">
<svg viewBox="0 0 440 236" role="img" aria-label="Five bars, one per turn of a chat, growing from 100 to 1,300 input tokens. Only the thin top slice of each bar is the new message. The rest is history that is sent, and billed, again.">
  <path class="ink hl" d="M40 180 L40 170 L84 170 L84 180 Z"/>
  <path class="ink" d="M116 180 L116 150 L160 150 L160 180 Z"/>
  <path class="ink hl" d="M116 150 L116 140 L160 140 L160 150 Z"/>
  <path class="ink" d="M192 180 L192 120 L236 120 L236 180 Z"/>
  <path class="ink hl" d="M192 120 L192 110 L236 110 L236 120 Z"/>
  <path class="ink" d="M268 180 L268 90 L312 90 L312 180 Z"/>
  <path class="ink hl" d="M268 90 L268 80 L312 80 L312 90 Z"/>
  <path class="ink" d="M344 180 L344 60 L388 60 L388 180 Z"/>
  <path class="ink hl" d="M344 60 L344 50 L388 50 L388 60 Z"/>
  <g font-size="16" text-anchor="middle">
    <text x="62" y="162">100</text><text x="138" y="132">400</text><text x="214" y="102">700</text><text x="290" y="72">1,000</text><text x="366" y="42">1,300</text>
  </g>
  <g font-size="15" text-anchor="middle">
    <text x="62" y="200" class="soft">turn 1</text><text x="138" y="200" class="soft">turn 2</text><text x="214" y="200" class="soft">turn 3</text><text x="290" y="200" class="soft">turn 4</text><text x="366" y="200" class="soft">turn 5</text>
  </g>
  <text x="20" y="228" font-size="17">top slice = the new message. the rest = sent again.</text>
</svg>
</figure>

<predict-q id="p-total" kind="choice">

The bars show the input of turns 1 to 5: 100, 400, 700, 1,000 and 1,300 tokens. The user typed five messages of 100 tokens. How many input tokens were billed over the five turns?

- 500
- 1,300
- <span data-correct>3,500</span>

<div slot="reveal">

**3,500:** add the bars. Each one is a separate request with its own bill. The user typed 500 tokens and you paid for 3,500. Over ten turns it is 14,500. A chat twice as long costs about four times as much input.

</div>
</predict-q>

**3. Some tokens you never see, and some cost less.** (The box at the top already showed a fourth thing: Hindi and code take more tokens than English for the same text.)

- **[[Reasoning tokens|reasoning-tokens]].** Many current models think before they answer. The thinking is hidden from you and billed as output.
- **Cached input.** When the start of a request exactly repeats a recent one, that part is billed at a small fraction of the input price: 5% on Claude Sonnet 5.6. This is [[prompt caching|prompt-caching]].
- **Batch.** If nobody is waiting for the answer, a [[batch API|batch-api]] returns it later for half the price.

<predict-q id="p-attack" kind="choice">

Your feature sends Claude Sonnet 5.6 the same 4,000 tokens of instructions on every request, then a short question. The answer is 50 tokens. The bill is too high. What do you attack first?

- Ask for shorter answers: output costs 5 times more per token
- <span data-correct>Cache the instructions</span>
- Send the requests as a batch

<div slot="reveal">

**Cache the instructions.** Price the two lines before you choose. Input: 4,000 × $2 ÷ 1,000,000 = $0.008. Output: 50 × $10 ÷ 1,000,000 = $0.0005. Input is 94% of the bill, so shorter answers can save 6% at most. Cached, the instructions cost 5% of $0.008, which is $0.0004, and the request falls from $0.0085 to about $0.0009.

Batch would halve the bill, but only if nobody is waiting for the answer. The rule: find the bigger line in dollars, then attack that one.

</div>
</predict-q>

This is metered billing, like a cloud bill, with three differences. The unit is not bytes: one message can be 32 tokens or 48, and a different number on another model. Direction changes the price: on the models in this lesson's table, what the model writes costs 5 times what it reads. And there are no sessions: you pay again, on every request, for context you already sent.

## Code along

Three short cells: one request, one chat, one month. Each has gaps marked `____`. Replace them with your code and press **Run**. A check tells you what it saw. Stuck? Press **Hint**.

### Step 1: the cost of one request

`PRICES` is the price table: US dollars per million tokens, read from the vendors' pricing pages on 25 December 2026.

<py-cell id="s2-cost" title="Step 1 · request_cost">
<script type="text/x-python" data-part="starter">
# US dollars per million tokens. Read from the vendors' pricing pages on 2026-12-25.
PRICES = {
    "claude-opus-5-6":   {"input": 4.00, "output": 20.00},
    "claude-sonnet-5-6": {"input": 2.00, "output": 10.00},
    "claude-haiku-5-5":  {"input": 0.10, "output": 0.50},    # for prompts up to 100,000 tokens
    "gpt-6.2-sol":       {"input": 2.00, "output": 10.00},
    "gpt-6-luna":        {"input": 0.10, "output": 0.50},
}

def request_cost(model, input_tokens, output_tokens):
    price = PRICES[model]
    return ____

usd = request_cost("claude-sonnet-5-6", 1_000, 300)
print(f"${usd:.4f}")
</script>
<script type="text/x-python" data-part="solution">
# US dollars per million tokens. Read from the vendors' pricing pages on 2026-12-25.
PRICES = {
    "claude-opus-5-6":   {"input": 4.00, "output": 20.00},
    "claude-sonnet-5-6": {"input": 2.00, "output": 10.00},
    "claude-haiku-5-5":  {"input": 0.10, "output": 0.50},    # for prompts up to 100,000 tokens
    "gpt-6.2-sol":       {"input": 2.00, "output": 10.00},
    "gpt-6-luna":        {"input": 0.10, "output": 0.50},
}

def request_cost(model, input_tokens, output_tokens):
    price = PRICES[model]
    return (input_tokens * price["input"] + output_tokens * price["output"]) / 1_000_000

usd = request_cost("claude-sonnet-5-6", 1_000, 300)
print(f"${usd:.4f}")
</script>
<script type="text/x-python" data-part="check">
_c = request_cost("claude-sonnet-5-6", 1_000, 300)
assert isinstance(_c, (int, float)), f"request_cost should return a number of dollars. You returned {_c!r}."
_near = lambda a, b: abs(a - b) < 1e-9
assert not _near(_c, 2000.003), "You got $2000.003. Only the output line was divided by a million: division happens before addition. Put brackets around the whole sum, then divide."
assert not _near(_c, 5000), "You got $5000 for one small request. The prices are per MILLION tokens: divide the total by 1_000_000."
assert not _near(_c, 5), "You got $5 for one small request. The prices are per million tokens, not per thousand: divide by 1_000_000."
assert not _near(_c, 0.0026), "You got $0.0026. Both lines were charged at the input price. Output has its own price: output_tokens * price['output']."
assert not _near(_c, 0.013), "You got $0.013. Both lines were charged at the output price. Input has its own price: input_tokens * price['input']."
assert not _near(_c, 0.0106), "You got $0.0106. The two prices are swapped: input tokens were charged at the output price. It should be input_tokens * price['input'] + output_tokens * price['output']."
assert not _near(_c, 0.002), "You got $0.002. That is only the input line. Add the output line: output_tokens * price['output']."
assert not _near(_c, 0.003), "You got $0.003. That is only the output line. Add the input line: input_tokens * price['input']."
assert _near(_c, 0.005), f"request_cost('claude-sonnet-5-6', 1000, 300) should be 0.005: $0.002 for input plus $0.003 for output. You returned {_c!r}."
assert _near(request_cost("claude-haiku-5-5", 0, 1_000_000), 0.5), f"A million output tokens on claude-haiku-5-5 should cost $0.50. You returned {request_cost('claude-haiku-5-5', 0, 1_000_000)!r}. Read the prices from PRICES[model], not from fixed numbers."
</script>
<div data-hint>Two lines, added: input tokens times the input price, and output tokens times the output price.</div>
<div data-hint><code>price["input"]</code> and <code>price["output"]</code> are dollars per <em>million</em> tokens. Divide the sum by <code>1_000_000</code>.</div>
</py-cell>

### Step 2: a ten-turn chat

The mistake from the first question, in code. `history` is what the conversation already holds. Every turn sends it again, with the new message on the end.

<py-cell id="s3-chat" title="Step 2 · chat_cost" needs="s2-cost">
<script type="text/x-python" data-part="starter">
def chat_cost(model, turns, user_tokens, reply_tokens, system_tokens=0):
    total = 0.0
    history = system_tokens                    # what the conversation already holds
    for turn in range(1, turns + 1):
        input_tokens = ____                    # everything so far, plus the new user message
        total += request_cost(model, input_tokens, reply_tokens)
        print(f"turn {turn:2}: {input_tokens:5} tokens in, {reply_tokens} out")
        history = ____                         # everything that must be sent again next turn
    return total

usd = chat_cost("claude-sonnet-5-6", 10, 100, 200)
print(f"ten turns: ${usd:.4f}")
</script>
<script type="text/x-python" data-part="solution">
def chat_cost(model, turns, user_tokens, reply_tokens, system_tokens=0):
    total = 0.0
    history = system_tokens                    # what the conversation already holds
    for turn in range(1, turns + 1):
        input_tokens = history + user_tokens   # everything so far, plus the new user message
        total += request_cost(model, input_tokens, reply_tokens)
        print(f"turn {turn:2}: {input_tokens:5} tokens in, {reply_tokens} out")
        history = input_tokens + reply_tokens  # everything that must be sent again next turn
    return total

usd = chat_cost("claude-sonnet-5-6", 10, 100, 200)
print(f"ten turns: ${usd:.4f}")
</script>
<script type="text/x-python" data-part="check">
import contextlib, io
def _quiet(*args, **kwargs):
    with contextlib.redirect_stdout(io.StringIO()):
        return chat_cost(*args, **kwargs)
_near = lambda a, b: abs(a - b) < 1e-9
_c = _quiet("claude-sonnet-5-6", 10, 100, 200)
assert isinstance(_c, (int, float)), f"chat_cost should return the total in dollars. You returned {_c!r}."
assert not _near(_c, 0.022), "You got $0.0220. That is ten separate requests with no history: every turn sent only the new 100-token message. Each turn must send everything so far: input_tokens = history + user_tokens."
assert not _near(_c, 0.031), "You got $0.0310. The user's messages pile up, but the model's replies are missing from the history. The replies are sent back too: history = input_tokens + reply_tokens."
assert not _near(_c, 0.047), "You got $0.0470. Turn 1 sent 0 tokens: the new user message was left out of the input. input_tokens = history + user_tokens."
assert not _near(_c, 0.04), "You got $0.0400. The replies pile up, but the user's earlier messages are missing from the history. Everything that was sent goes back too: history = input_tokens + reply_tokens."
assert not _near(_c, 0.0256), "You got $0.0256. history holds only the last reply. It must hold the whole conversation so far: history = input_tokens + reply_tokens."
assert _near(_c, 0.049), f"Ten turns of 100 tokens in and 200 out should cost $0.0490: 14,500 input tokens and 2,000 output tokens. You returned {_c!r}. Turn 2 should send 400 tokens and turn 10 should send 2,800."
_s = _quiet("claude-sonnet-5-6", 10, 100, 200, system_tokens=500)
assert _near(_s, 0.059), f"With a 500-token system prompt, every one of the ten turns sends 500 more tokens, so the total should be $0.0590. You returned {_s!r}."
</script>
<div data-hint>This turn's input is the conversation so far plus the new message: <code>history + user_tokens</code>.</div>
<div data-hint>After the model answers, the conversation holds what was just sent and the reply: <code>input_tokens + reply_tokens</code>.</div>
</py-cell>

Ten separate requests would cost $0.022. The chat costs $0.049, and more than half of it is input. `system_tokens` is the [[system prompt|system-prompt]], the app's fixed instructions to the model. It is sent on every turn too: 500 tokens of it add 5,000 input tokens to this chat.

### Step 3: a month, with a margin

A monthly estimate is one request, times traffic, plus a margin for what a tidy estimate leaves out: retries, longer chats, counts that are themselves estimates. The function also reports which line dominates, because that tells you what to attack first. Output: ask for shorter answers or less thinking. Input: trim or cache the prompt. `rupees()` is supplied: it prints with Indian digit grouping.

<py-cell id="s4-month" title="Step 3 · monthly_estimate" needs="s2-cost">
<script type="text/x-python" data-part="setup">
def rupees(x):
    # Indian digit grouping: the last three digits, then groups of two. 139245 -> Rs 1,39,245.
    digits = str(round(x))
    head, tail = digits[:-3], digits[-3:]
    groups = []
    while len(head) > 2:
        groups.insert(0, head[-2:])
        head = head[:-2]
    if head:
        groups.insert(0, head)
    return "Rs " + ",".join(groups + [tail])
</script>
<script type="text/x-python" data-part="starter">
USD_INR = 92.83     # rupees per US dollar: Reserve Bank of India reference rate, 2026-12-24

def monthly_estimate(model, requests_per_day, input_tokens, output_tokens, margin=0.25, days=30):
    per_request = request_cost(model, input_tokens, output_tokens)
    base = ____                                 # a month in which nothing goes wrong
    budget = ____                               # the base, plus the margin on top
    output_usd = output_tokens * PRICES[model]["output"] / 1_000_000
    output_share = ____                         # the fraction of one request's cost that is output
    return {"base": base, "budget": budget, "output_share": output_share,
            "output_dominates": output_share > 0.5}

m = monthly_estimate("claude-sonnet-5-6", 10_000, 1_000, 300)
print(f"base   ${m['base']:>9,.2f}   {rupees(m['base'] * USD_INR)}")
print(f"budget ${m['budget']:>9,.2f}   {rupees(m['budget'] * USD_INR)}")
print(f"output is {m['output_share']:.0%} of each request. Output dominates: {m['output_dominates']}")
</script>
<script type="text/x-python" data-part="solution">
USD_INR = 92.83     # rupees per US dollar: Reserve Bank of India reference rate, 2026-12-24

def monthly_estimate(model, requests_per_day, input_tokens, output_tokens, margin=0.25, days=30):
    per_request = request_cost(model, input_tokens, output_tokens)
    base = per_request * requests_per_day * days    # a month in which nothing goes wrong
    budget = base * (1 + margin)                    # the base, plus the margin on top
    output_usd = output_tokens * PRICES[model]["output"] / 1_000_000
    output_share = output_usd / per_request         # the fraction of one request's cost that is output
    return {"base": base, "budget": budget, "output_share": output_share,
            "output_dominates": output_share > 0.5}

m = monthly_estimate("claude-sonnet-5-6", 10_000, 1_000, 300)
print(f"base   ${m['base']:>9,.2f}   {rupees(m['base'] * USD_INR)}")
print(f"budget ${m['budget']:>9,.2f}   {rupees(m['budget'] * USD_INR)}")
print(f"output is {m['output_share']:.0%} of each request. Output dominates: {m['output_dominates']}")
</script>
<script type="text/x-python" data-part="check">
_m = monthly_estimate("claude-sonnet-5-6", 10_000, 1_000, 300)
_near = lambda a, b: abs(a - b) < 1e-6
_b = _m["base"]
assert not _near(_b, 50), "base came out as $50. That is one day. Multiply by days as well."
assert not _near(_b, 0.15), "base came out as $0.15. That is one request a day for 30 days. Multiply by requests_per_day as well."
assert not _near(_b, 0.005), "base is the cost of a single request. Multiply by requests_per_day and by days."
assert _near(_b, 1500), f"base should be $1,500: $0.005 a request, 10,000 requests a day, 30 days. You returned {_b!r}."
_g = _m["budget"]
assert not _near(_g, 375), "budget came out as $375. That is only the margin. The budget is the base PLUS the margin: base * (1 + margin)."
assert not _near(_g, 1500.25), "budget came out as $1,500.25. You added 0.25 dollars. A margin of 0.25 means 25 percent more: base * (1 + margin)."
assert _near(_g, 1875), f"budget should be $1,875: the base of $1,500 plus 25 percent. You returned {_g!r}."
_s = _m["output_share"]
assert not _near(_s, 300 / 1300), "output_share came out as 0.23. You compared token counts: 300 of the 1,300 tokens are output. But output tokens cost more, so compare dollars: output_usd / per_request."
assert not _near(_s, 0.4), "output_share came out as 0.4. That is the input's share. The output's share is output_usd / per_request."
assert not _near(_s, 60), "output_share came out as 60. That is a percentage. Return the fraction, 0.6: output_usd / per_request, with no * 100."
assert _near(_s, 0.6), f"output_share should be 0.6: $0.003 of the $0.005. You returned {_s!r}. Use output_usd / per_request."
_t = monthly_estimate("claude-sonnet-5-6", 10_000, 1_000, 300, margin=0.10)
assert _near(_t["budget"], 1650), f"With margin=0.10 the budget should be $1,650. You returned {_t['budget']!r}. Use the margin argument, not a fixed 1.25: base * (1 + margin)."
_w = monthly_estimate("claude-sonnet-5-6", 10_000, 1_000, 300, days=7)
assert _near(_w["base"], 350), f"With days=7 the base should be $350. You returned {_w['base']!r}. Use the days argument, not a fixed 30."
_i = monthly_estimate("claude-sonnet-5-6", 100, 10_000, 100)
assert _i["output_dominates"] is False and _near(_i["output_share"], 1 / 21), f"With 10,000 tokens in and 100 out, output is under 5 percent of the cost. You returned {_i['output_share']!r}."
</script>
<div data-hint>Cost of one request, times requests in a day, times days.</div>
<div data-hint>A margin of 0.25 turns $100 into $125: multiply by <code>1 + margin</code>.</div>
<div data-hint><code>output_usd</code> is the dollars spent on output in one request. Its share is that divided by the whole request.</div>
</py-cell>

Only 23% of the tokens in that request are output, and 60% of the money. Token counts alone point you at the wrong line.

One more number belongs in every comparison of two models: the cost of one task that *worked*, not of one attempt. Go deeper has it, under "Price per token against price per task".

## Break it

<break-it id="b1">

**Experiment 1: break the rule of thumb.** Here is a line of JSON, the format programs use to pass data to each other. Guess first, then check.

```
{"order_id": "A-10293", "status": "shipped", "items": [{"sku": "PC-221", "qty": 1}]}
```

It is 84 characters, so characters ÷ 4 says 21 tokens.

<predict-q id="b1-p" kind="choice">

What is the real count?

- About 15: all that punctuation is cheap
- About 21: the rule holds
- <span data-correct>About 35</span>

</predict-q>

Now check it: copy the line and paste it into the box at the top of the page, with the real tokenizer loaded.

<div slot="why">

**35 tokens.** The estimate was 40% too low. Structure is made of small tokens. The order number `A-10293` alone is four (`A`, `-`, `102`, `93`), and the punctuation between each name and value is a token every time: `{"`, then `":`, then `",`.

Side by side: English 6% high, code 16% low, Hindi 23% low, JSON 40% low. On these four texts, where the rule is badly wrong it is too low, and real prompts are full of JSON, code and other languages. (On a very short text it can be too high: `hello` is 1 token and the rule says 2.) Estimate for a first guess. Before you promise a budget, count.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the tokens you cannot see.** You send Claude Opus 5.6 a 2,000-token prompt. The answer you read is 500 tokens. Before writing it, the model thought for 3,000 tokens that you were not shown.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 222" role="img" aria-label="An iceberg. Above the water line is the answer you see, 500 tokens. Below it is the hidden thinking, 3,000 tokens. Both are billed as output.">
  <path class="ink" d="M6 80 Q40 72 76 80 T146 80 T216 80 T294 80"/>
  <path class="ink" d="M112 78 L142 30 L172 78"/>
  <path class="ink hl" d="M92 86 L64 150 L122 196 L190 186 L222 132 L196 86"/>
  <text x="182" y="46" font-size="17">answer: 500</text>
  <text x="182" y="64" font-size="15" class="soft">you see this</text>
  <text x="104" y="134" font-size="18">thinking</text>
  <text x="112" y="158" font-size="18">3,000</text>
  <text x="14" y="208" font-size="16" class="soft">both billed as output</text>
</svg>
</figure>

<predict-q id="b2-p" kind="choice">

How much of the bill is the thinking?

- About 10%
- About half
- <span data-correct>About three quarters</span>

</predict-q>

<py-cell id="b2-cell" needs="s2-cost">
<script type="text/x-python" data-part="starter">
prompt_tokens, answer_tokens = 2_000, 500
price = PRICES["claude-opus-5-6"]                  # $4 in, $20 out per million tokens

for thinking in [0, 500, 3_000, 10_000]:
    usd = request_cost("claude-opus-5-6", prompt_tokens, thinking + answer_tokens)
    share = thinking * price["output"] / 1_000_000 / usd
    print(f"thinking {thinking:6}   bill ${usd:.3f}   thinking is {share:.0%} of it")
</script>
</py-cell>

<div slot="why">

**77%.** The prompt costs $0.008, the answer $0.010 and the thinking $0.060. Thinking is billed as output whether or not you are shown it. Anthropic, OpenAI and Google all document this. So `usage` says 3,500 output tokens for an answer of 500, and nothing in the text you got back tells you.

OpenAI's guide says a model may use "anywhere from a few hundred to tens of thousands of reasoning tokens" on one request. The last row is that case: 92% of the bill is text nobody read.

Two settings control it: the model's effort setting, which asks for less or more thinking, and the cap on output tokens, which covers thinking and answer together. Set the cap too low and the thinking can use it all, leaving no answer.

</div>
</break-it>

<break-it id="b4">

**Experiment 3: the retry you did not count.** Your code asks a model for JSON. If the JSON is broken it asks again, up to three times, and returns the one good reply. Your log records that reply's usage. Here the first two tries come back broken.

<predict-q id="b4-p" kind="choice">

Your log says this call cost $0.010. What was billed?

- $0.010: failed tries are free
- About $0.013: the failed tries were cut short
- <span data-correct>$0.030</span>

</predict-q>

<py-cell id="b4-cell" needs="s2-cost">
<script type="text/x-python" data-part="starter">
billed = []                                   # what the provider's meter saw

def fake_model(prompt_tokens, attempt):
    # Stands in for a real call. It writes 400 tokens every time. Its JSON is broken on tries 1 and 2.
    usage = {"input_tokens": prompt_tokens, "output_tokens": 400}
    billed.append(usage)
    return {"json_ok": attempt == 3, "usage": usage}

def ask_until_valid(prompt_tokens, max_attempts=3):
    for attempt in range(1, max_attempts + 1):
        reply = fake_model(prompt_tokens, attempt)
        if reply["json_ok"]:
            return reply                      # the caller sees one reply
    raise RuntimeError("no valid answer")

reply = ask_until_valid(3_000)
logged = request_cost("claude-sonnet-5-6", reply["usage"]["input_tokens"], reply["usage"]["output_tokens"])
real = sum(request_cost("claude-sonnet-5-6", u["input_tokens"], u["output_tokens"]) for u in billed)
print(f"your log says:  ${logged:.3f}")
print(f"the bill says:  ${real:.3f}   ({len(billed)} requests)")
</script>
</py-cell>

<div slot="why">

**$0.030, three times the log.** Each try was a complete request: the model read all 3,000 input tokens and wrote 400 output tokens every time. A reply that fails *your* check is still a reply the provider produced, and you pay for it.

The failure is silent. The feature works, and the dashboard built from that log shows one call per answer. You learn about it from the invoice. Two habits prevent it: record `usage` for every attempt, not only the one you return, and give every loop around a model a limit.

</div>
</break-it>

## In real models

The prices in this lesson will be out of date within months. These things will not be:

- **Tokens are the unit of everything.** Price is per million tokens. Speed is quoted in output tokens per second. Limits are tokens per request (the [[context window]]) and tokens per minute (the [[rate limit|rate-limit]]).
- **Input and output are priced apart, and output costs more.** Check which line dominates before you optimise anything.
- **You pay for what you send, every time you send it.** There are no sessions. History, system prompts and tool descriptions are billed on every request that carries them.
- **You also pay for tokens you never typed or read:** hidden thinking as output, and on the input side the text an app adds around your message.
- **The count depends on the model.** Each model family has its own tokenizer. Count with the vendor's counter for the exact model id, and treat `usage` on real responses as the truth.
- **Prices are data, not code.** Keep them in one table with the date you read them, as `PRICES` does. The same goes for the exchange rate.

### Where the counts come from

Every response from a model's API carries a `usage` field: the token counts the provider billed for that request. That field is the bill. Everything you compute before sending is a forecast of it.

The next cell makes one real request and prices it with your `request_cost` from step 1. Without a key, the [[stand-in]] answers. It is a small program made of rules, not a model, and its token counts are an estimate: characters ÷ 4, rounded up, the rule of thumb from the box at the top. With a key, the counts are the provider's own.

<right-now checked="2026-12-25">

**What this cell costs with a key.** It sends a few dozen input tokens at most and receives at most 1,024 output tokens. It calls the cheapest current model of your provider, `claude-haiku-5-5` or `gpt-6-luna`. Both cost $0.10 per million input tokens and $0.50 per million output tokens. So one run costs at most about $0.0005, which is ₹0.05, and usually far less. It is the only cell in this lesson that can spend money.

Sources: [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [OpenAI pricing](https://developers.openai.com/api/docs/pricing)

</right-now>

<api-key provider="anthropic"></api-key>

<py-cell id="m1-usage" title="Read the usage of a real response" needs="s2-cost" llm>
<script type="text/x-python" data-part="starter">
reply = chat([{"role": "user", "content": "What is 17 * 23?"}])
print("answer:", reply["text"])
print("from:  ", reply["model"])

usage = reply[____]                      # the token counts this request was billed for
print("usage: ", usage)

# Both default models cost the same as claude-haiku-5-5 in PRICES.
usd = request_cost("claude-haiku-5-5", usage[____], usage[____])
print(f"cost:   ${usd:.8f}")
</script>
<script type="text/x-python" data-part="solution">
reply = chat([{"role": "user", "content": "What is 17 * 23?"}])
print("answer:", reply["text"])
print("from:  ", reply["model"])

usage = reply["usage"]                   # the token counts this request was billed for
print("usage: ", usage)

# Both default models cost the same as claude-haiku-5-5 in PRICES.
usd = request_cost("claude-haiku-5-5", usage["input_tokens"], usage["output_tokens"])
print(f"cost:   ${usd:.8f}")
</script>
<script type="text/x-python" data-part="check">
assert isinstance(usage, dict) and {"input_tokens", "output_tokens"} <= set(usage), f'usage should be reply["usage"]: a dict with the keys input_tokens and output_tokens. Yours is {usage!r}.'
_in, _out = reply["usage"]["input_tokens"], reply["usage"]["output_tokens"]
_want = request_cost("claude-haiku-5-5", _in, _out)
_swapped = request_cost("claude-haiku-5-5", _out, _in)
assert not (_in != _out and abs(usd - _swapped) < 1e-15), f'You passed the counts in the wrong order. request_cost takes input first: usage["input_tokens"] ({_in}), then usage["output_tokens"] ({_out}).'
assert abs(usd - _want) < 1e-15, f'With {_in} tokens in and {_out} out, the cost should be {_want:.8f}. You got {usd!r}. Pass usage["input_tokens"] and usage["output_tokens"].'
</script>
<div data-hint>The reply is a dict. The counts are under the key <code>"usage"</code>.</div>
<div data-hint><code>usage</code> has two keys: <code>"input_tokens"</code> and <code>"output_tokens"</code>. <code>request_cost</code> wants them in that order.</div>
</py-cell>

With the stand-in you get 15 tokens in and 4 out. A real model counts the same question differently, and its output count includes any thinking it did, which you were not shown.

### Prices today

<right-now checked="2026-12-25">

**List prices, US dollars per million tokens, standard tier.** <claim-tag kind="documented"></claim-tag>

| Model | Input | Output | Cached input (read) | Batch: input / output |
|---|---|---|---|---|
| Claude Fable 5.2 | $8 | $40 | $0.20 | $4 / $20 |
| Claude Opus 5.6 | $4 | $20 | $0.20 | $2 / $10 |
| Claude Sonnet 5.6 | $2 | $10 | $0.10 | $1 / $5 |
| Claude Haiku 5.5 | $0.10 | $0.50 | $0.01 | $0.05 / $0.25 |
| GPT-6.3 Astra | $8 | $40 | $0.40 | $4 / $20 |
| GPT-6.2 Sol | $2 | $10 | $0.10 | $1 / $5 |
| GPT-6.1 Terra | $1 | $5 | $0.05 | $0.50 / $2.50 |
| GPT-6 Luna | $0.10 | $0.50 | $0.01 | $0.05 / $0.25 |
| Gemini Carbon | $4 | $20 | $0.20 | $2 / $10 |
| Gemini Helium | $1.50 | $7.50 | $0.075 | $0.75 / $3.75 |

- **Long prompts cost more on some models.** Claude Haiku 5.5's row is for prompts up to 100,000 tokens. Above that it is $0.50 in and $2.50 out. The GPT-6 rows are for requests up to 272,000 input tokens. Above that, OpenAI's higher "Long" rates apply to the whole request: $4 in and $15 out on GPT-6.2 Sol, for example, which is twice the input price and 1.5 times the output price. The calculator at the top switches to them. <claim-tag kind="documented"></claim-tag>
- **Batch** is half price on every row above, and it combines with the cache discount. OpenAI's and Google's batch tables list cached input at half its usual price too. Anthropic's batch table has no cached column, and its page says in words that the two discounts can be combined. <claim-tag kind="documented"></claim-tag>
- **Reading from the cache** costs 2.5% to 10% of the input price, depending on the model. **Writing to it** costs extra the first time: 1.25 times the input price for a 5-minute cache and 2 times for a 1-hour cache at Anthropic, and 1.25 times (30 minutes) or 2.5 times (12 hours) at OpenAI. Google's page says cache writes on Gemini 4 models will cost 1.25 times the input price from 12 January 2027. <claim-tag kind="documented"></claim-tag>
- **Thinking is billed as output by all three.** Anthropic: "Thinking has no separate price. The tokens that Claude uses to think are billed as output tokens, whether or not the response shows them." OpenAI: reasoning tokens "are billed as output tokens". Google's price tables label the line "Output price (including thinking tokens)". <claim-tag kind="documented"></claim-tag>
- **Rules of thumb for English, in each vendor's words.** OpenAI: "1 token is approximately 4 characters" and "three-quarters of a word". Google: "a token is equivalent to about 4 characters". Anthropic, for current models: "1M tokens is roughly 555k words", which is nearer half a word per token. So 1,000 English words are about 1,330 tokens by OpenAI's rule and about 1,800 by Anthropic's figure. <claim-tag kind="documented"></claim-tag>
- **Counting before you send.** Anthropic: `POST /v1/messages/count_tokens`, "free to use", and the result is "an estimate". OpenAI: `POST /v1/responses/input_tokens`, free. Google: a `count_tokens` call in its SDK, also free. Its billing page says such requests "are not billed, and they don't count against inference quota." <claim-tag kind="documented"></claim-tag>
- **Which tokenizer.** `o200k_base`, used in the box at the top, is the encoding OpenAI's `tiktoken` library maps to GPT-4o and the GPT-5 family. <claim-tag kind="documented"></claim-tag> OpenAI has not published which encoding GPT-6 uses. A third-party test found the first GPT-6 models gave the same counts as GPT-5 models, so it is probably the same one, unconfirmed. <claim-tag kind="inferred"></claim-tag> Anthropic publishes no tokenizer for its current Claude models, and Google none for its Gemini 4 models. <claim-tag kind="not-public"></claim-tag>
- **Rupees.** ₹92.8311 to one US dollar: the Reserve Bank of India's reference rate for 24 December 2026, the latest published on the day this was checked. This lesson rounds it to ₹92.83.

Sources: [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [Anthropic: thinking pricing](https://platform.claude.com/docs/en/build-with-claude/thinking/pricing) · [Anthropic: token counting](https://platform.claude.com/docs/en/build-with-claude/token-counting) · [OpenAI pricing](https://developers.openai.com/api/docs/pricing) · [OpenAI: reasoning models](https://developers.openai.com/api/docs/guides/reasoning) · [OpenAI: prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching) · [OpenAI: counting tokens](https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them) · [Gemini API pricing](https://aistudio.google.com/docs/pricing) · [Gemini: counting tokens](https://aistudio.google.com/docs/tokens) · [Gemini: billing](https://aistudio.google.com/docs/billing) · [Anthropic: models overview](https://platform.claude.com/docs/en/models/overview) · [tiktoken model table](https://github.com/openai/tiktoken/blob/main/tiktoken/model.py) · [tiktoken issue 608](https://github.com/openai/tiktoken/issues/608) · [RBI reference rate archive](https://www.rbi.org.in/scripts/ReferenceRateArchive.aspx)

</right-now>

### Two companies and the meter

Two companies met the meter from opposite sides. One was paying the bill, the other was sending it. Read the problem in the first card and write what you would do before you open the answer.

<wild-card id="vanta-cache-miss-fewer-tools" ask></wild-card>

<wild-card id="cursor-pricing-change"></wild-card>

The first card is a team that let its cache-hit rate fall. The [Messages](#/l/0-start/messages) lesson has a team that went the other way: ProjectDiscovery reports raising its cache-hit rate from 7% to 84% (the rate in the last ten days it measured), and that caching saved 59% of its model costs over the whole period. One rate went down and one went up. Both teams judged the result by the bill.

### What to do with this as an engineer

1. Count with the vendor's counter for the exact model id you will call, on real text from your product. Use characters ÷ 4 only for a first guess.
2. Write the estimate as a function with the prices and the exchange rate in a dated table. You will run it again next month.
3. Log `usage` for every request, including retries, with the name of the feature that made it.
4. Find the dominant line before optimising. Output or thinking: ask for less. Input: trim it, cache it, or stop resending it.
5. Compare models on cost per successful task, measured on your own task: what you pay for all the attempts, divided by the number that worked. Anthropic's pricing page gives the same advice: "Compare the cost per completed task". Go deeper has the arithmetic.

## Go deeper

### Why an output token costs more

The price gap follows how a model does its work. You saw the mechanism in [Run a tiny model](#/l/0-start/run-a-tiny-model): a model writes by running in a loop, and each run produces one token.

1. **Input is read in one go.** Every input token is known before the model starts, so it can work through all of them together.
2. **Output is written one token at a time.** Token 2 depends on token 1, which does not exist until the model has run once. A 300-token answer is 300 runs, one after another.
3. So an output token ties up the hardware for longer than an input token does.

OpenAI's latency guide describes the same split from the user's side: "A long prompt can delay the first token", and if an answer "starts quickly but takes too long to finish, inspect what the model generates". Input sets how long you wait for the first token. Output sets how long the rest takes.

No vendor page opened for this lesson says how its 5-to-1 ratio was chosen, so treat the mechanism as the usual explanation and not as a pricing formula. <claim-tag kind="inferred"></claim-tag> [Prefill and decode](#/l/7-inference/prefill-and-decode) in module 7 has you time both phases on your own model.

The same mechanism explains cached input. OpenAI's prompt caching guide says that while reading input the model "must calculate intermediate states", and that caching "preserves that state for a reusable prefix", so a later request "can reuse the saved state instead of processing those tokens again". The work is already done, so the price is low. The saved state belongs to an exact run of tokens from the start of the request. Change one early token and everything after it is new work again.

### The whole formula

The calculator at the top adds four things to the two-line bill. Put together:

```
input cost  = (fresh input × input price + cached input × cache-read price) ÷ 1,000,000
output cost = (visible output + reasoning) × output price ÷ 1,000,000
cost        = (input cost + output cost) × 0.5 if batch, else × 1
```

This leaves out the extra charge for writing to the cache, which the next section covers. Build it:

<py-cell id="d1-full" title="Exercise · the whole formula">
<script type="text/x-python" data-part="starter">
SONNET = {"input": 2.00, "output": 10.00, "cache_read": 0.10}     # claude-sonnet-5-6, dollars per million tokens

def full_request_cost(price, input_tokens, output_tokens, reasoning_tokens=0, cached_share=0.0, batch=False):
    cached = input_tokens * cached_share              # read from the cache
    fresh = ____                                      # the rest of the input, at full price
    billed_output = ____                              # everything the model wrote, seen and unseen
    usd = (fresh * price["input"] + cached * price["cache_read"] + billed_output * price["output"]) / 1_000_000
    return usd * (____ if batch else 1.0)

print(f"plain              ${full_request_cost(SONNET, 1_000, 300):.5f}")
print(f"80% cached         ${full_request_cost(SONNET, 1_000, 300, cached_share=0.8):.5f}")
print(f"2,000 of thinking  ${full_request_cost(SONNET, 1_000, 300, reasoning_tokens=2_000):.5f}")
print(f"batch              ${full_request_cost(SONNET, 1_000, 300, batch=True):.5f}")
</script>
<script type="text/x-python" data-part="solution">
SONNET = {"input": 2.00, "output": 10.00, "cache_read": 0.10}     # claude-sonnet-5-6, dollars per million tokens

def full_request_cost(price, input_tokens, output_tokens, reasoning_tokens=0, cached_share=0.0, batch=False):
    cached = input_tokens * cached_share              # read from the cache
    fresh = input_tokens - cached                     # the rest of the input, at full price
    billed_output = output_tokens + reasoning_tokens  # everything the model wrote, seen and unseen
    usd = (fresh * price["input"] + cached * price["cache_read"] + billed_output * price["output"]) / 1_000_000
    return usd * (0.5 if batch else 1.0)

print(f"plain              ${full_request_cost(SONNET, 1_000, 300):.5f}")
print(f"80% cached         ${full_request_cost(SONNET, 1_000, 300, cached_share=0.8):.5f}")
print(f"2,000 of thinking  ${full_request_cost(SONNET, 1_000, 300, reasoning_tokens=2_000):.5f}")
print(f"batch              ${full_request_cost(SONNET, 1_000, 300, batch=True):.5f}")
</script>
<script type="text/x-python" data-part="check">
_near = lambda a, b: abs(a - b) < 1e-9
_p = {"input": 2.00, "output": 10.00, "cache_read": 0.10}
assert _near(full_request_cost(_p, 1_000, 300), 0.005), f"With no options this is the two-line bill: $0.005. You returned {full_request_cost(_p, 1_000, 300)!r}."
_c = full_request_cost(_p, 1_000, 300, cached_share=0.8)
assert not _near(_c, 0.00508), "With 80% cached you got $0.00508, MORE than without a cache. The cached tokens were billed twice: once as cached and once at full price. fresh = input_tokens - cached."
assert _near(_c, 0.00348), f"With 80% of 1,000 input tokens cached: 200 at $2, 800 at $0.10 and 300 output at $10 is $0.00348. You returned {_c!r}."
_r = full_request_cost(_p, 1_000, 300, reasoning_tokens=2_000)
assert not _near(_r, 0.005), "2,000 reasoning tokens changed nothing. They are billed as output: billed_output = output_tokens + reasoning_tokens."
assert _near(_r, 0.025), f"With 2,000 reasoning tokens the output line is 2,300 tokens, so the total is $0.025. You returned {_r!r}."
_b = full_request_cost(_p, 1_000, 300, batch=True)
assert not _near(_b, 0.01), "Batch doubled the price. It is a discount: multiply by 0.5."
assert _near(_b, 0.0025), f"Batch is half price: $0.0025. You returned {_b!r}."
assert _near(full_request_cost(_p, 1_000, 300, reasoning_tokens=2_000, cached_share=0.8, batch=True), 0.01174), "All three together should give $0.01174: (200 × 2 + 800 × 0.10 + 2,300 × 10) ÷ 1,000,000, halved."
</script>
<div data-hint>If <code>cached</code> tokens came from the cache, the fresh ones are the input minus those.</div>
<div data-hint>Reasoning is output you were not shown. Add it to the visible output.</div>
<div data-hint>The batch discount is 50 percent.</div>
</py-cell>

Read the four numbers together. Caching 80% of the input saved 30% of this bill, because input was only 40% of it to begin with. Two thousand tokens of thinking multiplied it by five.

### When does a cache write pay for itself?

Writing to the cache costs more than plain input, and reading costs far less. Count in units of "sending these tokens once at the normal price". With a write at 1.25 and each read at 0.05:

1. No cache, 2 requests: 1 + 1 = **2**.
2. Cache, 2 requests: 1.25 for the write, 0.05 for the read = **1.30**.
3. So one read is enough to come out ahead.

With a 1-hour write at 2 times: after one read you have paid 2.05 against 2, slightly worse. After two reads, 2.10 against 3. Anthropic's pricing page states the result: "The 5-minute cache saves money after one read, and the 1-hour cache after two."

<py-cell id="d2-breakeven" title="Exercise · reads to break even">
<script type="text/x-python" data-part="starter">
def reads_to_break_even(write_multiplier, read_multiplier):
    # Costs are in units of "these tokens, sent once at the normal input price".
    for reads in range(1, 1000):
        with_cache = ____                 # one write, then `reads` cheap reads
        without_cache = ____              # the same tokens sent at full price every time
        if with_cache < without_cache:
            return reads
    return None

print("5-minute write, Sonnet 5.6:", reads_to_break_even(1.25, 0.05))
print("1-hour write, Sonnet 5.6:  ", reads_to_break_even(2.0, 0.05))
print("12-hour write, GPT-6.2 Sol:", reads_to_break_even(2.5, 0.05))
</script>
<script type="text/x-python" data-part="solution">
def reads_to_break_even(write_multiplier, read_multiplier):
    # Costs are in units of "these tokens, sent once at the normal input price".
    for reads in range(1, 1000):
        with_cache = write_multiplier + reads * read_multiplier   # one write, then `reads` cheap reads
        without_cache = 1 + reads                                 # the same tokens sent at full price every time
        if with_cache < without_cache:
            return reads
    return None

print("5-minute write, Sonnet 5.6:", reads_to_break_even(1.25, 0.05))
print("1-hour write, Sonnet 5.6:  ", reads_to_break_even(2.0, 0.05))
print("12-hour write, GPT-6.2 Sol:", reads_to_break_even(2.5, 0.05))
</script>
<script type="text/x-python" data-part="check">
_a = reads_to_break_even(1.25, 0.05)
assert _a is not None, "The cache never paid for itself, which cannot be right when a read costs 5% of a plain send. Check both sides. With a cache: the write once, then each read at read_multiplier (not at 1). Without: 1 + reads plain sends."
assert _a == 1, f"A 1.25x write and 0.05x reads beat plain sending after 1 read: 1.30 against 2. You returned {_a!r}. with_cache = write_multiplier + reads * read_multiplier, and without_cache = 1 + reads."
assert reads_to_break_even(2.0, 0.05) == 2, f"A 2x write needs 2 reads: 2.10 against 3. You returned {reads_to_break_even(2.0, 0.05)!r}. Check both sides: with_cache = write_multiplier + reads * read_multiplier, and without_cache = 1 + reads."
assert reads_to_break_even(2.0, 0.1) == 2 and reads_to_break_even(2.5, 0.05) == 2, "A 2x write with 0.1x reads, and a 2.5x write with 0.05x reads, both need 2 reads."
</script>
<div data-hint>With a cache you pay the write once, then <code>reads</code> reads at the read multiplier.</div>
<div data-hint>Without a cache, the first request and each of the <code>reads</code> later ones cost 1 each: <code>1 + reads</code>.</div>
</py-cell>

Caching has conditions. The cached part must be the start of the request and must match exactly. It expires, after minutes or hours. And there is a minimum size: 512 tokens on the current Claude models, up to 4,096 on older ones, 1,024 on GPT-5.6 and later, and 4,096 on Gemini 4. A shorter start is not cached. A system prompt that is sent on every request is the ideal case. [Prompt caching and semantic caching](#/l/12-production/prompt-and-semantic-caching) builds it.

### Why chat cost grows with the square of its length

Let a user message be `u` tokens and a reply `r` tokens, with no system prompt.

1. Turn `n` sends `n` user messages and `n − 1` replies: `n·u + (n − 1)·r`.
2. Add turns 1 to `N`. The user messages contribute `u × (1 + 2 + … + N)`, which is `u × N(N + 1) ÷ 2`.
3. The replies contribute `r × (0 + 1 + … + (N − 1))`, which is `r × N(N − 1) ÷ 2`.
4. For `N = 10`, `u = 100`, `r = 200`: 100 × 55 + 200 × 45 = 5,500 + 9,000 = **14,500**, the number from step 2 of the code.

Both terms contain `N²`. Double the length of a chat and its input roughly quadruples: 20 turns of the same chat send 59,000 input tokens, not 29,000.

This is why long conversations and [[agents|agent]] are expensive. An agent is a program that calls a model in a loop, and each call re-sends everything so far. It is also why caching suits them: the history is a start of the request that matches exactly, turn after turn. And it is why products shorten or summarise old turns. [Context window and token limits](#/l/0-start/context-window-and-limits) returns to that.

One more detail, for models that think. Anthropic documents that thinking kept in the conversation is "billed as input tokens" on later turns. So the 3,000 tokens of thinking from experiment 2 can be billed once as output, and then again as input on each turn that carries them.

### Price per token against price per task

A price list gives dollars per token. Three things it does not give decide which model is cheaper: how many tokens your text is, how much the model writes, and how often it gets the job done.

**More tokens for the same text.** Claude Opus 4.6 and Claude Opus 4.7 have the same list price today: $5 per million input tokens and $25 per million output tokens. You send the same long document to each.

<predict-q id="b3-p" kind="choice">

Is the input cost the same?

- Yes: same text, same price per token
- <span data-correct>No: the same text is a different number of tokens on each model</span>
- No: the newer model adds a surcharge

<div slot="reveal">

**No.** The price per token is equal, and the number of tokens is not. Claude 4.7 and later models use a newer tokenizer. Anthropic's docs say: "The same input text produces approximately 30 percent more tokens than on earlier models." If the document is 10,000 tokens for Opus 4.6, it is about 13,000 for Opus 4.7:

```
Opus 4.6    10,000 × $5 ÷ 1,000,000 = $0.050
Opus 4.7    13,000 × $5 ÷ 1,000,000 = $0.065
```

Before you compare two models' prices, count the same text on both, each with its own counter. For the same reason, never count Claude tokens with OpenAI's tokenizer, or the other way round.

</div>
</predict-q>

**More tokens for the same job.** One model writes longer answers or thinks for longer. OpenAI's help page says it directly: "A lower price per million tokens does not necessarily produce a lower total cost: models can tokenize the same text differently and generate different amounts of output or reasoning."

**More attempts for the same result.** A cheaper model that fails more often is not always cheaper. You pay for every attempt and keep only the ones that work, so the price that matters is the price of one success: the [[cost per successful task|cost-per-successful-task]].

<predict-q id="p-success" kind="choice">

Model A costs half as much per token as model B. On your task, A gets it right 40% of the time and B 90% of the time. (These rates are invented for the exercise.) Which is cheaper per successful task?

- A, because it is half the price
- <span data-correct>B</span>
- They cost the same

<div slot="reveal">

**B**, narrowly. Run the cell to see by how much.

</div>
</predict-q>

<py-cell id="s5-success" title="Exercise · cost_per_success">
<script type="text/x-python" data-part="starter">
def cost_per_success(cost_per_attempt, success_rate):
    # Out of 100 attempts at a 40% success rate, you pay for 100 and keep 40.
    return ____

# The same task on two models: 2,000 tokens in, 500 out. The success rates are invented.
cost_a = (2_000 * 1.00 + 500 * 5.00) / 1_000_000      # model A: $1 in, $5 out per million tokens
cost_b = (2_000 * 2.00 + 500 * 10.00) / 1_000_000     # model B: $2 in, $10 out per million tokens

print(f"per attempt:  A ${cost_a:.5f}   B ${cost_b:.5f}")
print(f"per success:  A ${cost_per_success(cost_a, 0.40):.5f}   B ${cost_per_success(cost_b, 0.90):.5f}")
</script>
<script type="text/x-python" data-part="solution">
def cost_per_success(cost_per_attempt, success_rate):
    # Out of 100 attempts at a 40% success rate, you pay for 100 and keep 40.
    return cost_per_attempt / success_rate

# The same task on two models: 2,000 tokens in, 500 out. The success rates are invented.
cost_a = (2_000 * 1.00 + 500 * 5.00) / 1_000_000      # model A: $1 in, $5 out per million tokens
cost_b = (2_000 * 2.00 + 500 * 10.00) / 1_000_000     # model B: $2 in, $10 out per million tokens

print(f"per attempt:  A ${cost_a:.5f}   B ${cost_b:.5f}")
print(f"per success:  A ${cost_per_success(cost_a, 0.40):.5f}   B ${cost_per_success(cost_b, 0.90):.5f}")
</script>
<script type="text/x-python" data-part="check">
_a = cost_per_success(0.0045, 0.40)
_near = lambda a, b: abs(a - b) < 1e-9
assert isinstance(_a, (int, float)), f"cost_per_success should return a number of dollars. You returned {_a!r}."
assert not _near(_a, 0.0018), "You multiplied: cost_per_success(0.0045, 0.40) came out as 0.0018, LESS than one attempt. Failing more often cannot make a success cheaper. Divide by the success rate."
assert not _near(_a, 0.0027), "You used 1 - success_rate and multiplied. Out of 100 attempts at 40% you pay 100 times the attempt cost and keep 40: cost_per_attempt / success_rate."
assert not _near(_a, 0.0075), "You divided by the failure rate. Divide by the success rate: cost_per_attempt / success_rate."
assert _near(_a, 0.01125), f"cost_per_success(0.0045, 0.40) should be 0.01125: 100 attempts cost $0.45 and give 40 successes. You returned {_a!r}."
assert _near(cost_per_success(0.009, 1.0), 0.009), "A model that always succeeds costs exactly one attempt per success."
</script>
<div data-hint>100 attempts cost <code>100 * cost_per_attempt</code>. They give <code>100 * success_rate</code> successes. Divide one by the other.</div>
</py-cell>

A is half the price per attempt and dearer per success: $0.01125 against $0.01000. You measure real success rates with an eval, a test set for a model's answers, in module 11. [Cost per request and per successful task](#/l/12-production/cost-per-successful-task) builds the full ledger.

A common design uses both models: send everything to the cheap one, check the result, and send only the failures to the strong one. With the numbers from the cell above, where A costs $0.0045 and succeeds 40% of the time and B costs $0.009:

```
cost per task = cost of A + (share A fails) × cost of B
              = 0.0045 + 0.60 × 0.009 = $0.0099
```

That looks like a saving against B's $0.009 an attempt, but count the successes. The pair succeeds on 94% of tasks: 40% from A, and 90% of the other 60% from B. So a success costs 0.0099 ÷ 0.94 = $0.0105, slightly more than B alone at $0.0100. It also only works if you can tell when A has failed.

If A succeeded 80% of the time, a task would cost 0.0045 + 0.20 × 0.009 = $0.0063 and 98% would succeed: $0.0064 a success. The whole decision turns on a success rate you have to measure. [Routing between cheap and strong models](#/l/12-production/routing-cheap-and-strong) builds this.

### Measure the rule of thumb

The box at the top showed how far characters ÷ 4 is from a real count. Here is the same measurement as code, so you can run it on samples from your own product. Python in the browser cannot run a vendor's tokenizer, so the counts are constants, counted in that box.

<py-cell id="s1-estimate" title="Exercise · estimate against count">
<script type="text/x-python" data-part="starter">
import math

# Counted on 2026-12-25 with o200k_base, the tokenizer in the box at the top.
SAMPLES = {
    "english": {"chars": 133, "tokens": 32},
    "hindi":   {"chars": 146, "tokens": 48},
    "code":    {"chars": 150, "tokens": 45},
}

def estimate(chars):
    # The rule of thumb: 4 characters per token. Part of a token is still billed as a token, so round up.
    return math.ceil(chars / 4)

def error_percent(estimated, real):
    # How far off, as a percentage of the real count. Negative means the estimate was too low.
    return ____

for name, s in SAMPLES.items():
    est = estimate(s["chars"])
    print(f"{name:8} estimate {est:3}   real {s['tokens']:3}   error {error_percent(est, s['tokens']):+.0f}%")
</script>
<script type="text/x-python" data-part="solution">
import math

# Counted on 2026-12-25 with o200k_base, the tokenizer in the box at the top.
SAMPLES = {
    "english": {"chars": 133, "tokens": 32},
    "hindi":   {"chars": 146, "tokens": 48},
    "code":    {"chars": 150, "tokens": 45},
}

def estimate(chars):
    # The rule of thumb: 4 characters per token. Part of a token is still billed as a token, so round up.
    return math.ceil(chars / 4)

def error_percent(estimated, real):
    # How far off, as a percentage of the real count. Negative means the estimate was too low.
    return (estimated - real) / real * 100

for name, s in SAMPLES.items():
    est = estimate(s["chars"])
    print(f"{name:8} estimate {est:3}   real {s['tokens']:3}   error {error_percent(est, s['tokens']):+.0f}%")
</script>
<script type="text/x-python" data-part="check">
assert estimate(133) == 34 and estimate(8) == 2, f"estimate was changed: estimate(133) should be 34 and estimate(8) should be 2. Press Reset to get it back: math.ceil(chars / 4)."
_p = error_percent(37, 48)
assert isinstance(_p, (int, float)) and not isinstance(_p, bool), f"error_percent should return a number. You returned {_p!r}."
assert not (76.5 < _p < 77.5), "error_percent(37, 48) returned about 77. That is the estimate as a share of the real count, not how far off it is. Take the difference first: (estimated - real) / real * 100."
assert not (22 < _p < 24), "error_percent(37, 48) came out as +22.9. The estimate, 37, is BELOW the real count, 48, so the error must be negative. Use (estimated - real), not (real - estimated)."
assert not (-0.24 < _p < -0.22), "error_percent(37, 48) returned -0.229. That is a fraction. Multiply by 100 to make it a percentage."
assert not (-30.5 < _p < -29), "error_percent(37, 48) returned about -29.7. You divided by the estimate. Divide by the real count: (estimated - real) / real * 100."
assert abs(_p - (-22.9167)) < 0.01, f"error_percent(37, 48) should be about -22.9: the estimate is 11 tokens short of 48. You returned {_p!r}. Use (estimated - real) / real * 100."
assert abs(error_percent(34, 32) - 6.25) < 0.01, f"error_percent(34, 32) should be +6.25. You returned {error_percent(34, 32)!r}."
</script>
<div data-hint>Start with the difference: <code>estimated - real</code>. For Hindi that is 37 − 48 = −11.</div>
<div data-hint>Make it a share of the real count, then a percentage: <code>(estimated - real) / real * 100</code>.</div>
</py-cell>

The rule is close on English and low on the other two. Low is the expensive direction: you promised a budget, and the invoice is bigger.

### The rupee view

Suppose you run a support bot for an Indian product. You are billed in dollars and you earn in rupees, so the estimate needs two more inputs, each with a date: the exchange rate, and the language your users write in.

Take the customer message from the box at the top. It is 32 tokens in English and 48 in Hindi on `o200k_base`: 1.5 times. That is one message, not a study. A November 2026 preprint measured 2,009 translated sentences and found Hindi needs 1.57 times the tokens of English on the same tokenizer, and Odia 5.01 times ([arXiv 2611.13058](https://arxiv.org/abs/2611.13058), not yet peer reviewed).

Now a five-turn chat with an 800-token English system prompt, on a model at $2 in and $10 out. Assume the reply grows by the same 1.5 times in Hindi:

| | User message | Reply | Input, 5 turns | Output, 5 turns | One chat | 100,000 chats a month |
|---|---|---|---|---|---|---|
| English | 32 | 150 | 5,980 | 750 | $0.01946 | ₹1,80,647 |
| Hindi | 48 | 225 | 6,970 | 1,125 | $0.02519 | ₹2,33,839 |

The Hindi bot costs 1.29 times the English one, not 1.5, because the system prompt is English in both. That is about ₹53,000 a month for the same product, serving the same number of people. The same preprint works a similar example on GPT-4o, with list prices from November 2026: a bot handling 100,000 chats a month at about ₹56,640 in English and ₹1,02,829 in Marathi, which it calls "estimates, not measured production costs".

Two cautions. These counts are from `o200k_base`, so a real estimate needs the counter of the model you will call. And the exchange rate moves: the reference rate was ₹92.37 on 18 December 2026 and ₹92.91 on 23 December, a change of 0.6% in three working days. Your bank's conversion fee and taxes are not on any price list either.

### Budgets, alerts and limits

An estimate tells you what should happen. Three things protect you when it does not.

- **A hard cap at the provider.** Anthropic's console lets you set a monthly spend limit, and when it is reached "requests return HTTP 400". That is a circuit breaker. Decide in advance what your product does when it opens. [Budgets and graceful failure](#/l/12-production/budgets-and-graceful-failure) covers that.
- **A cap on every request.** The output limit you pass with each request is the most a single answer can cost. It covers thinking too.
- **Alerts on tokens per request, not only on total spend.** Total spend rises when traffic rises, which is good news. Input tokens per request rising means prompts or histories are growing. Requests per user action rising means retries. [Alerts worth waking up for](#/l/12-production/alerts-worth-waking-for) builds these.

Rate limits are in tokens as well. Anthropic's are "measured in requests per minute (RPM), input tokens per minute (ITPM), and output tokens per minute (OTPM)". A feature can stay inside its budget and still be refused because it sent too many tokens in one minute. [Context window and token limits](#/l/0-start/context-window-and-limits) has you build a simulator for it.

### What else is on the meter

- **Tool descriptions.** When you give a model tools it can call, their names, descriptions and schemas are input tokens on every request. Anthropic also adds a tool-use system prompt of its own: 285 tokens on Claude Opus 5.6 and Sonnet 5.6.
- **Images, audio and files** are converted to tokens and billed as input.
- **Some tools have their own price.** Web search is $10 per 1,000 searches at Anthropic and $10 per 1,000 calls at OpenAI, plus the tokens of the results.
- **Region and speed options.** US-only processing is 1.1 times the price at Anthropic. Its fast mode doubles the token prices of Claude Opus 5.6.

All four are on the vendors' pricing pages, opened on 25 December 2026.

Optional viewing: in ["Let's build the GPT Tokenizer"](https://www.youtube.com/watch?v=zduSFxRajkE&t=350s) (20 February 2024), Karpathy's chapter "tokenization by example in a Web UI" starts at 5:50. It uses the same kind of box as the one at the top of this lesson.

### Common mistakes, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The bill is several times the estimate, and traffic matches the forecast | History re-sent on every turn was left out of the estimate | Plot input tokens per request against turn number |
| Output tokens in `usage` are far above the length of the answers | Reasoning tokens | Read the reasoning or thinking count inside `usage`. Try a lower effort setting |
| Cost rose after a model upgrade with the same prompts and the same list price | A different tokenizer | Count the same prompts under both model ids |
| The bill is two or three times what your own logs add up to | Retries or validation loops that log only the final attempt | Log `usage` on every attempt. Compare your request count with the provider's dashboard |
| Caching is on and the bill did not fall | Something near the start of the prompt changes on every request, such as a timestamp | Read the cached-token count in `usage`. Move the changing text to the end |
| The estimate was right for English users and low for everyone else | Characters ÷ 4 used on Hindi, code or JSON | Count real samples for each kind of text with the vendor's counter |
| Input tokens look tiny on a Claude request that sent a long prompt | With caching on, Anthropic's `input_tokens` leaves out the cached tokens. They are reported in separate fields | Add `cache_read_input_tokens` and `cache_creation_input_tokens`. At OpenAI, `input_tokens` already includes them |
| A cheap model made the feature more expensive | It fails more often, so there are more attempts per success | Compute cost per successful task |
| A rupee budget drifts with no change in usage | The exchange rate is written into the code | Make the rate an input with a date |

### Harder exercises

1. Extend `chat_cost` so that from turn 2 onward the history is read from the cache at the cache-read price and only the new tokens are written at 1.25 times the input price. Use a 2,000-token system prompt, so that the cached part is above the minimum size. How much does a ten-turn chat on Claude Sonnet 5.6 save?
2. Using the formula from "Why chat cost grows with the square of its length", find the number of turns at which input passes output as the larger line for `u = 100`, `r = 200` at $2 in and $10 out. Check it against `chat_cost`.
3. A nightly job classifies 1,000,000 support tickets on GPT-6 Luna. Each request is 2,000 tokens in and 5 tokens out: the same 1,500 tokens of instructions, then a 500-token ticket. Price it standard, then batch, then batch with the instructions read from the cache for all but the first ticket. (The instructions are above GPT-6 Luna's 1,024-token minimum. A 300-token prefix would not be cached at all.) Which change saves more?
4. Rewrite `monthly_estimate` to take a list of features, each with its own traffic and token counts, and return the features sorted by cost. Add a `turns` field and use `chat_cost` for the conversational ones.
5. `ask_until_valid` from experiment 3 retries up to three times. If each try succeeds 70% of the time, what is the expected number of tries per call, and the expected cost? What share of calls still end with no valid answer?

### Interview questions

**How do you estimate the monthly cost of a feature that calls a language model?**
Count input and output tokens for one representative request with the vendor's counter for the exact model. Multiply each by its price per million tokens and add. Multiply by requests per day and days. Then correct for what that misses: history re-sent in multi-turn use, system prompt and tool descriptions on every request, reasoning tokens billed as output, retries, and languages or formats that tokenize badly. Add a margin, and validate against `usage` from real traffic as soon as there is any.

**Why does a chatbot's cost grow faster than the number of messages?**
The model is stateless, so each turn sends the entire conversation. Turn `n` sends about `n` times one exchange, and the sum over `N` turns grows with `N²`. Prompt caching, truncating and summarising history are the fixes.

**The answer was 200 tokens. Why were we billed for 4,000 output tokens?**
Reasoning tokens. Models that think before answering bill the thinking as output whether or not it is shown. Look at the reasoning count in `usage`, lower the effort setting for routine requests, and remember that the output cap covers thinking too.

**Two models have the same price per million tokens. Will the same workload cost the same?**
Not necessarily. They may tokenize the same text into different counts, write answers of different lengths, think for different amounts, and succeed at different rates. Compare cost per successful task on your own data.

**When is prompt caching worth it, and what breaks it?**
When a long prefix repeats exactly across requests within the cache lifetime: system prompts, tool descriptions, documents, conversation history. A write costs more than plain input and a read far less, so it pays back after one or two reads. Anything that changes early in the prompt breaks it, because the cache matches from the first token.

**Why is characters ÷ 4 a bad way to budget?**
It is an average for English prose on one family of tokenizers. It runs low on code, JSON and most other languages, and each vendor's tokenizer gives a different count for the same text. It is fine for a first guess and wrong for a commitment.

**What would you log to keep the cost of a model feature under control?**
For every request, including retries: model id, feature name, input tokens, cached input tokens, output tokens, reasoning tokens, and whether the result was used. That makes cost per feature, cost per successful task and tokens per request computable, and it makes a silent retry loop visible.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="input tokens × input price + output tokens × output price, per million">

Write the formula for the cost of one request. Which line usually has the higher price per token?

<div slot="answer">

Input tokens × input price ÷ 1,000,000, plus output tokens × output price ÷ 1,000,000. Prices are per million tokens. Output costs more per token: 5 times more on the models in this lesson's table.

</div>
</recall-q>
<recall-q id="r2" answer="1000">

In a chat, every user message is 100 tokens and every reply is 200 tokens. How many input tokens does turn 4 send, and why?

<div slot="answer">

1,000: four user messages (400) and the three replies so far (600). The model keeps nothing between requests, so the app sends the whole conversation again on every turn, and all of it is billed.

</div>
</recall-q>
<recall-q id="r3">

The answer you received is 500 tokens long. The response's `usage` says 3,500 output tokens. What happened, and what do you pay for?

<div slot="answer">

The model thought for 3,000 tokens before answering. Thinking is hidden or summarised, and it is billed as output at the output price. You pay for all 3,500. `usage` is the only place that shows it.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-pricing,openai-pricing,gemini-pricing,anthropic-token-counting,openai-counting-tokens-help,openai-tokenizer-tool,tiktokenizer,anthropic-thinking-pricing,anthropic-prompt-caching,openai-prompt-caching,vanta-cache-miss-post,projectdiscovery-prompt-caching-post,indic-token-tax-preprint,rbi-reference-rate,karpathy-gpt-tokenizer-video"></res-list>
