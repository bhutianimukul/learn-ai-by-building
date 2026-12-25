# Claims sheet: 12-production/measuring-latency

Written 2026-12-26. All pages opened that day. "Raw" means the quote was read in the page's own text. "Extract" means it came back through a fetch tool as a quotation.

## Where the numbers come from

Every latency on the page comes from `code/_lib/latency_sim.py`, a seeded simulation whose assumptions are in a table at the top of the lesson. No model or vendor was timed. The one real timing (`d5-real`) times a Python function on the reader's device, and the page prints no result for it. All printed numbers were produced by `code/12-production/measuring-latency.py`.

## Claims

| Claim | Quote | Source |
|---|---|---|
| The average hides the tail | "If you run a web service with an average latency of 100 ms at 1,000 requests per second, 1% of requests might easily take 5 seconds." | sre.google/sre-book/monitoring-distributed-systems/ (raw) |
| Fan-out | "the 99th percentile of one backend can easily become the median response of your frontend" | same (raw) |
| Fast errors mislead | "factoring 500s into your overall latency might result in misleading calculations" | same (raw) |
| Bucket growth | "in this case by factors of roughly 3" | same (raw) |
| Client side matters | "client-side latency is often the more user-relevant metric" | sre.google/sre-book/service-level-objectives/ (raw) |
| Names are not standard | "Metric terminology is not standardized across benchmarking tools. When comparing results, use the measurement points and formulas rather than the metric names alone." | docs.vllm.ai/en/latest/benchmarking/cli/ (raw) |
| TTFT, ITL, TPOT at vLLM | "the time from sending a request to receiving its first streamed output" / "the time between consecutive streamed outputs" / the formula (end-to-end − TTFT) ÷ (tokens − 1) | same (raw) |
| Report has mean, median, P99 | "Median TTFT (ms)", "P99 TTFT (ms)" and the same for TPOT and ITL | same (raw for TTFT and TPOT, extract for ITL) |
| Server metric names | `vllm:time_to_first_token_seconds`, `vllm:e2e_request_latency_seconds` ("End-to-end request latency") | docs.vllm.ai/en/latest/design/metrics/ (raw) |
| Averaged percentiles | "averaging the quantiles yields statistically nonsensical values" | prometheus.io/docs/practices/histograms/ (raw) |
| Bucket error | "Error is limited by the width of the bucket the quantile is located in." | same (raw) |
| Anthropic's TTFT | "This metric measures the time it takes for the model to generate the first token of the response, from when the prompt was sent." | platform.claude.com, Reducing latency (raw) |
| The Tail at Scale exists and is about this | Title, authors, CACM 56 (2013), pp. 74-80, abstract | research.google/pubs/the-tail-at-scale/ (extract) |

## Could not confirm

- The full text of The Tail at Scale: the ACM page answered 403. The lesson cites the abstract page and quotes nothing from the paper.
- Who coined "coordinated omission". The lesson gives the term and no origin.
- No first-party company story with p95 figures was found in one search, so there is no wild card.
- "Under ten beyond the percentile, do not report it" is our rule of thumb and is labelled so.

## Browser list

- `<latency-lab>` at 390 px: the four rows stack, and the sliders work by keyboard. The dots line up with the bars above 560 px.
- The flow at both widths: bars travel when they are sorted. With "the first text" the p95 label must not leave the drawing.
- `d3-noise` runs 40 × 1,120 simulated requests: check the time in Pyodide.
- `d5-real`: the first request stands out in the browser's rounded clock.
- The `1 − 0.95¹⁰` superscripts in the handwriting font on the summary note.
