# Claims sheet: "Context window and token limits" (`0-start/context-window-and-limits`)

Compiled 25 December 2026. Every page below was opened that day. Vendor pages were read as page text: either the vendor's own Markdown version of the page, returned in full, or the HTML fetched and stripped to text and searched for the exact sentence. A quotation in this sheet was seen word for word in that text unless it is marked *(summary)*. "Undated" means the page shows no date, so only the day it was opened applies.

**How the checks were done.** Model limits and rate limits were read from the vendors' live pages, not from `research/state-of-ai-2026-12.md`. Everything marked **Run** was executed with local `python3` and no API key in the environment, so every `chat()` call was answered by the stand-in. Token counts marked **Counted** were produced in the browser by the site's pinned `js-tiktoken` 1.0.21 with the `o200k_base` ranks file (`LA.cdn.tiktokenLite`, `LA.cdn.tiktokenO200k`). No real API was called.

**Labels.** *Documented*: the vendor or author states it on the page quoted. *Run*: printed by the lesson's code today. *Counted*: produced by the pinned tokenizer today. *Inferred*: follows from documented facts; nobody states it. *Not public*: no primary source found.

---

## 1. Context window: what it is and what counts

Source: Anthropic, Context windows, https://platform.claude.com/docs/en/build-with-claude/context-windows (undated). All Documented.

| Claim in the lesson | Quote |
|---|---|
| Input and output share the window | "The “context window” refers to all the text a language model can reference when generating a response, including the response itself." |
| What counts | "Everything in the request counts toward the context window: the system prompt, every message in `messages` (including tool results, images, and documents), and your tool definitions. The output Claude generates for the turn, including its extended thinking, counts too." |
| Context rot | "A larger context window allows the model to handle more complex and lengthy prompts, but more context isn’t automatically better. As token count grows, accuracy and recall degrade, a phenomenon known as *context rot*." |
| Thinking and the cap | "Thinking tokens are a subset of your `max_tokens` parameter, are billed as output tokens, and count toward rate limits. With adaptive thinking, Claude determines its thinking allocation dynamically, so thinking token usage varies from request to request." |
| Earlier thinking stays on current models | "The API keeps previous thinking blocks by default on these models, where those blocks count toward the context window like any other input tokens: Claude Opus 4.5 and later Opus models; Claude Sonnet 4.6 and later Sonnet models; Claude Haiku 5.5; Claude Fable 5.2 …". "On earlier Opus and Sonnet models and all Haiku models through Claude Haiku 4.5, the API automatically strips previous thinking blocks". |
| Input alone too big | "If the input alone already exceeds the model’s context window, the API returns a 400 `invalid_request_error` (“prompt is too long”) on every model." |
| Input + cap too big | "On Claude 4.5 models and newer, if input tokens plus `max_tokens` exceeds the context window size, the API accepts the request. If generation then reaches the context window limit, it stops with `stop_reason: "model_context_window_exceeded"`. On earlier models, the API returns a validation error instead." |
| Chat apps may drop the oldest | Footnote: "Chat interfaces such as claude.ai can also manage the context window on a rolling “first in, first out” basis." |
| Compaction, beta | "Compaction automatically summarizes earlier parts of the conversation on the server, so the conversation can continue past the context window limit. It is available in beta for Claude 4.6 and later models". Overview page https://platform.claude.com/docs/en/build-with-claude/compaction : "Compaction replaces the older turns of a conversation with a summary that Claude writes on the server … because response quality degrades as a conversation grows." |
| Cache does not free room | "Cached prompt prefixes still occupy the context window" |
| Token counter is an estimate | https://platform.claude.com/docs/en/build-with-claude/token-counting : "The token count is an **estimate**." and "Token counting is **free to use** but subject to requests per minute rate limits". |

## 2. Window and output ceilings by model

| Model | Numbers as shown | Source |
|---|---|---|
| Claude Fable 5.2, Opus 5.6, Sonnet 5.6, Haiku 5.5 | "Context window: 1M tokens", "Max output: 128K tokens". Footnotes: "1M tokens is roughly 555k words or 2.5M Unicode characters on the current tokenizer"; "Max output: Synchronous Messages API limit." No exact figure is given. | https://platform.claude.com/docs/en/models/overview (undated) |
| Claude Haiku 5.5 price | "From $0.10 / input MTok, From $0.50 / output MTok" (used in the cost box) | same page |
| GPT-6.3 Astra | "1,050,000 context window 922,000 max input tokens 128,000 max output tokens" | https://developers.openai.com/api/docs/models/gpt-6.3-astra (undated) |
| GPT-6.2 Sol | "1,050,000 context window 922,000 max input tokens 128,000 max output tokens". Rate limits: "Build 5,000 1,000,000; Launch 10,000 4,000,000; Grow 15,000 40,000,000" (RPM, TPM) | https://developers.openai.com/api/docs/models/gpt-6.2-sol (undated) |
| GPT-6 Luna | "1,050,000 context window 128,000 max output tokens". No "max input" line on this page. Price "Input $0.10 … Output $0.50" | https://developers.openai.com/api/docs/models/gpt-6-luna (undated) |
| Gemini 4 Carbon | "**Context window (unified input and output token limit)** 1,048,576 **Max output** 65,536 (default synchronous) / up to 1,048,576 (with long decode)". Page shows "Latest update: November 2026" *(summary)*. | https://aistudio.google.com/docs/models/gemini-4-carbon |

Arithmetic in the lesson: 922,000 + 128,000 = 1,050,000 (Inferred: OpenAI does not write the sum, the three numbers are side by side). GPT-6.1 Terra is not in the table: its page was not opened.

History: Lost in the Middle (below) states "GPT-3.5-Turbo has a maximum context length of 4K tokens" and "Claude-1.3 has a maximum context length of 8K tokens". Google's long-context page: "Earlier versions of generative models were only able to process 8,000 tokens at a time." These support "In 2023 a common window was 4,000 to 8,000 tokens."

## 3. Reasoning tokens

- OpenAI, https://developers.openai.com/api/docs/guides/reasoning (undated). "While reasoning tokens are not visible via the API, they still occupy space in the model’s context window and are billed as output tokens." "Depending on the problem’s complexity, the models may generate anywhere from a few hundred to tens of thousands of reasoning tokens." "If the generated tokens reach the context window limit or the max_output_tokens value you’ve set, you’ll receive a response with a status of incomplete and incomplete_details with reason set to max_output_tokens. This might occur before any visible output tokens are produced, meaning you could incur costs for input and reasoning tokens without receiving a visible response." "OpenAI recommends reserving at least 25,000 tokens for reasoning and outputs when you start experimenting with these models."
- OpenAI reference, https://developers.openai.com/api/reference/resources/responses/methods/create : `max_output_tokens`: "An upper bound for the number of tokens that can be generated for a response, including visible output tokens and reasoning tokens. minimum 16".
- Google, https://aistudio.google.com/docs/thinking : "The `max_output_tokens` generation parameter sets the maximum number of tokens a response can generate, including thought tokens. When set, this parameter acts as a hard cutoff enforced by the infrastructure without changing how the model allocates its thinking budget". "Input, thinking, and output tokens share a single 1M-token context window (`1,048,576` tokens)."
- Anthropic: see section 1.

## 4. Overflow, by API

- Anthropic: section 1. Documented.
- OpenAI reference (same URL as above), request parameter `truncation`: "optional "auto" or "disabled" or null (default: "disabled") Deprecated. The truncation strategy to use for the model response. auto: If the input to this Response exceeds the model’s context window size, the model will truncate the response to fit the context window by dropping items from the beginning of the conversation. On some models, trimming can begin earlier because the API subtracts the model’s maximum output allowance from its input limit, even if you set a lower max_output_tokens. disabled (default): If the input size will exceed the context window size for a model, the request will fail with a 400 error." The word "Deprecated" appears on the request parameter and not on the same field where it is echoed in the response object.
- OpenAI error codes, https://developers.openai.com/api/docs/guides/error-codes : "For context_length_exceeded, shorten the input or use a model with a larger context window. Leave room for the output, including reasoning tokens."
- OpenAI compaction, https://developers.openai.com/api/docs/guides/compaction : "You can enable server-side compaction in a Responses create request … by setting context_management with compact_threshold."
- OpenAI conversation state, https://developers.openai.com/api/docs/guides/conversation-state *(summary)*: the context window "is the maximum number of tokens that can be used in a single request", covering input, output and reasoning tokens. Not quoted in the lesson.
- Google long context, https://aistudio.google.com/docs/long-context : "If your input tokens plus `max_output_tokens` exceed 1,048,576 tokens, the API automatically caps the output limit to the remaining space in the context window (`1,048,576` minus your input tokens)." Nothing on this page, the thinking page or the model page says what is returned when the input alone is larger. **Not public** as far as we found.
- How any chat app decides what to drop: only Anthropic's footnote above. **Not public** in detail.

## 5. Stop reasons

- Anthropic, https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons (undated). Table rows seen in the page text: "max_tokens The response reached your max_tokens limit. Raise max_tokens or continue the response." "model_context_window_exceeded The response filled the model’s context window. Treat the response as truncated." Also listed: `end_turn`, `stop_sequence`, `tool_use`, `pause_turn`, `refusal`, `server_timeout` (beta), `schema_enforcement_failed` *(the last two from the summary; the lesson says only "two newer ones")*. "If Claude’s response is cut off because it hit the max_tokens limit, and the truncated response contains an incomplete tool use block, you’ll need to retry the request with a higher max_tokens value to get the full tool use."
- OpenAI reference: `incomplete_details.reason`: "One of the following: "max_output_tokens" "max_messages" "content_filter" "steered" "reasoning_deadline_exceeded"". `status: "completed"` appears in the reference's examples. How a function call shows in the status was **not checked**: the table says so.
- Google, https://aistudio.google.com/api-reference/interactions-api : status values "`in_progress` … `requires_action`: The interaction requires action/input from the user. `completed` … `failed` … `cancelled` … `incomplete`: The interaction is completed, but contains incomplete results (e.g. hitting max_tokens)."
- This course's `chat()` values `end`, `max_tokens`, `tool_use`, `refusal`: `AUTHORING.md`, "Calling a model from a cell". Run: the stand-in returns `max_tokens` and `end` in the Break it cell.
- "The cap is applied from outside; the model did not plan a shorter answer": Documented for Gemini (the "hard cutoff enforced by the infrastructure" quote). For Claude and GPT it is **Inferred** from the stop-reason pages; neither says whether the model is told its cap.

## 6. Rate limits

Anthropic, https://platform.claude.com/docs/en/api/rate-limits (undated). All Documented.

- "The rate limits for the Messages API are measured in requests per minute (RPM), input tokens per minute (ITPM), and output tokens per minute (OTPM) for each model class. If you exceed any of the rate limits, you get a 429 error describing which rate limit was exceeded. When the response has a `retry-after` header, wait that many seconds before retrying."
- "Limits are set at the organization level."
- "The API uses the token bucket algorithm to do rate limiting. This means that your capacity is continuously replenished up to your maximum limit, rather than being reset at fixed intervals."
- "You might hit rate limits over shorter time intervals. For instance, a rate of 60 requests per minute (RPM) might be enforced as 1 request per second."
- "OTPM limits apply in real time and count only the tokens that the model generates. Setting a higher `max_tokens` … value has no rate limit downside."
- "**The API’s default ITPM rate limits count only uncached input tokens.**" "`cache_read_input_tokens` (tokens read from cache) ✗ Do NOT count toward ITPM". "With a 2,000,000 ITPM limit and an 80 percent cache hit rate, you could effectively process 10,000,000 total input tokens per minute".
- Start tier row: "Claude Opus 5.6 and Claude Opus 5.5 | 4,000 | 2,000,000 | 400,000".
- Spend cap: "While usage is paused, API requests return HTTP 429"; "The error type is `rate_limit_error`, the same as for a rate limit, but the response has no `retry-after` header. Retrying, including the SDK’s automatic retries, fails until access resumes."; `error.details.error_code` is `enforced_spend_limit_reached`.
- Ramp limits: "After a sharp increase in usage, requests can return a 429 error even while you’re under your ITPM and OTPM rate limits."
- Headers: `retry-after`, `anthropic-ratelimit-input-tokens-remaining` and the rest of the table.
- Errors page, https://platform.claude.com/docs/en/api/errors : "413 - `request_too_large`: Request exceeds the maximum allowed number of bytes." "429 - `rate_limit_error`: Your organization has hit a rate limit, reached its usage tier’s monthly spend cap, or reached a spend limit on the Claude Code workspace."

OpenAI, https://developers.openai.com/api/docs/guides/rate-limits (undated). Documented.

- "Rate limits use metrics such as RPM (requests per minute), RPD (requests per day), TPM (tokens per minute), TPD (tokens per day), IPM (images per minute) … Rate limits can be hit across any of the options depending on what occurs first."
- "Model rate limits apply to organizations and projects. Limits vary by model."
- "An output limit that’s too high can cause rate limit errors."
- "Each unsuccessful request can count toward your per-minute limit."
- "The API can return slow_down when your request rate increases too quickly"; "A slow_down error can occur even when your traffic is within its requests-per-minute and tokens-per-minute limits."
- Headers: `x-ratelimit-remaining-tokens`, `retry-after-ms`, `Retry-After`. "For a temporary failure, prefer a valid retry-after-ms in milliseconds, then Retry-After in seconds or as an HTTP date."
- Error codes on a 429: `rate_limit_exceeded`, `slow_down`, `credit_balance_exhausted` (seen in the page's code samples).
- Whether cached input counts toward TPM is not stated on this page: the lesson's table says "not stated on the page".

Google, https://aistudio.google.com/docs/rate-limits . Documented.

- "Rate limits are usually measured across three dimensions: Requests per minute (**RPM**), Tokens per minute (input) (**TPM**), Requests per day (**RPD**)."
- "Rate limits are applied per project, not per API key."
- "standard tokens per minute (TPM) limits count cached input tokens at a 1:1 ratio toward total input tokens."
- "If you hit a spend-based rate limit, the API returns a `429 RESOURCE_EXHAUSTED` error." The page names this code for spend-based limits and for the Live API. It does not print the code for an ordinary RPM or TPM breach; the lesson's table gives "429 `RESOURCE_EXHAUSTED`" for "over the limit". See Could not confirm.

## 7. Fits is not the same as used well

- **Lost in the Middle.** https://arxiv.org/abs/2307.03172 . Authors: Nelson F. Liu, Kevin Lin, John Hewitt, Ashwin Paranjape, Michele Bevilacqua, Fabio Petroni, Percy Liang (seven: "Liu and six co-authors"). Submitted 6 Jul 2023 (v1), last revised 20 Nov 2023 (v3). Comments: "Accepted for publication in Transactions of the Association for Computational Linguistics (TACL), 2023". Abstract: "We analyze the performance of language models on two tasks that require identifying relevant information in their input contexts: multi-document question answering and key-value retrieval. … we observe that performance is often highest when relevant information occurs at the beginning or end of the input context, and significantly degrades when models must access relevant information in the middle of long contexts, even for explicitly long-context models." Body (ar5iv HTML of the same paper): "when relevant information is placed in the middle of its input context, GPT-3.5-Turbo’s performance on the multi-document question task is lower than its performance when predicting without any documents (i.e., the closed-book setting; 56.1%)." Models: "open (MPT-30B-Instruct, LongChat-13B (16K)) and closed (OpenAI’s GPT-3.5-Turbo and Anthropic’s Claude-1.3)". Windows: GPT-3.5-Turbo 4K and 16K, Claude-1.3 8K and 100K.
- **NoLiMa.** https://arxiv.org/abs/2502.05167 . Ali Modarressi, Hanieh Deilamsalehy, Franck Dernoncourt, Trung Bui, Ryan A. Rossi, Seunghyun Yoon, Hinrich Schütze (seven). Submitted 7 Feb 2025, v3 9 Jul 2025. "Accepted at ICML 2025". Abstract: "We evaluate 13 popular LLMs that claim to support contexts of at least 128K tokens. … At 32K, for instance, 11 models drop below 50% of their strong short-length baselines. Even GPT-4o, one of the top-performing exceptions, experiences a reduction from an almost-perfect baseline of 99.3% to 69.7%."
- **Context Rot.** https://www.trychroma.com/research/context-rot (the address research.trychroma.com/context-rot redirects here). "Chroma Technical Report July 14, 2025", Kelly Hong, Anton Troynikov, Jeff Huber. "we evaluate 18 LLMs, including the state-of-the-art GPT-4.1, Claude 4, Gemini 2.5, and Qwen3 models". LongMemEval section: "Full input, which utilizes the full 113k token LongMemEval input"; "Focused prompts average to ~300 tokens"; "Across all models, we see significantly higher performance on focused prompts compared to full prompts." Their own limits: "this evaluation is not exhaustive of real-world use cases"; "We also do not explain the mechanisms behind this performance degradation." The description "a company that works on retrieval for AI applications" is taken from the page's own line "Interested in working on improving retrieval for AI applications? Chroma is Hiring". "It was not published in a journal" is our reading of "Technical Report".
- **LOCA-bench.** https://arxiv.org/abs/2602.07962 . Weihao Zeng, Yuzhen Huang, Junxian He. Submitted 8 Feb 2026, v1 only: a preprint. Abstract: "as the amount of context grows, their reliability often deteriorates, a phenomenon known as "context rot""; "While agent performance generally degrades as the environment states grow more complex, advanced context management techniques can substantially improve the overall success rate."
- Google long context: "In cases where you might have multiple "needles" or specific pieces of information you are looking for, the model does not perform with the same accuracy." "Generally, if you don't need tokens to be passed to the model, it is best to avoid passing them. However, … the model is highly capable of extracting that information (up to 99% accuracy in many cases)."
- **Limits of this evidence (stated in the lesson).** None of the four tested Claude Fable 5.2, Opus 5.6, GPT-6.x or Gemini 4. Tasks are mostly synthetic. The lesson's conclusion ("direction well supported, size on today's models must be measured") is **Inferred**.
- Also opened, not used: arXiv 2601.02023 (Ebrahimzadeh and Salili, "Not All Needles Are Found", workshop paper, tests Gemini-2.5-flash, ChatGPT-5-mini, Claude-4.5-haiku, Deepseek-v3.2-chat).

## 8. Other claims

- Tool results must follow their calls: https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls : "Tool result blocks must immediately follow their corresponding tool use blocks in the message history."
- Subagents: https://code.claude.com/docs/en/sub-agents : "Each subagent runs in its own context window with a custom system prompt, specific tool access, and your permission rules."
- Attention cost: Vaswani et al., Attention Is All You Need, https://arxiv.org/abs/1706.03762 , Table 1: "Self-Attention | Complexity per Layer O(n² · d)", "n is the sequence length, d is the representation dimension".
- "The model has to keep something in memory for every token in the window while it writes" and "a model is trained on sequences up to some length; beyond that its behaviour is not reliable": **Inferred**, general background that Modules 3 and 7 teach. Lost in the Middle gives partial support for the second ("only when evaluated on sequences within its training-time sequence length").
- 1,000 tokens ≈ 750 words (OpenAI) or 555 words (Anthropic, current tokenizer): from the `token` catch-up card and the Anthropic footnote in section 2.
- Throughput example (400,000 OTPM ÷ 2,000 tokens = 200 answers a minute; 200 × 40 s ÷ 60 = 133 in flight): arithmetic on the Start-tier number. The 2,000-token answer and 40 seconds are invented for the example.
- Budget example in Go deeper (1,000,000 − 128,000 = 872,000; − 20,000 − 15,000 = 837,000; ÷ 9,000 = 93): arithmetic. The system prompt, tools and per-step sizes are invented.

## 9. In the wild

### 9.1 Cursor — https://cursor.com/blog/dynamic-context-discovery

"Jan 6, 2026 · research", "Dynamic context discovery", Jediah Katz. Re-opened today. Quotes used on the card, each seen in the page text:

- "The common approach coding agents take is to truncate long shell commands or MCP results. This can lead to data loss, which could include important information you wanted in the context."
- "In Cursor, we instead write the output to a file and give the agent the ability to read it. The agent calls tail to check the end, and then read more if it needs to. This has resulted in fewer unnecessary summarizations when reaching context limits."
- "When the model's context window fills up, Cursor triggers a summarization step to give the agent a fresh context window with a summary of its work so far. But the agent's knowledge can degrade after summarization since it's a lossy compression of the context."
- "After the context window limit is reached, or the user decides to summarize manually, we give the agent a reference to the history file. If the agent knows that it needs more details that are missing from the summary, it can search through the history to recover them."
- "In an A/B test, we found that in runs that called an MCP tool, this strategy reduced total agent tokens by 46.9% (statistically significant, with high variance based on the number of MCPs installed)."

The card writes "outside tools" where the post writes "MCP tool", to avoid an unexplained term. The card's `turn` question (4,000 lines of test output) is ours, not from the post.

### 9.2 Grab — https://engineering.grab.com/llm-powered-data-classification

"LLM-powered data classification for data entities at scale", page date 15 Jul 2024. "Editor’s note: This post was originally published in October 2023 and has been updated". Re-opened today. Quotes used:

- "The input length cannot surpass the context length, which was 4000 tokens for GPT3.5 at the time of development (or around 3000 words)."
- "Currently, all Azure OpenAI model deployments share the same quota under one account, which is set at 240K tokens per minute."
- "it helps aggregate the requests into reasonable mini-batches. Aggregation is achievable through the message queue at fixed intervals. In addition, a rate limiter is attached at the workflow level."
- "Within a month since its rollout, we have scanned more than 20,000 data entities, averaging around 300-400 entities per day." "we are saving approximately 360 man-days per year".

"About 250 times smaller" on the card is 1,000,000 ÷ 4,000. The card says "used in 2023".

## 10. What's new candidates (not added)

1. Gemini 4 models share one 1,048,576-token window across input, thinking and output, and can write up to that with "long decode". Source: https://aistudio.google.com/docs/long-context and the Gemini 4 Carbon page ("Latest update: November 2026"). Solidity: Shipped. Release date not confirmed.
2. OpenAI's Responses API marks the `truncation` request parameter as deprecated; compaction through `context_management` is the documented way to manage a long conversation. Source: the API reference and the compaction guide. Solidity: Shipped. Date of the change not found.
3. Anthropic offers compaction on demand with the beta header `compact-2026-09-04`. Source: https://platform.claude.com/docs/en/build-with-claude/compaction . Solidity: Shipped (beta). The date is read from the header name only.

---

## Widget and flow spec

File: `widgets/context-window-and-limits.js`. One custom element, `<window-fill>`, and one flow, `overflow`. No shadow DOM. Nothing downloads before a click.

### Counting

- Until the reader presses **Load the real tokenizer**, a text's size is `Math.ceil(text.length / 4)` (0 for an empty string), and a small label says "estimate: characters ÷ 4".
- The button loads `LA.cdn.tiktokenLite` and `LA.cdn.tiktokenO200k` exactly as `widgets/tokenization.js` does (`realPromise ||= Promise.all([...])`), then every count is `enc.encode(text).length` and the label says "counted with o200k_base". Show the download size on the button, as the tokenization widget does.
- The tools block is counted on its JSON string (below), the way an API would receive it.

### Default content

| Block | Text | Estimate | o200k_base (Counted) |
|---|---|---|---|
| System prompt | `You are a support assistant for a small online bookshop. Answer in two sentences at most. Never promise a refund.` | 29 | 24 |
| Tools (JSON below) | 356 characters | 89 | 78 |
| History 1, user | `Hi, my name is Ada. I ordered two books last week, order 4417.` | 16 | 19 |
| History 2, assistant | `Hello Ada. Order 4417 has two books and left the warehouse on Monday.` | 18 | 17 |
| History 3, user | `One of them is a gift. Can it be wrapped?` | 11 | 12 |
| History 4, assistant | `It has already shipped, so it cannot be wrapped now. I am sorry about that.` | 19 | 18 |
| Question | `When will it arrive, and what was my order number again?` | 14 | 13 |

Tools JSON (one line, no spaces, as `JSON.stringify` gives it):

```
[{"name":"find_order","description":"Look up an order by its number.","input_schema":{"type":"object","properties":{"order_number":{"type":"string"}},"required":["order_number"]}},{"name":"search_books","description":"Search the catalogue by title or author.","input_schema":{"type":"object","properties":{"query":{"type":"string"}},"required":["query"]}}]
```

**Add a turn** appends the next pair from this cycle (after the fourth, start again):

| # | User | est / o200k | Assistant | est / o200k |
|---|---|---|---|---|
| 1 | `Do you have anything by Ursula Le Guin in stock?` | 12 / 11 | `Yes. We have A Wizard of Earthsea and The Dispossessed, both in paperback.` | 19 / 19 |
| 2 | `Add The Dispossessed to a new order, please.` | 11 / 12 | `Done. The Dispossessed is in a new order and will ship tomorrow.` | 16 / 16 |
| 3 | `What are your opening hours over the holidays?` | 12 / 9 | `The shop is online only. Support is open from nine to five on weekdays.` | 18 / 16 |
| 4 | `Can you recommend a short novel for a long train ride?` | 14 / 12 | `Try The Old Man and the Sea. It is about a hundred pages.` | 15 / 15 |

Defaults: Window 300 (slider 100 to 600, step 10). Reserved for the answer 60 (slider 0 to 200, step 10). Of which thinking 20 (slider 0 to the reserve, step 10, clamped when the reserve shrinks). Tools on.

### `<window-fill id="win">`: elements, top to bottom

1. **The bar.** One horizontal stacked bar. A vertical marker shows the edge of the window, labelled `window: 300`. Segments, in order: System prompt, Tools, one segment per history message (two alternating shades for user and assistant), Question, then **Reserved for the answer** drawn as an outline (it is not written yet) with its first part, **thinking**, hatched. Scale the bar to `max(window, input + reserve)` so the marker is always visible. Anything to the right of the marker is drawn in `--bad`. Each segment has an accessible name with its label and count ("System prompt, 29 tokens"). A legend under the bar repeats label and count.
2. **Readout.** `Input 196 · reserved 60 (thinking 20) · window 300`. Then the headline number: **Room left for the answer: 104 tokens** (this is `window − input`; it is what the lesson's `budget()` calls `free`). Then one status line: `Fits, with 44 tokens to spare.` when `input + reserve ≤ window`, else `Over by 14 tokens.` in `--bad`. If `window − input ≤ 0`: `The input alone is larger than the window. Nothing can be written.`
3. **Controls.** Window slider. Reserve slider and thinking slider. System prompt `<textarea>`. Tools: a checkbox `Send 2 tool descriptions`, and a `<details>` that shows the JSON read-only. History: one row per message with the role, an editable text field, its count and **Delete**. Buttons **Add a turn** and **Reset**. Question `<textarea>`. The tokenizer button.
4. **Overflow panel**, shown only when `input + reserve > window`. Heading: `The window is full. Something must go.` Four buttons that behave as a radio group. Choosing one shows its consequence. None of them changes the conversation: the reader keeps editing.
   - **Refuse.** Text: `The request is not sent. Nothing is lost, and nothing is answered.` Smaller: `An API does the same when the input alone is over the window. Anthropic's answer is a 400 error: "prompt is too long".`
   - **Drop the oldest.** Same rule as the lesson's `trim`. `room = window − reserve − system − tools − question`. Walk the history from the newest message back, keeping each while the running total stays within `room`, and stop at the first that does not fit. Then remove kept messages from the front until the first is from the user. Show the dropped messages struck through in the history list and removed from the bar. Text: `Dropped N messages (T tokens). The model can no longer read:` then the dropped texts. If `room < 0`: `Even with no history the request does not fit. Dropping cannot fix this.`
   - **Summarise.** Take the same dropped set. The summary text is `Summary: ` + the first 6 words of each dropped message, joined with ` / `. Count it like any text. If the request still does not fit with the summary in it, move the next oldest message (two, if needed to keep a user message first) into the dropped set and build the summary again. Show the summary text and `T tokens became S`. Label, always visible: `A stand-in summariser: the first 6 words of each message. A real one is a model call, and it also has to guess what will matter later.`
   - **Shrink the answer.** `K = window − input`. Text: `The answer may now be at most K tokens. You wanted R. If the model needs more, the reply is cut off and its stop reason says max_tokens.` and `Thinking takes the first min(thinking, K) of them, which leaves A for the answer you see.` with `A = max(0, K − thinking)`.
5. **`el.value`** (a string, read by the flow player): `JSON.stringify({window, reserve, thinking, kind: 'estimate' | 'o200k_base', system: {text, tokens}, tools: {on, tokens}, messages: [{role, text, tokens}], policy})`. `messages` is the history followed by the question as a final `user` message. Fire a bubbling `input` event on every change.

Layout under 560 px: controls stack in one column; the bar keeps its full width; the legend wraps.

### Expected numbers for the default content

Estimate counts, window 300, reserve 60:

| State | Input | Input + reserve | Readout |
|---|---|---|---|
| On load | 29 + 89 + 64 + 14 = 196 | 256 | Room left 104. Fits, with 44 to spare |
| After **Add a turn** once (+31) | 227 | 287 | Room left 73. Fits, with 13 to spare |
| After **Add a turn** twice (+27) | 254 | 314 | Room left 46. Over by 14 |

In that last state: **Drop the oldest** has `room = 300 − 60 − 29 − 89 − 14 = 108`. The history is 16, 18, 11, 19, 12, 19, 11, 16 (122). Walking back, everything fits except the first message (106 fits, 122 does not), so History 1 is dropped. The list would then start with the assistant's History 2, so that goes too: **2 messages, 34 tokens**, and the dropped texts are the two that contain the name and the order number. **Summarise** gives `Summary: Hi, my name is Ada. I / Hello Ada. Order 4417 has two`, 62 characters, 16 tokens: `34 tokens became 16`. **Shrink the answer**: K = 46, A = 26.

With `o200k_base`, same window and reserve: on load the input is 24 + 78 + 66 + 13 = 181 (fits, 59 to spare). One added turn: 211. Two: 239 (fits, 1 to spare). Three: 264, over by 24.

### Flow `overflow` (`<flow-player flow="overflow" input-from="#win">`)

Input: the `value` JSON above. With no input, use the default content with estimate counts. If there are fewer than two history messages, throw `Object.assign(new Error('Add a turn in the box above first.'), { notReady: true })`.

Definitions. `F = system + tools` (tools counted only if on). A *turn* is one user message; request *k* carries `F` plus every message up to and including the k-th user message. `B = W − reserve` is what the input may use.

**Choosing the window.** If some request does not fit `B` at the reader's window `W`, use `W`. If every request fits, use the largest multiple of 10 at which the last request does not fit (`W′ < lastRequest + reserve`), and say so in step 1's `why`: `Your conversation fits in 300, so this replay uses a window of 250 to show an overflow.`

Steps (for the default content, estimate counts: F = 118, messages 16, 18, 11, 19, 14, W′ = 250, B = 190):

| # | Caption | Drawn | `data` |
|---|---|---|---|
| 1 | `An empty window of 250 tokens. 60 are kept for the answer, so the input may use 190.` | The bar outline, the reserve as an outlined block at its right end | `{window: 250, reserve: 60, inputBudget: 190}` |
| 2 | `The system prompt (29) and the tool descriptions (89) go in first: 118 tokens, on every request.` | Two blocks enter from the left | `{system: text, tools: 'two tool descriptions', fixed: 118}` |
| 3 | `Turn 1: your message, 16 tokens. The request is 134. It fits.` | A user block joins | `{message: text, request: 134}` |
| 4 | `The reply, 18 tokens, joins the history. It will be sent again next turn.` | An assistant block joins | `{reply: text, history: 34}` |
| 5 | `Turn 2: your message, 11 tokens. The request carries everything so far: 163.` | | `{message: text, request: 163}` |
| 6 | `The reply, 19 tokens. The input stands at 182.` | | `{reply: text, input: 182}` |
| 7 | **Ask first:** `The input may use 190 tokens. It stands at 182, and your next message is 14. Does the request fit?` choices `Yes` / `No`, accept `No`, reveal `182 + 14 = 196. That is 6 more than 190.` Then caption `Turn 3: 196 tokens. The window is full.` | The new block crosses the marker; the part past it is in `--bad` | `{message: text, request: 196, over: 6}` |
| 8 | `Refuse: the request is not sent. Nothing is lost, and nothing is answered.` | The whole bar dims; a small `error` tag | `{policy: 'refuse', sent: 0}` |
| 9 | **Ask first:** `To drop the oldest, the program removes messages from the front until the rest fits. The list must then begin with a message from you. How many messages go?` kind number, accept `2`, reveal `Removing the first message (16) is enough for size: 180 fits in 190. But the list would begin with a reply, so that goes too.` Then caption `Drop the oldest: 2 messages gone. The request is 162 tokens, and the model can no longer read your first message.` | The first two history blocks slide out to the left and fade | `{policy: 'drop', dropped: [text1, text2], request: 162}` |
| 10 | `Summarise: the two dropped messages become one short note. 34 tokens become 16, and the request is 178.` `why`: `A stand-in summariser: the first 6 words of each message. A real one is a model call.` | The two dropped blocks shrink into one small `summary` block after the tools | `{policy: 'summarise', summary: 'Summary: Hi, my name is Ada. I / Hello Ada. Order 4417 has two', request: 178}` |
| 11 | `Three choices, three different inputs. The model answers from the one it is given, and cannot tell that anything is missing.` | Three small bars, one under another, labelled Refuse (empty), Drop (162), Summarise (178) | `{refuse: 'nothing sent', drop: 162, summarise: 178}` |

Rules for other inputs. The numbers, texts and the two answers are computed from the reader's content with the same `trim` rule as the widget. Never put an answer in the previous step's `data`: step 6 shows `input: 182` but not the next message's fit, and step 8 does not carry the count of dropped messages. With more than four turns before the overflow, merge each reply and the next user message into one step, so the flow stays under about 14 steps. If dropping cannot make the request fit (the fixed part and the last message alone exceed `B`), replace steps 9 to 11 by one step: `Even with no history this request does not fit. Only a larger window, a shorter system prompt or fewer tools can help.` Stable `data-id`s per block (`sys`, `tools`, `m0`, `m1`, …, `reserve`, `summary`) so blocks move between steps. Narrow layout: the bar wraps into rows of blocks, top to bottom.

For the default content counted with `o200k_base`: F = 102, messages 19, 17, 12, 18, 13, requests 121, 150, 181. Everything fits at 300, so W′ = 240 and B = 180. Turn 3 is over by 1. Dropping removes 2 messages and leaves 145.

## Numbers and outputs quoted in the prose

All **Run** today with local `python3`, no key, unless marked.

| Where | Quoted | Real output |
|---|---|---|
| Predict | 1,000 − 700 = 300 | `budget(1000, 500, 700)` → `{'free': 300, 'output': 300, 'answer': 300}` |
| The idea, turn question | turn 6 sends 690, turn 7 sends 790, limit 750, answer 7 | the full script asserts `turn == 7` |
| Step 1 | third line `'output': 500, 'answer': 50` | `{'free': 800, 'output': 500, 'answer': 50}` |
| Step 2 | `90 [...5 roles...] True`, `70 ['user', 'assistant', 'user'] False`, `60 ['user'] False` | exactly those three lines. `count(system)` = 12; message sizes 13, 7, 9, 18, 6 |
| Step 3 | two sent, two refused with `retry after 13s` and `12s`, sent at 15 s, refused at 16 s with `24s` | `t= 0s sent left: 350`, `t= 1s sent left: 110`, `t= 2s refused left: 120 retry after 13s`, `t= 3s refused left: 130 retry after 12s`, `t=15s sent left: 0`, `t=16s refused left: 10 retry after 24s` |
| Cost box | 9 calls, about 500 input and 150 output tokens | Break it 1 twice: 2 calls (39 in; 16 and 27 out). Break it 2 with "drop": 5 calls (22, 73, 75, 73, 104 in; 20, 12, 13, 9, 15 out). With "error": 2 calls (22, 73 in; 20, 12 out). Total 9 calls, 520 in, 144 out |
| Cost box | worst case about 7,000 output tokens, under half a cent | 7 calls × 1,024 = 7,168, plus 16 + 64. At $0.50 per million: $0.0036 |
| Break it 1 | "about 27 tokens", text ends at `so a l`, stop reason `max_tokens`; with 64, the whole sentence and `end` | `'the context window is shared by the input and the output, so a l'`, `max_tokens`, `{'input_tokens': 39, 'output_tokens': 16}`; with 64: full sentence, `end`, 27 output tokens |
| Break it 2 | "3 of 5 messages, then 3 of 7, then 5 of 9"; last answer says it does not know; with "error" it stops at the third turn | `sent 1 of 1`, `sent 3 of 3`, `sent 3 of 5`, `sent 3 of 7`, `sent 5 of 9 … 'I do not know. Your name is not in the messages you sent.'`; error run: `ValueError: context window exceeded: 2 messages do not fit in 100 tokens` after two turns |
| Go deeper, compact | summary reads `My name is Ada / Noted, Ada. Pune on` | `user | Summary of the conversation so far: My name is Ada / Noted, Ada. Pune on` |
| Go deeper, fixed window | fixed window passes both, 1,200 tokens in two seconds; bucket refuses the second | `t=59s fixed window: True token bucket: True`, `t=60s fixed window: True token bucket: False` |
| Go deeper, which limit | six printed lines | `200 end -> none`, `200 max_tokens -> output limit`, `200 model_context_window_exceeded -> context window, while writing`, `400 None -> context window, before writing`, `400 None -> not a limit`, `429 None -> rate limit` |
| Exam q5 | 700, 220, refused at 240, wait 13 s, 300 left | by hand: rate 20 per second |

The Break it 2 cell prints the output of steps 1 and 2 above its own lines when run through the `needs` chain outside the browser. In the browser `needs` cells run silently (builder: please confirm).

Every wrong answer below was run and fires the quoted check, not a generic one:

- Step 1: `free = window - max_output`; `output = max(free, max_output)`; `output = max_output`; `output = free`. With `free = window - input_tokens - max_output` the cell's own first `print` raises the function's `ValueError` before the check runs; hint 1 explains that case.
- Step 2: `room = window`; `room = window - reserve`; `room = window - count(system)`; `len(system)` in place of `count(system)`; `kept[0]["role"] == "user"`; `kept[-1]["role"] != "user"`. The answer `kept[0]["role"] == "assistant"` passes, on purpose.
- Step 3: `self.level + self.rate`; `self.level + (now - self.last)`; `self.rate * (now - self.last)`; `self.level + self.rate * now`; `self.level -= 1`.
- `d1-which`: returning "context window" for `max_tokens`; "output limit" for the 400; "spend" for the 429.
- `d2-compact`: `history[:len(kept)]`; `kept + [note]`; `[note]` alone.
- `d3-fixed`: `self.used += 1`; no reset; reset to `tokens`.

## Could not confirm

- What the Gemini API returns when the input alone is larger than the window. Not on the pages opened. The lesson says so.
- That an ordinary RPM or TPM breach on the Gemini API returns exactly `429 RESOURCE_EXHAUSTED`. The rate-limits page prints that code for spend-based limits and for the Live API, and the troubleshooting page mentions retrying "a `429 RESOURCE_EXHAUSTED`" *(summary)*. The lesson's table gives it for "over the limit". A checker should either confirm it on `/docs/api-errors` or soften the cell to "429".
- Whether cached input counts toward OpenAI's TPM limits, and exactly how TPM is computed. Not on the rate-limits page. The table says "not stated on the page".
- How OpenAI's Responses API reports "the model wants a tool run", and how Google's reports a refusal. Marked "not checked" in the table.
- Exact token figures for Claude's "1M" and "128K". Anthropic's pages give only the rounded forms.
- GPT-6 Luna's maximum input (its page shows no "max input" line) (resolved by the claim check: 922,000) and GPT-6.1 Terra's page (not opened).
- "Latest update: November 2026" on the Gemini 4 Carbon page, and the two newest Anthropic stop reasons, were read through a summariser, not word for word. Neither is quoted in the lesson.
- Whether Claude or GPT models are told their output cap. The lesson says the cap is applied from outside and quotes Google for it; for the other two this is inferred.
- No part of the lesson was run with a real key. The cost box says so.
- No Karpathy video chapter was matched to this lesson, so none is listed.
- Dates: every vendor documentation page is undated, so "opened 2026-12-25" is the only date.

## Notes for later stages

- **Builder.** The lesson has `widget: context-window-and-limits`, the element `<window-fill id="win">` and the flow `overflow`. Until the widget exists the page shows an empty element and the flow cannot run. Play's three numbered instructions name the controls **Add a turn**, **Refuse**, **Drop the oldest**, **Summarise**, **Shrink the answer**, **Load the real tokenizer** and the readout **Room left for the answer**: keep those exact labels or report the difference.
- **Builder.** Cells: `s1-budget`, `s2-trim` (needs `s1-budget`), `s3-bucket`, `b1-cell` (llm), `b2-cell` (llm, needs `s2-trim`), `d1-which`, `d2-compact` (needs `s2-trim`), `d3-fixed` (needs `s3-bucket`). All eight were run locally: every starter with a check fails on `____`, every solution passes, and the two Break it cells run without a check.
- **Builder.** The Break it 1 cell uses `max_tokens=16` because OpenAI's minimum is 16. With a real Anthropic key and a cap this small the reply may be empty; the prose says so.
- **Walk-through.** Honest time for the core: about 20 to 21 minutes. Core text is about 2,180 words including hints and reveals, the same as `0-start/messages` after its cuts, with three Code along steps where that lesson has four. If it runs over, the first things to move to Go deeper are the parts table in The idea and the paragraph after step 3 about not knowing the output size.
- **Walk-through.** The trimmer here extends the one in `0-start/messages` Go deeper (`d2-trim`): same walk back, plus the system prompt and the reserve. The two lessons' Break it experiments differ: Messages deletes by hand; this one overflows a window and contrasts silent dropping with a loud error.
- **Overlap with `0-start/tokens-and-cost`.** That draft owns price. This lesson quotes one price, in the cost box, and otherwise links to it. The glossary entry `rate-limit` and `reasoning-tokens` belong to that lesson and were not changed. This lesson provides the catch-up card `rate-limits` (plural id, as the brief asked).
- **Glossary.** Added through `tools/add.py`: `context-window` (refreshed, now linked to this lesson), `max-output-tokens`, `token-bucket`, `compaction`, `context-rot`. **Wild cards:** `cursor-context-files`, `grab-limits-shaped-design`. **Resources:** twelve new ids, listed in the lesson's `<res-list>`. `anthropic-token-counting` already existed and is reused.
- **Catch-up cards written:** `context-window`, `max-output-tokens`, `rate-limits`. The lesson itself needs `messages-list` and `token`; `token` is a draft card owned by the tokens lesson.
- **Exam.** Thirteen questions. Question 1 is the cumulative trace and question 11 is the one the lesson cannot answer. Question 4 needs the Start-tier number (2,000,000 input tokens per minute) from the `<right-now>` box, and question 13 needs the model names and dates in "Fits is not the same as used well". If the walk-through cuts either, change the rubric.
- **Checker.** Two Cursor posts are now cited in the course (`cursor.com/blog/june-2025-pricing` by the tokens lesson and `dynamic-context-discovery` here). They are different posts.
- **Bug elsewhere, not fixed.** None found.
