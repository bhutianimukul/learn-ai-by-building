# Claims sheet: 12-production/batching-for-cost

Written 2026-12-26. All pages opened that day as the vendors' own Markdown text.

## Where the numbers come from

Waiting times, volumes and failure rates: `code/_lib/batch_desk.py`, a seeded simulation with invented settings. `code/12-production/batching-for-cost.py` asserts the numbers. No batch was sent to any vendor. The page says so.

## Claims

| Claim | Quote or value | Source |
|---|---|---|
| Price, Anthropic | "All usage is charged at 50 percent of the standard API prices." | platform.claude.com, Batch processing |
| Usual time and limit | "most batches completing within 1 hour. You can access batch results when all messages have completed or after 24 hours, whichever comes first. Batches expire if processing does not complete within 24 hours." | same |
| Size | "either 100,000 Message requests or 256 MB in size" | same |
| Kept | "Batch results are available for 29 days after creation" | same |
| Outcomes and billing | table of succeeded, errored, canceled, expired; the last three "You aren't billed" | same |
| Order | "Batch results can be returned in any order" ... "always use the `custom_id` field" | same |
| Late validation | validation errors come "when processing of the entire batch has ended" | same |
| Cancel | "might contain partial results for requests that were processed before cancellation" | same |
| Cache | "best-effort basis", "ranging from 30 percent to 98 percent", 1-hour cache suggested | same |
| Not supported | `stream`, `speed`, `fallbacks`, and others; zero data retention not eligible | same |
| Spend limit | "batches might go slightly over the spend limit" | same |
| Limits apart | "Usage of the Batches API does not affect rate limits in the Messages API." | same, FAQ |
| Server tools run in a batch; own tools need a new request | "The batch worker runs the same server-side agentic loop"; the second half follows from one request being one message | same |
| Prices | Sonnet 5.6 $2/$10, batch $1/$5; Haiku 5.5 $0.10/$0.50, batch $0.05/$0.25 up to 100,000 tokens; Opus 5.6 $4/$20. Cache read 0.05x (Sonnet 5.6), write 1.25x, 1-hour write 2x | platform.claude.com, Pricing |
| OpenAI | "50% cost discount", "24-hour completion window", "up to 50,000 requests", "up to 200 MB", one model per file, output files expire after 30 days, queued input tokens limit, completed work of an expired batch available and charged | developers.openai.com, Batch API |
| OpenAI windows | `2h` 30%, `8h` 40% below Standard, "the API targets completion within the selected window", public beta | developers.openai.com, Background mode |
| OpenAI Flex | "as we wind down the beta" | developers.openai.com, Flex processing |
| OpenAI batch prices | gpt-6.2-sol $1/$5, gpt-6-luna $0.05/$0.25, short context | developers.openai.com, Pricing |
| Google | "50% of the standard cost", "in majority of cases, it is much quicker", expired after "more than 48 hours. The job will not have any results to retrieve", "The creation of a batch job is not idempotent", 2 GB file, 20 MB inline | aistudio.google.com, Batch API |

## Could not confirm

- Real turnaround times or the share of batches that expire. No vendor publishes them on these pages. The kinds of night are ours.
- Whether Anthropic's create call accepts an idempotency key. The page does not mention one, and the lesson claims nothing.
- How long a cancel takes at Anthropic. The page says it "might not take immediate effect". The simulation cancels at once, and its comment says so.

## Browser list

- `<batch-night>`: chart labels "needed" and "readable" when the two lines are close (busy, cancel, 08:00), at 390 px and in both themes.
- The flow at both widths; on a phone the arrow from "live requests" to "summaries".
- Eight cells in the browser: step 4 and Experiment 1 take the longest.
- "$" amounts in tables and in the predict text do not turn into maths.
