# Claims sheet: 12-production/fallbacks-and-outages

Written 2026-12-26. All pages opened that day and read as raw text.

## Where the numbers come from

Every result comes from `code/_lib/outage_sim.py`, a seeded simulation with a virtual clock. "main" and "backup" are invented. The ten replies in `REPLIES` were written by us and are called that on the page. `code/12-production/fallbacks-and-outages.py` prints and asserts all numbers. The widget's port gave identical runs to `run_outage`, call by call, for 301 settings.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Three states | "Half-Open: A limited number of requests from the application are allowed to pass through and invoke the operation." | learn.microsoft.com, Circuit Breaker pattern |
| Half-open protects recovery | "helps prevent a recovering service from suddenly being flooded with requests" | same |
| Growing pause | "You can place the circuit breaker in the Open state for a few seconds initially. If the failure isn't resolved, increase the time-out to a few minutes" | same |
| Opening on 429 | "When the circuit breaker receives the first 429 response, it trips to an Open state." (an Azure Cosmos DB example) | same |
| OpenAI, 10 June 2025 | "API users experienced error rates peaking at ~25%. The highest impact occurred between June 10 2:00 AM PDT and June 10 8:00 AM PDT." Cause: "a routine update to the host Operating System" | status.openai.com write-up. The year is from the incident page |
| Anthropic, quality without errors | "three infrastructure bugs intermittently degraded Claude's response quality" / "At the worst impacted hour on August 31, 16% of Sonnet 4 requests were affected." / "The evaluations we ran simply didn't capture the degradation users were reporting" | anthropic.com, A postmortem of three recent issues, published 17 Sep 2025 |
| Server-side fallback is for refusals | "A rate limit, an overload, or a server error on the first model comes back as usual, with no fallback." Status: beta | platform.claude.com, Server-side fallback |
| A second model | "The answer then comes from that model, which might be less capable." / "A fallback model usually can't read the first model's thinking." / "Log each refusal and each response that a fallback model served" | platform.claude.com, Refusals and fallback |
| Ramp limit | "After a sharp increase in usage, requests can return a 429 error even while you're under your ITPM and OTPM rate limits." | platform.claude.com, Rate limits |
| AWS against fallback | "latent bugs that show up only when an unlikely set of coincidences occur, potentially months or years after their introduction" / "The fallback turned a partial website outage … into a full-site outage" / "If fallback is essential in a system, we exercise it as often as possible in production" | builder.aws.com, Avoiding fallback in distributed systems, 5 Dec 2019 |
| Salesforce | "If 40% or more of OpenAI traffic fails within a 60-second window, Agentforce bypasses retries entirely and routes all traffic to the equivalent model on Azure OpenAI. The circuit resets after 20 minutes if OpenAI recovers." | salesforce.com/blog/failover-design/, 2 Oct 2025 |

## Could not confirm

- The error rate of the OpenAI incident over time, apart from the peak and "~5%" at 1:45. The lesson compares only the peak with a threshold.
- Salesforce's "99.99% availability thanks to this failover design": a company claim, with no method given. The card says so.
- No uptime figure for any vendor: the numbers on the status page are drawn by script and were not read. The lesson's 99% is an example.
- Ours, without a source: 1 to 5 in 100 of real traffic for the backup, not counting a 429 against the breaker, and all advice on switching in the middle of a conversation.

## Browser list

- `<outage-lab>` at 390 px: 120 bars stay visible, the strip below lines up with them, the switch buttons wrap.
- Run, switch main to "hangs", run on: the sentence with the state is read out once per press. All by keyboard.
- After 600 seconds the Run buttons are disabled and the text says why.
- The flow shows its quiet line until main's breaker has moved. At both widths the four arrows meet the boxes and the "next question goes to" line is not cut off.
- The Salesforce card with `ask` opens after an answer.
