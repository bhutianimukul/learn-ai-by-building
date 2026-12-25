---
id: 8-building/first-api-call
title: Your first API call
build: One request built by hand, every field of the reply read, and an ask() function that checks the stop reason before it trusts the text.
minutes: 20
moving: true
checked: 2026-12-25
review_after: 2027-01-24
needs: ["messages-list", "token-pricing", "stateless-api"]
widget: first-api-call
sources:
  - Anthropic, API overview | https://platform.claude.com/docs/en/api/overview | opened 2026-12-25
  - Anthropic, Create a Message (API reference) | https://platform.claude.com/docs/en/api/messages/create | opened 2026-12-25
  - Anthropic, Get started with Claude | https://platform.claude.com/docs/en/get-started | opened 2026-12-25
  - Anthropic, Get your Claude API key | https://platform.claude.com/docs/en/get-api-key | opened 2026-12-25
  - Anthropic, Developer API keys | https://platform.claude.com/docs/en/manage-claude/api-keys | opened 2026-12-25
  - Anthropic, Authentication | https://platform.claude.com/docs/en/manage-claude/authentication | opened 2026-12-25
  - Anthropic, Rate limits | https://platform.claude.com/docs/en/api/rate-limits | opened 2026-12-25
  - Anthropic, Claude API errors | https://platform.claude.com/docs/en/api/errors | opened 2026-12-25
  - Anthropic, Stop reasons and fallback | https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons | opened 2026-12-25
  - Anthropic, Refusals and fallback | https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback | opened 2026-12-25
  - Anthropic, API versions | https://platform.claude.com/docs/en/api/versioning | opened 2026-12-25
  - Anthropic, Python SDK | https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/python | opened 2026-12-25
  - Anthropic, Message threads | https://platform.claude.com/docs/en/build-with-claude/message-threads | opened 2026-12-25
  - Anthropic, Token counting | https://platform.claude.com/docs/en/build-with-claude/token-counting | opened 2026-12-25
  - Anthropic, Claude Haiku 5.5 | https://platform.claude.com/docs/en/models/haiku-5-5/overview | opened 2026-12-25
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-25
  - Anthropic, Effort | https://platform.claude.com/docs/en/build-with-claude/effort | opened 2026-12-25
  - Anthropic, Workspaces | https://platform.claude.com/docs/en/manage-claude/workspaces | opened 2026-12-25
  - OpenAI, Rate limits | https://developers.openai.com/api/docs/guides/rate-limits | opened 2026-12-25
  - OpenAI, Pricing | https://developers.openai.com/api/docs/pricing | opened 2026-12-25
  - OpenAI, API overview (reference) | https://developers.openai.com/api/reference/overview | opened 2026-12-25
  - OpenAI, Create a model response (API reference) | https://developers.openai.com/api/reference/resources/responses/methods/create | opened 2026-12-25
  - OpenAI, Developer quickstart | https://developers.openai.com/api/docs/quickstart | opened 2026-12-25
  - OpenAI, Spend limits | https://developers.openai.com/api/docs/guides/spend-limits | opened 2026-12-25
  - OpenAI, API keys and service accounts | https://developers.openai.com/api/docs/guides/api-keys | opened 2026-12-25
  - OpenAI, Production best practices | https://developers.openai.com/api/docs/guides/production-best-practices | opened 2026-12-25
  - OpenAI, Error codes | https://developers.openai.com/api/docs/guides/error-codes | opened 2026-12-25
  - OpenAI, Migrate to the Responses API | https://developers.openai.com/api/docs/guides/migrate-to-responses | opened 2026-12-25
  - OpenAI, Assistants migration guide | https://developers.openai.com/api/docs/assistants/migration | opened 2026-12-25
  - OpenAI, Deprecations | https://developers.openai.com/api/docs/deprecations | opened 2026-12-25
  - OpenAI, GPT-6 Luna | https://developers.openai.com/api/docs/models/gpt-6-luna | opened 2026-12-25
  - OpenAI Help Center, Best practices for API key safety | https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety | opened 2026-12-25
  - Reserve Bank of India, Reference Rate Archive | https://www.rbi.org.in/scripts/ReferenceRateArchive.aspx | rate for 2026-12-24, opened 2026-12-25
  - Grab, Grab AI Gateway: Connecting Grabbers to multiple GenAI providers | https://engineering.grab.com/grab-ai-gateway | 2025-02-19
---

A model you can build on is an HTTP [[endpoint]]. You send it JSON: which model, the messages, and a limit on the length of the reply. The limit is counted in [[tokens|token]]: pieces of text, each a word or part of a word. You get JSON back. The answer is one field of that JSON. The other fields tell you whether to trust the answer, what it cost, and what to do next. In this lesson you build one request by hand, read every field of the reply, and wrap the call in a function that is safe to leave running. The rest of module 8 is built on this one call.

### Before you spend anything

**You do not need a key.** Everything on this page works with **the stand-in**: a few hundred lines of rules in Python, not a neural network. It gets the same request body a real model gets and answers in the same JSON shape.

- It **can** show: the exact request, the fields of a reply, a reply cut off by the output limit, and a request for a tool.
- It **cannot** show: anything that happens on a network (a status code, headers, a wrong key, a rate limit), a refusal, or real token counts. Its counts are characters divided by 4.

Where it cannot show something, this page prints JSON copied from the vendors' documentation and says so.

The makers of this site tested this page with the stand-in only. We had no key, so the path with a real key is untested: it follows the vendors' documentation.

**If you want a real model**, open the box below: it has the cost and the steps. A real key costs at least $5 up front. With no key, leave it closed.

<details>
<summary><strong>A real key: what it costs, and how to cap it</strong></summary>

<right-now checked="2026-12-25">

**Which model your key reaches.** The cells call Claude Haiku 5.5 only, and only with an Anthropic key. An OpenAI key is used only by the request builder in Play, for GPT-6 Luna. Each is its vendor's cheapest current model, and both cost **$0.10 per million input tokens and $0.50 per million output tokens** for requests of this size.

**You pay before the first call.** Anthropic: "The Claude API has no free tier or self-serve trial, and new accounts don't include free credits", and "The minimum purchase is $5 USD." At OpenAI, GPT-6 Luna is not offered on the free tier, and the first paid tier needs "$5 in total credit purchases". So a real key costs at least **$5** up front, which is more than our estimate for the whole module below.

- **This lesson:** about 40 calls from the cells, on Haiku 5.5. We assume about 100 input tokens a call, and each reply is capped at 200 output tokens. Worst case 40 × 200 = 8,000 output tokens ($0.004) and about 4,000 input tokens ($0.0004): **under half a cent, about ₹0.41.** The request builder also lets you pick a larger model. On Claude Opus 5.6 with the limit at 1,024, one call can cost about $0.02 (1,024 × $20 ÷ 1,000,000, our sum).
- **All of module 8:** 26 lessons. Allow each one 100 calls of 2,000 tokens in and the full 1,024 tokens out. That is 200,000 × $0.10 ÷ 1,000,000 = $0.02 of input and 102,400 × $0.50 ÷ 1,000,000 = $0.0512 of output: $0.0712 a lesson, **$1.85** for 26. One project classifies 10,000 tickets. At 500 tokens in and 50 out each, that adds $0.50 + $0.25 = $0.75. Total: about **$2.60, which is ₹241** at ₹92.83 to the dollar (the Reserve Bank of India's reference rate for 24 December 2026).

These are our estimates, made before the other lessons were written. Each lesson states its own cost. The price depends on the `model` field: the same module on Claude Opus 5.6 ($4 and $20) would be 40 times as much, about $104.

**A key with a cap, at Anthropic.** The steps as Anthropic's documentation gives them:

1. Buy credits on the Billing page (`platform.claude.com/spending/billing`): at least $5.
2. Open Spend limits (`platform.claude.com/spending/spend-limits`). Next to your organization's **Monthly spend limit**, click **Adjust limit** or **Set limit** and enter an amount, for example $5. Set the organization's limit first. The pages we read describe a cap for an organization or a workspace, not for one key, and say that a limit on the default workspace "might not count or stop some usage in that workspace".
3. Open the API keys page (`platform.claude.com/keys/api-keys`). Click **Create key**. "If the dialog first offers other ways to connect, click **Somewhere else**." Name the key, set **Expires**, and choose one workspace as its **Scope**. The page also describes a **Linked account** choice, which we did not look into. "The Console shows the full key only once."
4. When the cap is reached, requests return HTTP 400 with a message that starts "You have reached your specified API usage limits".

**A key with a cap, at OpenAI.** The steps as OpenAI's documentation gives them:

1. Buy credits in the organization's billing settings: $5 reaches the first paid tier.
2. Create a key at `platform.openai.com/api-keys`. The quickstart says "you need a supported mobile number for phone verification".
3. Edit the key. "Under **Monthly spend limit**, select **Set hard limit**", enter the amount in US dollars, and save. Here the cap can sit on the key itself.
4. When it is reached, requests return HTTP 429 with the code `api_key_spend_limit_exceeded`. OpenAI adds that "recorded spend can slightly exceed the configured amount". A spend *alert* only notifies you: traffic continues.

**What a cap does and does not do.** Both caps are monthly. A leaked key can then spend about that much in a month, not without limit. It is not an exact stop, so delete a leaked key as soon as you know.

**Not tested by us.** We read these steps today and did not click through them. We had no key, so no cell and no example on this page has had an answer from a real model.

Sources: [Claude Haiku 5.5](https://platform.claude.com/docs/en/models/haiku-5-5/overview) · [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna) · [Anthropic: Pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [Anthropic: Get your Claude API key](https://platform.claude.com/docs/en/get-api-key) · [Anthropic: Rate limits, "Setting your own spend limit"](https://platform.claude.com/docs/en/api/rate-limits) · [Anthropic: Workspaces](https://platform.claude.com/docs/en/manage-claude/workspaces) · [OpenAI: Developer quickstart](https://developers.openai.com/api/docs/quickstart) · [OpenAI: Rate limits](https://developers.openai.com/api/docs/guides/rate-limits) · [OpenAI: Spend limits](https://developers.openai.com/api/docs/guides/spend-limits) · [RBI reference rate](https://www.rbi.org.in/scripts/ReferenceRateArchive.aspx)

</right-now>

</details>

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 212" role="img" aria-label="A common mistake, crossed out: the key written in the code. The right version: the key lives in the environment, and the code only reads its name.">
  <text x="12" y="30" font-size="17" class="soft">in your code</text>
  <text x="12" y="58" font-size="19">key = "sk-ant-…"</text>
  <path class="ink no" d="M6 54 L204 44"/>
  <text x="214" y="58" font-size="16" class="soft">no</text>
  <path class="ink" d="M40 72 L40 98 M33 90 L40 100 L47 90"/>
  <text x="12" y="126" font-size="17" class="soft">in the environment</text>
  <text x="12" y="154" font-size="19">ANTHROPIC_API_KEY</text>
  <path class="ink hl" d="M10 163 Q100 171 208 161"/>
  <text x="12" y="192" font-size="16" class="soft">code reads only the name</text>
</svg>
</figure>

**Where a key must never go.** An [[API key|api-key]] is a password that spends your money. Anyone who has it can use it. Keep it out of:

- **source control**, including private repositories and notebooks;
- **code that runs in a browser or a phone app**, where every user can read it;
- **logs**, error messages and screenshots;
- **a prompt** or a chat message.

It lives in an environment variable on your machine, or in a secrets manager on a server. If it leaks, delete it in the console and make a new one. The box below is optional. It keeps a key in this page's memory and never saves it. Never type a key into a cell: cells are saved in your browser.

<api-key provider="anthropic"></api-key>

## Predict

<predict-q id="p-cut" kind="choice">

You ask a model for a 100-word summary and set the output limit to 20 tokens. The model has more to say than fits. What does the HTTP call return?

- An error with status 400: the limit was too small for the task
- <span data-correct>Status 200 and the first 20 tokens of the summary. A field beside the text says it was cut off</span>
- Status 200 and a shorter summary: the model writes to fit the limit

<div slot="reveal">

**Status 200, and a cut-off text.** The limit is enforced from outside: writing stops when the count is reached, often in the middle of a sentence. The call still succeeds. The only sign is a field next to the text, the [[stop reason|stop-reason]], which says `max_tokens` where a finished reply says `end_turn`.

So a successful call is not the same as a finished answer. Most of this lesson follows from that.

</div>
</predict-q>

## Play

This is a request builder. Change the model, the system prompt, the message or the output limit, and **The request** changes with you: the exact JSON, and the same call written as a `curl` command. The key in that command is a placeholder. Your real key is never shown.

<request-builder id="rb"></request-builder>

Three things to try, in this order:

1. Press **Send** as it is. In **The response**, click `stop_reason`, then `usage`, then `content`. Each field says what it is for.
2. Set **Output limit** to `5` and send again. Read the text, then the stop reason, then `output_tokens`.
3. Set the limit back to `200`, put `Always answer in UPPERCASE.` in **System prompt**, and send. Find the system prompt in the JSON. It is not inside `messages`.

With no key the stand-in answers, whatever the `model` field says. It can repeat text (`Say: …`) and do arithmetic.

Now watch your last request make the round trip. The steps inside the vendor are labelled Documented, Inferred or Not public, because nobody outside can see them.

<flow-player flow="round-trip" input-from="#rb" title="One request, there and back"></flow-player>

## The idea

### One POST

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="One request drawn as an envelope. Outside: POST to the messages URL, and three headers for who you are, which API version, and the format. Inside: the body, with model, max_tokens and messages.">
  <text x="12" y="24" font-size="16" class="soft">one request</text>
  <path class="ink" d="M14 36 h272 v200 h-272 Z"/>
  <text x="26" y="62" font-size="18">POST /v1/messages</text>
  <text x="26" y="90" font-size="16" class="soft">headers</text>
  <text x="96" y="90" font-size="16">who · version · format</text>
  <path class="ink hl" d="M26 104 h248 v120 h-248 Z"/>
  <text x="38" y="128" font-size="16" class="soft">body (JSON)</text>
  <text x="38" y="156" font-size="18">model</text>
  <text x="38" y="182" font-size="18">max_tokens</text>
  <text x="38" y="208" font-size="18">messages</text>
  <text x="170" y="156" font-size="15" class="soft">which one</text>
  <text x="170" y="182" font-size="15" class="soft">the limit</text>
  <text x="170" y="208" font-size="15" class="soft">the chat</text>
</svg>
</figure>

A call to a model is one HTTP `POST`. For Anthropic's API the address is `https://api.anthropic.com/v1/messages`, and three headers go with it: your key, the API version, and `content-type: application/json`. The body is JSON with three required fields:

```json
{
  "model": "claude-haiku-5-5",
  "max_tokens": 200,
  "messages": [{"role": "user", "content": "What is 17 * 23?"}]
}
```

`model` picks the model, and so the price. `max_tokens` is the [[output limit|max-output-tokens]]: the most tokens the reply may hold. `messages` is the conversation. A [[system prompt|system-prompt]] (the app developer's standing instructions) is a fourth field, `system`, when you have one.

<catch-up id="messages-list">

In this lesson: `messages` holds one message, the question. A longer chat is the same field with more items in it.

</catch-up>

Nothing in the body says which conversation this is. Each request stands alone.

<catch-up id="stateless-api">

In this lesson: that is why the body carries everything, every time. The endpoint has nothing of yours but this one request.

</catch-up>

### The reply is JSON, and the text is one field

This is the reply from Anthropic's own quickstart, with its long text shortened:

```json
{
  "model": "claude-opus-5-6",
  "id": "msg_013mHbppMPd2PrVJzGMZPt2D",
  "type": "message",
  "role": "assistant",
  "content": [
    {"type": "text", "text": "Here are some effective search strategies…"}
  ],
  "stop_reason": "end_turn",
  "stop_sequence": null,
  "stop_details": null,
  "usage": {"input_tokens": 21, "output_tokens": 305}
}
```

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 236" role="img" aria-label="The reply drawn as four boxes: which reply (id and model), content (the text, one field of four), stop_reason (may I use it?) and usage (what it cost). An arrow says: read stop_reason first, then the text.">
  <text x="12" y="24" font-size="16" class="soft">one reply, four things</text>
  <path class="ink" d="M14 36 h272 v34 h-272 Z M14 78 h272 v34 h-272 Z M14 162 h272 v34 h-272 Z"/>
  <path class="ink hl" d="M14 120 h272 v34 h-272 Z"/>
  <text x="26" y="59" font-size="17">id, model</text>
  <text x="150" y="59" font-size="15" class="soft">which reply</text>
  <text x="26" y="101" font-size="17">content</text>
  <text x="150" y="101" font-size="15" class="soft">the text</text>
  <text x="26" y="143" font-size="17">stop_reason</text>
  <text x="150" y="143" font-size="15" class="soft">may I use it?</text>
  <text x="26" y="185" font-size="17">usage</text>
  <text x="150" y="185" font-size="15" class="soft">what it cost</text>
  <text x="14" y="224" font-size="17">read stop_reason first</text>
</svg>
</figure>

Four things came back:

1. **Which reply this is**: `id` and `model`.
2. **The content**: a list of blocks, not a string. A text reply has one block of type `text`. Other blocks are not text, such as a request to run a tool.
3. **Why it stopped**: `stop_reason`, with two fields of detail that are `null` here.
4. **What it cost**: [[usage]], the token counts you are billed for.

<catch-up id="token-pricing">

In this lesson: this reply cost 21 input tokens and 305 output tokens. On Claude Opus 5.6, at $4 and $20 per million, that is $0.000084 + $0.0061 = about $0.0062.

</catch-up>

### Check the stop reason before you use the text

The text is safe to use for one stop reason only. Go deeper lists the values beyond these four.

| `stop_reason` | What happened | What your code does |
|---|---|---|
| `end_turn` | The model finished | Use the text |
| `max_tokens` | Cut off by the output limit | Do not use it as a finished answer. Raise the limit, or ask it to continue |
| `refusal` | A safety check declined the request | Show no partial text. Read `stop_details` for the reason |
| `tool_use` | The model wants you to run a function | Run it and send back the result. Go round again |

Anthropic's page on refusals says it in one line: "Check `stop_reason` before you read the content."

<predict-q id="p-refusal" kind="choice">

A safety check stops a reply halfway. What is the HTTP status of that response?

- 400, because the request broke a rule
- 403, forbidden
- <span data-correct>200, the same as a normal answer</span>

<div slot="reveal">

**200.** Anthropic's documentation: "The HTTP status is still 200, so error handlers and automatic retries don't catch it." A cut-off reply is a 200 as well. The status says the request was processed, not that there is an answer.

</div>
</predict-q>

### Two channels

<figure class="hand-note">
<svg viewBox="0 0 440 190" role="img" aria-label="Two channels. First the HTTP status. If it is not 200 there is no reply, only an error object: stop and read the error. If it is 200 there is a reply, and then stop_reason decides whether the text can be used.">
  <text x="12" y="28" font-size="17">1. HTTP status</text>
  <path class="ink" d="M150 22 L206 22 M198 16 L208 22 L198 28"/>
  <text x="216" y="28" font-size="17">not 200: no reply, an error</text>
  <path class="ink" d="M70 40 L70 78 M63 70 L70 80 L77 70"/>
  <text x="84" y="64" font-size="15" class="soft">200</text>
  <text x="12" y="106" font-size="17">2. stop_reason</text>
  <path class="ink" d="M150 100 L206 100 M198 94 L208 100 L198 106"/>
  <text x="216" y="106" font-size="17">not end_turn: do not use it</text>
  <path class="ink" d="M70 118 L70 150 M63 142 L70 152 L77 142"/>
  <text x="84" y="140" font-size="15" class="soft">end_turn</text>
  <text x="12" y="178" font-size="19">now the text</text>
  <path class="ink hl" d="M10 185 Q70 191 128 184"/>
</svg>
</figure>

A call can go wrong in two places.

**The request failed.** The [[status code|status-code]] is not 200 and no message comes back, only an error object: 401 for a bad key, 429 for a [[rate limit|rate-limit]], 400 for a body the API cannot accept.

**The request worked, and the answer is not whole.** The status is 200 and the stop reason says why.

It is like a database client that raises on a lost connection and also returns `rows` with `truncated: true`. You handle both, in different places. The comparison stops here: the same query twice gives the same rows. A model may give a different reply, and it charges for both.

## Code along

Three steps. Each cell has gaps marked `____`. Fill them and press **Run**.

The cells use Anthropic's format. `send(body)` is supplied: it makes the one `POST` and returns the response as a dict. With no key the stand-in answers, and the line under each cell says so. With an Anthropic key it calls Claude Haiku 5.5, whatever `model` you write, so a typo cannot cost you. An OpenAI key is not used here. Go deeper shows a `send()` you can run outside this page.

### Step 1: build the body

<py-cell id="s1-body" title="Step 1 · the request body is a dict" llm="anthropic">
<script type="text/x-python" data-part="setup">
def send(body):
    """One POST to the model's endpoint. Returns the response JSON as a dict."""
    def refuse(why):
        raise ValueError("send() did not post this body. " + why + " The real API would refuse it with status 400.")
    if not isinstance(body, dict):
        refuse(f"The body must be a dict. You passed a {type(body).__name__}.")
    for field in ("model", "max_tokens", "messages"):
        if field not in body:
            refuse(f'The body has no "{field}".')
    limit = body["max_tokens"]
    if isinstance(limit, bool) or not isinstance(limit, int):
        refuse(f'"max_tokens" must be a whole number such as 200. You passed {limit!r}, a {type(limit).__name__}.')
    if limit < 1:
        raise ValueError(f'send() did not post this body. On this page "max_tokens" must be 1 or more. You passed {limit}.')
    messages = body["messages"]
    if not isinstance(messages, list) or not messages:
        refuse(f'"messages" must be a list with at least one message in it. You passed {messages!r}.')
    for m in messages:
        if not isinstance(m, dict) or "role" not in m or "content" not in m:
            refuse(f'Each message is a dict with "role" and "content". This one is {m!r}.')
        if m["role"] not in ("user", "assistant"):
            refuse(f'A role is "user" or "assistant". You wrote {m["role"]!r}. A system prompt goes in the field "system", beside "messages".')
    extra = dict(system=body.get("system"), tools=body.get("tools"), max_tokens=limit)
    try:
        reply = chat(messages, provider="anthropic", **extra)
    except LLMError as e:
        if e.kind != "no_key":
            raise
        reply = chat(messages, provider="standin", **extra)
    return reply["raw"]
</script>
<script type="text/x-python" data-part="starter">
import json

question = "Say: Tokens are the unit of cost."

body = {
    "model": "claude-haiku-5-5",     # which model
    "max_tokens": ____,              # the output limit, in tokens: use 200
    "messages": [
        ____                         # one message: a dict with "role": "user" and "content": question
    ],
}

print(len(json.dumps(body)), "bytes of JSON")
response = send(body)                # one HTTP POST. With no key, the stand-in answers
pretty(response)                     # the whole response, every field
</script>
<script type="text/x-python" data-part="solution">
import json

question = "Say: Tokens are the unit of cost."

body = {
    "model": "claude-haiku-5-5",     # which model
    "max_tokens": 200,               # the output limit, in tokens
    "messages": [
        {"role": "user", "content": question}
    ],
}

print(len(json.dumps(body)), "bytes of JSON")
response = send(body)                # one HTTP POST. With no key, the stand-in answers
pretty(response)                     # the whole response, every field
</script>
<script type="text/x-python" data-part="check">
assert isinstance(body, dict), "body should be a dict."
assert body.get("model") == "claude-haiku-5-5", 'Leave "model" as "claude-haiku-5-5".'
assert body.get("max_tokens") == 200, f'Set "max_tokens" to 200. Yours is {body.get("max_tokens")!r}.'
_ms = body.get("messages")
assert isinstance(_ms, list) and len(_ms) == 1, f'"messages" should be a list with exactly one message. Yours has {len(_ms) if isinstance(_ms, list) else "no"} items.'
assert _ms[0].get("role") == "user", f'The message comes from you, so its role is "user". Yours is {_ms[0].get("role")!r}.'
assert _ms[0].get("content") == question, f'Put the variable question in "content". Yours is {_ms[0].get("content")!r}.'
assert "system" not in body or isinstance(body["system"], str), 'A system prompt is a string in the field "system".'
assert isinstance(response, dict) and "stop_reason" in response and "usage" in response, "response should be the dict that send(body) returned."
</script>
<div data-hint>The limit is a number, not a string: <code>200</code>.</div>
<div data-hint>A message is a dict with two keys: <code>{"role": "user", "content": question}</code>.</div>
<div data-hint>An error that starts <code>send() did not post this body</code> is this page's own check of your dict. It names the field to fix.</div>
</py-cell>

That dict, written as JSON, is the request body. (With a real key, this page's `send()` adds one field, `output_config`, which asks Haiku to think briefly, and sets `model` to Haiku.) Read what came back. With the stand-in, `content` holds one `text` block, `stop_reason` is `end_turn`, and `usage` says 19 input tokens and 7 output tokens (its estimate). `model` is the stand-in's name, and `why` is a field of its own that no real API sends. A real response also has `id`, `stop_sequence` and `stop_details`.

### Step 2: read the reply

Write the function that decides whether the text can be used. `REFUSAL` and `TOOL_CALL` are supplied: two responses copied from Anthropic's documentation, because the stand-in never refuses.

<py-cell id="s2-read" title="Step 2 · stop reason first, text second" llm="anthropic">
<script type="text/x-python" data-part="setup">
def send(body):
    """One POST to the model's endpoint. Returns the response JSON as a dict."""
    def refuse(why):
        raise ValueError("send() did not post this body. " + why + " The real API would refuse it with status 400.")
    if not isinstance(body, dict):
        refuse(f"The body must be a dict. You passed a {type(body).__name__}.")
    for field in ("model", "max_tokens", "messages"):
        if field not in body:
            refuse(f'The body has no "{field}".')
    limit = body["max_tokens"]
    if isinstance(limit, bool) or not isinstance(limit, int):
        refuse(f'"max_tokens" must be a whole number such as 200. You passed {limit!r}, a {type(limit).__name__}.')
    if limit < 1:
        raise ValueError(f'send() did not post this body. On this page "max_tokens" must be 1 or more. You passed {limit}.')
    messages = body["messages"]
    if not isinstance(messages, list) or not messages:
        refuse(f'"messages" must be a list with at least one message in it. You passed {messages!r}.')
    for m in messages:
        if not isinstance(m, dict) or "role" not in m or "content" not in m:
            refuse(f'Each message is a dict with "role" and "content". This one is {m!r}.')
        if m["role"] not in ("user", "assistant"):
            refuse(f'A role is "user" or "assistant". You wrote {m["role"]!r}. A system prompt goes in the field "system", beside "messages".')
    extra = dict(system=body.get("system"), tools=body.get("tools"), max_tokens=limit)
    try:
        reply = chat(messages, provider="anthropic", **extra)
    except LLMError as e:
        if e.kind != "no_key":
            raise
        reply = chat(messages, provider="standin", **extra)
    return reply["raw"]

# The refusal example from Anthropic's "Refusals and fallback" page.
REFUSAL = {
    "id": "msg_01XFDUDYJgAACzvnptvVoYEL", "type": "message", "role": "assistant", "model": "claude-opus-5-5",
    "content": [],
    "stop_reason": "refusal", "stop_sequence": None,
    "stop_details": {"type": "refusal", "category": "cyber",
                     "explanation": "This request was declined because it could enable cyber harm."},
    "usage": {"input_tokens": 412, "output_tokens": 0},
}
# The tool call example from Anthropic's "Handle tool calls" page.
TOOL_CALL = {
    "id": "msg_01Aq9w938a90dw8q", "type": "message", "role": "assistant", "model": "claude-opus-5-6",
    "content": [
        {"type": "text", "text": "I'll check the current weather in San Francisco for you."},
        {"type": "tool_use", "id": "toolu_01A09q90qw90lq917835lq9", "name": "get_weather",
         "input": {"location": "San Francisco, CA", "unit": "celsius"}},
    ],
    "stop_reason": "tool_use",
}
</script>
<script type="text/x-python" data-part="starter">
def text_of(response):
    """All the text blocks, joined. Blocks of other types are skipped."""
    return "".join(block["text"] for block in response["content"] if block["type"] == "text")

def read_reply(response):
    reason = response[____]                      # the field that says why the model stopped
    if reason == "end_turn":                     # finished
        return {"ok": True, "why": "finished", "text": text_of(response)}
    if reason == ____:                           # cut off by the output limit
        return {"ok": False, "why": "cut off", "text": text_of(response)}
    if reason == "refusal":                      # declined: a partial text must not be passed on
        return {"ok": False, "why": "refused", "text": ____}
    if reason == "tool_use":                     # it wants a function run first
        return {"ok": False, "why": "wants a tool", "text": ""}
    return {"ok": ____, "why": reason, "text": ""}   # a reason this code does not know: usable, or not?

ask_it = [{"role": "user", "content": "Say: Tokens are the unit of cost."}]
full = send({"model": "claude-haiku-5-5", "max_tokens": 200, "messages": ask_it})
short = send({"model": "claude-haiku-5-5", "max_tokens": 4, "messages": ask_it})

for name, response in [("limit 200", full), ("limit 4", short), ("refusal", REFUSAL), ("tool call", TOOL_CALL)]:
    print(f"{name:10}", read_reply(response))
</script>
<script type="text/x-python" data-part="solution">
def text_of(response):
    """All the text blocks, joined. Blocks of other types are skipped."""
    return "".join(block["text"] for block in response["content"] if block["type"] == "text")

def read_reply(response):
    reason = response["stop_reason"]             # the field that says why the model stopped
    if reason == "end_turn":                     # finished
        return {"ok": True, "why": "finished", "text": text_of(response)}
    if reason == "max_tokens":                   # cut off by the output limit
        return {"ok": False, "why": "cut off", "text": text_of(response)}
    if reason == "refusal":                      # declined: a partial text must not be passed on
        return {"ok": False, "why": "refused", "text": ""}
    if reason == "tool_use":                     # it wants a function run first
        return {"ok": False, "why": "wants a tool", "text": ""}
    return {"ok": False, "why": reason, "text": ""}  # a reason this code does not know: not usable

ask_it = [{"role": "user", "content": "Say: Tokens are the unit of cost."}]
full = send({"model": "claude-haiku-5-5", "max_tokens": 200, "messages": ask_it})
short = send({"model": "claude-haiku-5-5", "max_tokens": 4, "messages": ask_it})

for name, response in [("limit 200", full), ("limit 4", short), ("refusal", REFUSAL), ("tool call", TOOL_CALL)]:
    print(f"{name:10}", read_reply(response))
</script>
<script type="text/x-python" data-part="check">
def _r(reason, text="Some text."):
    return {"content": [{"type": "text", "text": text}], "stop_reason": reason, "usage": {"input_tokens": 9, "output_tokens": 3}}
_done = read_reply(_r("end_turn", "Paris."))
assert _done == {"ok": True, "why": "finished", "text": "Paris."}, f"A reply with the stop reason end_turn is finished, and its text can be used. You returned {_done}."
_cut = read_reply(_r("max_tokens", "The capital of Fr"))
assert _cut["why"] == "cut off", 'A reply that hit the output limit has the stop reason "max_tokens". Your function did not treat that value as cut off. (OpenAI calls its limit max_output_tokens. Anthropic uses max_tokens for both the limit and the stop reason.)'
assert _cut["ok"] is False and _cut["text"] == "The capital of Fr", f"A cut-off reply is not ok, and its partial text is kept so the caller can look at it. You returned {_cut}."
_no = read_reply(_r("refusal", "Sure, the first step is"))
assert _no["why"] == "refused" and _no["ok"] is False, f"A refusal is not ok. You returned {_no}."
assert _no["text"] == "", f'A refusal can arrive with a partial text. It must not reach the user, so return "" for it. You returned {_no["text"]!r}.'
_tool = read_reply(TOOL_CALL)
assert _tool["why"] == "wants a tool" and _tool["ok"] is False, f"A reply that asks for a tool is not a finished answer. You returned {_tool}."
_new = read_reply(_r("pause_turn"))
assert _new["ok"] is False, 'Your function called a reply with the stop reason "pause_turn" usable. Vendors add stop reasons. One your code has never seen must count as not ok, or a new kind of unfinished reply will pass as an answer.'
assert _new["why"] == "pause_turn", "For an unknown reason, keep the reason itself in why, so the log shows it."
</script>
<div data-hint>The field is called <code>"stop_reason"</code>. A <code>KeyError</code> means the response has no field with the name you wrote.</div>
<div data-hint>The limit you set is <code>max_tokens</code>, and the stop reason has the same name: <code>"max_tokens"</code>.</div>
<div data-hint>The last two gaps: a refusal passes on no text, <code>""</code>. An unknown reason is not usable: <code>False</code>.</div>
</py-cell>

With the stand-in, the limit of 4 gives `Tokens are the u`: cut off. The two requests differ in one number.

### Step 3: one function to call

Callers should not repeat that logic. Give them one function, `ask()`. It returns the text, the usage and the stop reason when the answer is usable, and raises one clear error when it is not. `read_reply` from step 2 is loaded for you. `LLMError` is what `send()` raises when the request itself fails.

<py-cell id="s3-ask" title="Step 3 · ask(): an answer, or a clear error" llm="anthropic" needs="s2-read">
<script type="text/x-python" data-part="starter">
class AskError(Exception):
    """There is no answer the caller can use. The message says why."""

def ask(question, max_tokens=200, system=None):
    body = {"model": "claude-haiku-5-5", "max_tokens": max_tokens,
            "messages": [{"role": "user", "content": question}]}
    if system:
        body["system"] = system
    try:
        response = send(body)
    except LLMError as e:                        # the request failed: no reply at all (401, 429, 500, a timeout)
        raise AskError(f"the request failed ({e.kind}, status {e.status}): {e.message}") from e
    result = read_reply(response)
    usage = response["usage"]
    if not result["ok"]:                         # a reply came back, and it is not a finished answer
        raise AskError(f"no usable answer: {____} after {usage['output_tokens']} output tokens (limit {max_tokens})")
    return {"text": result["text"], "usage": ____, "stop_reason": ____, "model": response["model"]}

print(ask("Say: Tokens are the unit of cost."))
try:
    ask("Say: Tokens are the unit of cost.", max_tokens=4)
except AskError as e:
    print("AskError:", e)
</script>
<script type="text/x-python" data-part="solution">
class AskError(Exception):
    """There is no answer the caller can use. The message says why."""

def ask(question, max_tokens=200, system=None):
    body = {"model": "claude-haiku-5-5", "max_tokens": max_tokens,
            "messages": [{"role": "user", "content": question}]}
    if system:
        body["system"] = system
    try:
        response = send(body)
    except LLMError as e:                        # the request failed: no reply at all (401, 429, 500, a timeout)
        raise AskError(f"the request failed ({e.kind}, status {e.status}): {e.message}") from e
    result = read_reply(response)
    usage = response["usage"]
    if not result["ok"]:                         # a reply came back, and it is not a finished answer
        raise AskError(f"no usable answer: {result['why']} after {usage['output_tokens']} output tokens (limit {max_tokens})")
    return {"text": result["text"], "usage": usage, "stop_reason": response["stop_reason"], "model": response["model"]}

print(ask("Say: Tokens are the unit of cost."))
try:
    ask("Say: Tokens are the unit of cost.", max_tokens=4)
except AskError as e:
    print("AskError:", e)
</script>
<script type="text/x-python" data-part="check">
_real_send = send
def _reply(reason, text, out):
    return {"model": "test-model", "content": [{"type": "text", "text": text}], "stop_reason": reason,
            "usage": {"input_tokens": 12, "output_tokens": out}}
try:
    def send(body):
        return _reply("end_turn", "Paris.", 3)
    _got = ask("What is the capital of France?")
    assert isinstance(_got, dict), "ask() should return a dict."
    assert _got.get("text") == "Paris.", f'ask() should return the text under "text". You returned {_got.get("text")!r}.'
    assert _got.get("usage") == {"input_tokens": 12, "output_tokens": 3}, f'"usage" should be the whole usage object of the response, both counts: response["usage"]. You returned {_got.get("usage")!r}.'
    assert _got.get("stop_reason") == "end_turn", f'"stop_reason" should be the stop reason from the response: response["stop_reason"]. You returned {_got.get("stop_reason")!r}.'
    def send(body):
        return _reply("max_tokens", "The capital of Fr", 5)
    try:
        _bad = ask("What is the capital of France?", max_tokens=5)
    except AskError as _e:
        assert "cut off" in str(_e), f'The error should say why there is no answer. For a cut-off reply the message should contain "cut off": put result["why"] in the gap. Yours says: {_e}'
        assert "The capital of Fr" not in str(_e), f'Put the reason in the message, result["why"], not the partial text. Yours says: {_e}'
    else:
        raise AssertionError(f"A cut-off reply should raise AskError. ask() returned {_bad!r} instead.")
    def send(body):
        raise LLMError(429, "rate_limit", "Too many requests or tokens in a short time.")
    try:
        ask("Hello")
    except AskError as _e:
        assert "429" in str(_e), f"A failed request should become an AskError that carries the status. Yours says: {_e}"
    else:
        raise AssertionError("A failed request should raise AskError.")
finally:
    send = _real_send
</script>
<div data-hint>The first gap is the reason in plain words, which <code>read_reply</code> already worked out: <code>result['why']</code>. A <code>NameError</code> for <code>reason</code> means you used a variable that exists only inside <code>read_reply</code>.</div>
<div data-hint>The other two come straight from the response: <code>usage</code> (or <code>response["usage"]</code>) and <code>response["stop_reason"]</code>.</div>
</py-cell>

The second call prints `AskError: no usable answer: cut off after 4 output tokens (limit 4)`: what went wrong, and which number to change.

One thing is left for production: a log line for every call, with the model, the stop reason, both token counts and the time taken. Never the key, and not the user's words. Go deeper has it as an exercise.

## Break it

<break-it id="b1">

**Experiment 1: a cut-off answer that looks finished.** The message asks for two sentences. The limit is 6 tokens.

<predict-q id="b1-p" kind="choice">

Look at the text that comes back. What will be wrong with it?

- It stops in the middle of a word, so anyone can see it was cut
- <span data-correct>It reads as a complete sentence, and the part that changed its meaning is gone</span>
- Nothing. Six tokens are enough for two short sentences

</predict-q>

<py-cell id="b1-cell" llm="anthropic" needs="s2-read">
<script type="text/x-python" data-part="starter">
limit = 6        # second run: change 6 to 60
body = {"model": "claude-haiku-5-5", "max_tokens": limit,
        "messages": [{"role": "user", "content": "Say: The refund is approved. It will not be paid until the form is signed."}]}
response = send(body)

print("text       :", repr(text_of(response)))
print("stop_reason:", response["stop_reason"])
print("usage      :", response["usage"])
print("read_reply :", read_reply(response)["why"])
</script>
</py-cell>

<div slot="why">

**The text says `The refund is approved.` and stops.** With the stand-in, 6 tokens are 24 characters, so the cut falls just after the first full stop and the space that follows it. Nothing in the text shows that a second sentence existed. A user who reads it has been told the opposite of the truth.

The only evidence is outside the text: `stop_reason` is `max_tokens`, and `output_tokens` equals the limit. Change `6` to `60` and run again: both sentences arrive and the stop reason is `end_turn`.

With a real key the cut lands somewhere else. It can come before any text at all. Claude Haiku 5.5 thinks by default: it writes reasoning before the answer, and that thinking counts towards the same limit. We have not run this with a real key.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a request the API will not accept.** This list ends with an assistant message instead of a question from the user.

<predict-q id="b2-p" kind="choice">

What is the stop reason of this call?

- `refusal`
- `end_turn`, with an empty text
- <span data-correct>There is none. No reply comes back, only an error</span>

</predict-q>

<py-cell id="b2-cell" llm="anthropic" needs="s2-read">
<script type="text/x-python" data-part="starter">
body = {"model": "claude-haiku-5-5", "max_tokens": 200,
        "messages": [
            {"role": "user", "content": "Say: hello"},
            {"role": "assistant", "content": "hello"},      # second run: put a # in front of this line
        ]}
try:
    response = send(body)
    print("a reply came back:", read_reply(response))
except LLMError as e:
    print("no reply. status:", e.status, "| kind:", e.kind)
    print("message:", e.message)
</script>
</py-cell>

<div slot="why">

**No reply came back, so there is no stop reason to read.** The request failed with status 400, and the only thing returned was an error that names the problem. Code that goes straight to `response["stop_reason"]` here has no `response`. (With no key, nothing went over a network: the stand-in's own check plays the part of the API. Anthropic documents a 400 for this request on Claude Haiku 5.5.)

Put a `#` in front of the assistant line and run again: now the list ends with the user, a reply arrives, and `read_reply` has something to read.

This is the first of the two places from The idea. Experiment 1 was the second. `ask()` turns each into an `AskError` that says which one happened.

</div>
</break-it>

## In real models

Anthropic's and OpenAI's models are called this way: a `POST` with a key in a header and JSON in the body, and JSON back. The field names differ between the two. Four things are the same at both, and are worth designing around.

- **The text is one field among several.** Somewhere beside it is a signal that says whether the reply is whole, and a count of tokens.
- **Success and completeness are separate.** A 200 can carry a cut-off text, a refusal or a request for a tool.
- **The body carries everything.** The endpoint knows nothing about you but this request. ([Messages](#/l/0-start/messages) builds on that.)
- **Names and defaults move.** Headers, parameters and whole APIs are retired. Keep the call behind one function of your own, as `ask()` does, so a change lands in one place.

<right-now checked="2026-12-25">

**The same call at two vendors**

| | Anthropic Messages API | OpenAI Responses API |
|---|---|---|
| Endpoint | `POST https://api.anthropic.com/v1/messages` | `POST https://api.openai.com/v1/responses` |
| Key header | `Authorization: Bearer <key>`. `x-api-key` still works and is called a "Legacy fallback" | `Authorization: Bearer <key>` |
| Version header | `anthropic-version: 2026-10-21`, required | none to send. The response reports `openai-version` |
| The conversation | `messages` | `input` |
| System prompt | `system` | `instructions` |
| Output limit | `max_tokens`, required | `max_output_tokens`, optional, at least 16 |
| The text | `content[]`, blocks of type `text` | `output[]`, items of type `message`, parts of type `output_text` |
| Finished? | `stop_reason: "end_turn"` | `status: "completed"` |
| Cut off | `stop_reason: "max_tokens"` | `status: "incomplete"` and `incomplete_details.reason: "max_output_tokens"` |
| Refused | `stop_reason: "refusal"`, reason in `stop_details` | a content part of type `refusal`. A filter that stops the output gives `incomplete_details.reason: "content_filter"` |
| Wants a tool | `stop_reason: "tool_use"`, a `tool_use` block | an output item of type `function_call` |
| Usage | `usage.input_tokens`, `usage.output_tokens` | the same two names, plus `total_tokens` |
| Request ID | response header `request-id` | response header `x-request-id` |
| Reply kept for later calls | no: "By default, the Messages API is stateless" | yes by default, "for at least 30 days", unless you send `store: false` |

All from each vendor's API reference. <claim-tag kind="documented"></claim-tag> OpenAI has no single stop-reason field: you read `status`, then `incomplete_details`, then the types of the items in `output`. Go deeper turns that into code.

**Old against new**

| What | Status on 25 December 2026 | Use instead | Source |
|---|---|---|---|
| OpenAI Assistants API | Retired. "officially sunset on August 26, 2026, and is no longer available" | Responses API, with Conversations for stored chats | [Assistants migration guide](https://developers.openai.com/api/docs/assistants/migration) |
| OpenAI Chat Completions (`/v1/chat/completions`) | Supported. "While Chat Completions remains supported, Responses is recommended for all new projects." No end date is given | Responses API for new code | [Migrate to the Responses API](https://developers.openai.com/api/docs/guides/migrate-to-responses) |
| Anthropic `x-api-key` header | Works. Described as a "Legacy fallback for `Authorization`". Anthropic's own quickstart still uses it | `Authorization: Bearer` | [API overview](https://platform.claude.com/docs/en/api/overview) |
| Anthropic `temperature`, `top_p`, `top_k` | Removed in API version `2026-10-21`: a request that sends one "returns a 400 error on every model" | nothing to send | [API versions](https://platform.claude.com/docs/en/api/versioning) |

Much older tutorial code reads `completion.choices[0].message.content` and checks `finish_reason`. That is Chat Completions. The API still accepts it, though old code may name models or parameters that have been retired. In the Responses API the same text is in `output`, and the Python SDK offers `response.output_text` as a shortcut.

**What happens inside the vendor**

- A wrong key gets a 401, and a request over a rate limit gets a 429, each with an error object. <claim-tag kind="documented"></claim-tag>
- Anthropic's API "transforms requests into a format suitable for the model" and counts tokens: "the API validates and tokenizes all of it again" on every stateless turn. <claim-tag kind="documented"></claim-tag>
- A refusal comes from "Safety classifiers", which Anthropic describes as "checks that run on requests and responses". <claim-tag kind="documented"></claim-tag>
- The order of those checks, which machines run the model, and how requests are queued are not published by either vendor. <claim-tag kind="not-public"></claim-tag>
- The key and the limits are checked before any text is written. That is our reasoning from the fact that a 401 or a 429 arrives with no message and no usage. <claim-tag kind="inferred"></claim-tag>

Sources: [Anthropic: API overview](https://platform.claude.com/docs/en/api/overview) · [Anthropic: Create a Message](https://platform.claude.com/docs/en/api/messages/create) · [Anthropic: Stop reasons](https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons) · [Anthropic: Refusals and fallback](https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback) · [Anthropic: Message threads](https://platform.claude.com/docs/en/build-with-claude/message-threads) · [OpenAI: API overview](https://developers.openai.com/api/reference/overview) · [OpenAI: Create a model response](https://developers.openai.com/api/reference/resources/responses/methods/create) · [OpenAI: Deprecations](https://developers.openai.com/api/docs/deprecations)

</right-now>

### The same call, four ways

Each block below is copied from the vendor's documentation as it stood on 25 December 2026, apart from the third, which we wrote. None of the first, second or fourth was run for this lesson: we had no key.

**These are the vendors' examples, and they name larger models, at 20 to 80 times the price per token of the models the cells and the request builder default to** (our ratios, from the two pricing pages: Claude Opus 5.5 and 5.6 cost $4 and $20 per million tokens, GPT-6.2 Sol $2 and $10, GPT-6.3 Astra $8 and $40). Neither OpenAI example sets an output limit. To try one with a key, change the model to `claude-haiku-5-5` or `gpt-6-luna`, and set a limit.

**1. `curl`, Anthropic** (from the API reference, shortened; not run here):

```bash
curl https://api.anthropic.com/v1/messages \
    -H 'Content-Type: application/json' \
    -H 'anthropic-version: 2026-10-21' \
    -H "Authorization: Bearer $ANTHROPIC_API_KEY" \
    -d '{
          "max_tokens": 1024,
          "messages": [{"content": "Hello, world", "role": "user"}],
          "model": "claude-opus-5-5"
        }'
```

**2. `curl`, OpenAI** (from the API reference; not run here):

```bash
curl https://api.openai.com/v1/responses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -d '{
    "model": "gpt-6.2-sol",
    "input": "Tell me a three sentence bedtime story about a unicorn."
  }'
```

**3. Raw Python, standard library only** (ours; run here with a made-up key, so it shows the failure and costs nothing):

```python
import json, os, urllib.request, urllib.error

body = {
    "model": "claude-haiku-5-5",
    "max_tokens": 200,
    "messages": [{"role": "user", "content": "What is 17 * 23?"}],
}
request = urllib.request.Request(
    "https://api.anthropic.com/v1/messages",
    data=json.dumps(body).encode(),
    headers={
        "content-type": "application/json",
        "anthropic-version": "2026-10-21",
        "authorization": "Bearer " + os.environ["ANTHROPIC_API_KEY"],
    },
)
try:
    with urllib.request.urlopen(request, timeout=60) as response:
        print(response.status, response.headers.get("request-id"))
        reply = json.load(response)
except urllib.error.HTTPError as e:           # 4xx and 5xx arrive here, with a JSON body
    print(e.code, e.headers.get("request-id"))
    reply = json.load(e)
print(json.dumps(reply, indent=2))
```

With the key set to `sk-test-invalid`, Anthropic's endpoint answered on 25 December 2026:

```
401 req_011CiMzpj7cmGveC9XPTGCSi
{
  "type": "error",
  "error": {
    "type": "authentication_error",
    "message": "invalid x-api-key"
  },
  "request_id": "req_011CiMzpj7cmGveC9XPTGCSi"
}
```

That is the first of the two channels on a real network: no message, no stop reason and no usage. You can run this yourself without an account.

**4. The official SDKs** (from each quickstart; not run here). An [[SDK|sdk]] is the vendor's own library for the same `POST`.

```python
import anthropic

client = anthropic.Anthropic()

message = client.messages.create(
    model="claude-opus-5-6",
    max_tokens=1000,
    messages=[
        {
            "role": "user",
            "content": "What should I search for to find the latest developments in renewable energy?",
        }
    ],
)

for block in message.content:
    if block.type == "text":
        print(block.text)
```

```python
from openai import OpenAI

client = OpenAI()

response = client.responses.create(
    model="gpt-6.3-astra",
    input="Write a one-sentence bedtime story about a unicorn.",
)

print(response.output_text)
```

Both read the key from the environment (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`), so no key appears in the code. Both quickstarts print the text and never look at the stop reason. Yours should: `message.stop_reason` on the Anthropic object, `response.status` and `response.incomplete_details` on the OpenAI one.

One team put a single service in front of every vendor's endpoint. Read the problem and write what you would build before you open the answer.

<wild-card id="grab-ai-gateway-base-url" ask></wild-card>

**What to do with this as an engineer**

1. Create the key with a cap before you write the first line. A leak can then cost about the cap in a month, not an unlimited amount.
2. Check the status, then the stop reason, then use the text. In that order, in one function.
3. Set the output limit on purpose. It is your cap on the cost of one reply, and a reply that hits it is not an answer.
4. Log the model, the stop reason, both token counts, the time taken and the request ID. Never the key.
5. Keep the vendor's names inside one function of your own. Today's field names have a date on them.

## Go deeper

### The request, field by field

Anthropic's Messages API takes three headers and a body. The headers, from the API overview:

| Header | Value | Required |
|---|---|---|
| `Authorization` | `Bearer <token>`: a Developer API key, or a short-lived access token | Yes, unless `x-api-key` is set |
| `anthropic-version` | The API version, for example `2026-10-21` | Yes |
| `content-type` | `application/json` | Yes |
| `anthropic-workspace-id` | Which workspace the request runs in | Only with a key scoped to the whole organization |

The version header exists so that old code keeps working. Anthropic promises that for a given version it "preserves" existing input and output parameters, and may add optional inputs, new output values and "new variants to enum-like output values". That last clause is why `read_reply` treats an unknown stop reason as not usable: new ones are allowed to appear without a version change.

The body fields you will use first:

| Field | Type | What it does |
|---|---|---|
| `model` | string | Which model answers. It also sets the price and the ceiling for `max_tokens` |
| `max_tokens` | number | "The maximum number of tokens to generate before stopping." Required. Thinking counts towards it |
| `messages` | list | The conversation: objects with `role` and `content` |
| `system` | string or list of text blocks | The system prompt. A field of its own, not a message |
| `stop_sequences` | list of strings | Text that ends the reply when the model writes it. Then `stop_reason` is `stop_sequence` |
| `tools` | list | Functions the model may ask you to run ([Tool calling](#/l/8-building/tool-calling)) |
| `stream` | boolean | Send the reply piece by piece as it is written ([Streaming](#/l/8-building/streaming)) |
| `metadata` | object | Your own labels for the request |

Two details in the reference are easy to miss. `max_tokens` can be `0`: the API then reads the input into its prompt cache and writes nothing. And "A request that uses server tools can call the model more than once, so `usage.output_tokens` can exceed `max_tokens`." The limit is per call to the model, not per HTTP request.

### The reply, field by field

Every top-level field of a Message, from Anthropic's reference:

| Field | What it holds | What it is for |
|---|---|---|
| `id` | A string such as `msg_013Zva2CMHLNnXjNJJKqJ2EF` | Names this reply. "The format and length of IDs may change over time", so store it as text |
| `type` | Always `"message"` | Tells a reply from an error object, whose `type` is `"error"` |
| `role` | Always `"assistant"` | So the reply can be appended to `messages` as it is |
| `model` | The model that answered | Log it. It is what you were billed for |
| `content` | A list of blocks: `text`, `tool_use`, `thinking` and others | The answer, and anything else the model produced |
| `stop_reason` | One of the values below | Whether the content is a finished answer |
| `stop_sequence` | The stop sequence that was hit, or `null` | Which of your `stop_sequences` ended the reply |
| `stop_details` | For a refusal, an object with `category` and `explanation`. Otherwise `null` | Why it was refused |
| `usage` | Token counts and a few facts about how the request was served | Cost and rate limits |
| `container`, `diagnostics` | `null` unless you use the features they belong to | Not needed for a first call |

Inside `usage`:

| Field | Meaning |
|---|---|
| `input_tokens` | "The number of input tokens which were used." With caching on, this is not the whole input: see the rule under this table |
| `cache_creation_input_tokens`, `cache_read_input_tokens` | Input tokens written to, and read from, the prompt cache |
| `output_tokens` | Everything the model wrote, thinking included. "the inclusive, authoritative total used for billing" |
| `output_tokens_details.thinking_tokens` | How many of the output tokens were thinking |
| `service_tier`, `speed`, `inference_geo` | Which tier, speed mode and region served the request |
| `server_tool_use` | Counts of server-side tool requests, such as web searches |

The reference adds a rule you need for any cost sum: "Total input tokens in a request is the summation of `input_tokens`, `cache_creation_input_tokens`, and `cache_read_input_tokens`." Reading only `input_tokens` undercounts as soon as caching is on. It also warns that the counts "will not match one-to-one with the exact visible content", because the API reshapes the request for the model: "`output_tokens` will be non-zero, even for an empty string response".

What these counts cost in money is the subject of [Tokens and cost](#/l/0-start/tokens-and-cost).

### Every stop reason

Anthropic's reference lists eight values. A ninth exists for a beta feature.

| `stop_reason` | When | What to do |
|---|---|---|
| `end_turn` | "The model reached a natural stopping point." | Use the reply |
| `max_tokens` | "The response reached your `max_tokens` limit or the model's maximum." | Raise the limit or continue the reply |
| `stop_sequence` | The model wrote one of your `stop_sequences` | Read `stop_sequence` to see which |
| `tool_use` | "The model called one or more tools." | Run them and send the results |
| `pause_turn` | "The API paused a long-running turn." | "send the response back as-is in another request" |
| `refusal` | "Streaming classifiers intervened to handle a possible policy violation." | Discard partial output. Read `stop_details`. Consider another model |
| `model_context_window_exceeded` | The reply filled the model's context window | Treat it as cut off |
| `schema_enforcement_failed` | The output did not match a schema you required | "Discard the response, and don't run its tool calls." |
| `server_timeout` (beta) | A request with Resumable Messages hit the server's time limit | Treat it as cut off, or resume |

Only the first row is a finished answer. An allow-list is therefore the safe way to write the check: `if reason == "end_turn"` and everything else is handled or refused. A deny-list (`if reason != "max_tokens"`) lets every new value through.

Two notes if you did the earlier lessons. This course's helper `chat()` writes `end_turn` as `end`. And the loop in [The agent loop in 40 lines](#/l/0-start/agent-loop-in-40-lines) returns the text for any reason that is not `tool_use`, so a cut-off or refused reply comes back as the answer. That kept the loop short. Use the allow-list in real code.

One more case hides inside `end_turn`. Anthropic's guide: "Sometimes Claude returns an empty response (exactly 2–3 tokens with no content) with `stop_reason: "end_turn"`", usually after tool results. A finished reply can be an empty one, so `ask()` should also treat an empty text as no answer when the caller expected text.

A refusal has costs of its own. Anthropic: "A refusal partway through is billed", and "A refused request counts against your rate limits, whether or not it's billed." Its advice for monitoring: "Count refusals separately: Error rates don't include them."

### Exercise: one outcome from two vendors

OpenAI's Responses API has no `stop_reason`. The same four outcomes are spread over three places. Write the function that brings them back to one word, so the rest of your code does not care which vendor answered.

The rules, from OpenAI's reference: `status` is `completed` or `incomplete` (other values exist for background and failed runs). When it is `incomplete`, `incomplete_details.reason` says why: `max_output_tokens`, `content_filter` and a few more. A refusal by the model itself arrives as a content part of type `refusal` inside a message item. A tool request is an output item of type `function_call`.

<py-cell id="d1-openai" title="Exercise · read an OpenAI response">
<script type="text/x-python" data-part="starter">
def outcome(response):
    """finished, cut off, refused or wants a tool, for an OpenAI Responses API response."""
    if response["status"] == "incomplete":
        reason = response["incomplete_details"]["reason"]
        if reason == ____:                              # the output limit was reached
            return "cut off"
        if reason == "content_filter":
            return "refused"
        return reason                                   # a reason this code does not know
    if response["status"] != "completed":
        return response["status"]
    kinds = [item["type"] for item in response[____]]   # the list of things the model produced
    parts = [part["type"] for item in response["output"] if item["type"] == "message" for part in item["content"]]
    if "refusal" in parts:
        return ____
    if "function_call" in kinds:
        return "wants a tool"
    return "finished"

def message(*parts):
    return {"type": "message", "role": "assistant", "content": list(parts)}

done = {"status": "completed", "incomplete_details": None,
        "output": [message({"type": "output_text", "text": "Lumina discovered a hidden pool."})]}
cut = {"status": "incomplete", "incomplete_details": {"reason": "max_output_tokens"},
       "output": [message({"type": "output_text", "text": "Lumina discov"})]}
refused = {"status": "completed", "incomplete_details": None,
           "output": [message({"type": "refusal", "refusal": "I can't help with that."})]}
tool = {"status": "completed", "incomplete_details": None,
        "output": [{"type": "function_call", "call_id": "call_unLAR8MvFNptuiZK6K6HCy5k",
                    "name": "get_current_weather", "arguments": "{\"location\":\"Boston, MA\"}"}]}

for name, response in [("done", done), ("cut", cut), ("refused", refused), ("tool", tool)]:
    print(name, "->", outcome(response))
</script>
<script type="text/x-python" data-part="solution">
def outcome(response):
    """finished, cut off, refused or wants a tool, for an OpenAI Responses API response."""
    if response["status"] == "incomplete":
        reason = response["incomplete_details"]["reason"]
        if reason == "max_output_tokens":               # the output limit was reached
            return "cut off"
        if reason == "content_filter":
            return "refused"
        return reason                                   # a reason this code does not know
    if response["status"] != "completed":
        return response["status"]
    kinds = [item["type"] for item in response["output"]]   # the list of things the model produced
    parts = [part["type"] for item in response["output"] if item["type"] == "message" for part in item["content"]]
    if "refusal" in parts:
        return "refused"
    if "function_call" in kinds:
        return "wants a tool"
    return "finished"

def message(*parts):
    return {"type": "message", "role": "assistant", "content": list(parts)}

done = {"status": "completed", "incomplete_details": None,
        "output": [message({"type": "output_text", "text": "Lumina discovered a hidden pool."})]}
cut = {"status": "incomplete", "incomplete_details": {"reason": "max_output_tokens"},
       "output": [message({"type": "output_text", "text": "Lumina discov"})]}
refused = {"status": "completed", "incomplete_details": None,
           "output": [message({"type": "refusal", "refusal": "I can't help with that."})]}
tool = {"status": "completed", "incomplete_details": None,
        "output": [{"type": "function_call", "call_id": "call_unLAR8MvFNptuiZK6K6HCy5k",
                    "name": "get_current_weather", "arguments": "{\"location\":\"Boston, MA\"}"}]}

for name, response in [("done", done), ("cut", cut), ("refused", refused), ("tool", tool)]:
    print(name, "->", outcome(response))
</script>
<script type="text/x-python" data-part="check">
assert outcome(cut) == "cut off", f'OpenAI names its limit max_output_tokens, and the reason has the same name: "max_output_tokens". Anthropic\'s word, "max_tokens", does not appear in an OpenAI response. You returned {outcome(cut)!r} for the cut-off response.'
assert outcome(done) == "finished", f"A completed response with one text message is finished. You returned {outcome(done)!r}."
assert outcome(refused) == "refused", f'A message with a part of type "refusal" is a refusal, even though status is "completed". Return "refused". You returned {outcome(refused)!r}.'
assert outcome(tool) == "wants a tool", f"An output item of type function_call is a tool request. You returned {outcome(tool)!r}."
_filtered = {"status": "incomplete", "incomplete_details": {"reason": "content_filter"}, "output": []}
assert outcome(_filtered) == "refused", "incomplete with the reason content_filter should count as refused."
_other = {"status": "incomplete", "incomplete_details": {"reason": "max_messages"}, "output": []}
assert outcome(_other) == "max_messages", "An incomplete reason you do not handle should be returned as it is, never as finished."
_both = {"status": "completed", "incomplete_details": None,
         "output": [message({"type": "output_text", "text": "Checking."}), tool["output"][0]]}
assert outcome(_both) == "wants a tool", "A response with text and a function_call still wants a tool."
</script>
<div data-hint>The first gap is OpenAI's name for the limit, as a string: <code>"max_output_tokens"</code>.</div>
<div data-hint>The list of produced items is <code>response["output"]</code>. A <code>KeyError</code> means the response has no field with the name you wrote.</div>
<div data-hint>The third gap is the word this function uses for a refusal: <code>"refused"</code>.</div>
</py-cell>

The `refused` fixture is the reason this needs a function. Its `status` is `completed`. Code that checks only the status will show a refusal as an answer.

### Inside send()

`send()` in the cells does the same job as the function below, which is the third block of "The same call, four ways" made into a function. The cells' version is not this code. It goes through this site's helper, `chat()`, which falls back to the stand-in without a key. With a key it sets `model` to Claude Haiku 5.5, adds `output_config: {"effort": "low"}`, sends the header `anthropic-dangerous-direct-browser-access` that a call from a web page needs, and raises `LLMError` where this one raises `APIError`.

```python
import json, os, urllib.request, urllib.error

class APIError(Exception):
    def __init__(self, status, kind, message, request_id):
        super().__init__(f"{status} {kind}: {message} (request {request_id})")
        self.status, self.kind, self.request_id = status, kind, request_id

def send(body, timeout=60):
    request = urllib.request.Request(
        "https://api.anthropic.com/v1/messages",
        data=json.dumps(body).encode(),
        headers={"content-type": "application/json",
                 "anthropic-version": "2026-10-21",
                 "authorization": "Bearer " + os.environ["ANTHROPIC_API_KEY"]},
    )
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return json.load(response)
    except urllib.error.HTTPError as e:
        problem = json.load(e)                      # {"type": "error", "error": {...}, "request_id": "req_..."}
        raise APIError(e.code, problem["error"]["type"], problem["error"]["message"],
                       problem.get("request_id")) from None
```

Three choices in it matter.

**The key is read at the moment of the call and kept nowhere.** It is not a default argument, not a module constant, and not part of the exception. An exception that includes the request headers will print the key in a traceback, and tracebacks go to logs.

**There is a timeout.** Without one, a stuck connection holds a worker for ever. The right number depends on the reply length: a long answer takes a long time to write. Anthropic's Python SDK waits 10 minutes by default.

**It does not retry.** A retry is a second request and a second bill. The official SDKs do retry: Anthropic's "retries a failed request up to two times (three attempts in all)" by default. That is good for a dropped connection and useless for the tier's spend cap (a 429), where the documentation says retrying "fails until access resumes". [Errors, timeouts and retries](#/l/8-building/errors-and-retries) builds the retry logic.

### The error object

A failed request returns JSON too, in one shape. Anthropic's:

```json
{
  "type": "error",
  "error": {
    "type": "not_found_error",
    "message": "The requested resource could not be found."
  },
  "request_id": "req_011CSHoEeqs5C35K2UUqR7Fy"
}
```

The statuses you will meet first, from Anthropic's error page:

| Status | `error.type` | Usual cause | Retry? |
|---|---|---|---|
| 400 | `invalid_request_error` | The body is wrong. Also: a spending limit you set was reached | No. Fix the request, or the limit |
| 401 | `authentication_error` | The key is wrong, revoked or expired | No |
| 402 | `billing_error` | "There's an issue with your billing or payment information". A new account may meet this one | No |
| 403 | `permission_error` | The key may not use this resource | No |
| 404 | `not_found_error` | A wrong path or model id | No |
| 413 | `request_too_large` | The body is over the size limit (128 MB for Messages) | No |
| 429 | `rate_limit_error` | A rate limit, or the tier's monthly spend cap | A rate limit: yes, after `retry-after`. A spend cap: no |
| 500 | `api_error` | A fault at Anthropic | Yes, with a limit |
| 529 | `overloaded_error` | "The API is temporarily overloaded." | Yes, later |

Two of these are about money and look alike. A limit **you** set returns a 400 whose message starts "You have reached your specified API usage limits". The cap of your usage **tier** returns a 429 with `error.details.error_code` set to `enforced_spend_limit_reached` and no `retry-after` header. Neither goes away by retrying.

OpenAI uses 429 for all of its spend limits, with a code that names the level: `organization_spend_limit_exceeded`, `project_spend_limit_exceeded` or `api_key_spend_limit_exceeded`. An empty balance there is a 429 as well, with the code `credit_balance_exhausted`.

A streamed reply adds a third channel: Anthropic notes that "an error can occur after the API returns a 200 response". The streaming lesson deals with it.

### The request ID

Every response carries an id for the request, separate from the id of the message. Anthropic: "Every API response includes a unique `request-id` header", and the same value is the `request_id` field of an error body. OpenAI's header is `x-request-id`, and its documentation says: "OpenAI recommends logging request IDs in production deployments".

It is the one thing a vendor's support team can look up. Log it for failures above all. In Anthropic's Python SDK it is `message._request_id`.

OpenAI also accepts an id that you choose, in a request header called `X-Client-Request-Id`. Its use: "In cases like timeouts or network issues when you can't get the `X-Request-Id` response header", you still have an id to quote, because you made it before the call.

### What to log, and what not to

| Log | Why |
|---|---|
| Time, your own trace id, the request ID | To find the call again, on your side and theirs |
| The model the response named | Aliases and fallbacks mean it can differ from what you asked for |
| Stop reason | "Why was it cut off?" is answered here |
| Input, output and cached token counts | Cost, and the first sign of a prompt that grew |
| Milliseconds taken, and `max_tokens` | A slow call is usually a long reply |
| Status and `error.type` for failures | To tell your bug (400) from their outage (500, 529) |
| Count of refusals, separately | They are 200s, so an error rate never shows them |

| Do not log | Why |
|---|---|
| The key, or any header dump | A log is read by more people than a secrets manager |
| The full prompt and reply, by default | They hold your users' words. If you need them to debug, store them apart, with access control and a deletion date |
| An exception's full `repr` when it wraps the request | Some HTTP libraries include headers |

### Exercise: one log line per call

When this breaks at night, the person on call needs to see what happened. Log one line per call. The key must never be in it. Neither should the user's words, which are personal data. `ask()` from step 3 is loaded for you.

<py-cell id="s4-log" title="Exercise · one log line per call, and no key in it" llm="anthropic" needs="s3-ask">
<script type="text/x-python" data-part="starter">
import json, re, time

SECRET = re.compile(r"sk-[A-Za-z0-9_-]{8,}|Bearer\s+\S+")

def redact(text):
    """Replaces anything that looks like a key."""
    return SECRET.sub("[key hidden]", str(text))

def log_line(question, result=None, error=None, ms=0):
    event = {"event": "model_call", "ok": error is None, "ms": ms,
             "question_chars": len(question)}          # the size of the prompt, not its words
    if result:
        event["model"] = result["model"]
        event["stop_reason"] = ____                     # from the result of ask()
        event["input_tokens"] = ____
        event["output_tokens"] = ____
    if error:
        event["error"] = ____                           # the error as text, with any key removed
    return json.dumps(event)

def logged_ask(question, **options):
    start = time.monotonic()
    try:
        result = ask(question, **options)
    except AskError as e:
        print(log_line(question, error=e, ms=round((time.monotonic() - start) * 1000)))
        raise
    print(log_line(question, result=result, ms=round((time.monotonic() - start) * 1000)))
    return result

logged_ask("Say: Tokens are the unit of cost.")
try:
    logged_ask("Say: Tokens are the unit of cost.", max_tokens=4)
except AskError:
    pass
</script>
<script type="text/x-python" data-part="solution">
import json, re, time

SECRET = re.compile(r"sk-[A-Za-z0-9_-]{8,}|Bearer\s+\S+")

def redact(text):
    """Replaces anything that looks like a key."""
    return SECRET.sub("[key hidden]", str(text))

def log_line(question, result=None, error=None, ms=0):
    event = {"event": "model_call", "ok": error is None, "ms": ms,
             "question_chars": len(question)}          # the size of the prompt, not its words
    if result:
        event["model"] = result["model"]
        event["stop_reason"] = result["stop_reason"]
        event["input_tokens"] = result["usage"]["input_tokens"]
        event["output_tokens"] = result["usage"]["output_tokens"]
    if error:
        event["error"] = redact(error)                  # the error as text, with any key removed
    return json.dumps(event)

def logged_ask(question, **options):
    start = time.monotonic()
    try:
        result = ask(question, **options)
    except AskError as e:
        print(log_line(question, error=e, ms=round((time.monotonic() - start) * 1000)))
        raise
    print(log_line(question, result=result, ms=round((time.monotonic() - start) * 1000)))
    return result

logged_ask("Say: Tokens are the unit of cost.")
try:
    logged_ask("Say: Tokens are the unit of cost.", max_tokens=4)
except AskError:
    pass
</script>
<script type="text/x-python" data-part="check">
_q = "My card number is 4111 and I want a refund."
_res = {"text": "Done.", "usage": {"input_tokens": 12, "output_tokens": 3}, "stop_reason": "end_turn", "model": "test-model"}
_line = log_line(_q, result=_res, ms=40)
try:
    _ev = json.loads(_line)
except ValueError:
    raise AssertionError(f"log_line should return one line of JSON. Yours returned: {_line!r}") from None
assert _ev.get("stop_reason") == "end_turn", f'"stop_reason" in the log should be the stop reason, result["stop_reason"]. Yours is {_ev.get("stop_reason")!r}.'
assert (_ev.get("input_tokens"), _ev.get("output_tokens")) != (3, 12), 'The two token counts are swapped. Input is result["usage"]["input_tokens"].'
assert _ev.get("input_tokens") == 12, f'"input_tokens" should be result["usage"]["input_tokens"], which is 12 here. Yours is {_ev.get("input_tokens")!r}.'
assert _ev.get("output_tokens") == 3, f'"output_tokens" should be result["usage"]["output_tokens"], which is 3 here. Yours is {_ev.get("output_tokens")!r}.'
assert "4111" not in _line and "refund" not in _line, "The user's words are in the log line. Log the size of the prompt, not the prompt."
_fake = "sk-" + "EXAMPLE0not0a0real0key"
_err = log_line(_q, error=Exception(f"401 from the API. You sent authorization: Bearer {_fake}"), ms=12)
assert _fake not in _err, "The key is in the log line. Pass the error through redact() before you store it: redact(error)."
assert "[key hidden]" in _err and "401" in _err, f"The log should keep the error message, with the key replaced. Yours is: {_err}"
assert json.loads(_err)["ok"] is False, "A failed call should be logged with ok false."
</script>
<div data-hint>The result of <code>ask()</code> is a dict: <code>result["stop_reason"]</code>, and the counts are one level down, <code>result["usage"]["input_tokens"]</code>. A <code>KeyError</code> for <code>'input_tokens'</code> means you looked one level too high.</div>
<div data-hint>The last gap: <code>redact(error)</code>. It turns the error into text and replaces anything that looks like a key. An error that says <code>not JSON serializable</code> means the exception itself was stored, not its text.</div>
</py-cell>

Each call now leaves one line: which model answered, how it stopped, both token counts and the time taken. A real client adds the [[request ID|request-id]]. These lines answer "why was that reply cut off?" and "what did yesterday cost?" without opening a prompt.

`redact()` is a safety net with holes: it knows two patterns. The real protection is that the key never enters a string that could be logged.

### Exercise: a spending cap in your own code

A vendor's cap is the last line of defence, and OpenAI's is "not instantaneous". Add a first line that you control: a budget object that refuses a call when the *worst case* would go over.

The worst case of one call is known before you send it. Without server tools the reply cannot be longer than `max_tokens`, so the cost cannot be more than the input plus `max_tokens` at the output price. After the call, `usage` gives the real cost, which is lower.

<py-cell id="d2-budget" title="Exercise · refuse the call that could break the budget">
<script type="text/x-python" data-part="starter">
class Budget:
    """Tracks spend in US dollars. Prices are per million tokens."""

    def __init__(self, limit_usd, price_in, price_out):
        self.limit, self.price_in, self.price_out = limit_usd, price_in, price_out
        self.spent = 0.0

    def worst_case(self, input_tokens, max_tokens):
        """The most one call can cost: all the input, and a reply that uses the whole limit."""
        return (input_tokens * self.price_in + ____ * self.price_out) / 1_000_000

    def allow(self, input_tokens, max_tokens):
        """True if the call fits even in the worst case."""
        return self.spent + self.worst_case(input_tokens, max_tokens) <= ____

    def record(self, usage):
        """Add what the call really cost, from the usage it returned."""
        self.spent += (usage["input_tokens"] * self.price_in + ____ * self.price_out) / 1_000_000

budget = Budget(limit_usd=0.001, price_in=0.10, price_out=0.50)      # a tenth of a cent, at Haiku 5.5 prices
for call in range(1, 6):
    if not budget.allow(input_tokens=400, max_tokens=1024):
        print(f"call {call}: refused. spent ${budget.spent:.6f} of ${budget.limit}")
        break
    budget.record({"input_tokens": 400, "output_tokens": 300})       # the reply used 300 of its 1,024
    print(f"call {call}: sent.    spent ${budget.spent:.6f}")
</script>
<script type="text/x-python" data-part="solution">
class Budget:
    """Tracks spend in US dollars. Prices are per million tokens."""

    def __init__(self, limit_usd, price_in, price_out):
        self.limit, self.price_in, self.price_out = limit_usd, price_in, price_out
        self.spent = 0.0

    def worst_case(self, input_tokens, max_tokens):
        """The most one call can cost: all the input, and a reply that uses the whole limit."""
        return (input_tokens * self.price_in + max_tokens * self.price_out) / 1_000_000

    def allow(self, input_tokens, max_tokens):
        """True if the call fits even in the worst case."""
        return self.spent + self.worst_case(input_tokens, max_tokens) <= self.limit

    def record(self, usage):
        """Add what the call really cost, from the usage it returned."""
        self.spent += (usage["input_tokens"] * self.price_in + usage["output_tokens"] * self.price_out) / 1_000_000

budget = Budget(limit_usd=0.001, price_in=0.10, price_out=0.50)      # a tenth of a cent, at Haiku 5.5 prices
for call in range(1, 6):
    if not budget.allow(input_tokens=400, max_tokens=1024):
        print(f"call {call}: refused. spent ${budget.spent:.6f} of ${budget.limit}")
        break
    budget.record({"input_tokens": 400, "output_tokens": 300})       # the reply used 300 of its 1,024
    print(f"call {call}: sent.    spent ${budget.spent:.6f}")
</script>
<script type="text/x-python" data-part="check">
_b = Budget(limit_usd=1.0, price_in=2.0, price_out=10.0)
_w = _b.worst_case(1000, 500)
assert abs(_w - 0.003) > 1e-12, "worst_case charged the limit at the input price. A reply is output: max_tokens * self.price_out."
assert abs(_w - 0.007) < 1e-12, f"With 1,000 input tokens at $2 and a limit of 500 at $10 per million, the worst case is $0.002 + $0.005 = $0.007. You returned {_w!r}. The reply can be as long as max_tokens."
assert _b.allow(1000, 500) is True, "A call whose worst case is $0.007 fits a budget of $1."
_b.record({"input_tokens": 1000, "output_tokens": 100})
assert abs(_b.spent - 0.007) > 1e-12, "record() added the worst case. Add what was really used: usage[\"output_tokens\"], not max_tokens."
assert abs(_b.spent - 0.003) < 1e-12, f"1,000 input tokens at $2 and 100 output tokens at $10 per million cost $0.002 + $0.001 = $0.003. spent is {_b.spent!r}. Use usage[\"output_tokens\"]."
_t = Budget(limit_usd=0.01, price_in=2.0, price_out=10.0)
_t.spent = 0.004
assert _t.allow(1000, 500) is False, "With $0.004 spent, a call that could cost $0.007 must be refused under a limit of $0.01. Compare with self.limit, and count what is already spent."
_t.spent = 0.003
assert _t.allow(1000, 500) is True, "With $0.003 spent, a call that could cost $0.007 exactly reaches $0.01 and is allowed."
</script>
<div data-hint>The longest possible reply has <code>max_tokens</code> tokens.</div>
<div data-hint>Compare with <code>self.limit</code>. The real output count is <code>usage["output_tokens"]</code>. A <code>NameError</code> for <code>max_tokens</code> comes from <code>record()</code>: it is given only <code>usage</code>.</div>
</py-cell>

The loop sends three calls and refuses the fourth: after three calls $0.00057 is spent, and a fourth could cost up to $0.000552 more, which would pass $0.001. It would probably have cost $0.00019. A worst-case guard is cautious on purpose, and lowering `max_tokens` is what makes it less so.

The input count has to be known before the call for this to work. Estimating it as characters divided by 4 is rough. Anthropic has an endpoint that estimates it before you send, `POST /v1/messages/count_tokens`. Its documentation says "The token count is an **estimate**", which can differ from the real count "by a small amount", and "Token counting is **free to use**".

### Keys in production

The rules at the top of the page are for one developer. A service needs more.

- **The browser never has the key.** Anthropic: "Call the Claude API from your own back end, not from code that runs in your users' browsers. Anyone who uses a webpage can read a credential in that page's code." OpenAI: "Never deploy your key in client-side environments like browsers or mobile apps." The pattern is a small endpoint of your own that holds the key, checks who is calling, and forwards the request.
- **One key per service and per environment.** A leaked staging key should not be able to spend the production budget. OpenAI: "Don't share one developer's key across a team".
- **Expiry and rotation.** Both vendors let a key expire. Rotating is four steps: make a new key, deploy it, check that it works, revoke the old one.
- **A cap on every key or workspace**, lower than you think you need.
- **No key at all, where you can.** Both vendors support workload identity federation: code in CI or on a cloud server proves what it is and receives a short-lived token, so no long-lived secret is stored. On your own machine, Anthropic's `ant auth login` does the same for a developer.
- **A drill for a leak.** Delete or disable the key first, then find out how it leaked. OpenAI says key changes "take effect within up to 15 minutes" and that a revocation typically takes seconds, so a leaked key may still work for a short while. This page's own key box is a deliberate exception to the browser rule: it calls the vendor straight from your browser, with your key and your money, and Anthropic names the header that permits it `anthropic-dangerous-direct-browser-access`.

### Where the endpoint is unlike other endpoints

Treating a model as "just another HTTP service" gets you a long way. It fails in five places.

| A normal JSON API | A model endpoint |
|---|---|
| The same request gives the same response | The same request can give a different reply each time |
| 200 means it worked | 200 means it was processed. The stop reason says whether it worked |
| Latency is roughly constant | Latency grows with the length of the reply, which you do not know in advance |
| A call costs about the same each time | Cost follows the tokens, in both directions, and the reply's length is the model's choice up to your limit |
| A retry is safe for a read | A retry is a new reply and a new bill. A request that timed out on your side may have finished on theirs |

The practical result: wrap the call, cap the reply, record the usage, and never assume a 200 is an answer.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Answers end mid-sentence now and then | `max_tokens` too low, and nobody reads the stop reason | Count stop reasons in the log. Any `max_tokens` is a cut |
| `IndexError` or `KeyError` on `content[0]["text"]` | `content` was empty (a refusal), or the first block was a tool call or thinking | Join the blocks of type `text`. Never index block 0 |
| JSON parsing of the reply fails sometimes | The reply was cut off before the closing brace | Check the stop reason before parsing |
| Empty text, no error, tokens billed | Thinking used the whole limit, or an empty `end_turn` | Compare `output_tokens` with `max_tokens`. Look at `output_tokens_details` |
| 401 on a key that worked yesterday | It expired or was revoked, or the environment variable is not set in this shell | Print whether the variable is set, never its value |
| 400 that mentions usage limits | Your own spend limit was reached | Read the error message. Raise the limit or wait |
| 429 that never clears | The tier's monthly spend cap, not a rate limit | Look for `enforced_spend_limit_reached`, and for a missing `retry-after` |
| The bill is higher than the estimate | The SDK retried, or each call was made by several workers | Log every attempt, not every logical call |
| Cost sum is too low | Only `input_tokens` was summed, with caching on | Add the two cache fields |
| A user saw a refusal presented as the answer | Only the status was checked | Handle `refusal` before the text is touched |
| The key appears in a log | A header dump, or an exception that carries the request | Search the logs for the key's first characters. Rotate the key |

### In production

- **Pin the API version and the model id.** Both are strings in your request. Change them on purpose, in a commit, with the eval from [Your first eval](#/l/8-building/first-eval) run before and after.
- **Set `max_tokens` from the task, with room for thinking.** Anthropic: "Thinking counts toward `max_tokens`", and "The model can reach that limit before it answers." Claude Haiku 5.5 thinks by default. So a limit of 20 for a one-word answer is a trap: the reply can come back empty. A one-word answer on a model that thinks may still need a few hundred tokens (our advice, not a vendor's figure): measure `output_tokens` on real replies. The limit is the cap on the cost and on the time of one call.
- **Alert on the mix of stop reasons.** A rise in `max_tokens` means prompts or answers grew. A rise in `refusal` means the input changed, or the vendor's checks did.
- **Keep the raw response for failures.** When the text is wrong you will want the other fields.
- **Budget alarms at more than one level:** your own guard, the vendor's alert, the vendor's hard cap.

### Harder exercises

1. Extend `read_reply` to return the tool calls for `tool_use`: a list of `{"id", "name", "input"}` taken from the blocks of type `tool_use`. Test it on `TOOL_CALL`.
2. Make `ask()` continue a cut-off reply once: append the partial text as an assistant message, add a user message that says "Continue from exactly where you stopped.", and join the two texts. Count the tokens both calls used. When is raising the limit cheaper?
3. Add a client-side request id to `ask()`: make a UUID before the call, put it in the log line, and say where it would go in an OpenAI request.
4. Write `to_openai(body)`: turn an Anthropic-style body into a Responses API body using the table in In real models. Which fields have no partner?
5. Write a test for `logged_ask` that fails if any log line contains a string you planted in the environment as a fake key.
6. Use `Budget` inside `ask()`: refuse before sending, record after. What should happen to the budget when a call times out and you never see its usage?

### Interview questions

**A call returned 200 and the answer is wrong in an obvious way: it stops mid-sentence. Where do you look?**
At the stop reason, then at usage. `max_tokens` with `output_tokens` equal to the limit means the reply was cut. The fix is a higher limit, a shorter task, or continuing the reply. If the stop reason is `end_turn`, the model chose to stop, and that is a prompt or model problem.

**Why can't you treat a model call like any other idempotent GET?**
The same request can produce a different reply, each attempt is billed, and a request that timed out on your side may have completed on theirs. So retries need a budget and a limit, and a result you cached is a decision, not a free optimisation.

**Your service must not spend more than a fixed amount a day. What do you put in place?**
Three layers. A hard cap at the vendor on the key, project or organization. A guard in your own code that refuses a call whose worst case (input plus `max_tokens` at the output price) would cross the budget, and records real usage afterwards. An alert well below the cap. Then the things that multiply cost quietly: SDK retries, parallel workers, and prompts that grow.

**Where does an API key live in a web product?**
On the server, in a secrets manager or environment variable, read at the moment of the call. The browser calls your backend, which authenticates the user and forwards the request. Each environment has its own key with a cap and an expiry. Nothing logs headers.

**A dashboard shows a 0.1% error rate, and users complain that one request in twenty gets no answer. How can both be true?**
Cut-off replies and refusals are 200s. They never reach an error counter. Count stop reasons: the missing answers will be `max_tokens`, `refusal`, or an empty `end_turn`.

**What must be in the log line for a model call, and what must not?**
In: time, trace id, the vendor's request id, model, stop reason, token counts, duration, status and error type. Out: the key, header dumps, and by default the prompt and reply, which are user data.

**You are moving from one vendor to another. What changes in the code that reads a reply?**
Where the text is (blocks in `content` or items in `output`), how completeness is signalled (one `stop_reason` field, or `status` with `incomplete_details` and item types), the name of the limit, the headers and the error codes. If the call sits behind one function that returns text, usage and one outcome word, only that function changes.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="model, max_tokens, messages">

From memory: which three fields must the body of a request to Anthropic's Messages API have, and what does each decide?

<div slot="answer">

`model`: which model answers, and so the price. `max_tokens`: the most tokens the reply may hold, which caps the cost of one reply. `messages`: the conversation, a list of objects with `role` and `content`. A system prompt is a fourth, optional field, `system`. The key is not in the body: it goes in a header.

</div>
</recall-q>
<recall-q id="r2" answer="the stop reason">

A call returns status 200 and some text. Which field do you read before you use the text, and which four values should you expect?

<div slot="answer">

The stop reason. `end_turn`: finished, use the text. `max_tokens`: cut off by the output limit. `refusal`: declined, pass on no partial text. `tool_use`: the model wants a function run first. Any value you do not know counts as not usable.

</div>
</recall-q>
<recall-q id="r3">

Name four places an API key must never be, and the one setting that limits the damage if it leaks anyway.

<div slot="answer">

Never in source control, in code that runs in a browser or phone app, in logs or error messages, or in a prompt. It lives in an environment variable or a secrets manager. The check: a hard monthly spending limit set at the vendor before the first call. Then a leaked key can spend about that much in a month, not without limit. It is not an exact stop, so delete the key as soon as you know.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-get-started,anthropic-messages-reference,anthropic-stop-reasons,anthropic-refusals-fallback,anthropic-api-errors,anthropic-get-api-key,openai-developer-quickstart,openai-responses-reference,openai-spend-limits,openai-api-key-safety,openai-migrate-to-responses,grab-ai-gateway-post"></res-list>
