# Claims sheet: 12-production/cost-per-successful-task

Written 2026-12-26. All pages opened that day. "Raw" means the quote was read in the page's own text. "Extract" means it came back through a fetch tool as a quotation.

## Where the numbers come from

Every ticket, request, outcome and verdict comes from `code/_lib/cost_ledger.py`, a seeded simulation whose assumptions are in a table at the top of the lesson. No model was run. The pass rates (62 and 88 in 100, 82 for the shortened prompt), the $0.50 a failure and the drop from half the ticket text are invented and labelled so. Prices are inputs; the starting values are the two price points below. All printed numbers are produced by `code/12-production/cost-per-successful-task.py` or by the cells.

## Claims

| Claim | Quote or value | Source |
|---|---|---|
| Price point 1, Anthropic | Claude Haiku 5.5: $0.10 input, $0.01 cache hit, $0.50 output (prompts up to 100,000 tokens) | platform.claude.com/docs/en/about-claude/pricing (raw) |
| Price point 1, OpenAI | gpt-6-luna, short context: $0.10, $0.01 cached, $0.50 | developers.openai.com/api/docs/pricing (raw) |
| Price point 2, Anthropic | Claude Sonnet 5.6: $2, $0.10, $10 | same Anthropic page (raw) |
| Price point 2, OpenAI | gpt-6.2-sol, short context: $2, $0.10, $10 | same OpenAI page (raw) |
| Cache writes, Anthropic | "Cache write tokens with a 5-minute TTL are 1.25 times the base input tokens price"; "with a 1-hour TTL are 2 times" | platform.claude.com/docs/en/build-with-claude/prompt-caching (raw) |
| Cache writes, OpenAI | "`ttl_30m_tokens` by 1.25× its input price, and `ttl_12h_tokens` by 2.5× its input price" | developers.openai.com/api/docs/guides/prompt-caching (raw) |
| Compare per completed task | "Compare models on cost per completed task, not per token, because you pay for failed attempts too." | platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence (raw) |
| Failures decide the bill | "The bill is decided by the tasks the cheaper model fails, because a failed task still bills its tokens, then the retry, then whatever the failure costs downstream." | same (raw) |
| A skewed run | "On a 20-problem WideSearch run, two problems carried 43% of the spend" | same (raw) |
| Escalation | "a checker that passes bad work lets those failures through"; "the saving is paid for in latency on the failures" | same (raw) |
| Dollars per solved task | Table with "$0.11 USD per solved task" and similar, on a SWE-bench Pro subset | same (raw) |
| Anthropic's `input_tokens` | "Number of input tokens that were not read from or used to create a cache"; total = read + creation + input | prompt-caching page (raw) |
| OpenAI's `input_tokens` | "1,000 input tokens are ordinary input: `12000 - 4000 - 7000`" | OpenAI prompt-caching page (raw) |
| `cache_write_tokens` may be missing | "when available" | same (raw) |
| Failed requests | "Failed requests aren't charged."; a request on track to succeed when the client disconnects or times out: "that request is still charged" | support.claude.com, article 8977456 (extract) |

## Could not confirm

- What OpenAI bills when a client disconnects or times out. Nothing found on the pages opened; the lesson says so.
- No first-party company story with a cost per successful task was found, so there is no wild card.
- $0.50 for a minute of a person is our assumption, not a wage figure.

## Browser list

- `<cost-routes>` at 390 px: the four-row table must not scroll sideways, and "cheaper" must be readable without colour. The person-cost slider steps through nine fixed values: check its spoken value.
- Set the small model's right answers to the lowest value: the flow skips the division question when none of the five tickets is right.
- The price inputs: empty or negative values must not produce NaN.
- The flow `ledger-join` at both widths and with reduced motion.
- `d3-noise` makes 1,000 redraws of 500 tickets: check the time in Pyodide.
