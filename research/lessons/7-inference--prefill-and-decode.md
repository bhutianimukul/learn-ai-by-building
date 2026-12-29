# Claims sheet: 7-inference/prefill-and-decode

Written 2026-12-26. Pages were downloaded and read as text on that day.

## Where the numbers come from

`code/7-inference/prefill-and-decode.py` asserts the numbers of the lesson. It uses `code/_lib/small_gpt.py` (a GPT-shaped model with random weights, never trained) and `code/_lib/two_phases.py` (published figures and a calculator). Times in plain Python are one terminal run and are called that. Every cell was run in terminal Python: starters fail, solutions pass, the likely wrong answers fail. The calculator in the widget was compared with the Python on 135 inputs.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Prefill compute-bound, decode memory-bound, chunked prefill | "Chunked prefill allows vLLM to process large prefills in smaller chunks and batch them together with decode requests"; "better balancing compute-bound (prefill) and memory-bound (decode) operations"; "the scheduling policy prioritizes decode requests" | docs.vllm.ai/en/latest/configuration/optimization/ |
| The knob | "Smaller values (e.g., 2048) achieve better ITL because there are fewer prefills slowing down decodes. Higher values achieve better time to first token (TTFT)" | same |
| Two phases | "this phase can efficiently use the parallelism inherent in GPUs"; "this phase severely underutilizes GPU computation and becomes memory-bound" | arXiv 2309.06180 (HTML version), background section |
| Two phases, measured | "a compute-intensive prompt computation, and a memory-intensive token generation" | arXiv 2311.18677, abstract |
| One number for each phase, interference | "time to first token (TTFT) for the prefill phase and time per output token (TPOT) of each request for the decoding phase"; "strong prefill-decoding interferences" | arXiv 2401.09670, abstract |
| H100 SXM | GPU memory bandwidth 3.35TB/s; BFLOAT16 1,979 teraFLOPS "* With sparsity" | nvidia.com/en-us/data-center/h100/ |
| Sparsity doubles | "doubling the performance of standard Tensor" Core operations | developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/ |
| 990 without sparsity, 295 | "990e12 fp16 FLOPs and 3.35e12 bytes / s of bandwidth. So the critical intensity is 990e12 / 3.35e12 = 295" | jax-ml.github.io/scaling-book/gpus/ |
| Mistral-7B-v0.1 | 7,241,732,096 parameters, BF16; num_hidden_layers 32, hidden_size 4096, max_position_embeddings 32768 | huggingface.co/api/models/mistralai/Mistral-7B-v0.1 and its config.json |
| Mistral 7B looks back at most 4,096 tokens | "sliding_window": 4096; "sliding window attention: each token can attend to at most W tokens from the previous layer" | config.json of Mistral-7B-v0.1; arXiv 2310.06825 |

## Simplifications the page states

- One multiplication and one addition per weight and token. The embedding table (32,000 × 4,096, under 2% of the weights) is a lookup, so this is slightly too high.
- Arithmetic and transport overlap perfectly. Attention scores, the KV cache, the queue and the network are left out.

## Could not confirm

- Any measured speed of Mistral 7B on an H100. The page calls its numbers a best case and says that the model was not run.
- `<pass-timer>` was first run on the live page on 2026-12-26 (Mac, wasm backend): 6.6 ms for 1 token, 21.9 for 16, 63.9 for 64, 233.8 for 256. The page prints this run.
- Times in Pyodide. In a terminal the slowest cell takes under 1 second.

## Browser list

- `<request-board>`: both sliders with the keyboard, three chips, the bar in both themes, 390 px.
- The flow `read-then-write`: 1,000 / 200, 100 / 10, 8,000 / 1,000. The question in the first decode step.
- `<pass-timer>`: load, four rows, the note names the backend, a second press works. If a pass of 256 is not cheaper per token than a pass of 1, the text around it must change.
- `s2-time`: under 3 seconds in the page.
- Links to planned lessons (continuous batching, disaggregation, GPU basics, quantization, speculative decoding).
