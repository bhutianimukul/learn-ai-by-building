# Claims sheet: 12-production/migrating-to-a-new-model

Written 2026-12-26. All pages opened that day as the vendors' own Markdown text.

## Where the numbers come from

Every score comes from `code/_lib/move_desk.py`: two stand-in functions with habits that we invented, and a seed chosen so that both get 90 of 120 with the old prompt. `code/12-production/migrating-to-a-new-model.py` asserts the numbers. No model was run. The page says so at the top.

## Claims

| Claim | Quote or value | Source |
|---|---|---|
| A bare id change can fail | "If you change only the model ID, requests that work on your current model can return a 400 error on Claude Opus 5.6." | platform.claude.com, Opus 5.6 migration guide |
| Sampling | "Sending `temperature`, `top_p`, or `top_k` can return a 400 error, even at the default value." | same |
| Thinking | `disabled` and `enabled` with `budget_tokens` return a 400; use an effort level | same |
| Prefill | "A request that ends with a prefilled assistant turn returns a 400 error." | same |
| Forced tools | `any` and `tool` "return a 400 error" | same |
| Effort | "The default drops from `high` to `medium`" | same |
| Tokens (from Opus 4.5) | "The same text can take up to about 35 percent more tokens." | same, Changes from earlier releases |
| Thinking and the limit | "Thinking counts toward it" (`max_tokens`) | same |
| Blocks | "Code such as `content[0].text` breaks" | same |
| Rollback | "Its reasoning doesn't carry over to any other model, even in a rollback or a refusal fallback." | same |
| Retention | "30-day data retention is required, except for eligible organizations" | same |
| Haiku 5.5 allows thinking off | "unless you turn thinking off with `thinking: {"type": "disabled"}`" | platform.claude.com, Haiku 5.5 migration guide |
| Dates | `claude-opus-4-5-20251101`: deprecated 23 November 2026, ends 22 January 2027, replacement Opus 5.6 or 5.5 | platform.claude.com, Model deprecations |
| Prices | Opus 4.5 $5/$25, Opus 5.6 $4/$20 | platform.claude.com, Pricing |
| After the date | "Once the model is retired, requests to it fail." | platform.claude.com, Model deprecations |
| OpenAI dates | `gpt-4o`, `gpt-4.1` and minis: 14 January 2027, replacement `gpt-6-luna` | developers.openai.com, Deprecations |
| Judge | "Use the same grader and rubric to score saved and new outputs." | same, Migration guidance |
| No baseline | "compare the replacement model against your application's targets" | same |
| Dedicated capacity | "dedicated capacity for continued access" "In some cases" | same |
| GPT-6 settings | effort, unsupported parameters, tool calling in Responses | developers.openai.com, GPT-6 Astra guide, Migration quickstart |

## Could not confirm

- That real newer models follow capital-letter instructions more literally. It is a habit of our stand-in, and the page calls it that.
- 5 canary days, 3 days for the way back, and 5 points allowed are our own choices.
- 200 thinking tokens per request is an assumption, and the page says so.
- Google's migration notes were not read for this lesson, so the table has two vendors.

## Browser list

- `<move-bench>`: the table at 390 px (five rows, long kind names), the prompt lines that wrap, both themes.
- The flow at both widths, with no edits, with all edits, and with 7 days left. The box "repair the / prompt" on the wide layout.
- The six buttons and choices by keyboard. The days slider.
- Table cells with an empty entry in the right-now box.
- "$" amounts do not turn into maths.
