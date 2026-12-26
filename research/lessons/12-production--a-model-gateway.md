# Claims sheet: 12-production/a-model-gateway

Written 2026-12-26. All pages opened that day.

## Where the numbers come from

`code/_lib/gateway_desk.py`: a real small gateway with two stand-in vendors that check the documented login and field names, and a seeded simulation of one shared limit (60 a minute, invented traffic). `code/12-production/a-model-gateway.py` asserts every number. No vendor was called.

## Claims

| Claim | Quote or value | Source |
|---|---|---|
| Login at Anthropic | `Authorization: Bearer <token>`, "an access token or a Developer API key"; `x-api-key` is a "Legacy fallback"; `anthropic-version` required, example `2026-10-21` | platform.claude.com, API overview |
| OpenAI fields | `instructions`, `max_output_tokens`, `input_tokens_details.cached_tokens` | developers.openai.com, Create a response |
| Anthropic usage | "total_input_tokens = cache_read_input_tokens + cache_creation_input_tokens + input_tokens"; `input_tokens` is only what comes "after the last cache breakpoint" | platform.claude.com, Prompt caching |
| OpenAI usage | ordinary input is `12000 - 4000 - 7000` (total, cached, written); 30-minute writes at 1.25x | developers.openai.com, Prompt caching |
| Prices | Haiku 5.5 and gpt-6-luna $0.10/$0.50, cached $0.01; Sonnet 5.6 and gpt-6.2-sol $2/$10, cached $0.10; Sonnet 5.6 cache write $2.50 | both pricing pages |
| Stream usage | "The token counts shown in the `usage` field of the `message_delta` event are *cumulative*." | platform.claude.com, Streaming |
| Gateways for Claude Code | "Anthropic doesn't endorse, maintain, or audit third-party gateway products" | code.claude.com, Other LLM gateways |
| Buffering, headers | "If your gateway buffers a response until it is complete, Claude Code stalls."; "Forward the header verbatim; don't allowlist individual values" | code.claude.com, Gateway compatibility guide |
| LiteLLM keys | needs a Postgres database; keys with `models`, `duration`; `/key/block` | docs.litellm.ai, Virtual keys |
| LiteLLM logs | `x-litellm-call-id`; `turn_off_message_logging` keeps messages out and spend in | docs.litellm.ai, Logging |
| LiteLLM reserve | "while recorded usage is below a configurable saturation threshold, any key may use idle capacity; once usage crosses the threshold, each priority level is held to its reserved share" (reserving by priority needs an Enterprise licence) | docs.litellm.ai, Dynamic rate limits |
| Overhead | 1,170 requests a second, 8 ms p95, four instances, mock endpoint; per pod 47 ms at 100 and 651 ms at 200 RPS, p99 | docs.litellm.ai, Benchmarks |
| Stolen credentials | v1.82.7 and v1.82.8; 24 March 2026, 10:39 to 16:00 UTC; official Docker image "not impacted", it "pins dependencies" | docs.litellm.ai, Security update March 2026 |
| Cloudflare | logging, caching, rate limiting, "model aliases, or build conditional flows", fallbacks | developers.cloudflare.com |
| Grab | "we have encountered issues where batch usage interfered with the uptime of online services" | engineering.grab.com, 2025-02-19 |

## Could not confirm

- The final result of LiteLLM's investigation. The page says "Current evidence suggests". The lesson gives versions, window and what the code took, and no cause.
- Overhead of Cloudflare's gateway. No number is given.
- Claude Code's guide says the version header is "currently `2023-06-01`", the API overview shows `2026-10-21`. The lesson uses the overview's value inside the stand-in only.

## Browser list

- `<gateway-lab>`: the five door rows at 390 px, the long JSON body wraps, the door that stopped is announced by the status line.
- Flow "through-the-gateway": narrow layout with two vendor boxes under the doors; the question at door 2; a stopped request shows no vendor call.
- Cells: `hashlib.sha256` and `hmac` load in Pyodide.
- The Grab card opens with its question first (`ask`), and also still works in 8-building/first-api-call.
