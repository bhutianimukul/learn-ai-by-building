# Claims sheet: 9-rag/long-context-and-caching

Written 2026-12-26. All pages were opened on that day and the quotes were read in the page text.

## Our own numbers

All computed by `code/9-rag/long-context-and-caching.py`, which asserts them. No request was sent and no model ran. `Meter` in `code/_lib/whole_corpus.py` simulates the published cache rules. Tokens are characters ÷ 4, so a real tokenizer gives other counts; the ratios move little.

- Handbook and rules 1,761 tokens, search request 268, question 10. Per million questions, with an assumed answer of 60 tokens: search $1,137, everything without a cache $4,143, cached $938, best page first $5,023.
- Traffic is a Poisson model (independent questions, one steady rate). Real traffic has nights and bursts. The page says so.
- 18 and 12 right answers of 30 for one small model, and 11 and 6 wrong, come from `9-rag/rag-or-not` and its recordings.
- 23 or 24 of 24, and 15 to 1, come from `8-building/prompting-long-documents`.

## Outside claims

| Claim in the lesson | Quote | Source |
|---|---|---|
| An entry exists only at a breakpoint | "Cache writes occur only at your breakpoint." | https://platform.claude.com/docs/en/build-with-claude/prompt-caching |
| How far back a request looks (only in the simulator, `LOOK_BACK`) | "The lookback window is 20 blocks." | same |
| Reading renews the lifetime | "The cache is refreshed for no additional cost each time the cached content is used." | same |
| Below the minimum nothing is cached | 512 tokens on the current models; a shorter prompt "returns no error" | same |
| Keeping it warm | a request with `max_tokens: 0`; "send a new pre-warm request at least every 5 minutes to keep the cache warm" | same |
| Prices | Sonnet 5.6: input $2, 5-minute write $2.50, 1-hour write $4, read $0.10, output $10. Opus 5.6: $4, $5, $8, $0.20, $20. Fable 5.2: $8, $10, $16, $0.20, $40. Haiku 5.5: $0.10, $0.125, $0.20, $0.01, $0.50 | https://platform.claude.com/docs/en/about-claude/pricing |
| Haiku 5.5's second price list | over 100,000 tokens: $0.50, $0.625, $1, $0.05, $2.50; "A request's prompt length counts all of its input tokens, including cache reads and cache writes." | same |
| Other models have no such edge | "A 900k-token request is billed at the same per-token rate as a 9k-token request." | same |
| More tokens, less accuracy | "As token count grows, accuracy and recall degrade, a phenomenon known as *context rot*." | https://platform.claude.com/docs/en/build-with-claude/context-windows |
| Window size | "Most Claude models have a 1M-token context window." | same |
| The 200,000-token advice | "If your knowledge base is smaller than 200,000 tokens (about 500 pages of material), you can just include the entire knowledge base in the prompt that you give the model, with no need for RAG or similar methods." | https://www.anthropic.com/engineering/contextual-retrieval (19 September 2024) |
| OpenAI's prices | gpt-6.2-sol: input $2, cached $0.10, 30-minute write $2.50, 12-hour write $5, output $10. Above 272,000 input tokens: $4, $0.20, $5, $10, $15 | https://developers.openai.com/api/docs/pricing |
| OpenAI's caching | writes 1.25 times (30 minutes) and 2.5 times (12 hours) the input price | https://developers.openai.com/api/docs/guides/prompt-caching |

## Could not confirm, or our own judgement

- No caching request was sent, so the simulated `usage` was not compared with a real response.
- No answer quality was measured in this lesson, and no speed.
- "Below about 20 times your search results, try it without a search first" follows from the price ratio alone.
- Every price can change. Review date: 2027-01-25.

## Browser list

1. `<whole-or-search>`: click the map, and both sliders follow. The handbook button returns to 1,761 tokens.
2. Haiku 5.5 at 100,000 tokens: the border on the map has a step, and the note names the dearer price list.
3. At 30 questions an hour, 5 minutes and the handbook: "A draw".
4. 390 px: map, controls and bars stacked, axis labels readable, no sideways scroll.
5. The flow follows the map: cold questions are "written", warm ones "read". Narrow: boxes one above the other, bars not covered.
6. Hand notes: three, no overlapping words.
7. The cells finish within a second or two in Pyodide.
