# Claims sheet: "Your first API call" (`8-building/first-api-call`)

Compiled 25 December 2026. Every source below was opened on that date. The vendor documentation pages show no date of their own, so "opened 2026-12-25" is the only date there is. Blog posts carry the date printed on the page.

**How the checks were done.** Anthropic and OpenAI documentation was fetched with `curl` as Markdown (both serve it when `.md` is added to the address) and read as text, so quotations are copied, not paraphrased. The OpenAI help-centre article, the Reserve Bank of India page and the Grab post were fetched with `curl` and stripped of tags. The Uber post refused `curl` (HTTP 406) and was read only through a summarising fetch tool, so it is **not** used in the lesson. No API key was used or looked for. Two requests were sent to the vendors with the made-up key `sk-test-invalid` to see the error shape (section 6).

**Labels.** *Documented*: the page says it. *Run*: observed by running the lesson's code against the stand-in in `code/_lib/llm.py` with local `python3`, no key. *Observed*: seen in a live HTTP response on 2026-12-25. *Arithmetic*: computed from numbers in the lesson. *Inferred*: our reading, marked as such in the lesson.

---

## 1. Anthropic: request and headers

| Claim in the lesson | Evidence (quotation) | Source |
|---|---|---|
| The address is `POST https://api.anthropic.com/v1/messages` | "The Claude API is a RESTful API at `https://api.anthropic.com`"; "**Messages API:** Send messages to Claude for conversational interactions (`POST /v1/messages`)" | https://platform.claude.com/docs/en/api/overview |
| Three headers; `x-api-key` is a legacy fallback; workspace header only for organization-scoped keys | Table: `Authorization` "`Bearer <token>`, where `<token>` is an access token or a Developer API key" · "Yes, unless `x-api-key` is set"; `x-api-key` "A Developer API key. Legacy fallback for `Authorization`."; `anthropic-workspace-id` · "With a Developer API key scoped to the organization"; `anthropic-version` "API version (for example, `2026-10-21`)" · "Yes"; `content-type` `application/json` · "Yes" | same |
| The quickstart still uses `x-api-key` | The "API key" cURL sample: `-H "x-api-key: $ANTHROPIC_API_KEY"` | https://platform.claude.com/docs/en/get-started |
| The reference example uses `Authorization: Bearer` (block 1 of "The same call, four ways") | The page's Example, copied; the lesson's copy drops `--max-time 600`, `stream`, `system`, `thinking` and `tools` ("shortened") | https://platform.claude.com/docs/en/api/messages/create |
| `max_tokens`: "The maximum number of tokens to generate before stopping."; can be 0; server tools can exceed it | "The maximum number of tokens to generate before stopping." · "Set to `0` to populate the prompt cache without generating a response." · "A request that uses server tools can call the model more than once, so `usage.output_tokens` can exceed `max_tokens`." · "minimum: 0" | same |
| Body fields table (`model`, `messages`, `system`, `stop_sequences`, `tools`, `stream`, `metadata`) | Listed under "Body parameters" with those names and types (`system: optional string or array of TextBlockParam`) | same |
| Thinking counts towards `max_tokens` | Recorded in `research/llm-bridge.md` from https://platform.claude.com/docs/en/build-with-claude/effort (opened 2026-12-25 by the bridge's author; **not re-opened by me**). Supported today by the reference: `output_tokens_details.thinking_tokens` is "Always ≤ `output_tokens`" | see left |
| Versioning promise; new enum values may appear | "For any given API version, Anthropic preserves: Existing input parameters, Existing output parameters. However, Anthropic may do the following: Add additional optional inputs; Add additional values to the output; Change conditions for specific error types; Add new variants to enum-like output values (for example, streaming event types)" | https://platform.claude.com/docs/en/api/versioning |
| `temperature`, `top_p`, `top_k` removed in `2026-10-21` | "The `temperature`, `top_p`, and `top_k` request parameters are removed. A request that sends any of them returns a 400 error on every model." | same |
| Request size limit 128 MB; 413 | "Messages, Token Counting · 128 MB"; "If you exceed these limits, you'll receive a 413 `request_too_large` error." | https://platform.claude.com/docs/en/api/overview |

## 2. Anthropic: the reply

| Claim | Evidence | Source |
|---|---|---|
| The quickstart reply shown in The idea | Copied from the "Output" block of the cURL tab. The lesson shortens the `text` to "Here are some effective search strategies…" and writes `usage` on one line. Fields and order as on the page: `model`, `id`, `type`, `role`, `content`, `stop_reason`, `stop_sequence`, `stop_details`, `usage` (21 / 305) | https://platform.claude.com/docs/en/get-started |
| Top-level fields of a Message | Returns: `type: "message"`, `id: string` ("The format and length of IDs may change over time."), `container`, `content: array of ContentBlock`, `diagnostics`, `model`, `role: "assistant"`, `stop_details: RefusalStopDetails or null`, `stop_reason: StopReason or null`, `stop_sequence: string or null`, `usage: Usage` | https://platform.claude.com/docs/en/api/messages/create |
| The eight stop reasons and their one-line meanings | "`"end_turn"`: The model reached a natural stopping point. `"max_tokens"`: The response reached your `max_tokens` limit or the model's maximum. `"stop_sequence"`: The model generated one of your `stop_sequences`. `"tool_use"`: The model called one or more tools. `"pause_turn"`: The API paused a long-running turn. To continue, send the response back as-is in another request. `"refusal"`: Streaming classifiers intervened to handle a possible policy violation. `"model_context_window_exceeded"`: The model reached its context window limit. `"schema_enforcement_failed"`: The model's output didn't match the schema of your output format or strict tool. Discard the response, and don't run its tool calls." | same |
| `server_timeout` is a ninth, beta value | Quick reference row "`server_timeout` (beta)"; "Only a request that enables Resumable Messages, which are in beta, gets this value. Treat the response as truncated" | https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons |
| What to do for each of the four core reasons | Quick reference: `end_turn` "Use the response."; `max_tokens` "Raise `max_tokens` or continue the response."; `tool_use` "Run the tool and return the result."; `refusal` "Read `stop_details` and retry on a fallback model." | same |
| Empty `end_turn` | "Sometimes Claude returns an empty response (exactly 2–3 tokens with no content) with `stop_reason: "end_turn"`. This typically occurs when Claude determines that the assistant turn is complete, particularly after tool results." | same |
| Stop reasons are not errors | "Stop reasons (successful responses): Part of the response body; Indicate why generation stopped normally" · "Errors (failed requests): HTTP status codes 4xx or 5xx" | same |
| Usage: the sum rule; counts do not match visible text | "Total input tokens in a request is the summation of `input_tokens`, `cache_creation_input_tokens`, and `cache_read_input_tokens`." · "the token counts in `usage` will not match one-to-one with the exact visible content of an API request or response." · "`output_tokens` will be non-zero, even for an empty string response from Claude." · "`output_tokens` remains the inclusive, authoritative total used for billing." · `input_tokens`: "The number of input tokens which were used." | https://platform.claude.com/docs/en/api/messages/create |
| "the API transforms requests into a format suitable for the model" (used in the flow spec) | "Under the hood, the API transforms requests into a format suitable for the model. The model's output then goes through a parsing stage before becoming an API response." | same |
| Refusal: a 200, check stop reason first, shape of the response | "A refusal ends the response before any output or partway through it. The HTTP status is still 200, so error handlers and automatic retries don't catch it." · "Check `stop_reason` before you read the content. On a refusal, discard any partial output and show the explanation or a message of your own." · the JSON example (id `msg_01XFDUDYJgAACzvnptvVoYEL`, `content: []`, category `cyber`, explanation, usage 412 / 0), copied into `REFUSAL` | https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback |
| "Safety classifiers are checks that run on requests and responses." | Quoted as written | same |
| Refusal cost and monitoring | "**Cost:** A refusal partway through is billed." · "**Rate limits:** A refused request counts against your rate limits, whether or not it's billed." · "**Count refusals separately:** Error rates don't include them." | same |
| `TOOL_CALL` fixture | The tool-call example recorded in `research/llm-bridge.md` from https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls (the bridge's author opened it 2026-12-25; **not re-opened by me**). The fixture leaves out `usage`, as the bridge's copy does | see left |
| "By default, the Messages API is stateless" | "By default, the Messages API is stateless, so you send the full conversation history with each request." | https://platform.claude.com/docs/en/build-with-claude/working-with-messages |
| "the API validates and tokenizes all of it again" | "Without a thread, every turn uploads the whole conversation again, and the API validates and tokenizes all of it again." | https://platform.claude.com/docs/en/build-with-claude/message-threads |

## 3. Anthropic: errors, limits, keys, SDK

| Claim | Evidence | Source |
|---|---|---|
| Error table (400, 401, 403, 404, 413, 429, 500, 529) and the error shape | "400 - `invalid_request_error`", "401 - `authentication_error`", "403 - `permission_error`", "404 - `not_found_error`", "413 - `request_too_large`", "429 - `rate_limit_error`", "500 - `api_error`", "529 - `overloaded_error`: The API is temporarily overloaded." · error JSON example with `not_found_error` and `request_id` `req_011CSHoEeqs5C35K2UUqR7Fy`, copied | https://platform.claude.com/docs/en/api/errors |
| A limit you set: 400 with that message | "When usage reaches a spend limit you set, requests return HTTP 400 with error type `invalid_request_error`. The message starts with `You have reached your specified API usage limits`, or `You have reached your specified workspace API usage limits` for a workspace limit" | https://platform.claude.com/docs/en/api/rate-limits |
| Tier cap: 429 with a code, no `retry-after`, retry fails | "While usage is paused, API requests return HTTP 429" · `"details": { "error_code": "enforced_spend_limit_reached" }` · "the response has no `retry-after` header. Retrying, including the SDK's automatic retries, fails until access resumes." | same |
| Steps to set a spend limit | "Go to Spend limits in the Claude Console (`platform.claude.com/spending/spend-limits`)." · "Next to your organization's **Monthly spend limit**, click **Adjust limit** or **Set limit**." · "Enter a new value. Your spend limit cannot exceed your current tier's cap." Workspaces page: "**Spend limits:** Cap monthly spending for a workspace." | same; https://platform.claude.com/docs/en/manage-claude/workspaces |
| Steps to create a key | "open the API keys page (`platform.claude.com/keys/api-keys`)" · "Click **Create key**." · "**Expires:** how long the key lasts." · "**Scope:** the workspace the key works in." · "The Console shows the full key only once. Copy it and store it somewhere safe, such as a secrets manager." | https://platform.claude.com/docs/en/get-api-key |
| Keep keys out of source control, client code and prompts; disable or delete a leaked key | "Keep keys out of source control, client-side code, and prompts." · "Store API keys in a secrets manager, rotate them on a schedule, and disable or delete any key you think has leaked." | https://platform.claude.com/docs/en/manage-claude/api-keys |
| Browser calls | "Call the Claude API from your own back end, not from code that runs in your users' browsers. Anyone who uses a webpage can read a credential in that page's code." · "The API accepts one only when it includes the `anthropic-dangerous-direct-browser-access: true` header." | https://platform.claude.com/docs/en/manage-claude/authentication |
| `ant auth login`; workload identity federation | "**On your own computer:** Sign in with the CLI by running `ant auth login`." · "Workload Identity Federation (WIF) lets code in CI, on a server, or in a cluster call the API without a stored secret." | https://platform.claude.com/docs/en/api/overview; .../authentication |
| Request ID | "Every API response includes a unique `request-id` header. This header contains a value such as `req_018EeWyXxfu5pfWkrYcMdjWG`. The same identifier appears as the `request_id` field in error response bodies." · "The Python, TypeScript, and Rust SDKs expose the request ID on top-level response objects, as `_request_id`" | https://platform.claude.com/docs/en/api/errors |
| SDK retries and timeout | "By default, the SDK retries a failed request up to two times (three attempts in all)." · "By default, non-streaming requests time out after 10 minutes." | .../api/errors; https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/python |
| Streaming errors after a 200 | "an error can occur after the API returns a 200 response" | https://platform.claude.com/docs/en/api/errors |
| Python SDK sample (block 4) | Copied from the Python tab of the quickstart, unchanged | https://platform.claude.com/docs/en/get-started |
| Token counting is free | "Token counting is **free to use** but subject to requests per minute rate limits based on your usage tier." Endpoint: "(`POST /v1/messages/count_tokens`)" | https://platform.claude.com/docs/en/build-with-claude/token-counting; .../api/overview |
| Haiku 5.5 price; Opus 5.6 price | "Input · $0.10 / MTok for prompts up to 100,000 tokens" · "Output · $0.50 / MTok for prompts up to 100,000 tokens" · comparison row "Claude Opus 5.6 · 1M · 128K · $4 / $20" | https://platform.claude.com/docs/en/models/haiku-5-5/overview |

## 4. OpenAI

| Claim | Evidence | Source |
|---|---|---|
| Bearer auth; key is a secret; changes take up to 15 minutes | "Authorization: Bearer OPENAI_API_KEY_OR_ACCESS_TOKEN" · "**Remember that your API key is a secret.** Don't share it with others or expose it in any client-side code such as browsers or apps." · "All API key changes, including permission updates and revocations, take effect within up to 15 minutes. Revocations typically take effect within seconds" | https://developers.openai.com/api/reference/overview |
| Response headers `x-request-id`, `openai-version`; log request IDs; `X-Client-Request-Id` | "`openai-version`: REST API version used for this request (currently `2020-10-01`)" · "`x-request-id`: Unique identifier for this API request (used in troubleshooting)" · "**OpenAI recommends logging request IDs in production deployments**" · "In cases like timeouts or network issues when you can't get the `X-Request-Id` response header, you can share the `X-Client-Request-Id` value with the support team" | same |
| `max_output_tokens`, minimum 16, includes reasoning | "An upper bound for the number of tokens that can be generated for a response, including visible output tokens and reasoning tokens." · "`minimum: 16`" | https://developers.openai.com/api/reference/resources/responses/methods/create |
| `status` values; `incomplete_details.reason` values | "One of `completed`, `failed`, `in_progress`, `cancelled`, `queued`, or `incomplete`." · reason: `"max_output_tokens"`, `"max_messages"`, `"content_filter"`, `"steered"`, `"reasoning_deadline_exceeded"` | same |
| A refusal is a content part of type `refusal`; a tool request is an item of type `function_call`; text is `output_text` | Schema: "`type: "refusal"` … The type of the refusal. Always `refusal`." with "The refusal explanation from the model."; the Functions example (`"type": "function_call"`, recorded in `research/llm-bridge.md`); the Text input example (`"type": "output_text"`) | same |
| `output_text` SDK helper | "SDK-only convenience property that contains the aggregated text output from all `output_text` items in the `output` array, if any are present. Supported in the Python and JavaScript SDKs." | same |
| `store` default | "Defaults to true when omitted. If set to true, response data will be stored for at least 30 days" | same |
| Usage names | Example: `"usage": {"input_tokens": 36, …, "output_tokens": 87, …, "total_tokens": 123}` | same |
| curl sample (block 2) | Copied from the "Text input" example, unchanged | same |
| Python SDK sample (block 4) | Copied from the quickstart, unchanged (`gpt-6.3-astra`, `print(response.output_text)`) | https://developers.openai.com/api/docs/quickstart |
| Key creation needs phone verification; check billing for credits | "To create your first API key, you need a supported mobile number for phone verification." · "check its billing settings for available credits" | same |
| Per-key hard limit, steps, behaviour | "1. Go to API keys. 2. Edit the API key you want to limit. 3. Under **Monthly spend limit**, select **Set hard limit**. 4. Enter the amount in USD. 5. Select **Save**." · "affected API requests return a `429` error with the `organization_spend_limit_exceeded`, `project_spend_limit_exceeded`, or `api_key_spend_limit_exceeded` code. Enforcement is not instantaneous, so recorded spend can slightly exceed the configured amount." · Spend alert: "Sends a notification; API traffic continues" | https://developers.openai.com/api/docs/guides/spend-limits |
| Key rules quoted in "Keys in production" | "Never deploy your key in client-side environments like browsers or mobile apps." (help article, rule 3) · "Don't share one developer's key across a team" (API keys guide) · rotation steps: "issue a replacement, update the workload, verify that it works, and revoke the previous key" | https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety ("Updated: 10 days ago" on the page); https://developers.openai.com/api/docs/guides/api-keys |
| Assistants API retired | "The Assistants API was officially sunset on August 26, 2026, and is no longer available." Deprecations table row: shutdown "Aug 26, 2026", "Assistants API", replacement "Responses API and Conversations API", announced "Aug 26, 2025" | https://developers.openai.com/api/docs/assistants/migration; https://developers.openai.com/api/docs/deprecations |
| Chat Completions status | "**While Chat Completions remains supported, Responses is recommended for all new projects.**" No sunset date appears on the migration page or in the deprecations table | https://developers.openai.com/api/docs/guides/migrate-to-responses |
| Old code reads `choices[0].message.content` and `finish_reason` | Migration guide samples: `print(completion.choices[0].message.content)`; example JSON with `"finish_reason": "stop"` | same |
| GPT-6 Luna price | "Input · $0.1 · 1M tokens", "Output · $0.5 · 1M tokens" | https://developers.openai.com/api/docs/models/gpt-6-luna |

## 5. Money

- **Exchange rate.** Reserve Bank of India, Reference Rate Archive, searched for USD from 18/12/2026 to 25/12/2026 (form submitted with `curl`). Rows returned: 24/12/2026 **92.8311**; 23/12/2026 92.9061; 22/12/2026 92.6505; 21/12/2026 92.3532; 18/12/2026 92.3659. No row for 25/12/2026. The lesson uses 92.83. https://www.rbi.org.in/scripts/ReferenceRateArchive.aspx
- **This lesson** (*Arithmetic*). 40 calls × 200 output tokens = 8,000 × $0.50 ÷ 1,000,000 = $0.004. 40 × about 100 input tokens = 4,000 × $0.10 ÷ 1,000,000 = $0.0004. Total $0.0044 = ₹0.41. Call count with a key, one pass with two runs of each Break it cell: s1 1; s2 2; s3 4 (2 from `needs`); s4 6; b1 2 × 3; b2 2 × 3 (its failing run is refused and not billed); about 25, plus about 10 from Play. "About 40".
- **Module 8** (*Arithmetic*, our assumption). 26 lessons in `content/curriculum.json`. Per lesson 100 calls × 2,000 in = 200,000 × $0.10 ÷ 1,000,000 = $0.02; 100 × 1,024 out = 102,400 × $0.50 ÷ 1,000,000 = $0.0512; $0.0712. × 26 = $1.8512. Project of 10,000 tickets: 10,000 × 500 = 5,000,000 in = $0.50; 10,000 × 50 = 500,000 out = $0.25; $0.75. Total $2.6012 × 92.83 = ₹241.47. Opus 5.6 is 40 × both prices: $104.05. The 100-call allowance is about twice the busiest module 0 lesson (Messages: roughly 55 calls).
- **Catch-up example.** 21 × $4 ÷ 1,000,000 = $0.000084; 305 × $20 ÷ 1,000,000 = $0.0061; $0.006184.

## 6. Observed on the network, 2026-12-25

- Anthropic, the raw-Python block from the lesson with `ANTHROPIC_API_KEY=sk-test-invalid`: status 401, body `{"type": "error", "error": {"type": "authentication_error", "message": "invalid x-api-key"}, "request_id": "req_011CiMzpj7cmGveC9XPTGCSi"}`, and the same id in the `request-id` header. The lesson prints this output as it came.
- OpenAI, `POST /v1/responses` with the same made-up key (curl): status 401, header `x-request-id`, body with `"code": "invalid_api_key"` and a message that repeats the start and end of the key. Not shown in the lesson.

## 7. In the wild

**Grab, "Grab AI Gateway: Connecting Grabbers to multiple GenAI providers"**, 19 Feb 2025, Bjorn Jee, Daniel Tai, Siddharth Pandey, Wenbo Wei. https://engineering.grab.com/grab-ai-gateway . Fetched and read in full today. Every quotation in the card `grab-ai-gateway-base-url` is copied from that text:

- "Each AI provider has its own way of authenticating their services. Some providers use key-based authentication while others require instance roles or cloud credentials."
- "At its core, the AI Gateway is a set of reverse proxies to different external AI providers like Azure, OpenAI, AWS, and others. From the user's perspective, the AI Gateway acts like the actual provider where users are only required to set the correct base URLs to access the LLMs."
- "API key can be requested by the user for exploration (short-term personal key) or production (long-term service key) usage." · "Once authenticated, the AI Gateway replaces the internal key in request with the provider key and executes the request on behalf of the user."
- "The keys are short-lived with a validity period of a few days, stricter rate limit restrictions, and access limited to only the staging environment. Exploration keys are highly popular, with more than 3,000 Grabbers requesting the key"
- "The AI Gateway records each call's request, response body, and additional metadata like token usage, URL path, and model name into Grab's data lake." · "The archived data can be inspected for security threats like prompt injection or potential data policy violations."
- "The gateway performs cost calculations for each request once the response is received from the provider."
- "With more than 300 unique use cases onboarded and many of those making it to production, AI Gateway has gained popularity since its inception in 2023."
- "we have encountered edge cases where certain SDK functionalities do not work as expected due to a missing path in the gateway or a missing configuration."
- "More advanced rate limiting policies based on token usage or daily/monthly running costs should be introduced"

"used in 2025": no later source was opened.

## What's new candidates (not added; for the orchestrator)

1. `{"date": "2026-08-26", "title": "OpenAI Assistants API is retired", "what": "The Assistants API was shut down on 26 August 2026. OpenAI's replacement is the Responses API, with Conversations for stored chats.", "why": "Tutorials that create assistants, threads and runs no longer run. Chat Completions still works, and OpenAI recommends Responses for new code.", "solidity": "Shipped", "lessons": ["8-building/first-api-call"], "source": "https://developers.openai.com/api/docs/deprecations"}`
2. Possibly a duplicate of an entry added for `0-start/sampling`: Anthropic API version `2026-10-21` removes `temperature`, `top_p`, `top_k`. The version page gives no release day, so no date can be written from it.
3. Undated, so not proposed as entries: Anthropic now documents `x-api-key` as a "Legacy fallback for `Authorization`"; OpenAI documents a hard monthly spend limit on a single API key.

## Could not confirm

- **Any successful real call.** No key. The two SDK samples and both curl samples are copied and labelled "not run here". The raw-Python block was run only with a made-up key.
- **Console screens.** The key and spend-limit steps are from the documentation text. Nobody clicked through them.
- **The smallest payment or credit purchase** at either vendor, and whether Anthropic's Console asks for payment before a key works. Not on the pages opened. The lesson says "Neither page says what the smallest payment is."
- **A per-key spending cap at Anthropic.** The pages opened describe organization and workspace limits only. The lesson says so in those words. A page that was not opened might say otherwise.
- **Whether a failed request (401, 400) is ever billed.** No page opened states it. The lesson does not say "nothing billed" for a 401; it says no usage comes back.
- **The order of checks inside either vendor** (key, limits, validation, tokenizing). Not public. Marked Inferred or Not public in the lesson and in the flow.
- **Chat Completions `finish_reason: "length"`.** Not seen today (the migration guide shows only `"stop"`), so the lesson does not mention `length`.
- **Thinking counts towards `max_tokens`** and the **tool-call example**: taken from `research/llm-bridge.md`, whose author opened those pages today. I did not re-open them.
- **Uber's GenAI Gateway post** (https://www.uber.com/blog/genai-gateway/): `curl` got HTTP 406. Left out. A pair card with Grab would need it opened in a browser.
- **OpenAI SDK property name for the request ID.** The overview says the libraries "provide a property on top-level response objects" and does not name it. The lesson does not name it.
- **Real stop reasons from a real model at a limit of 4 or 6 tokens.** Expected `max_tokens`, often with no text. Untested.

---

## Widget and flow spec

File: `widgets/first-api-call.js` (front matter already says `widget: first-api-call`). It defines one element, `<request-builder>`, and registers one flow, `round-trip`.

### `<request-builder id="rb">` (in Play)

A form, the request it produces, and the response. Wide screens: the form and **The request** side by side, **The response** under both. Under 560px: form, request, response, top to bottom. Never say "left" or "right" in the labels.

**How it calls the model.** Exactly as `widgets/messages.js` does: run `chat()` from `code/_lib/llm.py` in Pyodide through `LA.py.run`, with `llm.py` as a setup segment and the keys from `LA.key` passed for that one run. Do not re-implement the stand-in in JavaScript. The Python it runs is, in effect:

```python
reply = chat([{"role": "user", "content": message}], system=system or None, model=model, max_tokens=limit)
print(MARK + json.dumps({k: reply[k] for k in ("text", "usage", "provider", "model", "request", "raw", "stop_reason")}))
```

with `except LLMError as e:` printing `{"error": {"status": e.status, "kind": e.kind, "message": e.message}}`. `limit` must reach Python as an `int`. Show the same line an `llm` cell shows under the widget ("Model: stand-in (no key) · Use a real model", "Claude via your key", "GPT via your key").

**The form.**

| Control | Type | Default | Rules |
|---|---|---|---|
| **Model** | select | `claude-haiku-5-5` | Options, in this order: `claude-haiku-5-5`, `claude-sonnet-5-6`, `claude-opus-5-6`, `gpt-6-luna`. Each option shows its price per million tokens: $0.10 / $0.50, $2 / $10, $4 / $20, $0.10 / $0.50 (all read on 2026-12-25; keep them in one dated constant with the two source links from the lesson's first Right now box) |
| **System prompt** | one-line text | empty | Empty means the field is left out of the JSON |
| **Message** | textarea, 2 rows | `Say: A model is an HTTP endpoint. You send JSON and you get JSON back.` | Empty disables Send |
| **Output limit** | number | `200` | Whole numbers 1 to 1024. Anything else disables Send and shows "A whole number from 1 to 1024." When the answering provider is OpenAI the minimum is 16 ("OpenAI's minimum is 16.") |
| **Send** | button | | Disabled while a request runs. Ctrl/Cmd+Enter in the message sends |
| **Reset** | button | | Restores the defaults and clears the response |

Which provider answers is decided by `llm.py`, not by the widget: `chat(model=…)` uses the model's own vendor if its key is present, otherwise the stand-in. Mirror that rule only to draw the preview: Claude models need an Anthropic key, `gpt-6-luna` an OpenAI key. With no matching key, show under the form: "No key for this model: the stand-in will answer in its place."

**Worst case, shown under the form before sending:** "This request can cost at most about $X (₹Y)." X = (ceil(characters of system + message ÷ 4) × input price + limit × output price) ÷ 1,000,000, at the selected model's prices; Y = X × 92.83. Label it "an estimate: 4 characters are counted as one token". With no matching key, show instead "The stand-in is free." and, smaller, "With a key, at most about $X (₹Y)." For the defaults: (18 × 0.10 + 200 × 0.50) ÷ 1,000,000 = $0.000102 (₹0.0095); show at least two significant digits.

**"The request" panel.** Two tabs or two stacked blocks, both updating on every keystroke:

1. **JSON**: the body exactly as `chat()` will build it for the provider that will answer, pretty-printed with two spaces.
   - Anthropic key and a Claude model: `{"model": <model>, "max_tokens": <limit>, "messages": [{"role": "user", "content": <message>}]}`, then `"system": <system>` only when not empty, then `"output_config": {"effort": "low"}` only when the model is `claude-haiku-5-5`. Key order as given (it is the order `_anthropic_request` produces).
   - No matching key (stand-in): the same without `output_config`, and with the selected model id in `model`. Under it, quietly: "The stand-in receives this body with its own name in `model`."
   - OpenAI key and `gpt-6-luna`: `{"model": "gpt-6-luna", "max_output_tokens": <limit>, "input": [{"role": "user", "content": <message>}], "store": false}`, then `"instructions": <system>` only when not empty, then `"reasoning": {"effort": "low"}`.
   - After a successful send, compare the preview with `reply.request` (ignoring `model` when the stand-in answered). If they differ, show `reply.request` and log a console warning: the Python is the truth.
   - Every top-level key is clickable and explains itself (texts below).
2. **curl**: the same call as a command. The key is always the environment-variable placeholder, never a value, even when a key is in memory.
   - Anthropic or stand-in:
     ```
     curl https://api.anthropic.com/v1/messages \
       -H "content-type: application/json" \
       -H "anthropic-version: 2026-10-21" \
       -H "Authorization: Bearer $ANTHROPIC_API_KEY" \
       -d '<the JSON on one line>'
     ```
   - OpenAI: `curl https://api.openai.com/v1/responses`, `-H "Content-Type: application/json"`, `-H "Authorization: Bearer $OPENAI_API_KEY"`, `-d '…'`.
   - A single quote inside the JSON is written `'\''`, as the vendors' own samples do. A **Copy** button copies the command. Under it: "`$ANTHROPIC_API_KEY` is a placeholder. Your shell fills it in from the environment. This page never prints a key."

Request key explanations (click):

| Key | Text |
|---|---|
| `model` | Which model answers. It also sets the price: this one costs $a in and $b out per million tokens. |
| `max_tokens` / `max_output_tokens` | The most tokens the reply may hold, private thinking included. Writing stops when the count is reached. It is your cap on the cost of one reply. |
| `messages` / `input` | The conversation so far. Here it is one message from the user. The endpoint keeps nothing, so the whole conversation goes every time. |
| `system` / `instructions` | The system prompt: instructions from the developer of the app. A field of its own, not a message. |
| `output_config` / `reasoning` | Added by this course's client for the cheapest model: think briefly. Thinking is billed as output and counts towards the limit. |
| `store` | Added by this course's client: do not keep this response on OpenAI's servers. The default is to keep it for at least 30 days. |

**"The response" panel.** Empty before the first send: "Press Send." After a send:

- A status line. Stand-in: "No network was used. The stand-in answered inside this page, so there is no HTTP status, no headers and no request ID." Real model: "Status 200." (`llm.py` does not keep the status or headers of a success; say "llm.py does not keep the response headers" where the request ID would be.)
- A one-line verdict built from the raw stop signal, coloured `--ok` or `--bad`: `end_turn` / `completed` → "Finished. The text can be used."; `max_tokens` / `incomplete` with `max_output_tokens` → "Cut off by the output limit. This text is not a finished answer."; `tool_use` → "The model wants a tool run."; `refusal` → "Refused. Show no partial text."; anything else → "Stop reason <value>: treat as not usable."
- `reply.raw` as pretty JSON. Every key at every depth is clickable; clicking shows its explanation in a fixed area under the JSON (also reachable by keyboard: each key is a button). The first click on a response field counts for nothing special; Play is ticked by the first Send.
- When the stand-in answered, a closed `<details>` "Fields a real response also has" listing `id`, `stop_sequence`, `stop_details`, and the `usage` extras, with their texts from the table below, marked "from Anthropic's API reference, not in this reply".
- On an error (`{"error": …}`): status line "No reply came back. Status <status> (<kind>)." in `--bad`, the message under it, and "There is no stop reason and no usage to read." No JSON panel.

Response field explanations, Anthropic and stand-in:

| Path | Text |
|---|---|
| `id` | Names this reply. Log it. |
| `type` | Always "message" for a reply. An error object says "error" here. |
| `role` | Always "assistant", so the reply can be appended to `messages` as it is. |
| `model` | The model that answered. It is what you are billed for. (Stand-in: "The stand-in's own name. A real reply names the model.") |
| `content` | The answer, as a list of blocks. A reply can hold several blocks, and some are not text. |
| `content[i].type` | What kind of block this is: `text`, `tool_use`, `thinking`. Join the `text` blocks; never assume block 0 is text. |
| `content[i].text` | The words. Use them only after reading `stop_reason`. |
| `stop_reason` | Why the model stopped. `end_turn`: finished. `max_tokens`: cut off. `refusal`: declined. `tool_use`: it wants a function run. Read this before the text. |
| `stop_sequence` | Which of your own stop strings ended the reply, or null. |
| `stop_details` | For a refusal, the category and an explanation. Otherwise null. |
| `usage` | The token counts you are billed for. |
| `usage.input_tokens` | Everything you sent, counted in tokens. (Stand-in: "An estimate: characters ÷ 4.") |
| `usage.output_tokens` | Everything the model wrote, thinking included. When it equals your limit, the reply was cut off. (Stand-in: "An estimate: characters ÷ 4.") |
| `usage.cache_creation_input_tokens`, `usage.cache_read_input_tokens` | Input written to and read from the prompt cache. Add both to `input_tokens` for the total input. |
| `usage.output_tokens_details.thinking_tokens` | How many of the output tokens were private thinking. |
| `usage.service_tier`, `usage.speed`, `usage.inference_geo` | Which tier, speed mode and region served the request. |
| `why` | Only the stand-in has this: its notes on which tool matched your words. No real API sends it. |
| any other key | "Not covered in this lesson. See the API reference." with the link. |

OpenAI: `id`, `object` ("Always "response"."), `status` ("completed, or incomplete when the reply was cut off or filtered. Read this before the text."), `incomplete_details` ("Why it is incomplete, for example max_output_tokens. Null when complete."), `error`, `model`, `output` ("Everything the model produced, as a list of items: messages, tool requests, reasoning."), `output[i].type`, `output[i].content[j].type` ("output_text for words, refusal for a refusal."), `output[i].content[j].text`, `usage.input_tokens`, `usage.output_tokens`, `usage.output_tokens_details.reasoning_tokens`, `usage.total_tokens`, `max_output_tokens`, `store`; everything else gets the "Not covered" text.

**Element API.** `el.value` returns a JSON string `{"draft": {model, system, message, limit, provider}, "sent": null | {"request": {…}, "raw": {…} | null, "error": {…} | null, "usage": {…}, "stop_reason": "<raw value>", "provider": "standin" | "anthropic" | "openai", "limit": n, "model_asked": "<selected id>"}}`. It fires a bubbling `input` event after every reply and after Reset. The first Send ticks Play.

**Accessibility.** Real labels on every control. The response verdict is announced through `aria-live="polite"`. JSON keys are buttons with `aria-label` such as "stop_reason: explain". Long strings wrap; nothing scrolls sideways at 390px.

**Numbers to verify, with the stand-in** (*Run*):

| Action | Text | Stop reason (raw) | Input / output tokens | Verdict |
|---|---|---|---|---|
| Send the defaults | `A model is an HTTP endpoint. You send JSON and you get JSON back.` | `end_turn` | 29 / 17 | Finished |
| Limit `5`, send | `A model is an HTTP e` | `max_tokens` | 29 / 5 | Cut off |
| Limit `200`, system `Always answer in UPPERCASE.`, send | `A MODEL IS AN HTTP ENDPOINT. YOU SEND JSON AND YOU GET JSON BACK.` | `end_turn` | 35 / 17 | Finished |
| Limit `16`, no system | ends `…JSON back` with no full stop | `max_tokens` | 29 / 16 | Cut off |
| Limit `17`, no system | the whole sentence | `end_turn` | 29 / 17 | Finished |
| Message `What is 17 * 23?`, limit `200` | `17 * 23 = 391` | `end_turn` | 15 / 4 | Finished |
| Same, limit `2` | `17 * 23 ` | `max_tokens` | 15 / 2 | Cut off |
| Message `hello`, limit `10` | `Hello. I am the stand-in: a few hundred ` | `max_tokens` | 12 / 10 | Cut off |

Changing **Model** changes the JSON, the curl and the cost line, and with no key changes nothing in the stand-in's answer (29 / 17 for every option). The stand-in's sent body, for the first row: `{"model": "stand-in (rules, not a neural network)", "max_tokens": 200, "messages": [{"role": "user", "content": "Say: A model is an HTTP endpoint. You send JSON and you get JSON back."}]}`. Its raw reply has exactly these keys: `type`, `role`, `model`, `content`, `stop_reason`, `why`, `usage`.

### Flow `round-trip` (`input-from="#rb"`)

Title in the lesson: "One request, there and back". It replays the reader's last sent request from `el.value`.

**Input.** Parse the JSON from `#rb`. If `sent` is null or the input is `undefined`, throw `Object.assign(new Error('Press Send in the request builder first.'), { notReady: true })`.

**Code beside the flow** (every line 34 characters or fewer):

```
body = {"model": m,
        "max_tokens": n,
        "messages": msgs}
r = post(URL, headers, body)
if r.status != 200:
    raise Failed(r)
if r["stop_reason"] != "end_turn":
    raise NotFinished(r)
text = text_of(r)
```

**Layout.** Wide: "your code" at one side, "the vendor" at the other as one tall box holding four stations in a column (key, limits, tokens, model), and an envelope that travels between them. Narrow: your code on top, the vendor's stations under it. The envelope keeps one `data-id` so it animates. Each station inside the vendor carries a small tag: **Documented**, **Inferred** or **Not public** (use the same colours as `<claim-tag>`).

**Steps** (a successful send; names for Anthropic and the stand-in, with OpenAI's in brackets):

| # | Caption | `why` | Drawn | `line` | `data` (clickable) |
|---|---|---|---|---|---|
| 0 | "Your code builds a dict: model, limit, messages." | Stand-in only: "You have no key, so this request went to the stand-in inside this page. The steps at the vendor are drawn as they happen for a real call." | The body as three labelled rows inside "your code" | 1–3 | `body`: `sent.request` |
| 1 | "It becomes one HTTP POST: a URL, three headers and N bytes of JSON." (N = byte length of the JSON) | "The DNS lookup and the TLS handshake happen here as well. They are left out." | The envelope leaves your code. On it: `POST /v1/messages` [`/v1/responses`] | 4 | `headers`: `{"content-type": "application/json", "anthropic-version": "2026-10-21", "authorization": "Bearer [your key: never shown]"}` [OpenAI: no version header]. `url` |
| 2 | "First station: whose key is this?" | "Documented: a wrong key gets status 401 and an error object. Inferred: that this happens before anything else." | Envelope at the key station. Tag: Documented | 4 | `wrong_key`: the 401 body from section 6 above, labelled "what Anthropic answered to a made-up key on 2026-12-25" |
| 3 | "Second station: is this account within its limits?" | "Documented: over a rate limit or a spending cap, the answer is 429 (or 400 for a cap you set) and no reply. Where the check sits is not public." | Envelope at the limits station. Tag: Documented for the 429, Not public for the position | 4 | `over_limit`: Anthropic's documented spend-cap 429 body (`rate_limit_error`, `enforced_spend_limit_reached`, `request_id`) |
| 4 | "The text becomes tokens: I input tokens." (I = `sent.usage.input_tokens`; stand-in: "about I, an estimate") | "Documented: the API turns the request into a format for the model and tokenizes it on every request. Not public: the exact template for Claude or GPT." | The message text breaking into small chips at the tokens station. Tags: Documented, and Not public on the template | 4 | `input_tokens`: I. Do **not** put output tokens or the stop reason in this step's data |
| 5 | "The model writes one token at a time until something stops it." | "Not public: the machines and the queue. Documented: safety checks run on requests and responses." | A bar for the limit (`sent.limit` tokens) and a second bar filling to `output_tokens`. If the stop reason is `max_tokens`, the second bar hits the end of the first and a mark "stopped here" appears | 4 | `limit`, `output_tokens` |
| 6 | "The reply is wrapped as JSON and sent back with status 200." | Stand-in: "The stand-in has no network, so there is no status and no request ID." Real: "llm.py does not keep the response headers, so the request ID is not shown." | The envelope travels back, now holding four rows: `id, model` · `content` · `stop_reason` · `usage` | 4 | `response`: `sent.raw` |
| 7 | One of: "`end_turn`: finished. Now the text can be used." / "`max_tokens`: cut off. This text is not an answer." / "`tool_use`: the model wants a function run." / "`refusal`: declined. Show no partial text." / "`<value>`: unknown, so not usable." | "Status first, then the stop reason, then the text." | In "your code": three checks in a column, ticked or crossed in order: status 200, stop reason, text. The `stop_reason` row of the envelope is the highlighted element | 5–9 | `stop_reason`, `text` |

**Pause-and-ask 1**, on step 2, before it is drawn: "The key is wrong. What comes back?" `choices`: "Status 401 and an error object. No reply." / "Status 200 and the stop reason `refusal`." / "Status 200 and an empty text." `accept`: the first. `reveal`: "401. A failed request returns an error object and no reply, so there is no stop reason to read. This is what Anthropic answered to a made-up key: `{"type": "error", "error": {"type": "authentication_error", "message": "invalid x-api-key"}, …}`."

**Pause-and-ask 2**, on step 5, before it is drawn: "Your limit was L tokens. The reply needed O. Which stop reason will the response carry?" with L = `sent.limit` and O = `sent.usage.output_tokens`. `choices`: `end_turn` / `max_tokens` / `refusal`. `accept`: `sent.stop_reason`. `reveal` for `max_tokens`: "max_tokens. Writing stopped at L tokens, and the call still returns 200." For `end_turn`: "end_turn. O is under the limit of L, so the model finished on its own." Ask it only when (stop reason is `max_tokens`) or (stop reason is `end_turn` and O < L). When the stop reason is `max_tokens`, word the question "Your limit was L tokens and the model had more to write." so that O = L does not give the answer away. Skip it for every other case, including OpenAI replies whose raw signal is `status`.

**When the last send failed** (`sent.error`): steps 0 and 1 as above, then one last step: caption "No reply came back: status S (kind)." `why`: "A failed request has no stop reason and no usage. Your code handles it in a different place from a cut-off reply." Draw the envelope stopping at the key station for 401 and 403, at the limits station for 429, and at the vendor's edge for anything else. `data`: `error`. No questions.

**OpenAI wording.** Step 6's rows are `id, model` · `output` · `status` · `usage`. Step 7 reads `status` and `incomplete_details.reason`: `completed` → finished (unless an item is a `function_call` or a part is a `refusal`), `incomplete` + `max_output_tokens` → cut off.

**Numbers to verify** (stand-in, the defaults): step 1 "… and 179 bytes of JSON" when the body is serialised as `JSON.stringify(sent.request)` (compute it; do not hard-code); step 4 "about 29"; step 5 limit 200, output 17; question 2 answer `end_turn`; step 7 "`end_turn`: finished." With limit 5: step 5 bar full at 5, question 2 answer `max_tokens`, step 7 "`max_tokens`: cut off."

---

## Numbers and outputs quoted in the prose

All *Run* with local `python3` against the stand-in, no key, on 2026-12-25, through the CI functions in `tools/check_lessons.py` (imported, not executed as a suite).

| Where | Quoted | How obtained |
|---|---|---|
| Step 1 | `stop_reason` `end_turn`; usage 19 input, 7 output; text `Tokens are the unit of cost.`; fields `model` (stand-in's name) and `why` | solution of `s1-body` |
| Step 2 | limit 4 gives `Tokens are the u`, "cut off" | solution of `s2-read` |
| Step 3 | `AskError: no usable answer: cut off after 4 output tokens (limit 4)` | solution of `s3-ask` |
| Break it 1 | limit 6: text `The refund is approved. ` (24 characters, with a trailing space), `max_tokens`, output tokens 6; limit 60: both sentences, `end_turn`, 18 output tokens | `b1-cell`, both runs |
| Break it 2 | status 400, kind `bad_request`, "The last message must come from the user or a tool."; with the assistant line commented out a reply arrives (`hello`, finished) | `b2-cell`, both runs |
| Go deeper, OpenAI exercise | `finished`, `cut off`, `refused`, `wants a tool` | solution of `d1-openai` |
| Go deeper, budget | three calls sent, the fourth refused; $0.00057 spent; worst case $0.000552; one call $0.00019 | solution of `d2-budget`; 400 × 0.10 + 300 × 0.50 = 190 per million; 400 × 0.10 + 1,024 × 0.50 = 552 per million |
| Raw Python block | the 401 output | section 6 |

**Cells.** Every solution passes and every starter fails (on the `____` gap). Wrong answers tried against the checks, each of which produced the message meant for it: `s1-body`: limit as a string, limit 1024, a bare string as the message, role `human`, role `system`, key `text` in place of `content`, the literal `"question"`, two messages, `messages` as a dict. `s2-read`: `"length"` and `"max_output_tokens"` for the cut-off reason, refusal text passed on, refusal text `None`, unknown reason treated as ok. `s3-ask`: partial text in the error, the raw reason in the error, `usage` as one number, `stop_reason` taken from `result`. `s4-log`: `str(error)` (key in the log), swapped counts, the whole usage dict as a count, the whole result as the stop reason, the question added to the event. `d1-openai`: `"max_tokens"`, `"refusal"` as the word. `d2-budget`: output at the input price, input tokens in place of the limit, compared with `self.spent`, worst case recorded, a literal 1 as the limit.

**Raw Python errors that reach the reader before a check** (each is decoded in a hint): `KeyError: 'stop'` (or any wrong field name) in `s2-read` and `d1-openai`; "Object of type AskError is not JSON serializable" in `s4-log` when the exception itself is stored.

## Notes for later stages

- **`max_tokens` and the stand-in: no change to `llm.py` is needed.** `StandIn.reply()` cuts the text at `max_tokens * 4` characters and sets `stop_reason` to `max_tokens` (lines 460 to 462), and `output_tokens` is counted after the cut. Verified at limits 1024, 200, 17, 16, 5, 1 and 0. Two rough edges, reported and not fixed: a **negative** `max_tokens` cuts from the end of the text (`move[:limit]` with a negative limit) where the real API would answer 400; a **string** such as `"5"` raises a raw `TypeError`. The widget must send an `int` from 1 to 1024, and `send()` in the cells checks the type itself. If someone wants to close both in `llm.py`, the smallest readable change is two lines at the top of `chat()`, after `_check(messages, tools)`: `if isinstance(max_tokens, bool) or not isinstance(max_tokens, int) or max_tokens < 0:` / `raise LLMError(400, "bad_request", "max_tokens must be a whole number, 0 or more.")`.
- **The stand-in's raw reply has no `id`, `stop_sequence` or `stop_details`.** The lesson says so under step 1 and the widget lists them under "Fields a real response also has". Adding `"id": "msg_standin_<n>"`, `"stop_sequence": None`, `"stop_details": None` to `StandIn.reply()` would make the click-through richer, but it changes shared code that ten lessons use, so it is only a suggestion.
- **`send()` is defined in the hidden `setup` of `s1-body` and `s2-read`** (the same text twice). `s3-ask`, `s4-log`, `b1-cell` and `b2-cell` get it through `needs`, which re-runs step 2's two demo calls each time. With a key that is the extra traffic counted in the cost box. `send()` tries `provider="anthropic"` and falls back to the stand-in on `no_key`, using only the public `chat()` and `LLMError`. With an OpenAI key and no Anthropic key the cells therefore use the stand-in, while the line under the cell may say "GPT via your key". The lesson says the cells use Anthropic's format; the walk-through should check that this line does not confuse, and consider a `provider` hint for the cell status if it does.
- **`send()` ignores `body["model"]`** and always calls the default cheapest model. The prose says so ("whatever `model` you write, so a typo cannot cost you"). The request builder does honour the model choice, and shows the worst-case cost first.
- **A `###` heading before `## Predict`** ("Before you spend anything"). The brief asks for this material near the top. The catch-up `api-key-safety` and two glossary entries point at `~before-you-spend-anything`. The builder should confirm the shell gives that heading an anchor and that the part rail is unaffected. If it is not, make it a bold line and point the three anchors at `~predict`.
- **The `<api-key>` box sits in the intro**, above Play, because the request builder can use a key. Only an Anthropic box is shown; an OpenAI key set in Settings also works in the builder.
- **Time.** Core prose (Predict to Break it, without code and hints) is about 1,590 words, plus about 360 words of intro that every reader sees and a 470-word Right now box that a reader without a key is told to skip. Honest estimate for the core without a key: 20 to 22 minutes. First things to move to Go deeper if it runs long: the `p-refusal` question in The idea, then step 4 (logging), which could become a Go deeper exercise.
- **Step 2 uses `"ok"`, `"why"`, `"text"`** as the shape of `read_reply`'s result, and Anthropic's raw stop reasons (`end_turn`). `chat()` elsewhere in the course says `end`. The lesson never shows `chat()` to the reader, on purpose, so the two spellings do not meet here. The next module 8 lessons will use `chat()`; they should say once that `end` is `chat()`'s spelling of `end_turn` / `completed`.
- **Hand notes** (four: key in code crossed out, the envelope, four things in a reply, two channels; plus the summary note) were checked as well-formed markup only. The page was opened once at 1280px to confirm that it renders: the title, all ten sections, the `s-before-you-spend-anything` anchor, 8 cells, 4 predict questions, 4 hand notes, 2 Right now boxes, the three catch-up cards and the Grab card were present. Nothing was clicked, and no cell was run in the browser. The first thing for the builder to run there is `s1-body`, because its hidden `send()` relies on `chat(provider="anthropic")` raising `LLMError` with `kind == "no_key"` in Pyodide as it does in a terminal. The "two channels" note is 440 wide and is the one to look at for overlap at 390px.
- **In the wild** has one card. A second, contrasting card would need a team that chose *not* to put a gateway in front (or Uber's post, opened in a browser).
- **Glossary** entries added: `endpoint`, `api-key`, `sdk`, `refusal`, `request-id`, `spend-limit`, `status-code`. Existing entries linked: `stop-reason`, `usage`, `max-output-tokens`, `rate-limit`. **Resources** added: ten (see the `res-list`); `anthropic-messages-reference` and `anthropic-stop-reasons` were re-added unchanged except that this lesson was appended to their `lessons` list.
- **Coverage.** `content/coverage.json` has "Raw HTTP and SDK model requests" and "OpenAI Assistants API" as planned for this lesson. Both are covered now (In real models: "The same call, four ways" and "Old against new"). The orchestrator flips the status.
- **Exam.** Question 14 is the one the lesson cannot answer (a requests-per-minute figure and a `retry-after` value). The lesson deliberately gives neither, and deliberately does not print the tier spend caps ($500 and up) that are on Anthropic's rate-limits page. If a later edit adds either, change that question.
- **Karpathy.** No video chapter matches this lesson.
