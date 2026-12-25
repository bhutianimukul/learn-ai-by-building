# Claim and link check: `0-start/context-window-and-limits`

Checked 25 December 2026 against the live pages (page text or the vendor's Markdown version). No API was called and no code was run. Line numbers are in `lessons/0-start/context-window-and-limits.md`.

## Must fix

1. **OpenAI does count cached input toward rate limits** (table row "Cached input", line 625). The lesson says "not stated on the page". OpenAI's prompt caching guide (https://developers.openai.com/api/docs/guides/prompt-caching) answers it: "Do cached prompts count toward rate limits? Yes. Cached input tokens still count toward tokens-per-minute limits." Write "counts toward tokens per minute" and add that page to the sources. Line 977 ("five times the headroom on one provider and none on the other") can then name OpenAI beside Google.
2. **Gemini's ordinary rate-limit 429 code is not `RESOURCE_EXHAUSTED` on the Interactions API** (line 627; the same column of the stop-reason table uses that API). https://aistudio.google.com/docs/api-errors ("all Interactions API error codes") lists, for HTTP 429: `rate_limit_exceeded` (per-minute or per-second request or token limit), `quota_exceeded` (daily quota), `too_many_requests`. Write "429 `rate_limit_exceeded`, or `quota_exceeded` for the daily quota" and add the page to the sources. (`RESOURCE_EXHAUSTED` is printed for spend-based limits, the Live API, and in the troubleshooting page's retry advice.)
3. **GPT-6 Luna has a maximum input of 922,000** (line 589). Its page today says "Maximum input tokens: 922,000", the same as Astra and Sol. Merge the rows: "GPT-6.3 Astra, GPT-6.2 Sol, GPT-6 Luna | 1,050,000, of which at most 922,000 input | 128,000". The claims sheet's "no max input line" is wrong.
4. **"Every vendor below says so in its own documentation"** (line 579). Only Anthropic and Google are quoted. No degradation statement was found on the OpenAI pages the lesson cites (conversation state, reasoning, compaction, models). Write "Anthropic and Google both say so in their own documentation."

## Should fix

1. **"Position matters" is weaker than stated** (line 648). NoLiMa (§4.4.2): as the reasoning needed grows, "performance depends more on context length than needle position". Chroma: "Testing across 11 needle positions, we find no notable variation in performance for this specific NIAH task." Suggest: "longer inputs are used less reliably is well supported; position mattered in the 2023 study, much less in two of the newer tests." Interview answer at line 1032 is acceptable ("older models") but could say "in a 2023 study".
2. **Lost in the Middle** (line 641): GPT-3.5-Turbo fell below its no-document score (56.1%) "in 20- and 30-document settings", in the worst case. Add "with 20 or 30 documents".
3. **Gemini output ceiling** (line 590). The thinking page adds: non-streaming calls on `gemini-4-carbon` stop at 32,768 tokens in one foreground call, and going past 65,536 needs `background=True` or client-side continuation. So 1,048,576 is not one ordinary reply. Suggest: "65,536 by default (32,768 without streaming); up to 1,048,576 with 'long decode' in the background".
4. **Gemini auto-capping is documented for Gemini 4** (line 604). The page says "In Gemini 4 ... Earlier Gemini 3 and 2.5 models use separate 1M input and 64K output budgets." Write "Google, on Gemini 4 models."
5. **"A model provider's [limiter] differs ... it does not reset"** (line 383). Only Anthropic documents a token bucket, and Google says requests-per-day quotas "reset at midnight Pacific time". Write "Anthropic's differs..." or "a per-minute limit like Anthropic's".
6. **"Nothing is trimmed for you unless you turn on compaction"** (line 602). Anthropic also has context editing (clears old tool results or thinking by rule), and older Claude models strip old thinking blocks. Write "Old messages are not dropped for you unless you turn on a feature such as compaction (beta)".
7. **Glossary `token-bucket` example.** "Two 250-token requests in a row pass, a third is refused, and 13 seconds later it fits": 13 s is step 3's run, with calls at t=0, 1, 2. With requests truly "in a row" the wait is 15 s. Write "Two 250-token requests a second apart pass, a third a second later is refused, and 13 seconds after that it fits."
8. **Catch-up `max-output-tokens`**: "Every request sets a cap" is true of Anthropic's `max_tokens`; `max_output_tokens` is optional at OpenAI and Google. Write "A request can set a cap (Anthropic requires one)".
9. **Cursor has been renamed.** cursor.com's own banner reads "Cursor is now Grok Build", and its 7 December 2026 changelog uses "Grok Build". Secondary reports date the rename 30 November 2026; the primary announcement (grok.com) did not resolve here. Add to the card's `as_of`: "reported in January 2026; the product has since been renamed Grok Build". Do not add the date or an owner without a primary page.
10. **Grab card, "A per-minute quota shared by every team"**: the post says "all Azure OpenAI model deployments share the same quota under one account", not teams. Write "shared by every deployment". "Batches small enough for a 4,000-token window" is our link: the post lists the two limits right after describing the mini-batches but does not say the batches were sized by them.
11. **Resource `anthropic-token-counting`** is in the lesson's `<res-list>` but its `lessons` field lists only `2-language-models/tokenization-bpe`. Add this lesson.
12. **Claims with no source** (keep, label or soften): "Tool results are usually the largest thing in an agent's window" (684: say "often"); "Twenty tools with long descriptions can be several thousand tokens" (683, an estimate of ours); "a model is trained on sequences up to some length. Beyond what it has practised on, its behaviour is not reliable" (699, inferred, unlabelled).

## Could not open

- https://grok.com/news/cursor-is-now-grok-build (the rename announcement): DNS failure in both the fetch tool and the preview browser.
- Everything cited by the lesson, its cards and its resources opened (31 lesson URLs, all HTTP 200).

## The claims sheet's "Could not confirm" items

| Item | Result |
|---|---|
| Gemini: input alone over the window | Still not found (long context, thinking, model, API errors, troubleshooting). "Not public" label stands. |
| Gemini ordinary 429 code | Resolved: see Must fix 2. |
| OpenAI: cached input and TPM | Resolved: it counts (Must fix 1). The exact TPM formula is still not stated. |
| OpenAI tool-run status, Google refusal | Not resolved. Function-calling examples show `status: "completed"` but no rule was found. "not checked" is honest; a `function_call` output item is how a tool request appears in the reference. |
| Exact figures for Claude "1M" / "128K" | None found on the pages opened. Stands. |
| GPT-6 Luna max input | Resolved: 922,000 (Must fix 3). GPT-6.1 Terra still not needed. |
| Gemini "Latest update: November 2026" | Confirmed on the model page; changelog: Carbon GA 10 November 2026. |
| Two newest Anthropic stop reasons | Confirmed: `server_timeout` (beta), `schema_enforcement_failed`. |
| Models told their output cap | Nothing found either way for Claude or GPT. "Inferred" stands. |
| `truncation` deprecated | Confirmed on the HTML reference ("Deprecated." on the request parameter). The Markdown version omits the word. |

## Claim by claim

| Claim | Result |
|---|---|
| Claude Fable 5.2, Opus 5.6, Sonnet 5.6, Haiku 5.5: 1M window, 128K max output; "roughly 555k words" | Confirmed (models overview). Batch API allows up to 300k output for some models, not needed here. |
| GPT-6.3 Astra, GPT-6.2 Sol: 1,050,000 / 922,000 / 128,000 | Confirmed |
| GPT-6 Luna: 1,050,000 / 128,000 | Numbers confirmed; input limit missing (Must fix 3) |
| Gemini 4 Carbon: 1,048,576 unified; 65,536 default; 1,048,576 long decode | Confirmed; see Should fix 3 |
| Luna and Haiku 5.5 price $0.10 / $0.50 | Confirmed. Haiku costs more over 100K prompt tokens, Luna over 272K; "for requests of this size" covers it. |
| Anthropic thinking quotes; earlier thinking kept on current models, stripped on older | Word for word |
| OpenAI reasoning quotes (space and billing, hundreds to tens of thousands, 25,000, no visible output), `max_output_tokens` definition | Word for word |
| Google `max_output_tokens` includes thought tokens, "hard cutoff" quote, shared 1M window | Word for word |
| Anthropic overflow: 400 "prompt is too long"; 4.5+ accepts and stops with `model_context_window_exceeded`; earlier models validation error | Word for word |
| OpenAI `truncation`: default `disabled`, 400; `auto` drops from the beginning; deprecated | Confirmed |
| OpenAI compaction via `context_management`; `context_length_exceeded` | Confirmed |
| claude.ai "first in, first out" footnote | Word for word |
| Stop reasons table: Anthropic values; OpenAI `incomplete` + `max_output_tokens` (also for a full window), `content_filter`; Google `completed`, `incomplete`, `requires_action` | Confirmed |
| Anthropic RPM / ITPM / OTPM per model class, organisation; token bucket quote; cache reads excluded (default limits); high `max_tokens` "no rate limit downside" | Confirmed |
| Start tier Opus 5.6: 4,000 / 2,000,000 / 400,000 | Confirmed |
| Spend-cap 429: `rate_limit_error`, no `retry-after`, "fails until access resumes"; ramp limits; "enforced as 1 request per second"; headers | Word for word |
| OpenAI: RPM/TPM/RPD, organisation and project, "An output limit that's too high...", "Each unsuccessful request...", `rate_limit_exceeded`, `slow_down`, `retry-after-ms` | Confirmed |
| GPT-6.2 Sol Build tier: 5,000 RPM, 1,000,000 TPM | Confirmed |
| Google: RPM, input TPM, RPD; per project; cached "at a 1:1 ratio" | Confirmed |
| 413 is request size in bytes; tool results "must immediately follow"; "Each subagent runs in its own context window"; token count is an "estimate"; n² · d | Confirmed |
| Lost in the Middle: seven authors, TACL, four models, two tasks, 4K to 100K windows, abstract quote, 56.1% | Confirmed; Should fix 2. Limits: 2023 models; key-value task was near perfect for Claude-1.3; query placement fixed it on key-value but barely on documents. |
| NoLiMa: seven authors, ICML 2025, 13 models, "11 models drop below 50%", 99.3% to 69.7% at 32K | Confirmed |
| Context Rot: authors, 14 July 2025, 18 models, ~300 vs 113k tokens, quote, Chroma's interest, not a journal paper | Confirmed |
| LOCA-bench: three authors, 8 February 2026, preprint, quote | Confirmed. Models include Claude 4.5 Opus, GPT-5.2, Gemini 3: none of the table's. |
| Anthropic context rot quote; Google "not ... the same accuracy", "avoid passing them", "up to 99%" | Word for word |
| Documented / Inferred / Not public labels | Sound, apart from the cells fixed above |
| Front-matter sources: titles and dates | Match |
| Cost box: under half a cent | Arithmetic holds (our estimate, stated as such). Call counts were not re-run. |

## Case-study cards

**Cursor** (6 January 2026, Jediah Katz). All quotes and 46.9% are word for word. "Statistically significant, with high variance" is in the post. **Measured result:** yes, but only for the related change (loading MCP tool descriptions on demand, A/B test, total agent tokens). None for writing outputs to files or for searchable history; the card says so. Rename: Should fix 9.

**Grab** (15 July 2024, first published October 2023). 4000 tokens, "around 3000 words", 240K tokens per minute, mini-batches, rate limiter, more than 20,000 entities in a month, 300-400 a day, about 360 man-days a year: all match. **Measured result:** yes for volume scanned; the man-days saving is a back-of-envelope estimate (the card says "estimate"). "250 times smaller" is our arithmetic (1,000,000 / 4,000). Wording: Should fix 10.

## Against the live lessons

`run-a-tiny-model.md`, `messages.md` and `tokens-and-cost.md` agree with this lesson on window sizes, stop reasons (`end_turn`, `max_tokens`, `tool_use`; `end` is the course's own `chat()` name), thinking billed as output, and the context rot quote. No number disagrees. Outside this lesson: `run-a-tiny-model.md` line 871 lists Anthropic's extra stop reasons without `server_timeout` (beta).

## Glossary, catch-ups, resources

- `compaction`, `context-window`, `max-output-tokens`, `context-rot`: consistent with sources. `token-bucket`: Should fix 7.
- Catch-ups `context-window` and `rate-limits`: correct (600 per minute = 10 a second, 100 tokens after 10 s). `max-output-tokens`: Should fix 8.
- Resources listing this lesson: URLs open, titles and dates match, descriptions fair.

## What's new candidates

| # | Candidate | Date and source | Verdict |
|---|---|---|---|
| 1 | Gemini 4: one window for input, thinking and output; long decode up to 1M | Carbon GA **2026-11-10** (https://aistudio.google.com/docs/changelog); the changelog first words "unified 1M-token context window, and long decode" on **2026-11-18** (Neon). Behaviour: https://aistudio.google.com/docs/long-context | Add, dated 2026-11-18, naming Gemini 4. Say long decode needs background mode or continuation. |
| 2 | OpenAI marks `truncation` deprecated | No date: not found in the changelog. https://developers.openai.com/api/reference/resources/responses/methods/create | Add only dated 2026-12-25 and say "date read; the page is undated". Do not claim compaction is its stated replacement: the reference only marks it deprecated. |
| 3 | Anthropic compaction on demand, beta `compact-2026-09-04` | **2026-09-14**, https://platform.claude.com/docs/en/release-notes/api | Add, dated 2026-09-14 (not 09-04, which is only the header name). |
