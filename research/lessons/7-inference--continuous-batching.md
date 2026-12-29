# Claims sheet: 7-inference/continuous-batching

Written 2026-12-26. Pages were downloaded and read as text on that day.

## Where the numbers come from

`code/7-inference/continuous-batching.py` asserts the numbers of the lesson. `code/_lib/seat_sim.py` is a SIMULATION: invented answer lengths, random traffic, and the time of a pass from `two_phases.py` (best case, published figures). `small_gpt.py` has random weights. All cells were run in terminal Python: starters fail, solutions pass, 16 likely wrong answers fail. No cell needs NumPy. The JavaScript schedules were compared with the Python on 300 random inputs, and 1,756 flow steps were drawn with a stub: nothing outside the picture.

## Claims

| Claim | Quote | Source |
|---|---|---|
| The problem | "requests that have finished earlier than other requests in a batch cannot return to the client, while newly arrived requests have to wait until the current batch completely finishes" | Orca, abstract, usenix.org/conference/osdi22/presentation/yu |
| Iteration-level scheduling | "the scheduler invokes the execution engine to run only a single iteration of the model on the batch" | same |
| 36.9 times | "ORCA can significantly outperform NVIDIA FasterTransformer in terms of both latency and throughput: 36.9× throughput improvement at the same level of latency", GPT-3 175B model | same |
| 4, 8 and 23 times | "Up to 23x throughput improvement using continuous batching and continuous batching-specific memory optimizations (using vLLM)"; "8x throughput over naive batching by using continuous batching"; "4x throughput over naive batching by using an optimized model implementation" | anyscale.com/blog/continuous-batching-llm-inference, 2023-06-22 |
| Set-up | "a single NVIDIA A100 GPU", "40GB of GPU RAM", "Meta's OPT-13B"; 1,000 sequences, 512 input tokens, exponential with mean 128, limits 32, 128, 512, 1536 | same |
| Little variance, little gain | "the static batchers and naive continuous batchers perform approximately identically for lower-variance generation lengths" | same |
| 14,000 tokens | "since 14 GB are left after storing the 26GB of model parameters, ~14k tokens can be held in memory at once" | same |
| Reserve against grow | "we suspect vLLM's ability to reserve space dynamically instead of ahead-of-time allows vLLM to dramatically increase the batch size" | same |
| Seats in vLLM | "Maximum number of sequences to be processed in a single iteration" | docs.vllm.ai, engine_args, --max-num-seqs |
| Order | "fcfs" and "priority", "Default: fcfs" | same, --scheduling-policy |
| Budget rule | "It batches all pending decode requests before scheduling any prefill operations. When there are available tokens in the max_num_batched_tokens budget, it schedules pending prefills. If a pending prefill request cannot fit into max_num_batched_tokens, it automatically chunks it" | docs.vllm.ai, optimization |
| Preemption | "the default preemption mode is RECOMPUTE"; the log line; "Decrease max_num_seqs or max_num_batched_tokens" | same |
| Not repeatable by default | "vLLM does not guarantee the reproducibility of the results by default, for the sake of performance" | docs.vllm.ai, usage/reproducibility |
| Stall-free | "stall-free schedules that adds new requests in a batch without pausing ongoing decodes" | arXiv 2403.02310, abstract |

## Could not confirm

- The per-limit numbers of Anyscale's throughput table are in a picture. The lesson prints only the factors from the text.
- The body of the Orca paper was not read, only its abstract. "Attention apart, the rest together" is our own explanation, shown by the code of the small GPT.
- Any real GPU run. The page says that no GPU was used.
- One exploration was not run (its command was denied): the rate at which 8 seats begin to queue, and throwing out the oldest guest. The first is an open exercise without an answer, the second was removed.

## Browser list

- `<seat-board>`: both sliders with the keyboard, both pictures in both themes, 390 px with 2 seats and B = 16 (narrowest cells).
- The flow `seats-change-hands` for both schedules, the question in pass 3, movement from the queue to a seat.
- Cells `s4-wait`, `d0-anyscale`, `d2-memory` under 3 seconds in the page (all cells together take a few seconds in a terminal).
- Links to the planned lesson paged-attention.
