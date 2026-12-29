# Claims sheet: 7-inference/sampling-in-depth

Written 2026-12-26. Files were downloaded from the projects' main branches and read as text on that day.

## Where the numbers come from

`code/7-inference/sampling-in-depth.py` asserts the numbers of the lesson. The model is a table of word counts (`code/_lib/word_dials.py`). The scores in Experiment 1 are made up, and the page says so. Every cell was run in terminal Python: starters fail, solutions pass, at least three likely wrong answers per exercise fail. The JavaScript port gave the same 24 words as the Python for 400 random settings. The page has no NumPy cell. Slowest cell: `d2-gumbel`, 0.16 seconds in a terminal.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Dividing only is wrong for negative scores | "that would cause tokens with negative logits to become more likely, which is obviously wrong" | llama.cpp, src/llama-sampler.cpp |
| Transformers does both cases, prompt included | "if score < 0 then repetition penalty has to be multiplied to reduce the token probabilities"; "for decoder-only models like most LLMs, the considered tokens include the prompt by default"; "applied at most once per token"; parameter `prompt_ignore_length` | transformers, generation/logits_process.py |
| CTRL | "discounting the scores of previously generated tokens"; "greedy sampling and θ≈1.2 yields a good balance between truthful generation and lack of repetition" | arXiv 1909.05858 (ar5iv text), section 4.1 |
| Which text counts in vLLM | repetition: "whether they appear in the prompt and the generated text so far"; presence and frequency: "in the generated text so far" | vllm/sampling_params.py |
| Order in Transformers | temperature, top-h, top-k, top-p, min-p, appended after the other processors | transformers, generation/utils.py, `_get_logits_processor` |
| Order in vLLM | list `logit_bias_state, penalties_state, bad_words_state`, then temperature, min_p, top_k/top_p; "bias adds, penalties scale, so the two do not commute" | vllm/v1/worker/gpu/sample/sampler.py |
| Fused sampler | "Don't use a fused sampler if [...] there are any greedy requests or per-request seeds" | same |
| Order in llama.cpp | "(default: penalties;dry;top_n_sigma;top_k;typ_p;top_p;min_p;xtc;temperature)" | llama.cpp, tools/server/README.md |
| Min-p bar | `max_logit + logf(ctx->p)` | llama.cpp, src/llama-sampler.cpp |
| DRY | "multiplier * base ^ (length of repeating sequence before token - allowed length)"; base 1.75, allowed length 2, multiplier 0.0 | llama.cpp, tools/server/README.md |
| Two defaults for one setting | `--repeat-penalty`: "default: 1.00"; `repeat_penalty`: "Default: `1.1`" | same |
| Qwen2.5-7B-Instruct | repetition_penalty 1.05, temperature 0.7, top_p 0.8, top_k 20, do_sample true | its generation_config.json |
| vLLM applies that file | "By default, the server applies `generation_config.json` from the huggingface model repository if it exists"; `--generation-config vllm` | vLLM Quickstart |
| Gumbel | noise from seed, pos and token key; "what lets a draft and its verification agree" | vllm/v1/worker/gpu/sample/gumbel.py |
| Reproducibility | "vLLM does not guarantee the reproducibility of the results by default, for the sake of performance"; "same hardware and the same vLLM version" | vLLM docs, reproducibility |
| Batch invariance | "currently in beta"; "independent of the batch size or the order of requests in a batch" | vLLM docs, batch_invariance |
| Children's seeds | `child_sampling_params.seed = seed + index` | vllm/v1/engine/parallel_sampling.py |
| 74% of greedy texts in a loop | 73.66%, GPT-2 Large | taken from the lesson 0-start/sampling (Holtzman et al.) |

## Could not confirm

- No real model or server was run. The effect of penalties on a real model's quality is not claimed.
- That penalties break JSON brackets is reasoned from the mechanism, not measured.
- vLLM has more than one sampler file (CPU, GPU, fused). The order is that of the GPU file named above.
- Harder exercises 1 to 3 were not run as code. The answer to 3 is arithmetic.

## Browser list

- `<word-dials>`: eight sliders at 390 px, the word buttons, both themes, keyboard. Rendered so far only against a stub DOM.
- The flow `dial-by-dial` with temperature 0 (four steps) and above 0 (five steps).
- `d2-gumbel` under 3 seconds in the page.
- Link to the planned lesson on speculative decoding.
