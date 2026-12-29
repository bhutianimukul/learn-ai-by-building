# Claims sheet: 7-inference/speculative-decoding

Written 2026-12-26. Pages were downloaded and read as text on that day. The two papers were read in ar5iv's HTML version.

## Where the numbers come from

`code/7-inference/speculative-decoding.py` asserts the numbers of the lesson. Both models are count tables of made-up names (`code/_lib/draft_verify.py` on top of `names_lab.py`, unchanged). Passes are counted. Time is calculated from a stated price per guess. The 4.32 ms and the limit of 295 tokens come from `code/_lib/two_phases.py`, the calculator of "Prefill and decode". Every cell was run in terminal Python: starters fail, solutions pass, at least three likely wrong answers per exercise fail. The JavaScript port gave the same text and number of passes as the Python in 360 settings. The page has no NumPy cell. Slowest cell: `b2-cell`, 0.2 seconds in a terminal.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Exact for any draft model | "guarantee an identical output distribution for any choice of approximation model" | arXiv 2211.17192, section 3.6 |
| The rule | "keeping it if q(x) ≤ p(x), and in case q(x) > p(x) we reject the sample with probability 1 − p(x)/q(x)", then "norm(max(0, p(x) − q(x)))" | same, section 2.3 |
| Tokens per pass, speed, rule α > c | (1 − α^(γ+1)) / (1 − α); Theorem 3.8; "the improvement factor will be at least (1+α)/(1+c)" | same, section 3 |
| Price in their tests | "c was always less than 0.05" | same, section 3.3 |
| Table 1 | α 0.8, γ 5: operations 1.63X, speed 3.69X; 0.6/2: 1.96X; 0.7/3: 2.53X | same |
| Results | "2.6X (temp=1) and 3.4X (temp=0) on the translation task", "2.3X (temp=1) and 3.1X (temp=0) for the summarization task"; T5-XXL 11B, T5-small 77M; T5-large 800M at temperature 1: 1.4X; "batch size of 1 on a single TPU-v4" | same, section 4.1 |
| Chinchilla | 70B; 1.92×, 2.01×, 2.46×; "at batch size 1 and K=4" | arXiv 2302.01318, table 1 |
| Dates | submitted 30 Nov 2022 and 2 Feb 2023 | arXiv abstract pages |
| When it helps | "under medium-to-low QPS (queries per second), memory-bound workloads" | vLLM docs, features/speculative_decoding |
| Test of the sampler | "Ensures that samples from vLLM's rejection sampler align with the target distribution" | same |
| Lossy method | "FLy deliberately relaxes verification and is not distribution preserving" | same |
| Small differences remain | floating-point precision; "changes in batch size may cause variations in logprobs and output probabilities" | same |
| Command | `vllm serve Qwen/Qwen3-4B-Thinking-2507 [...] --speculative-config '{"model": "Qwen/Qwen3-0.6B", "num_speculative_tokens": 5, "method": "draft_model"}'` | vLLM docs, draft_model |
| Metrics example | 43 steps, 129 drafted, 10 accepted, histogram [39, 1, 0, 3]; "1 + num_accepted_draft_tokens / num_spec_steps"; marked experimental | vLLM docs, acceptance_metrics |
| Same tokenizer, prompt lookup | "works best when the assistant model is significantly smaller than the main model and uses the same tokenizer"; "Prompt lookup decoding doesn't need an assistant model" | Hugging Face docs, assisted_decoding |

## Could not confirm

- No real pair of models was run. The page says so and gives no speed for a current model.
- That refused guesses slow others at high load is reasoned from the arithmetic and vLLM's wording, not measured.
- That one history for all rows is a bug with penalties is reasoned from the mechanism.
- Harder exercises 1 to 3 were not run.
- `lookup` is our version of the idea, not the code of Transformers or vLLM.

## Browser list

- `<draft-bench>`: three draft models, sliders, the row of pass buttons at 390 px, both themes, keyboard. Rendered so far only against a stub DOM.
- The flow `guess-check-fix`: with 1 and with 6 guesses, a round where all are kept, a round where none is.
- `s3-round` (3,000 short rounds in its check), `b1-cell` (16,000 rounds) and `b2-cell` under 3 seconds in the page.
- Link to continuous batching.
