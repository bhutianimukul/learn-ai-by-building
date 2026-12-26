# Claims sheet: 12-production/budgets-and-graceful-failure

Written 2026-12-26. All pages opened that day.

## Where the numbers come from

The day is `run_day(seed=5)` and the rush is `rush(seed=3)` in `code/_lib/budgets.py`, a simulation. No model runs: a stand-in returns the length of a reply, between a fifth of its cap and all of it. The 400 people, the script and the sizes of the requests are invented, and the page says so. `code/12-production/budgets-and-graceful-failure.py` prints and asserts every number in the lesson. The widget's port gave identical results for 240 days (760,464 questions: 5 seeds, all 48 settings).

The two price points are real. $2/$10 is the list price of Claude Sonnet 5.6, $0.10/$0.50 that of Claude Haiku 5.5 (prompts up to 100,000 tokens) and of GPT-6 Luna. The page names the price points and not the models, because nothing is claimed about these models' answers.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Anthropic, tier caps | Start $500, Build $1,000, Scale $200,000 a month. "Once you reach your tier’s spend cap, API usage pauses until 00:00 UTC on the first day of the next month, unless you request a higher limit sooner." | platform.claude.com/docs/en/api/rate-limits |
| Anthropic, cap response | HTTP 429, "`error.details.error_code` is `enforced_spend_limit_reached`. Use it to tell this response apart from a rate limit." No `retry-after` | same |
| Anthropic, retries | "Retrying, including the SDK’s automatic retries, fails until access resumes." | same |
| Anthropic, own limit | "requests return HTTP 400 with error type `invalid_request_error`. The message starts with `You have reached your specified API usage limits`, or `You have reached your specified workspace API usage limits`" | same |
| OpenAI, alert | "Spend alerts do not enforce a cap." | developers.openai.com/api/docs/guides/spend-limits |
| OpenAI, hard limit | 429 with `organization_spend_limit_exceeded`, `project_spend_limit_exceeded`, `api_key_spend_limit_exceeded`; also `organization_usage_limit_exceeded`, `credit_balance_exhausted` | same |
| OpenAI, exactness | "Enforcement is not instantaneous." "recorded spend can slightly exceed the configured amount" | same |
| OpenAI, own cap | "assigns your organization an approved monthly usage limit based on its usage tier" | same |
| Google, project caps | Experimental; "You are subject to overages for around a 10 minute latency period." Tier caps at the billing account | aistudio.google.com/docs/billing |
| LiteLLM, reservation | "Holds a priceable request's estimated cost, which reduces concurrent overspend without making the cap a hard ceiling" | docs.litellm.ai/docs/proxy/budgets |
| LiteLLM, refusal | HTTP 422 `budget_exceeded` by default. Scopes: key, user, team, customer, agent session and others | same |
| Copilot | Out of credits: upgrade, set a budget for additional usage, or wait for the reset at 00:00:00 UTC on the first of the month. Completions "are not billed in AI credits and remain unlimited for all paid plans" | docs.github.com, Usage-based billing for individuals |
| Task budgets | "a soft hint, not a hard cap" (beta) | platform.claude.com/docs/en/build-with-claude/task-budgets |
| Timed-out calls are billed | Already sourced in cost-per-successful-task (resource `anthropic-api-billing-help`) | |

## Could not confirm

- The exact response of the Gemini API when a project's spend cap is reached. Said on the page.
- Whether Anthropic's limits can act late: the page does not say.
- The rate limit message in the "wait, or stop?" cell and "max_tokens: Field required" are typical texts, not quotes. No check depends on them.
- 80 in 100, 120 seconds and the user limits are our choices. No source gives a recommended value.

## Browser list

- `<budget-day>` at 390 px: controls in one column, four totals in two columns, 14 bars with every second hour labelled.
- Bars: green, yellow and red differ in both themes; the totals and the aria-label carry the same facts without colour.
- The flow with no limits at all (no meters), with one meter and with two; the red marker of a full meter stays inside the bar.
- The sentence under the totals is announced after each button.
- The wild card `cursor-pricing-change` appears in Go deeper.
