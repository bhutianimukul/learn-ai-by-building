# Claim and link check: "Tokens and cost" (`0-start/tokens-and-cost`)

Checked 25 December 2026. Vendor, company, RBI and help-centre pages were read live in the preview browser; some Anthropic pages as their `.md` versions; arXiv, GitHub and YouTube with `curl`. Token counts were re-run with the site's pinned `js-tiktoken`. Sums were redone with `python3`.

**Result:** every price, cache multiplier, batch rate, long-prompt threshold, the exchange rate and every cost sum checked is correct. The problems are in statements around the numbers.

## Must fix

1. **Lesson, "Prices today", Batch bullet (line 755):** "the vendors' batch tables list cached input at half its usual price too". False for Anthropic: its batch table has only Input and Output columns. OpenAI's and Google's batch tables do list a half-price cached rate. Anthropic says in words that "Batch API and prompt caching discounts can be combined" and that cache multipliers stack with the batch discount. Rewrite, for example: "OpenAI's and Google's batch tables list cached input at half price too; Anthropic says the two discounts stack."
2. **Harder exercise 3 (line 1008):** a "300-token instruction prefix that is cached" on GPT-6 Luna cannot be cached. The minimum is 1,024 tokens for GPT-5.6 and later (OpenAI's guide, and line 916 of the lesson). Use a prefix over 1,024 tokens (for example 1,500 of each ticket's input) and restate the ticket size.
3. **Exam question 12 and rubric 12:** each ticket is "about 400 tokens in" including the shared instructions. That is below every minimum (512 on current Claude, 1,024 on GPT-5.6+, 4,096 on Gemini 4), so caching cannot apply. A learner who says so is right and would be marked wrong. Make the request long enough (for example 2,000 tokens in, most of it instructions). The rubric's "the vendors' tables list batch prices for cached input" also needs the fix in item 1.
4. **"Google's token page does not say whether that call is free" tagged Not public (line 759).** The token page is silent, but Google's billing page, FAQ "Is GetTokens billed?", says: "Requests to the GetTokens API are not billed, and they don't count against inference quota." (https://aistudio.google.com/docs/billing). Google staff state on the forum that this entry refers to `models.countTokens` (https://discuss.ai.google.dev/t/188451 and /190706). Change to Documented, free, and add the billing page to the sources.

## Should fix

1. **GPT-6 counts (line 88, and the widget's note under the real count):** "Claude, Gemini and GPT-6 count on their own servers, and their counts differ" contradicts line 760, which infers GPT-6 probably uses `o200k_base`. Say GPT-6's encoding is not published, so its count may differ. The `token` catch-up's "is a different number of tokens on Claude, GPT and Gemini" should be "can be".
2. **Line 760, "Anthropic and Google publish no tokenizer for their current Claude and Gemini models":** Google's Gen AI SDK has a local tokenizer for some Gemini models (up to 3.5 Flash and 3.1 Pro, from `_local_tokenizer_loader.py` on `main`). No Gemini 4 model is listed. Say "Gemini 4".
3. **Line 199, "what the model writes costs 5 times what it reads":** true of the ten table rows, not in general (Gemini 3.5 Flash-Lite is about 8 times, per the claims sheet; GPT long-context rates are 3.75 times). Add "on the models in this table".
4. **Line 916, minimum cacheable size:** correct for Claude and GPT, omits Gemini 4's 4,096 (https://aistudio.google.com/docs/caching), although Gemini is in the price table.
5. **Line 775, "Both were right, because both were looking at the bill and not at the rate":** ProjectDiscovery's post optimises the cache-hit rate itself ("Every percentage point improvement in cache hit rate reduces what it costs to run a task"). Say both judged the result by the bill. Also, 84% is the last-10-days rate and 59% the whole-period saving (whole-period rate 69%); the Messages card says this, the sentence here does not.
6. **Vanta card, `surprise`:** "Fewer tokens at full price beat many tokens at a discount" is our reading (claims sheet 7.1) but is not marked, and is loose: after the one expansion the smaller prefix is cached again. Prefix "Our reading:" and write "A smaller prefix, re-cached once, beat a large one cached well."
7. **Resource `vanta-cache-miss-post`:** "a bill made mostly of tool descriptions" is not in the post. It says the descriptions took over 75k tokens before the completion starts. Say "a request made heavy by 280 tool descriptions".
8. **Line 48, "It is the most common mistake in cost estimates":** no source. Soften to "It is an easy mistake".
9. **GPT long-context rates are now read** (OpenAI pricing, Long tab), so the widget can use them instead of warning that the table does not hold them. Per million, input / output / cached: Astra $16 / $60 / $0.80; Sol $4 / $15 / $0.20; Terra $2 / $7.50 / $0.10; Luna $0.20 / $0.75 / $0.02. Batch is half of these.

## Could not open

Nothing failed to open. Limits of the check:
- The Karpathy video was not watched; the page's chapter list and publish date were read.
- `tiktokenizer.vercel.app` and `platform.openai.com/tokenizer` returned 200; their contents were not inspected.
- "United States" on the two cards is stated in neither post.
- No API key was used: the real-key path of the usage cell and any Claude or Gemini count remain unrun.

## Claims sheet "Could not confirm", checked again

| Item | Now |
|---|---|
| Google counting free? | Resolved: not billed (Must fix 4) |
| GPT-6 encoding | Still unpublished; `tiktoken/model.py` on `main` has no `gpt-6` entry |
| Claude / Gemini counts | Still unconfirmable here (see Should fix 2 for Gemini) |
| OpenAI Long prices | Resolved (Should fix 9) |
| Why output is 5 times input | No statement found on the pages read; Inferred is right |
| Batch turnaround, real-key path, card countries | Unchanged |
| Models left out of the table | Not a claim in the lesson |
| Karpathy chapter | Title and 05:50 start confirmed |

## Table

| Claim | Source opened | Verdict |
|---|---|---|
| Claude Fable 5.2, Opus 5.6, Sonnet 5.6, Haiku 5.5: input, output, cache read, batch | Anthropic pricing | Correct |
| Haiku 5.5 over 100,000 tokens $0.50 / $2.50; length includes cache reads and writes | same | Correct |
| Anthropic writes 1.25x (5 min), 2x (1 h); "saves money after one read ... after two" | same | Correct, quote exact |
| Tokenizer "approximately 30 percent more" on 4.7+; Opus 4.6 and 4.7 both $5 / $25 | Anthropic token counting and pricing | Correct |
| Tool prompt 285 tokens (Opus, Sonnet 5.6); web search $10 per 1,000; US-only 1.1x; fast mode doubles Opus 5.6; "Compare the cost per completed task" | Anthropic pricing | Correct |
| GPT-6.3 Astra, 6.2 Sol, 6.1 Terra, 6 Luna: input, output, cached, batch; 30m write 1.25x, 12h 2.5x | OpenAI pricing (Standard and Batch tabs), prompt caching guide | Correct |
| Long rates above 272,000 input tokens apply to the whole request | OpenAI pricing | Correct |
| Web search $10 per 1,000 calls | OpenAI pricing | Correct |
| Gemini Carbon $4 / $20 / $0.20, Helium $1.50 / $7.50 / $0.075, batch half | Google pricing (Standard and Batch) | Correct |
| Gemini 4 cache writes 1.25x from 12 January 2027 | Google pricing, caching | Correct (batch jobs excluded for now) |
| "Output price (including thinking tokens)" | Google pricing | Correct |
| "Thinking has no separate price..."; earlier thinking "billed as input tokens" | Anthropic thinking pricing | Correct, exact. Documented |
| "billed as output tokens"; "a few hundred to tens of thousands"; a cap can leave no answer | OpenAI reasoning guide | Correct, exact. Documented |
| Anthropic `count_tokens` free, "an estimate" | Anthropic token counting, API reference | Correct |
| OpenAI `input_tokens` endpoint free; rules of thumb; "A lower price per million tokens ..." quote | OpenAI help 4936856 ("Updated: 23 days ago") | Correct, exact |
| Anthropic "1M tokens is roughly 555k words" | Models overview | Correct |
| Google "about 4 characters"; `count_tokens` | Gemini token page | Correct |
| Latency guide quotes; KV-state quotes | OpenAI guides | Correct, exact |
| Cache lifetime 5 min, full prefix, minimums 512 to 4,096; Claude `input_tokens` excludes cached | Anthropic prompt caching | Correct |
| OpenAI minimum 1,024; `input_tokens` includes cached | OpenAI prompt caching (the second point from the claims sheet's quote) | Correct |
| Rate limits RPM / ITPM / OTPM; monthly spend limit; HTTP 400 | Anthropic rate limits | Correct |
| `o200k_base` for GPT-4o and GPT-5; third-party GPT-6 test; issue title and date | tiktoken `model.py`, issue 608 | Correct. Inferred is right; the test covered GPT-6 Astra, Sol, Luna only, as "first GPT-6 models" says |
| Counts 32 / 48 / 45 / 35; `hello` 1, `strawberry` 3; `A-10293` in 4 | pinned tokenizer | Correct |
| ₹92.8311 on 24/12/2026; 92.3659 (18), 92.9061 (23); 0.6% | RBI archive | Correct; latest row |
| 2,009 sentences; Hindi 1.57x, Odia 5.01x; ₹56,640 and ₹1,02,829; "estimates, not measured production costs"; authors, dates | arXiv 2611.13058v2 | Correct |
| Vanta: 280+ tools, 75k+ tokens, quote, 48% cost, +5% quality, 8% P50, 3% switched topics, 16 Sept 2026 | Vanta post | Correct (wording: Should fix 6) |
| Cursor: 500 requests, order of magnitude, $20, apology quote, refunds 16 June to 4 July, 225 / 550 / 650, 4 July 2025 | Cursor post | Correct |
| ProjectDiscovery 7% to 84%, 59%, 10 April 2026 | ProjectDiscovery post | Numbers correct (Should fix 5) |
| Karpathy chapter at 5:50, 20 February 2024 | YouTube page | Correct |
| Sums: 2,800; 3,500; 14,500; $0.005; $1,500; ₹1,39,245; $0.049 / $0.022 / $0.059; $1,875; 23% and 60%; step 5 and routing; 77% and 92%; $0.030; $0.01174; break-even; 59,000; rupee table and ₹53,000; $0.0005 / ₹0.05 | `python3` | All correct |
| Stand-in 15 in, 4 out | `llm.chat` with an empty environment | Correct |
| Exam rubric sums (Q2, Q3, Q4, Q9) | `python3` | Correct |
| Widget `PRICING` table and exchange rate | the three pricing pages, RBI | All ten rows match |
| Catch-ups `token`, `token-pricing` | as above | Correct (wording: Should fix 1) |
| Glossary entries and resources listing this lesson | as above | Correct apart from Should fix 7 |
