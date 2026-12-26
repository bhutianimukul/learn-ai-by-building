# Claims sheet: 12-production/load-testing

Written 2026-12-26. All pages opened that day.

## Where the numbers come from

`code/_lib/load_desk.py`, a seeded simulation with settings we chose (8 places, a line of 24, 1.5 to 2.5 s of work). `code/12-production/load-testing.py` asserts them. The table for `--local` is one run of that script on a laptop: real HTTP to an endpoint of our own on 127.0.0.1, 4 seconds a level, not asserted. No outside service was tested.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Closed and open | "in the closed model, VU iterations start only when the last iteration finishes. In the open model, on the other hand, VUs arrive independently of iteration completion." | grafana.com, k6, Open and closed models |
| A closed test waits | "when the target system is stressed and starts to respond more slowly, a closed model load test will wait" | same |
| Locust wait times | "Wait time can only constrain the throughput, not launch new Users to reach the target." `constant_throughput`, `poisson` listed | docs.locust.io, Writing a locustfile |
| Test to failure | "Load test components until they break." A component should "start serving errors or degraded results ... but not significantly reduce the rate at which it successfully handles requests" | sre.google, Addressing Cascading Failures |
| Recovery, ramp and jump | "test and understand how the component behaves as it returns to nominal load"; "consider testing both gradual and impulse load patterns" | same |
| vLLM settings | "The --request-rate parameter defaults to inf (infinite), which sends all requests immediately"; `--max-concurrency` limits outstanding requests; Poisson by default with a finite rate | docs.vllm.ai, Benchmark CLI |
| Anthropic ramp limits | "requests can return a 429 error even while you're under your ITPM and OTPM rate limits"; `ramp_limit_exceeded`; "increase it by at most one step per minute" | platform.claude.com, Rate limits |
| OpenAI growth | `slow_down`, 429; "once your traffic reaches 1 million input tokens per minute (TPM) ... increase it by no more than 50% every 15 minutes" | developers.openai.com, Rate limits |
| LiteLLM knee | 100 RPS 47 ms, 150 RPS 91 ms, 200 RPS 651 ms regular overhead p99; four-worker pod, v1.110.0, 20 November 2026, mock waits 200 ms, five minutes per run; "Plan for approximately 100 combined RPS per four-worker pod" | docs.litellm.ai, Benchmarks |

## Could not confirm

- A vendor page that forbids or allows load tests of its API in so many words. The lesson gives the rule as ours.
- That repeated runs of vLLM show a rounder knee. Stated as the reason our simulation differs, without a number.

## Browser list

- `<load-lab>`: seven bars fit at 390 px; the level buttons change with the kind of load; "Run every level" fills both charts; a screen reader gets the chart labels.
- Flow "inside-the-endpoint": the 24 squares and the clock text do not overlap in the narrow layout; the question at second 60 accepts the shown number.
- Cells `s3-open`, `d2-goodput` and `d3-busy` in Pyodide: d3 runs 60 tests, under half a second in terminal Python.
