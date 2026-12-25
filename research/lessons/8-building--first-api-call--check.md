# Claim and link check: `8-building/first-api-call`

Checked 25 December 2026. Vendor pages were fetched today as Markdown (`.md` added to the address) with `curl`. All 29 distinct vendor, Grab and RBI links in the lesson return 200. The RBI archive form was submitted again. No console or account page was opened. No key was used. One request with the made-up key `sk-test-invalid` went to Anthropic. Line numbers are those of `lessons/8-building/first-api-call.md`.

## Must fix

**M1. The reader must buy credits first, and the lesson does not say so.** Lines 54 to 77 give steps for a key and a cap at each vendor, then say "Neither page says what the smallest payment is."
- Anthropic, https://platform.claude.com/docs/en/about-claude/pricing : "The Claude API has no free tier or self-serve trial, and new accounts don't include free credits." · "Buy credits on the Billing page (`platform.claude.com/spending/billing`) … The minimum purchase is $5 USD." (The page also lists monthly API credits for Max, Ultra and Team plans.)
- OpenAI, https://developers.openai.com/api/docs/models/gpt-6-luna : rate-limit table, "Free · Not supported". https://developers.openai.com/api/docs/guides/rate-limits : first paid tier, Build, needs "$5 in total credit purchases".
- Fix: add a "buy credits" step to both lists (Anthropic: at least $5; OpenAI: GPT-6 Luna is not on the free tier, the first paid tier starts at $5 of credits). Delete the "Neither page says" sentence. Say that the $5 is more than the module estimate of $2.60. Add both pages to sources.

**M2. "The cells here call … Claude Haiku 5.5 or GPT-6 Luna" (line 58) is false.** The cells' `send()` passes `provider="anthropic"` and falls back to the stand-in. An OpenAI key is never used by a cell. A reader who follows the OpenAI steps gets the stand-in, while the line under the cell may say "GPT via your key".
- Fix: "The cells call Claude Haiku 5.5 only. An OpenAI key is used only by the request builder." Also write `llm="anthropic"` on the `py-cell`s that call `send()` (`AUTHORING.md`: the line then says "stand-in (no Anthropic key)").

**M3. "Anthropic has an endpoint that counts exactly" (line 1346) is false.**
- https://platform.claude.com/docs/en/build-with-claude/token-counting : "The token count is an **estimate**. In some cases, the actual number of input tokens used when creating a message might differ by a small amount."
- The live lesson `tokens-and-cost.md` (line 635) already says "an estimate". That one is right.
- Fix: "Anthropic has an endpoint that estimates it before you send".

**M4. "A classifier that answers with one word needs 20, not 4,096" (line 1392) will give empty replies on the model this lesson names.**
- Claude Haiku 5.5: "Adaptive thinking is on by default", default effort `medium` (https://platform.claude.com/docs/en/models/haiku-5-5/overview).
- https://platform.claude.com/docs/en/build-with-claude/effort : "Thinking counts toward `max_tokens` … leave room for it. The model can reach that limit before it answers."
- The lesson's own Break it text says the same. OpenAI's limit also includes reasoning tokens and has a minimum of 16.
- Fix: "Set it from the task, with room for thinking. A one-word answer on a model that thinks may still need a few hundred: measure `output_tokens` on real replies." (The "few hundred" is advice, not a vendor figure.)

**M5. The copy-paste examples call costly models, and the lesson does not say so.** The cost box promises the cheapest model and fractions of a cent. "The same call, four ways" then uses `claude-opus-5-5` ($4 / $20), `gpt-6.2-sol` ($2 / $10), `claude-opus-5-6` ($4 / $20) and `gpt-6.3-astra` ($8 / $40). Prices: https://platform.claude.com/docs/en/about-claude/pricing and https://developers.openai.com/api/docs/pricing . Neither OpenAI example sets `max_output_tokens`.
- Fix: one bold sentence above block 1: "These are the vendors' examples and they name larger models, 20 to 80 times the price per token of the cells' models. To try one with a key, change the model to `claude-haiku-5-5` or `gpt-6-luna`, and set a limit." (Ratios computed from the prices above.)

**M6. "A leaked key can spend only up to that amount" overstates the cap.** Recall `r3` (line 1464) and `content/catchups/api-key-safety.md`. "The cap … removes the worst case" (line 974) does the same.
- OpenAI, spend-limits: "Enforcement is not instantaneous … recorded spend can slightly exceed the configured amount." The limit is monthly: "Otherwise, the limit resets with the next monthly cycle."
- Anthropic: the limit is a "**Monthly spend limit**". No page read today says it stops at exactly that amount. https://platform.claude.com/docs/en/manage-claude/workspaces : "A spend limit on the default workspace might not count or stop some usage in that workspace."
- Fix: "Then a leaked key can spend about that much in a month, not without limit. Delete the key as soon as you know." In the Anthropic steps, say that the limit to set first is the organization's.

## Should fix

1. **Line 320 and 399, `send()` in the cells:** for `max_tokens` below 1 it says "The real API would refuse it with status 400." Anthropic accepts `0`: "Set to `0` to populate the prompt cache without generating a response" (and line 1008 says so). Drop that sentence for the `0` case.
2. **Line 1165, "`send()` in the cells is this, with the stand-in added":** it is not. The cells' `send()` calls `code/_lib/llm.py`, which ignores `body["model"]`, adds `output_config: {"effort": "low"}` and `anthropic-dangerous-direct-browser-access`, and raises `LLMError`, not `APIError`. Say "does the same job as".
3. **Line 845 (and the flow spec), "A wrong key gets a 401 and an over-limit account a 429":** a spend limit you set returns **400** (rate-limits page), as line 69 and line 1228 say. Write "over a rate limit, a 429".
4. **Line 846, "turns the request into text for the model":** the reference says "transforms requests into a format suitable for the model". Use those words, under the Documented label.
5. **Line 802, "Every hosted model is called this way":** an absolute statement about vendors (PIPELINE, "What module 0 taught us"). Write "Anthropic's and OpenAI's models are called this way".
6. **Line 841, "It still runs."** Say "The API still accepts it." Old tutorial code may name retired models or parameters.
7. **Error table (lines 1217 to 1226):** `402 billing_error` is missing: "There's an issue with your billing or payment information" (errors page). A new account is where a reader may meet it. Add the row. Retry: no. OpenAI's equivalent for an empty balance is 429 `credit_balance_exhausted` (error-codes guide), worth adding at line 1230.
8. **Line 1198, "useless for a spending cap, where … retrying 'fails until access resumes'":** that quotation is about the **tier** cap (429). The SDK does not retry the 400 from a limit you set (it retries connection errors, timeouts, 408, 409, 429, 500 and above). Say "the tier's spend cap".
9. **Line 67, key steps:** the page now adds "If the dialog first offers other ways to connect, click **Somewhere else**" and a **Linked account** choice. Add both, or the reader's screen will not match. **Line 68:** the page says "click **Adjust limit** or **Set limit**".
10. **Line 754, "often before any text at all":** untested, and the docs say "can". Write "can".
11. **Line 60, cost of this lesson:** state the input assumption ("about 100 tokens a call") and that the figure covers the cells on Haiku 5.5. The request builder, as specified, lets a reader pick Opus 5.6 and a limit of 1,024, about $0.02 a call (computed: 1,024 × $20 ÷ 1,000,000).
12. **Line 1384, "The bill is three times the estimate | The SDK retried":** no page read says a failed attempt is billed. Write "The bill is higher than the estimate".
13. **Disagreement with `agent-loop-in-40-lines.md` (lines 435 to 442):** that loop returns the text on any reason that is not `tool_use`, so a cut-off or refused reply comes back as the answer. It only says the loop should stop there. This lesson is right about using the text. Add one sentence in Go deeper or fix the live lesson. That lesson also shows `chat()`'s spelling `end`; this lesson never says that `end` is `end_turn` (claims sheet already notes it).
14. **Wild card `grab-ai-gateway-base-url`:**
    - "one proxy and a changed base URL were enough": the post says "a set of reverse proxies", plus internal keys and a manual review. Write "a proxy layer and a changed base URL let them put keys, logging and cost in one place".
    - "who may read it" in `turn`: the post says nothing about who can read the data lake. Write "where the text goes and why it is kept".
    - "Teams never hold a vendor key" and "Every team would have needed its own vendor keys…" are our reading. Mark them ("As we read it, …").
    - All six-plus quotations, the numbers (300, 3,000, 2023), the date (19 February 2025) and "used in 2025" match the post.
15. **Widget:** `widgets/first-api-call.js` does not exist yet, so Play, the `round-trip` flow and their texts were not checked. In the spec, the flow step "over a rate limit or a spending cap, the answer is 429 (or 400 for a cap you set)" is correct.

## Could not open

- Nothing linked from the lesson failed.
- Console and account screens (key creation, spend limits, billing) were not opened, so no step was clicked through at either vendor.
- No successful real call (no key): the two SDK samples, both `curl` samples, the stop reasons at limits 4 and 6, and whether a real reply at 200 tokens finishes are untested.

## The claims sheet's "Could not confirm" list, checked

| Item | Result today |
|---|---|
| Successful real call | Still untested. |
| Console screens | Still not clicked. Documentation text re-read (Should fix 9). |
| Smallest payment; payment before a key works | **Found**: $5 at Anthropic, no free tier; GPT-6 Luna not on OpenAI's free tier (M1). |
| Per-key cap at Anthropic | None found on the API keys, rate limits or workspaces pages. The lesson's wording is right. |
| Is a 401 or 400 billed | No page read says. The lesson does not claim it. |
| Order of checks | No page gives it. Errors page says a 413 is returned by Cloudflare "before the request reaches the API servers". Labels are fine. |
| `finish_reason: "length"` | Not checked further; the lesson does not mention it. |
| Thinking counts towards `max_tokens` | **Confirmed**, effort page. |
| Tool-call example | **Confirmed**, handle-tool-calls page: same ids, text and input. |
| Uber post | Not opened; not used. |
| OpenAI SDK request-ID property | Not named on the overview page. The lesson does not name it. |
| Real stop reasons at limits 4 and 6 | Untested. |

## Checked and supported

| Claim | Result | Source (all `platform.claude.com/docs/en/…` or `developers.openai.com/api/…`) |
|---|---|---|
| Endpoints, three Anthropic headers, `Bearer`, `x-api-key` "Legacy fallback", workspace header rule | OK, word for word | api/overview |
| Quickstart still uses `x-api-key`; reply JSON, ids, 21 / 305 tokens; Python SDK sample | OK | get-started |
| Version `2026-10-21`, versioning promise, `temperature`/`top_p`/`top_k` removed | OK. Agrees with `sampling.md` | api/versioning |
| Body fields, `max_tokens` quotations, `usage` quotations and sum rule, ID format | OK | api/messages/create |
| Anthropic `curl` block (shortened) | OK against the reference example | same |
| Model ids `claude-haiku-5-5`, `claude-opus-5-6`, `claude-opus-5-5`, `gpt-6-luna`, `gpt-6.2-sol`, `gpt-6.3-astra` | All listed today | pricing, models, reference |
| Eight stop reasons, `server_timeout` (beta), quick reference, empty `end_turn` | OK | build-with-claude/handling-stop-reasons |
| `REFUSAL` JSON, 200, "Check `stop_reason`…", classifiers, billing, rate limits, count separately | OK | build-with-claude/refusals-and-fallback |
| Stop reason advice for the four core values | OK (the page adds retry on a fallback model for a refusal) | same |
| Prefill: a real Haiku 5.5 refuses Break it 2 with 400 | OK: "Claude 4.6 and later models … do not support prefilling" | api/errors |
| Error types, 128 MB, error JSON, `request-id`, SDK retries, 200 then stream error | OK (see Should fix 7, 8) | api/errors |
| Set limit → 400 with that message; tier cap → 429, `enforced_spend_limit_reached`, no `retry-after` | OK | api/rate-limits |
| SDK timeout 10 minutes (non-streaming), two retries, `_request_id` | OK | SDK Python page, api/errors |
| "validates and tokenizes all of it again"; "stateless" | OK | message-threads, working-with-messages |
| Keys out of source control, client code, prompts; expiry; browser header; `ant auth login`; workload identity | OK | api-keys, authentication |
| Raw Python block: 401, `invalid x-api-key` | Reproduced today (new request id) | live |
| Haiku 5.5 $0.10 / $0.50 (prompts up to 100,000); Luna $0.10 / $0.50; Opus 5.6 $4 / $20 | OK | pricing pages |
| OpenAI: Bearer, 15 minutes, `x-request-id`, `openai-version`, `X-Client-Request-Id`, both quotations | OK | reference/overview |
| `max_output_tokens` minimum 16, includes reasoning; `status`; reasons; `store` 30 days; `output_text`; refusal and `function_call` | OK | reference/responses create |
| OpenAI `curl` and Python samples | OK, unchanged | reference; docs/quickstart |
| Phone verification, billing credits | OK | docs/quickstart |
| Per-key hard limit steps, three 429 codes, alert only notifies | OK. It does stop requests, with a small overshoot | docs/guides/spend-limits |
| Assistants API sunset 26 August 2026; Chat Completions "remains supported", no end date | OK | assistants/migration, deprecations, migrate-to-responses |
| "Don't share one developer's key across a team"; rotation; "Never deploy your key…" | OK | api-keys guide; OpenAI help article 5112595 |
| RBI 24 December 2026: 92.8311 (no later row up to 25/12) | OK. Same rate as `tokens-and-cost.md` | rbi.org.in |
| Arithmetic: $0.0044 = ₹0.41; $0.0712 × 26 = $1.85; $0.75; $2.60 = ₹241.47; Opus 40× = $104; $0.0062; budget $0.00057, $0.000552, $0.00019 | All redone, all correct. 26 lessons is right. Module assumptions are stated | computed |
| Labels Documented / Inferred / Not public in In real models | Right, apart from Should fix 3 and 4 | |
| Internal links `#/l/…` | All six ids are in the curriculum | |
| Catch-ups `api-request`, `stop-reason` | OK | |
| Glossary: `endpoint`, `api-key`, `sdk`, `refusal`, `request-id`, `spend-limit`, `status-code` | OK. `spend-limit` omits that OpenAI can overshoot, which is acceptable for a short entry | |
| Resources in the `res-list` (12) | Descriptions match the pages, including "eight languages" and "Seven rules" | |

## What's new

Both dated candidates are **already in `content/whatsnew.json`** ("OpenAI Assistants API sunset", 2026-08-26; "Claude API version 2026-10-21 removes…"). Do not add candidate 1 again: its title differs, so `tools/add.py` would make a duplicate. The Assistants date is confirmed by the deprecations table (shutdown "Aug 26, 2026", announced "Aug 26, 2025") and the migration guide, and the entry's source page states it. The release date of the `2026-10-21` entry was not checked here (it belongs to `sampling`).
