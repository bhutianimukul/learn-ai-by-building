# Claims sheet: 12-production/routing-cheap-and-strong

Written 2026-12-26. All pages opened that day and read in the page's own text or the paper's PDF.

## Where the numbers come from

Every request, guess, verdict and rate comes from `code/_lib/router_desk.py`, a seeded simulation. No model was run. The pass rates (95 to 25 in 100 for "cheap", 97 to 85 in 100 for "strong"), the checker's 80 and 10 in 100 and the router's 60% signal are invented settings and are called that on the page. Prices are inputs. The $1 and $20 in Predict are round numbers for that question.

## Claims

| Claim | Quote or value | Source |
|---|---|---|
| Claude Haiku 5.5 | $0.10 in, $0.50 out, "for prompts up to 100,000 tokens" | platform.claude.com/docs/en/about-claude/pricing |
| Claude Sonnet 5.6, Opus 5.6 | $2 and $10; $4 and $20 | same |
| Newer tokenizer | "produces approximately 30% more tokens for the same text" | same |
| GPT-6 Luna, 6.1 Terra, 6.2 Sol, 6.3 Astra, short context | $0.10/$0.50, $1/$5, $2/$10, $8/$40 | developers.openai.com/api/docs/pricing |
| Low effort, failures again at high | "About 97%", "About $0.17 USD"; everything at `high`: 95.3%, $0.29 | platform.claude.com, optimizing for cost and intelligence |
| Its scope | "computed this policy task by task from the Claude Opus 5.5 effort runs on the SWE-bench Pro subset" | same |
| Condition 1 | "a checker that passes bad work lets those failures through" | same |
| Condition 2 | "the saving is paid for in latency on the failures" | same |
| Not for the lift | "Use this policy for the saving, not the lift." | same |
| Performance gap recovered | (router − weak) ÷ (strong − weak), equation 6 | RouteLLM, arXiv 2406.18665 |
| Random router as baseline | "We use a random router that routes queries randomly under a cost constraint as the baseline." | same |
| Out of distribution | "On MMLU (Table 2), all routers perform poorly at the level of the random router when trained only on Arena dataset" | same |
| After augmentation | "approximately 20% less GPT-4 calls than random for CPT(50%)", with "approximately 1500 samples" | same |
| Savings | "by over 2 times in certain cases" | same, abstract |
| FrugalGPT | "can match the performance of the best individual LLM (e.g. GPT-4) with up to 98% cost reduction" | arXiv 2305.05176, abstract |

## Could not confirm

- How often a strong model is right on requests that a cheap one got wrong. The simulation makes the two independent once difficulty is fixed, which is why quality kept can pass 100%. The page says so.
- Any quality number for the models in the price table. None is given.
- "A prompt cache belongs to one model" is taken from the course's caching lesson and was not opened again today.
- No company story: none was found on a company's own page that was worth a card, and the search was short.

## Browser list

- `<router-bench>`: the chart at 390 px and in both themes, the "a coin" label against the curve at every threshold, sliders that appear and disappear with the mode.
- The point stays on the chart when the policy costs more than always strong (right answers rejected 100, prices $1/$5 and $2/$10).
- The flow in both modes and both widths; with nothing escalated; with a cost above always strong.
- Two formulas in Go deeper render, and dollar amounts in the text stay text.
