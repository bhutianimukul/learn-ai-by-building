# Claims sheet: "Tokens and cost" (`0-start/tokens-and-cost`)

Compiled 25 December 2026. Every page below was opened that day in the built-in preview browser, in one tab, and read with a script (page text, or the vendor's own `.md` version of the page fetched from the same origin). "Page date" is the date the page itself shows; "undated" means it shows none, so only the day it was opened applies.

**How the checks were done.** Prices were read from the three vendors' live pricing pages, not from `research/state-of-ai-2026-12.md`. On the OpenAI and Google pages the Batch tab was clicked to read the batch rows. Token counts marked **Counted** were produced by running the site's own pinned `js-tiktoken` 1.0.21 with the `o200k_base` ranks file (`LA.cdn.tiktokenLite`, `LA.cdn.tiktokenO200k`) in the browser on the exact strings given in the spec below. Everything marked **Run** was executed with local `python3` and no API key in the environment, so every `chat()` call was answered by the stand-in. Nothing was installed. No key was looked for or used.

**Labels.** *Documented*: the vendor or author states it on the page quoted. *Counted*: produced by the pinned tokenizer today. *Run*: printed by the lesson's code today. *Inferred*: follows from documented facts; nobody states it. *Not public*: no primary source found.

---

## 1. Prices (per million tokens, US dollars)

### 1.1 Anthropic — https://platform.claude.com/docs/en/about-claude/pricing (undated)

Model pricing table, copied as shown (Input / Output / 5m writes / 1h writes / Hits and refreshes):

| Model | Input | Output | 5m write | 1h write | Cache hit |
|---|---|---|---|---|---|
| Claude Fable 5.2 | $8 | $40 | $10 | $16 | $0.20 |
| Claude Opus 5.6 | $4 | $20 | $5 | $8 | $0.20 |
| Claude Sonnet 5.6 | $2 | $10 | $2.50 | $4 | $0.10 |
| Claude Haiku 5.5, "for prompts up to 100,000 tokens" | $0.10 | $0.50 | $0.125 | $0.20 | $0.01 |
| Claude Haiku 5.5, "for prompts over 100,000 tokens" | $0.50 | $2.50 | $0.625 | $1 | $0.05 |
| Claude Opus 4.7 | $5 | $25 | $6.25 | $10 | $0.50 |
| Claude Opus 4.6 | $5 | $25 | $6.25 | $10 | $0.50 |

- Batch table on the same page: Fable 5.2 $4 / $20; Opus 5.6 $2 / $10; Sonnet 5.6 $1 / $5; Haiku 5.5 $0.05 / $0.25 (up to 100,000 tokens), $0.25 / $1.25 (over). Quote: "The Batch API allows asynchronous processing of large volumes of requests with a 50 percent discount on both input and output tokens."
- Cache multipliers. Quote: "5-minute cache write 1.25x base input price", "1-hour cache write 2x base input price", "Cache read (hit) 0.025x to 0.1x base input price". Per-model: Fable 5.2 and Mythos 5.2 0.025x; Opus 5.6, Opus 5.5, Sonnet 5.6, Sonnet 5.5 0.05x; "All other models 0.1x".
- Quote: "The 5-minute cache saves money after one read, and the 1-hour cache after two. Cache multipliers stack with other pricing modifiers, including the Batch API discount and data residency." FAQ on the same page: "Batch API and prompt caching discounts can be combined."
- Tokenizer note on the pricing page: "Claude 4.7 and later models and Claude Mythos Preview use a newer tokenizer that contributes to their improved performance on a wide range of tasks. This tokenizer produces approximately 30% more tokens for the same text. The exact increase depends on the content and workload shape. Claude Sonnet 4.6 and earlier models use the previous tokenizer."
- Long context. Quote: "Claude Haiku 5.5 is priced by prompt length: a request whose prompt is over 100,000 tokens pays higher prices. A request's prompt length counts all of its input tokens, including cache reads and cache writes."
- Tool use system prompt: Claude Opus 5.6 "auto, none 285 tokens"; Claude Sonnet 5.6 "auto, none 285 tokens". Quote: "The additional tokens from tool use come from: The tools parameter in API requests (tool names, descriptions, and schemas)".
- Web search: "web search costs $10 USD per 1,000 searches, plus standard token costs for search-generated content."
- Data residency: "using inference_geo: "us" applies a 1.1x pricing multiplier".
- Fast mode: "Fast mode provides up to 2.5x higher output tokens per second at premium pricing." Claude Opus 5.6: $8 input, $40 output (twice its standard price).
- Advice quoted in the lesson: "Compare the cost per completed task, as Optimizing for cost and intelligence describes."
- Worked example on the page (used to cross-check the lesson's arithmetic): Opus 5.6, 50,000 input and 15,000 output tokens: $0.20 + $0.30.

### 1.2 OpenAI — https://developers.openai.com/api/docs/pricing (undated)

"Flagship models", Standard speed, Short context. Columns: Input / Output / Cached input / 30m write / 12h write.

| Model | Input | Output | Cached input | 30m write | 12h write |
|---|---|---|---|---|---|
| gpt-6.3-astra | $8.00 | $40.00 | $0.40 | $10.00 | $20.00 |
| gpt-6.2-sol | $2.00 | $10.00 | $0.10 | $2.50 | $5.00 |
| gpt-6.1-terra | $1.00 | $5.00 | $0.05 | $1.25 | $2.50 |
| gpt-6-luna | $0.10 | $0.50 | $0.01 | $0.125 | $0.25 |

- Batch/Flex tab (clicked): astra $4.00 / $20.00 / $0.20; sol $1.00 / $5.00 / $0.05; terra $0.50 / $2.50 / $0.025; luna $0.05 / $0.25 / $0.005. Exactly half on every column. Note on the tab: "For GPT‑6.3 Astra, GPT‑6.2 Astra, and GPT‑6.2 Sol, these rates apply only to the Batch API."
- Long context. Quote: "use Short for requests with up to 272,000 input tokens, including cached input. Above 272,000 input tokens, Long rates apply to all input and output tokens in that request." The Long prices were not copied (see Could not confirm).
- Web search: "$10.00 / 1k calls + Search content tokens billed at model rates."
- Display names "GPT-6.3 Astra", "GPT-6.2 Sol", "GPT-6.1 Terra", "GPT-6 Luna" are as the page's own notes spell them.

### 1.3 Google — https://aistudio.google.com/docs/pricing (undated)

Standard tab, paid tier:

| Model | Input | Output ("including thinking tokens") | Context caching |
|---|---|---|---|
| Gemini Carbon, `gemini-4-carbon` | $4.00 | $20.00 | $0.20 |
| Gemini Helium, `gemini-helium` | $1.50 | $7.50 | $0.075 |

- Batch tab (clicked): Carbon $2.00 / $10.00 / $0.10; Helium $0.75 / $3.75 / $0.0375. Plan list on the same page: "Batch API (50% cost reduction)".
- Row label, verbatim: "Output price (including thinking tokens)". Note on each Gemini 4 model: "Every token the model processes is counted and billed, including thinking tokens and internal tool system instructions and function declarations when using grounding."
- Warning box, verbatim: "Starting January 12, 2027, cache writes on all Gemini 4 models cost 1.25x your service tier's base input rate. In exchange, prompt caching becomes more predictable with a default minimum 5-minute TTL for the 95% read discount (0.05x)."
- Seen and left out of the lesson's table on purpose: Gemini Neon ($3 / $15 / $0.15), Gemini Hydrogen ($1.50 / $7.50 / $0.075), Gemini 3.8 Flash ($0.75 / $3.75 "through December 31, 2026", doubling on 1 January 2027), Gemini 3.5 Flash-Lite ($0.30 / $2.50 / $0.03, an output-to-input ratio of 8.3).

### 1.4 What follows from the tables (arithmetic)

- On all ten rows in the lesson's table, output ÷ input = 5. (Not true of every model on the pages: Gemini 3.5 Flash-Lite is 8.3, `chat-latest` is 6. The lesson says "the ten models in this lesson's price table".)
- Cache-read price ÷ input price: Fable 5.2 0.025; Opus 5.6, Sonnet 5.6, Astra, Sol, Terra, Carbon, Helium 0.05; Haiku 5.5 and Luna 0.1. Hence "2.5% to 10%".
- OpenAI write prices ÷ input: 30m = 1.25, 12h = 2.5. Stated in words in the prompt caching guide (section 3).
- Claude Opus 4.6 and Claude Opus 4.7 are both listed at $5 / $25, and 4.6 is on the previous tokenizer ("Claude Sonnet 4.6 and earlier models"), 4.7 on the newer one. This is the pair in Break it, experiment 3.

## 2. Thinking and reasoning tokens

| Claim | Quote | Source |
|---|---|---|
| Anthropic bills thinking as output | "Thinking has no separate price. The tokens that Claude uses to think are billed as output tokens, whether or not the response shows them. Thinking blocks from earlier turns that stay in the context are billed as input tokens. Writing the summary of the thinking has no charge." | https://platform.claude.com/docs/en/build-with-claude/thinking/pricing (undated) |
| Where it is reported | "`usage.output_tokens` is the number that's billed for the response. It includes the full thinking, so it doesn't match the text that you can see. `usage.output_tokens_details.thinking_tokens` is the part of that total that went to thinking." | same |
| Anthropic's worked example | Claude Opus 5.5, 2,000-token prompt, 3,000 thinking, 500 answer, at $4 / $20: $0.008, $0.06, $0.01. "Thinking is the largest part of this bill. On the next turn, those 3,000 tokens come back as input, with the prompt and the answer." The lesson uses the same token numbers on Opus 5.6, which has the same price. | same |
| Controls | "Lower effort: Claude thinks less often and for less time at a lower effort level." "Cap each request: `max_tokens` is a hard limit on thinking and text together. A limit that's too low cuts off the answer". | same |
| Short form | "Cost: You pay for all thinking as output tokens, whether or not you see it." | https://platform.claude.com/docs/en/build-with-claude/thinking (undated) |
| OpenAI bills reasoning as output | "While reasoning tokens are not visible via the API, they still occupy space in the model's context window and are billed as output tokens." | https://developers.openai.com/api/docs/guides/reasoning (undated) |
| How many | "Depending on the problem's complexity, the models may generate anywhere from a few hundred to tens of thousands of reasoning tokens. The exact number of reasoning tokens used is visible in the usage object of the response object, under output_tokens_details" | same |
| A cap can leave no answer | "This might occur before any visible output tokens are produced, meaning you could incur costs for input and reasoning tokens without receiving a visible response." | same |
| OpenAI, plain wording | "Reasoning tokens are not visible as answer text, but they count toward output usage and are billed as output tokens. A short visible answer can therefore use more tokens than its displayed text suggests." | https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them ("Updated: 23 days ago") |
| Google | Price row "Output price (including thinking tokens)" | pricing page, section 1.3 |

## 3. Prompt caching

- Anthropic, usage fields. Quote: "The `input_tokens` field represents only the tokens that come **after the last cache breakpoint** in your request, not all the input tokens you sent." and "total_input_tokens = cache_read_input_tokens + cache_creation_input_tokens + input_tokens". https://platform.claude.com/docs/en/build-with-claude/prompt-caching (undated)
- Anthropic, lifetime and prefix. "By default, the cache has a 5-minute lifetime." "Prompt caching covers the full prefix: `tools`, `system`, and `messages` (in that order)". Minimum prompt length table: 512 tokens for Fable 5.2, Opus 5.6, Sonnet 5.6, Haiku 5.5 (and others); 1,024 for Opus 4.8, Sonnet 5, Sonnet 4.6; 2,048 for Opus 4.7; 4,096 for Opus 4.6, Opus 4.5, Haiku 4.5. Same page.
- OpenAI, what a cache stores. Quotes: "When the model processes input tokens, it must calculate intermediate states, known as key-value (KV) states." "Prompt caching preserves that state for a reusable prefix: the unchanged tokens at the beginning of a prompt. When a later request has the same prefix and finds a matching cache entry, the model can reuse the saved state instead of processing those tokens again." https://developers.openai.com/api/docs/guides/prompt-caching (undated)
- OpenAI, discount and minimum. "Pay the model's reduced cached-input rate for reused tokens, discounted up to 95%." "The minimum cacheable prompt length is 1,024 tokens for GPT-5.6 and later". "Cache reuse requires the entire rendered prefix to match." Same page.
- OpenAI, usage fields and write multipliers. Worked example on the page: `input_tokens` 12000 with `cached_tokens` 4000 and `cache_write_tokens` 7000, "1,000 input tokens are ordinary input: 12000 - 4000 - 7000", and "multiply ordinary input tokens by the model's input price, cached_tokens by its cached-input price, ttl_30m_tokens by 1.25× its input price, and ttl_12h_tokens by 2.5× its input price". So OpenAI's `input_tokens` includes cached tokens and Anthropic's does not. Same page.
- Break-even arithmetic in Go deeper is the lesson's own, in units of one plain send: write 1.25 + reads × 0.05 against 1 + reads. It reproduces Anthropic's sentence quoted in 1.1. **Run**: `reads_to_break_even` gives 1, 2, 2 for (1.25, 0.05), (2.0, 0.05), (2.5, 0.05).

## 4. Counting tokens, and rules of thumb

| Claim | Quote | Source |
|---|---|---|
| Anthropic endpoint, free, an estimate | "Token counting is **free to use** but subject to requests per minute rate limits based on your usage tier." "The token count is an **estimate**." Endpoint: `POST /v1/messages/count_tokens`. | https://platform.claude.com/docs/en/build-with-claude/token-counting and https://platform.claude.com/docs/en/api/messages/count_tokens (undated) |
| Newer Claude tokenizer | "Claude 4.7 and later models and Claude Mythos Preview use a newer tokenizer. The same input text produces approximately 30 percent more tokens than on earlier models. The exact increase depends on the content and workload shape." | token counting page |
| The count depends on the model id | "The token counting endpoint counts under the tokenizer of the `model` you pass." | same |
| Anthropic rule of thumb | "1M tokens is roughly 555k words or 2.5M Unicode characters on the current tokenizer (introduced with Claude Opus 4.7); models before it fit about 750k words in 1M tokens." | https://platform.claude.com/docs/en/about-claude/models/overview (redirects to `/docs/en/models/overview`; undated) |
| OpenAI rule of thumb | "1 token is approximately 4 characters. 1 token is approximately three-quarters of a word. 100 tokens are approximately 75 words. These are estimates, not exact counts." | OpenAI help article 4936856 |
| OpenAI: tokens are not words | "A token count is not the same as a word count. The same text can produce different token counts depending on the model, its encoding, and the language." | same |
| OpenAI endpoint, free | "Counting input tokens with the Responses input-token counting API (POST /v1/responses/input_tokens) is free and does not consume your model's normal inference quota." | same |
| OpenAI: cheaper per token is not cheaper in total | "A lower price per million tokens does not necessarily produce a lower total cost: models can tokenize the same text differently and generate different amounts of output or reasoning." | same |
| OpenAI: a text count is not the whole request | "A plain-text token count does not necessarily include all tokens in an API request. Message structure, tools, schemas, images, and files can affect the full input count." | same |
| Google rule of thumb and counter | "For Gemini models, a token is equivalent to about 4 characters. 100 tokens is equal to about 60-80 English words." "Call count_tokens with the input of the request." The SDK call shown is `client.models.count_tokens(...)`. Usage fields: `total_input_tokens`, `total_output_tokens`, `total_thought_tokens`, `total_cached_tokens`. | https://aistudio.google.com/docs/tokens (undated) |
| Which models `o200k_base` covers; GPT-6 not published | Reused from `research/lesson-tokenization.md` section 3 and `research/lesson-tokenization-check.md` (both dated 25 Dec 2026): `tiktoken/model.py` maps GPT-4o, GPT-4.1, the o-series and the `gpt-5` prefix to `o200k_base`; no `gpt-6` entry; issue 608 quotes a third-party test in which the first GPT-6 models matched GPT-5 counts. Not re-opened for this lesson. | https://github.com/openai/tiktoken/blob/main/tiktoken/model.py ; https://github.com/openai/tiktoken/issues/608 |

Arithmetic from these: 1,000 ÷ 0.555 = 1,802 ("about 1,800"); 1,000 ÷ 0.75 = 1,333 ("about 1,330"); 3,000 words → about 5,400 and about 4,000 (exam rubric 2).

## 5. Speed and limits

- Rate limits. "The rate limits for the Messages API are measured in requests per minute (RPM), input tokens per minute (ITPM), and output tokens per minute (OTPM) for each model class. If you exceed any of the rate limits, you get a 429 error". https://platform.claude.com/docs/en/api/rate-limits (undated)
- Spend limit. "You can also set your own spend limit below your tier's cap to control costs", the control is labelled "Monthly spend limit", and "When usage reaches a spend limit you set, requests return HTTP 400 with error type invalid_request_error." Same page.
- Input and output affect waiting differently. "A long prompt can delay the first token, especially when much of the input is new." and "If an answer starts quickly but takes too long to finish, inspect what the model generates." https://developers.openai.com/api/docs/guides/latency-optimization (undated). The older sentence about halving output tokens is no longer on this page and is not used.
- "Speed is quoted in output tokens per second": Anthropic's fast mode sentence in 1.1.
- **Why output costs 5 times input: Inferred.** The lesson gives the mechanism (one run of the model per output token, taught in `0-start/run-a-tiny-model`; input known up front) and says no vendor page opened states how the ratio was set. Vanta's post (section 7) describes the input phase in passing: "A model needs to process input tokens before generating a response. This phase, called prefill, builds the attention state the model uses during token generation." The lesson does not lean on it.

## 6. Rupees and Indian languages

- Exchange rate. Reserve Bank of India, Reference Rate Archive, searched for USD from 18/12/2026 to 25/12/2026. Rows returned (INR per 1 USD): 24/12/2026 **92.8311**; 23/12/2026 92.9061; 22/12/2026 92.6505; 21/12/2026 92.3532; 18/12/2026 92.3659. "Last Updated On: Dec 24, 2026". No row for 25/12/2026 (a holiday). https://www.rbi.org.in/scripts/ReferenceRateArchive.aspx . The lesson rounds to 92.83. Change from 18 to 23 December: (92.9061 − 92.3659) ÷ 92.3659 = 0.58%, written "0.6% in three working days".
- Indic token premium. Arimbur, Ghosh, Sam, "The Indic Token Tax in 2026: Measuring Tokenizer Disparity and Its Cost for the Languages of India", arXiv 2611.13058, submitted 9 Nov 2026, revised 15 Nov 2026 (v2). A preprint. Abstract, verbatim: "Commercial language model APIs bill per token, so a tokenizer that needs more tokens for the same content in one language makes that language more expensive, slower, and able to fit less text in a fixed context window." "...on all 25 languages of India available in FLORES-200 (2,009 professionally translated sentences aligned with English)..." "On GPT-4o's tokenizer the same content needs between 1.57 times (Hindi) and 5.01 times (Odia) the tokens of English". "In an illustrative scenario using official list prices accessed on 5 November 2026 and stated assumptions, a support bot handling 100,000 chats a month on GPT-4o would cost about INR 56,640 in English and INR 102,829 in Marathi; these are estimates, not measured production costs."
- The lesson's own Hindi figure (48 tokens against 32, 1.5 times) is **Counted** on one message and is labelled "one message, not a study".
- The five-turn rupee example is the lesson's own arithmetic (**Run**, script section 8). Its assumption that the Hindi reply also grows 1.5 times is stated in the text.

## 7. In the wild

### 7.1 Vanta — https://www.vanta.com/resources/the-cache-miss-that-made-our-agent-faster

Page shows "ENGINEERING · SEPTEMBER 16, 2026", written by Chris Ng, Sr. Software Engineer. Quotes checked:

- "At the time of writing this blog post, our agent has over 280 tools, spanning tens of product areas, taking up over 75k tokens before the LLM even starts its completion."
- "That prefix is sent on every call. A cache hit makes it much cheaper to process, but it still consumes context and cache-read input."
- "Tool discovery via namespaced domains. We gave the agent core tools by default, along with a tool to expand its toolset by Vanta domain (e.g., controls, policies, etc.)." "Ultimately, the domain-based tool discovery won out."
- "Dynamically loading tools at the beginning of the context window will invalidate most of the cache whenever tools are added."
- "Only 3% of conversations switched topics."
- "Cache-hit rate dropped, while task completion rate increased and latency and cost declined. Quality (measured by task completion rate) increased 5% relative to the prior solution, cost per run declined 48%, and P50/P90/P99 latency dropped by 8%/10%/15% respectively." The card's "median latency fell 8%" is the P50 figure.
- "the agent generally expanded once near the beginning of the conversation"
- Card line "Fewer tokens at full price beat many tokens at a discount" is our reading, not their words.

### 7.2 Cursor — https://cursor.com/blog/june-2025-pricing

"Clarifying our pricing", Jul 4, 2025, Michael Truell. Quotes checked:

- "There was a limit of 500 requests per month, with Sonnet models costing two requests."
- "New models can spend more tokens per request on longer-horizon tasks. Though most users' costs have stayed fairly constant, the hardest requests cost an order of magnitude more than simple ones. API-based pricing is the best way to reflect that."
- "$20 of frontier model usage per month at API pricing"; "Unlimited usage of Tab and models in Auto"; timeline "June 16: Original post released, changes made to Pro plan".
- "Based on median token usage, the Pro plan currently covers about 225 Sonnet 4 requests, 550 Gemini requests, or 650 GPT 4.1 requests"
- "We recognize that we didn't handle this pricing rollout well, and we're sorry." "We are offering usage refunds for those with unexpected usage between June 16 and July 4."
- The card's last two sentences of "surprise" are our reading.

### 7.3 ProjectDiscovery (one sentence in the lesson, no card)

https://projectdiscovery.io/blog/how-we-cut-llm-cost-with-prompt-caching , "APR 10, 2026 · PROJECTDISCOVERY & PARTH MALHOTRA". Table on the page: cache hit rate 7% before, 84% after. "Overall, caching saved 59% on LLM costs compared to what the same token volume would have cost at full input rates." The card for this post already exists as `projectdiscovery-resend-cost` and belongs to the Messages lesson, so this lesson does not add a second one.

## 8. Other

- Karpathy, "Let's build the GPT Tokenizer", https://www.youtube.com/watch?v=zduSFxRajkE , 20 Feb 2024. Chapter "00:05:50 tokenization by example in a Web UI (tiktokenizer)", from the chapter list copied in `research/lesson-tokenization.md` section 2.2. 5:50 is 350 seconds. The video was not watched for this lesson; the lesson quotes only the chapter title.
- Stand-in token counts: `AUTHORING.md`, "Its token counts are an estimate: the characters of the system prompt, tools and messages written as JSON, divided by 4 and rounded up." **Run**: `chat([{"role": "user", "content": "What is 17 * 23?"}])` with no key returns text `17 * 23 = 391` and usage `{'input_tokens': 15, 'output_tokens': 4}`.
- Default models of `chat()`: `claude-haiku-5-5` and `gpt-6-luna` (`code/_lib/llm.py`, `DEFAULT_MODELS`), both $0.10 / $0.50 in the tables above.

---

## Widget and flow spec

File `widgets/tokens-and-cost.js` (the lesson's front matter says `widget: tokens-and-cost`). It defines one element, `<cost-play>`, and registers one flow, `bill`. The lesson uses `<cost-play id="cost"></cost-play>` and `<flow-player flow="bill" input-from="#cost" title="One request, as money"></flow-player>`.

The labels in **bold** below are quoted in the lesson's prose and must match exactly.

### The data object

Keep all prices in one exported object at the top of the file, so the monthly refresh replaces only this. Every number is from section 1 above.

```js
export const PRICING = {
  checked: '2026-12-25',
  unit: 'US dollars per million tokens, standard tier',
  sources: {
    anthropic: 'https://platform.claude.com/docs/en/about-claude/pricing',
    openai: 'https://developers.openai.com/api/docs/pricing',
    google: 'https://aistudio.google.com/docs/pricing',
  },
  fx: { usdInr: 92.83, date: '2026-12-24', label: 'RBI reference rate, 24 Dec 2026',
        source: 'https://www.rbi.org.in/scripts/ReferenceRateArchive.aspx' },
  batch: 0.5,                       // multiplier on every line, all three vendors
  models: [
    { id: 'claude-fable-5-2',  vendor: 'anthropic', label: 'Claude Fable 5.2',  input: 8,    output: 40,  cacheRead: 0.20 },
    { id: 'claude-opus-5-6',   vendor: 'anthropic', label: 'Claude Opus 5.6',   input: 4,    output: 20,  cacheRead: 0.20 },
    { id: 'claude-sonnet-5-6', vendor: 'anthropic', label: 'Claude Sonnet 5.6', input: 2,    output: 10,  cacheRead: 0.10 },
    { id: 'claude-haiku-5-5',  vendor: 'anthropic', label: 'Claude Haiku 5.5',  input: 0.10, output: 0.50, cacheRead: 0.01,
      longOver: 100000, long: { input: 0.50, output: 2.50, cacheRead: 0.05 } },
    { id: 'gpt-6.3-astra', vendor: 'openai', label: 'GPT-6.3 Astra', input: 8,    output: 40,  cacheRead: 0.40, longOver: 272000 },
    { id: 'gpt-6.2-sol',   vendor: 'openai', label: 'GPT-6.2 Sol',   input: 2,    output: 10,  cacheRead: 0.10, longOver: 272000 },
    { id: 'gpt-6.1-terra', vendor: 'openai', label: 'GPT-6.1 Terra', input: 1,    output: 5,   cacheRead: 0.05, longOver: 272000 },
    { id: 'gpt-6-luna',    vendor: 'openai', label: 'GPT-6 Luna',    input: 0.10, output: 0.50, cacheRead: 0.01, longOver: 272000 },
    { id: 'gemini-4-carbon', vendor: 'google', label: 'Gemini Carbon', input: 4,    output: 20,   cacheRead: 0.20 },
    { id: 'gemini-helium',   vendor: 'google', label: 'Gemini Helium', input: 1.50, output: 7.50, cacheRead: 0.075 },
  ],
};
```

`longOver` with `long`: use the `long` prices when the request's total input tokens exceed `longOver`. `longOver` without `long` (the four GPT rows): show a one-line warning, "Above 272,000 input tokens OpenAI charges higher long-context rates, which this table does not hold", and still compute with the short prices.

### Part A: the counter

- A textarea labelled "Your text", at most 4,000 characters, starting with the English preset.
- Three preset buttons, **English**, **Hindi**, **Code**, with exactly these strings (the Code preset has two newlines and four-space indents):
  - English: `Hi, I ordered a phone case last week and it still has not arrived. Can you check where my order is and tell me when it will reach me?`
  - Hindi: `नमस्ते, मैंने पिछले हफ़्ते एक फ़ोन कवर ऑर्डर किया था और वह अभी तक नहीं पहुँचा है। क्या आप देख सकते हैं कि मेरा ऑर्डर कहाँ है और मुझे कब तक मिलेगा?`
  - Code: `def total_cost(items, tax_rate=0.18):\n    subtotal = sum(item["price"] * item["qty"] for item in items)\n    return round(subtotal * (1 + tax_rate), 2)`
- Rows, recomputed as the reader types:
  - Characters: Unicode code points, `[...text].length` (this matches Python's `len`).
  - Words: runs of non-space characters, `text.trim().match(/\S+/g)`.
  - **characters ÷ 4**: `Math.ceil(chars / 4)`, labelled "estimate".
  - words × 4/3: `Math.ceil(words * 4 / 3)`, labelled "estimate".
  - Real count: a button **Load the real tokenizer** (say "about 0.9 MB" as `widgets/tokenization.js` does). Reuse that file's loader exactly: `Promise.all([import(LA.cdn.tiktokenLite), import(LA.cdn.tiktokenO200k)])`, `new Tiktoken(ranks)`, `enc.encode(text, [], [])`. Nothing downloads before the click. After loading, show "N tokens" and, beside each estimate, its error against the real count: `(estimate − real) / real`, as a whole percent, worded "6% too high" or "23% too low", in `--ok` when within 10% and `--bad` otherwise. Before loading, the error cells show a dash.
- An honest label under the real count: "`o200k_base` is the tokenizer OpenAI publishes for GPT-4o and the GPT-5 family. Claude, Gemini and GPT-6 count on their own servers, and their counts will differ. This page cannot call them." Link the last words to the lesson's `~prices-today` anchor.
- After loading, a small table of the three presets (Text, Characters, characters ÷ 4, Real count, error), so the reader sees English against Hindi against Code without pressing each one.
- A button **Use this count**: copies the real count into the calculator's input tokens. If the tokenizer is not loaded it copies the characters ÷ 4 estimate and says so ("an estimate: load the real tokenizer for a count").

Expected values, **Counted** today:

| Text | Characters | Words | UTF-8 bytes | `o200k_base` tokens | chars ÷ 4 | error | words × 4/3 | error |
|---|---|---|---|---|---|---|---|---|
| English preset | 133 | 29 | 133 | 32 | 34 | +6% | 39 | +22% |
| Hindi preset | 146 | 32 | 372 | 48 | 37 | −23% | 43 | −10% |
| Code preset | 150 | 19 | 150 | 45 | 38 | −16% | 26 | −42% |
| The JSON line of Break it 1 | 84 | 9 | 84 | 35 | 21 | −40% | 12 | −66% |
| `hello` | 5 | 1 | 5 | 1 | 2 | | 2 | |
| `strawberry` | 10 | 1 | 10 | 3 | 3 | | 2 | |

JSON line: `{"order_id": "A-10293", "status": "shipped", "items": [{"sku": "PC-221", "qty": 1}]}`. Its pieces, **Counted**: `{"` `order` `_id` `":` ` "` `A` `-` `102` `93` `",` ` "` `status` `":` ` "` `sh` `ipped` `",` ` "` `items` `":` ` [{"` `sku` `":` ` "` `PC` `-` `221` `",` ` "` `qty` `":` ` ` `1` `}` `]}`.

### Part B: the calculator

Inputs:

- Model: a select, grouped by vendor, from `PRICING.models`. Default Claude Sonnet 5.6. Show the chosen row's input and output price beside it.
- **input tokens** (default 1,000), **output tokens** (default 300), **requests per day** (default 10,000). Whole numbers, zero allowed. A month is 30 days: say so beside the monthly figure.
- Rupees per US dollar: an editable number, default 92.83, captioned with `PRICING.fx.label` and a link to its source. If it is empty or not a positive number, show dollars only.
- Four toggles. Each reveals its own control and changes the arithmetic:
  1. **This is turn N of a chat**, with a slider N from 1 to 20 (default 5). The input and output fields then mean "tokens in each user message" and "tokens in each reply". Input tokens of the request = N × input + (N − 1) × output. Show "history sent again: (N − 1) × (input + output) tokens". Also show one extra line, "all N turns of this chat", the sum of turns 1 to N.
  2. **Reasoning tokens**, with a number field (default 2,000). Billed output = output + reasoning. Reasoning is not added to the history in toggle 1; say so in a note ("on some models earlier thinking is sent again and billed as input; this calculator leaves that out").
  3. **Cached input**, with a slider 0 to 100% (default 80%). That share of the input tokens is billed at `cacheRead`, the rest at `input`. Note: "The first request pays extra to write the cache (1.25 times the input price at Anthropic and OpenAI). Not included."
  4. **Batch**: every line × 0.5.

Formula, in tokens and dollars per million:

```
inputTokens  = chat ? N*input + (N-1)*output : input
cached       = cachedOn ? inputTokens * share : 0
fresh        = inputTokens - cached
billedOutput = output + (reasoningOn ? reasoning : 0)
usd          = (fresh*price.input + cached*price.cacheRead + billedOutput*price.output) / 1e6 * (batch ? 0.5 : 1)
```

Output: a receipt with one line per part that is switched on (fresh input, cached input, visible output, reasoning, batch discount), each as "tokens × price = dollars", then the total per request, per day and per month in dollars and rupees. Under it a bar split into input, output and reasoning by cost, and one sentence: "Output is 60% of this request." (with "Output and reasoning are …" when reasoning is on). Dollars: at least two significant digits for small amounts (`$0.0050`, `$0.00348`), two decimals with thousands separators from $1 up. Rupees: `toLocaleString('en-IN')`, so ₹1,39,245.

`el.value` returns a JSON string of the whole state, for the flow: `{model, label, price:{input, output, cacheRead}, input, output, perDay, fx, chat:{on, n}, reasoning:{on, tokens}, cached:{on, share}, batch, textTokens, textKind: 'o200k_base' | 'estimate'}`. The element fires a bubbling `input` event on every change. The first real input or click ticks Play (the shell does that).

Expected results, to verify:

| Setting | Per request | Per day | Per month |
|---|---|---|---|
| Defaults (Sonnet 5.6, 1,000 in, 300 out, 10,000 a day, ₹92.83) | $0.0050 (₹0.46) | $50 (₹4,641.50) | $1,500 (₹1,39,245) |
| Defaults, output share | 60% | | |
| Defaults + Batch | $0.0025 | $25 | $750 |
| Defaults + Cached input 80% | $0.00348 (200 × $2 + 800 × $0.10 + 300 × $10) | $34.80 | $1,044 |
| Defaults + Reasoning 2,000 | $0.0250 | $250 | $7,500 |
| Defaults + all three | $0.01174 | | |
| Defaults + turn 5 | 6,200 input tokens, $0.0154 | | |
| Input 100, output 200, turn 5 | 1,300 input tokens, $0.0046; all 5 turns $0.0170 | | |
| Input 100, output 200, turn 10 | 2,800 input tokens, $0.0076; all 10 turns $0.0490 | | |
| Opus 5.6, 2,000 in, 500 out, reasoning 3,000 | $0.0780, reasoning is 77% | | |
| Haiku 5.5, 1,000 in, 300 out | $0.00025 | | |
| Haiku 5.5, 150,000 in, 300 out (long prices) | $0.07575 | | |
| English preset, **Use this count**, 300 out, Sonnet 5.6 | 32 input tokens, $0.003064 | | |

### The flow `bill`

`LA.flows.register('bill', (input) => …)` parses the JSON from `<cost-play>.value`. With no input it uses the defaults above. All numbers come from that state. Draw a receipt that fills in line by line on the right, and the request on the left. Keep ids stable so boxes move between steps.

1. **Your text.** A box for the request. Caption: "You send a request." Data for the box: `{inputTokens, from}` where `from` is "your text, counted with o200k_base", "your text, estimated" or "typed into the calculator".
2. **Counted.** The box becomes a row of token chips (draw at most 12, then "… N in all"). Caption: "It is counted in tokens: 1,000 of them." `why`: "The model's own tokenizer decides the count. Words and characters are not billed."
3. **The input line.** An arrow carries the count to the receipt. Line 1 appears: "input 1,000 × $2 ÷ 1,000,000 = $0.0020". Data: `{tokens, pricePerMillion, usd, inr}`.
4. **Ask** (before the output is drawn; do not put the answer in step 3's data): "Output costs 5 times as much per token as input here. The reply will be 300 tokens. Which line of the bill will be bigger?" `choices`: "Input", "Output", "The same". `accept` is computed from the state. The "5" is `price.output / price.input`, shown with at most one decimal. `reveal`: "1,000 × 1 against 300 × 5: output, $0.0030 against $0.0020."
5. **The reply streams out.** Output chips appear one after another from the model box. Caption: "The model writes 300 tokens, one at a time." Line 2: "output 300 × $10 ÷ 1,000,000 = $0.0030". If reasoning is on, a third line first, drawn dim with a dashed outline: "thinking 2,000 × $10 ÷ 1,000,000 = $0.0200", `why`: "You are not shown these tokens. They are billed as output."
6. **The total.** The lines add up. Caption: "One request: $0.0050, which is ₹0.46." If cached input or batch is on, show their effect as their own receipt lines here.
7. **Ask**: "Now the same request is turn 5 of a chat. Every message is 1,000 tokens and every reply 300. How many input tokens are sent on turn 5?" `kind: 'number'`, `accept`: 5 × input + 4 × output (6,200 by default). `reveal`: "5 messages and the 4 replies so far: 5 × 1,000 + 4 × 300 = 6,200." If the chat toggle is on, use its N in place of 5.
8. **History, billed again.** Four earlier message boxes and four earlier reply boxes slide in above the new message and merge into the input. Data for each: `{turn, role, tokens}`. Caption: "The model keeps nothing, so the app sends all of it again."
9. **The bill for turn 5.** Receipt: "input 6,200 × $2 ÷ 1,000,000 = $0.0124", "output 300 × $10 ÷ 1,000,000 = $0.0030", "total $0.0154". Then five bars for turns 1 to 5, each with a thin highlighted top slice for the new message, as in the lesson's hand note. Caption: "Turn 5 costs 3.1 times turn 1."

Expected with defaults: step 3 $0.0020; ask 1 "Output"; step 5 $0.0030; step 6 $0.0050 and ₹0.46; ask 2 6,200; step 9 $0.0124 + $0.0030 = $0.0154; ratio 3.08. With input 100 and output 200: ask 1 "Output" ($0.0002 against $0.0020), ask 2 1,300, turn 5 $0.0046, ratio 2.09. A case where ask 1 is "Input": 10,000 in and 300 out ($0.0200 against $0.0030). A tie: 1,500 in and 300 out.

On a narrow player (under 560 px) put the request above the receipt.

---

## Numbers and outputs quoted in the prose

All **Run** today with `python3` and no key, from the lesson's own cells (solutions) and `code/0-start/tokens-and-cost.py`, unless marked.

| Where | What the prose says | Source |
|---|---|---|
| Predict | turn 10 sends 2,800 tokens: 10 × 100 + 9 × 200 | arithmetic; step 3 cell prints `turn 10:  2800 tokens in, 200 out` |
| Play table | English 133 / 34 / 32 / 6% too high; Hindi 146 / 37 / 48 / 23% too low; Code 150 / 38 / 45 / 16% too low | Counted; step 1 cell prints `+6%`, `-23%`, `-16%` |
| The idea | `hello` is 1 token, `strawberry` is 3, for GPT-4o | Counted |
| The idea | $0.002 + $0.003 = $0.005 on Claude Sonnet 5.6 | step 2 cell prints `$0.0050` |
| The idea, reveal | $50 a day, $1,500 a month, ₹1,39,245 | 1,500 × 92.83 = 139,245 |
| The idea, bars | 100, 400, 700, 1,000, 1,300; sum 3,500; ten turns 14,500 | step 3 cell; script |
| The idea | "5% on Claude Sonnet 5.6" | $0.10 ÷ $2 |
| The idea | Hindi 1.5 times; "32 tokens or 48" | Counted, 48 ÷ 32 |
| Step 1 output | `english  estimate  34   real  32   error +6%` / `hindi    estimate  37   real  48   error -23%` / `code     estimate  38   real  45   error -16%` | Run |
| Step 3 | ten separate requests $0.022; the chat $0.049; input is $0.029 of it; a 500-token system prompt adds 5,000 input tokens ($0.059) | Run |
| Step 4 output | `base   $ 1,500.00   Rs     139,245` / `budget $ 1,875.00   Rs     174,056` / `output is 60% of each request. Output dominates: True`; "23% of the tokens" is 300 ÷ 1,300 | Run |
| Step 5 output | `per attempt:  A $0.00450   B $0.00900` / `per success:  A $0.01125   B $0.01000` | Run |
| Break it 1 | 84 characters, estimate 21, real 35, 40% too low; `A-10293` is `A`, `-`, `102`, `93` | Counted |
| Break it 2 output | `thinking      0   bill $0.018   thinking is 0% of it` / `   500 … $0.028 … 36%` / `  3000 … $0.078 … 77%` / ` 10000 … $0.218 … 92%`; prompt $0.008, answer $0.010, thinking $0.060 | Run |
| Break it 3 | 10,000 × $5 = $0.050; 13,000 × $5 = $0.065 | arithmetic on the documented "approximately 30 percent" |
| Break it 4 output | `your log says:  $0.010` / `the bill says:  $0.030   (3 requests)` | Run |
| In real models, usage cell | stand-in: 15 tokens in, 4 out; cost `$0.00000350` | Run |
| In real models, cost box | at most 1,024 output tokens × $0.50 ÷ 1,000,000 = $0.000512, "about $0.0005, which is ₹0.05" | arithmetic |
| Go deeper, formula cell | `plain $0.00500` / `80% cached $0.00348` / `2,000 of thinking $0.02500` / `batch $0.00250`; all three $0.01174; "saved 30%" is 0.00152 ÷ 0.005 | Run |
| Go deeper, break-even cell | 1, 2, 2 | Run |
| Go deeper, square law | 5,500 + 9,000 = 14,500; 20 turns: 21,000 + 38,000 = 59,000 | arithmetic; `chat_input_tokens` in the script |
| Go deeper, two models together | 0.0045 + 0.60 × 0.009 = $0.0099; succeeds on 0.4 + 0.6 × 0.9 = 94%; $0.0105 a success; at 80%: $0.0063, 98%, $0.0064 | arithmetic |
| Go deeper, rupee table | English 5,980 input, 750 output, $0.01946, ₹1,80,647; Hindi 6,970, 1,125, $0.02519, ₹2,33,839; ratio 1.29; difference ₹53,192 | Run (script section 8) |
| Exam rubric | Q2: 1.2 billion tokens a day, $2,400; Q3: $0.058, 69%; Q4: 350, 950, 2,600; Q9: $0.010 and $0.0089 | arithmetic |

Check messages were tested against 40 wrong answers. 38 fail on an assert whose message names the mistake. The other two are wrong key names in the usage cell, which raise a plain `KeyError`; the hints cover them. Every starter fails with `NameError: name '____' is not defined`, and every solution passes its check.

## Could not confirm

- **Whether Google's `count_tokens` call is free.** The token page gives no price. The lesson says so and tags it Not public. The task brief called the call `countTokens`; the page and SDK call it `count_tokens`.
- **Which encoding GPT-6 uses.** Not published (carried over from the tokenization lesson's sheet). The widget's counts are therefore exact only for GPT-4o and GPT-5 family models.
- **Any Claude or Gemini token count.** No key was used, and neither vendor publishes a tokenizer for current models. Every count in the lesson is `o200k_base`, and the lesson says so wherever a count is priced on another vendor's model.
- **OpenAI's "Long" context prices** (above 272,000 input tokens). The Long tab was not opened. The lesson and the widget only say that higher rates apply.
- **Why output is priced at 5 times input.** No vendor page states it. Tagged Inferred.
- **How long a batch takes.** Not read today, so the lesson gives no turnaround time.
- **The real-key path of the usage cell.** Not run. With a key it calls the provider's cheapest model with the default `max_tokens` of 1,024.
- **Head-office countries on the two cards** (Vanta, Cursor: "United States"). Taken from `research/in-the-wild.md`; neither post states it.
- **Left out of the price table because of a pending change or a different ratio:** Gemini 3.8 Flash (price doubles on 1 January 2027), Gemini 3.5 Flash-Lite, Gemini Neon, Gemini Hydrogen.
- **The Karpathy chapter's content.** Only its title and start time are used.
- **Page dates of the vendor docs.** None of the Anthropic, OpenAI developer or Google pages shows a date.

## Notes for later stages

- **Two departures from the brief, both to hold the core near 20 minutes.** (1) The `llm` cell that reads `usage` (`m1-usage`) sits in "In real models" under "Where the counts come from", not in Code along. Code along has the five steps the brief lists. (2) Break it has all four experiments, but 1 and 3 have no cell: each is a prediction plus, for 1, a paste into the widget. A `<break-it>` with no cell opens its "why" after the prediction alone.
- **Core time: about 21 minutes** by my count (core prose about 2,350 words; the reference lesson's is about 1,720). If the walk-through finds it long, the first things to move to Go deeper are step 5 (cost per successful task, with its prediction) and experiment 3.
- **The ProjectDiscovery card was not added.** The Messages lesson already owns `projectdiscovery-resend-cost` from the same post. This lesson uses a new Vanta card (opposite choice: a lower cache-hit rate and a lower bill) and a new Cursor card, and mentions ProjectDiscovery in one sentence with a link to Messages. Entries added: wild `vanta-cache-miss-fewer-tools`, `cursor-pricing-change`.
- **Glossary.** Added `output-tokens`, `mtok`, `usage`, `reasoning-tokens`, `prompt-caching`, `batch-api`, `rate-limit`, `cost-per-successful-task`. `input-tokens` already existed (Messages lesson) and was left alone. The lesson also links `stand-in`, `system-prompt`, `agent`, `stateless`, `context-window` and `token`, which other lessons own. The existing `batch` entry is the training sense; the pricing sense is `batch-api`.
- **Resources added:** `anthropic-pricing`, `openai-pricing`, `gemini-pricing`, `openai-counting-tokens-help`, `anthropic-thinking-pricing`, `anthropic-prompt-caching`, `openai-prompt-caching`, `vanta-cache-miss-post`, `indic-token-tax-preprint`, `rbi-reference-rate`. Reused by id: `anthropic-token-counting`, `openai-tokenizer-tool`, `tiktokenizer`, `karpathy-gpt-tokenizer-video`, `projectdiscovery-prompt-caching-post`.
- **Catch-ups.** `token` and `token-pricing` are new and point to `0-start/tokens-and-cost~the-idea`. `messages-list` was written by the Messages author and exists; the lesson's `needs` is `["messages-list"]`.
- **Builder.** Button and row labels the prose names: Load the real tokenizer, English, Hindi, Code, characters ÷ 4, Use this count, output tokens, requests per day, This is turn N of a chat, Reasoning tokens, Cached input, Batch. The flow "stops twice to ask you something". The page was opened at `http://localhost:8800/#/l/0-start/tokens-and-cost` once: 8 predict questions, 10 cells, 4 experiments, 4 hand notes, 2 right-now boxes, 2 cards and the summary note all rendered, with no maths spans made from dollar signs and no glossary warnings. Hand-note and summary-note text was measured inside each viewBox. Cells were run in local Python only, not in Pyodide.
- **Rupee grouping.** Prose and the widget use Indian grouping (₹1,39,245). The step 4 cell prints Python's grouping (`Rs 139,245`). Same number; the walk-through may want one sentence about it.
- **Stand-in numbers.** "15 tokens in and 4 out" depends on `code/_lib/llm.py`, which another author changed today. It still printed 15 and 4 after that change. Re-check if `llm.py` changes again.
- **Where prices live, for the monthly refresh** (`moving: true`, review after 2027-01-24): `PRICING` in the widget; `PRICES` in the step 2 cell and `SONNET` in the formula exercise; `PRICES` and `USD_INR` in `code/0-start/tokens-and-cost.py`; both right-now boxes; the worked example in The idea (Sonnet 5.6, $2 and $10); experiment 2 (Opus 5.6, $4 and $20); experiment 3 (Opus 4.6 and 4.7, $5 and $25); the rupee table; the glossary entry `prompt-caching`; the exam rubric. Two dated changes fall before the review date: Gemini 3.8 Flash doubles on 1 January 2027 (not in the table), and Gemini 4 cache writes start costing 1.25 times on 12 January 2027 (stated in the box).
- **Claim check.** The quotations most worth checking word for word are in Break it 2 and 3, the right-now box, "Why an output token costs more", the cache break-even section, "Budgets, alerts and limits", and the two cards. The tiktoken facts were not re-opened here; they come from the tokenization lesson's sheet and check file.
- **Exam.** 13 questions. Question 11 is the one the lesson cannot answer (a Claude token count). Question 1 is the cumulative trace. The learner needs the two wild cards and three catch-up cards named at the top of the exam file.
