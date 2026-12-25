# Claims sheet: 12-production/prompt-and-semantic-caching

Written 2026-12-26. All pages opened that day and read in their own text (the `.md` version for the vendors' docs and Portkey, the HTML for the rest).

## Where the numbers come from

- The prompt cache is a simulation of Anthropic's rules in `code/_lib/two_caches.py`, simplified: one breakpoint, one lifetime, a minimum length. Token counts are invented. Prices are real.
- The similarities are real: all-MiniLM-L6-v2 vectors recorded once in `code/_lib/handbook_vectors.py`. The 57 texts are 23 page titles, 30 test questions and 4 questions without an answer, from the invented handbook. "Right" means the same handbook page, which is generous; the page says so.
- Every printed number comes from `code/12-production/prompt-and-semantic-caching.py`, which asserts the main ones, or from the cells.
- "The closest pair with one right page: 0.909" was computed over all 1,596 pairs. 38 of them share a page.

## Claims

| Claim | Quote or value | Source |
|---|---|---|
| Anthropic, lifetimes and write prices | 5 minutes at 1.25 × input, 1 hour at 2 ×. "refreshed for no additional cost each time the cached content is used" | platform.claude.com/docs/en/build-with-claude/prompt-caching |
| Read price | 0.1 ×; 0.05 × on Opus 5.6, 5.5 and Sonnet 5.6, 5.5; 0.025 × on Fable and Mythos 5.2, 5.1 | same |
| Shortest start | 512 on the current models; 1,024 to 4,096 on older ones | same |
| Silent below the minimum | "without caching it, even if you mark it for caching, and returns no error" | same |
| Parallel requests | "A cache entry becomes available only after the first response starts." | same |
| Where entries are written | "Cache writes occur only at your breakpoint." At most 20 positions are checked per breakpoint | same |
| Order | tools, then system, then messages. A change to tool definitions invalidates everything | same |
| Key order | "some languages (for example, Swift, Go) randomize key order during JSON conversion, breaking caches" | same |
| Rate limits | Anthropic: default input limits count only uncached input. OpenAI: "Cached input tokens still count toward tokens-per-minute limits." | platform.claude.com/docs/en/api/rate-limits; developers.openai.com/api/docs/guides/prompt-caching |
| OpenAI, GPT-5.6 and later | On by default, 1,024 tokens, write 1.25 × ("30m" minimum) or 2.5 × ("12h"), read 0.1 × or 0.05 × on GPT-6.3 and 6.2 Astra, 6.2 and 6.1 Sol, 6.1 Terra | developers.openai.com/api/docs/guides/prompt-caching |
| OpenAI, what is stored | "The prompt cache stores key-value (KV) tensors, not the tokens themselves." | same |
| OpenAI, `instructions` from GPT-6.2 | Appended after `input` and billed uncached; reusable text goes in the first developer message | same |
| Prices | Sonnet 5.6: $2, write $2.50 and $4, read $0.10, output $10. gpt-6.2-sol: $2, cached $0.10, write $2.50, output $10 | platform.claude.com/docs/en/about-claude/pricing; developers.openai.com/api/docs/pricing |
| Portkey | Default threshold 0.95. "The **system prompt is ignored**" | portkey.ai/docs/product/ai-gateway/cache-simple-and-semantic |
| Redis | `distance_threshold=0.1`; "the right semantic similarity threshold is not a fixed quantity"; tags keep users apart | redis.io, RedisVL guide "Cache LLM responses" |
| vCache | "static thresholds do not give formal correctness guarantees"; one threshold per cached prompt | arxiv.org/abs/2502.03771 |
| GPT Semantic Cache | Authors report hit rates of 61.6% to 68.8% and positive hits above 97% | arxiv.org/abs/2411.05276 |
| Wild card, existing | `projectdiscovery-resend-cost`, reused; the post was opened again today | projectdiscovery.io/blog/how-we-cut-llm-cost-with-prompt-caching |

## Could not confirm

- The simulation was not compared with a real provider: no request was sent and no usage fields were read.
- The first-token wait of 0.9 s in the parallel exercise is an assumption.
- $0.50 as the cost of a wrong answer is an assumption.
- That changing the model always misses is reasoning from what is stored. OpenAI's page says only that a different model "can use different weights and caching behavior".
- No company's own page with a measured false-hit rate in production was found, so there is no wild card about semantic caching.

## Browser list

- `<prompt-order>` at 390 px: each part shows its name, three buttons, and the state on a second line. After moving a part with the keyboard, the focus stays on the part that moved, also at the top and the bottom.
- The red and green left borders also have words beside them. Check both themes.
- `<meaning-cache>` loads `handbook.py` and `handbook_vectors.py` (273 kB). Check the loading text, and the message when the files are blocked.
- At the threshold 0.30 the list has 33 rows; the page below moves. Check that it is not annoying while dragging.
- The flow `prefix-match` with the default order, with the best order, and with 6 minutes between requests, at both widths and with reduced motion.
- The hand note with the line of similarities: the label "BX-200 / BX-210" must stand above the crossed mark.
