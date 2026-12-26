# Claims sheet: 12-production/build-or-buy

Written 2026-12-26. All pages opened that day. `code/12-production/build-or-buy.py` asserts every computed number. The widget's port was compared with the Python on 400 random settings: no difference. Nothing was run on a GPU.

## Prices (US dollars)

| Claim | Value | Source |
|---|---|---|
| gpt-oss-120b, DeepInfra | in $0.037, cached $0.019, out $0.17 | deepinfra.com/openai/gpt-oss-120b |
| gpt-oss-120b, Fireworks, standard | in $0.15, cached $0.015, out $0.60 | fireworks.ai/pricing |
| H100 80 GB on demand, Fireworks | $8.00 an hour | same |
| GPT-6 Luna, short context | $0.10, cached $0.01, $0.50 | developers.openai.com/api/docs/pricing |
| GPT-6.2 Sol, short context | $2.00, cached $0.10, $10.00 | same |
| Claude Haiku 5.5, prompts up to 100,000 tokens | $0.10, cache hit $0.01, $0.50. Batch half price | platform.claude.com/docs/en/about-claude/pricing |
| Claude Sonnet 5.6 | $2, cache hit $0.10, $10. Batch half price | same |
| Runpod | H100 PCIe $2.89, H100 SXM $4.39, serverless H100 $5.89, billed per second | runpod.io/pricing |
| Lambda | 1x H100 SXM $4.89, "Plus applicable sales tax" | lambda.com/pricing |
| Together | cluster H100 $2.00 preemptible, $3.99 on demand. Dedicated inference $5.49, "Support for custom models" | together.ai/pricing |
| GPT batch at half price | 50% discount | Taken from this course's batching lesson, checked there on 2026-12-26 |

## Other claims

| Claim | Quote or value | Source |
|---|---|---|
| Speed ladder | 50/75/100/150/200 tokens/s per user: 8,973/7,136/5,863/3,931/2,558 tokens/s per GPU, "single-turn chat workload (8k input / 1k output)", vLLM, FP4. Peak 10,284. Runs 2026-03-27 to 2026-05-17 | inferencex.semianalysis.com/run/gptoss-120b-on-h100 |
| Input and output are counted together | "$ per million total tokens". Retail $2.00 an hour gives $0.062, which matches 8,973 total tokens a second | same |
| Fits one GPU, licence | "fit into a single 80GB GPU", "apache-2.0" | huggingface.co/openai/gpt-oss-120b |
| Preemption | "there are times when KV cache space is insufficient to handle all batched requests", "preemption and recomputation can adversely affect end-to-end latency" | docs.vllm.ai/en/latest/configuration/optimization |
| vLLM's server | Heading "OpenAI-Compatible Server" | docs.vllm.ai/en/latest/serving/online_serving |
| PhonePe | Existing card `phonepe-open-and-frontier`. Not opened again. This lesson was added to its list | - |

| DeepInfra batch | "20% below real-time pricing", any model served in real time. $140 becomes $112 | docs.deepinfra.com/batch/introduction |

## Could not confirm

- The InferenceX page says "H100". It links to the "H100 SXM" specification, so the SXM price is used. The page does not say in words how many GPUs each setting used. Its figures are per GPU.
- The same page shows "Fastest measured TTFT: 0.0 ms", which is clearly an empty field. We use no value for the time to first token and do not say that one was measured.
- How much a server of one's own gains from repeated beginnings: no number found for this model, none given.
- That GPU tools report "busy" for any work, and that hosts profit from many time zones, are common engineering knowledge without a source here. The host's margin is unknown, and the lesson says so.
- Whether Fireworks serves gpt-oss-120b on a half-price tier in the future. On 2026-12-26 its batch guide said "New Batch jobs are no longer accepted" (docs.fireworks.ai/guides/batch-inference), and fireworks.ai/pricing listed no Flex or Spot rate for this model.

## Browser list

- `<rent-desk>` at 390 px: six groups of controls, the four rows, and the chart with the step line. The "own guess" slider must release the measured buttons.
- The flow with peak 1 (flat bars), with a spare and without, and with many GPUs (500,000 a day).
- `<design-canvas id="decide" noun="decision" sketch="no">` and its scoring guide.
- Two tables inside `<right-now>`.
