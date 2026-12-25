# Claims sheet: 12-production/estimating-cost-and-latency

Written 2026-12-26. All pages opened that day and read in their own text (the `.md` version for the vendors' docs, the HTML for Google).

## Where the numbers come from

Traffic, token counts, waiting times and speeds are invented and labelled as assumptions at the top of the page. No model was run. Prices and limits are from the pages below. Every printed number comes from `code/12-production/estimating-cost-and-latency.py`, which asserts the main ones, or from the cells.

## Claims

| Claim | Quote or value | Source |
|---|---|---|
| "small" price | Claude Haiku 5.5 up to 100,000 tokens: $0.10 in, $0.50 out. gpt-6-luna short context: $0.10, $0.50 | platform.claude.com/docs/en/about-claude/pricing; developers.openai.com/api/docs/pricing |
| "large" price | Claude Sonnet 5.6: $2, $10. gpt-6.2-sol short context: $2, $10 | same pages |
| Limits per minute, Sonnet 5.6 and 5.5 in one row | Start 4,000 / 2,000,000 / 400,000; Build 10,000 / 5,000,000 / 1,000,000; Scale 13,000 / 10,000,000 / 2,000,000 | platform.claude.com/docs/en/api/rate-limits |
| Monthly spend cap | Start $500, Build $1,000, Scale $200,000. "Once you reach your tier's spend cap, API usage pauses until 00:00 UTC on the first day of the next month, unless you request a higher limit sooner." | same |
| Limits within a minute | "a rate of 60 requests per minute (RPM) might be enforced as 1 request per second" | same |
| Ramp limits | "After a sharp increase in usage, requests can return a 429 error even while you're under your ITPM and OTPM rate limits." | same |
| Cached input and the limit, Anthropic | "The API's default ITPM rate limits count only uncached input tokens." | same |
| Cached input and the limit, OpenAI | "Cached input tokens still count toward tokens-per-minute limits." | developers.openai.com/api/docs/guides/prompt-caching |
| Comparative latency | Fable 5.2 Moderate, Opus 5.6 Moderate, Sonnet 5.6 Fast, Haiku 5.5 Fastest | platform.claude.com/docs/en/models/overview |
| Thinking on Sonnet 5.6 | "Adaptive (always on)" | same |
| A check before showing | "If you check or moderate output before displaying it, buffer enough text to perform that check." | developers.openai.com/api/docs/guides/latency-optimization |
| Whiteboard to numbers | "turning a whiteboard design into concrete estimates of resources" | sre.google/workbook/non-abstract-design/ |
| Reasoning over final values | "examples of sound reasoning and assumption making are more important than any final values" | same |

## Could not confirm

- Tokens per second or time to first token for any model. None was found on Anthropic's models page or in OpenAI's latency guide. The page says that its speeds are assumptions.
- The share of a day in its busiest hour. 15 in 100 is our assumption.
- No company story with an estimate and the later bill was found, so there is no wild card.
- Little's law is stated and argued in words. No source was opened for it.

## Browser list

- `<cost-envelope>` at 390 px: the four facts in two columns, the bars with a name on the left and a price on the right, no sideways scrolling. The mark for the first text must be visible at the right edge when the check is on.
- The sliders with the keyboard, and the spoken value of "Questions a day" (seven fixed steps).
- Highest traffic with the longest input: the red sentence names every broken limit and wraps.
- The flow `one-question` at both widths, with and without the check, in both themes and with reduced motion. The first-text label must not touch the labels at the ends of the axis.
- The accent mark and grey bars in the light theme.
