# Claims sheet: 12-production/rate-limits-and-timeouts

Written 2026-12-26. All pages opened that day and read as raw text.

## Where the numbers come from

Every result on the page comes from `code/_lib/rate_pool.py`, a seeded simulation with a virtual clock whose assumptions are at its top and in a table in the lesson. No request was sent. `code/12-production/rate-limits-and-timeouts.py` prints and asserts all of them. The widget's port gave identical results, event by event, to `run_pool` for 432 settings.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Per-request retry budget | "we implement a per-request retry budget of up to three attempts" | sre.google/sre-book/handling-overload/ |
| Per-client retry budget | "A request will only be retried as long as this ratio is below 10%." | same |
| Growth in the worst case | "to somewhere just below 3X", and "reduces the growth to just 1.1x in the general case" | same |
| Client-side throttling | requests and accepts over "the last two minutes"; formula max(0, (requests − K × accepts) / (requests + 1)), read from the page's image; "We generally prefer the 2x multiplier." | same |
| Criticality, four levels | "Traffic for which partial unavailability is expected. This is the default for batch jobs" | same |
| Deadline propagation | "The tree of RPCs emanating from an initial request will all have the same absolute deadline." 30, 23, 19 seconds | sre.google/sre-book/addressing-cascading-failures/ |
| Work after the deadline | "servers spend resources handling requests that will exceed their deadlines on the client" | same |
| Reduce the outgoing deadline | "(e.g., a few hundred milliseconds)" | same |
| Time left, not clock time | "gRPC converts the deadline to a timeout from which the already elapsed time is already deducted" | grpc.io/docs/guides/deadlines/ |
| Anthropic: scope | "Limits are set at the organization level." / "Models in the same row share those limits" | platform.claude.com/docs/en/api/rate-limits |
| Anthropic: bucket | "The API uses the token bucket algorithm to do rate limiting." | same |
| Anthropic: estimate then adjust | "ITPM rate limits are estimated at the beginning of each request, and the estimate is adjusted during the request" | same |
| Anthropic: Haiku 5.5, Start tier | 4,000 RPM, 2,000,000 ITPM, 400,000 OTPM | same, table |
| Anthropic: ramp limit | "increase it by at most one step per minute" | same |
| Anthropic: headers | `anthropic-ratelimit-requests-remaining`, `-input-tokens-remaining`, `-output-tokens-remaining`, "rounded to the nearest thousand" | same |
| OpenAI: scope | "Model rate limits apply to organizations and projects." / "Some model families have shared rate limits." | developers.openai.com/api/docs/guides/rate-limits |
| OpenAI: pace the sum | "Pace requests across workers so their combined usage stays within your request and token limits." | same |
| OpenAI: ramp | "once your traffic reaches 1 million input tokens per minute (TPM) … increase it by no more than 50% every 15 minutes" | same |

## Could not confirm

- The size of either vendor's bucket (how large a burst passes). Not on the pages read. The lesson's "10 seconds' worth" is ours and is called that.
- Whether OpenAI uses a token bucket. The page does not name the algorithm.
- Advice without a source, and worded as ours: "a little below the limit", two levels of priority, half full, leasing a second of allowance, a deadline on the first text.

## Browser list

- `<limit-lab>` at 390 px: four numbers become two by two, the limiter buttons wrap, bars stay readable for the longest run (232 seconds, big jobs "all").
- The slider and buttons work by keyboard, and the sentence below the chart is announced once per change.
- The flow at both widths: the "needed" mark and its label stay inside the drawing. With "one each, a share", 10 workers and all jobs big it shows a plain error message.
- `$$…$$` formulas render (one in The idea, one in Go deeper).
