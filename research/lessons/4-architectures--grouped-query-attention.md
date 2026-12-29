# Claims sheet: 4-architectures/grouped-query-attention

Written 2026-12-26. Pages were downloaded and read as text on that day.

## Where the numbers come from

`code/4-architectures/grouped-query-attention.py` asserts the numbers of the lesson, among them the conversion for six seeds. It uses `attention.py`, `small_gpt.py` and `two_phases.py` unchanged and `code/_lib/grouped_heads.py` (new). With 4 KV heads the new forward pass gives the same scores as `forward()` in `small_gpt.py`. All cells ran in terminal Python: starters fail, solutions pass, 18 wrong answers fail. The page has no NumPy cell.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Definition | "Grouped-query attention divides query heads into G groups, each of which shares a single key head and value head." GQA-1 "is equivalent to MQA", GQA-h "is equivalent to MHA" | arxiv.org/html/2305.13245 (v3) |
| Averaging | "we construct each group key and value head by mean-pooling all the original heads within that group" | same |
| Average is best, then first, then random | "Mean pooling appears to work best, followed by selecting a single head and then random initialization." "results are ordered by the degree to which information is preserved" | same |
| MQA's problems | "can lead to quality degradation and training instability" | same |
| Table 1 | MHA-XXL 1.51 s, 47.2. MQA-XXL 0.24 s, 46.6. GQA-8-XXL 0.28 s, 47.1. Average over 7 tasks | same |
| 5% uptraining | "5% uptrained T5-XXL models"; "For α = 0.05, training took approximately 600 TPUv3 chip-days" | same |
| Usable at once | "GQA already achieves reasonable performance after conversion while MQA requires uptraining to be useful" | same |
| Speed by groups | "Going from 1 (MQA) to 8 groups adds modest inference overhead, with increasing cost to adding more groups" | same |
| Splitting over devices | "standard sharding for large models replicates the single key and value head by the number of model partitions; GQA removes the waste" | same |
| Not in encoders | "encoder representations are computed in parallel, and memory bandwidth is therefore generally not the primary bottleneck" | same |
| Limits | "a flawed evaluation that does not tell the whole story"; no comparison with training from scratch; "only on encoder-decoder models" | same |
| MQA's reason and price | "the memory-bandwidth cost of repeatedly loading the large "keys" and "values" tensors"; "incur only minor quality degradation from the baseline" | arxiv.org/abs/1911.02150 |
| repeat_kv | "This is the equivalent of torch.repeat_interleave(x, dim=1, repeats=n_rep)." k_proj and v_proj have num_key_value_heads * head_dim outputs | github.com/huggingface/transformers, modeling_llama.py, main |
| Mistral-7B-v0.1 | 4096, 32 layers, 32 heads, 8 KV heads, 32768 | its config.json on huggingface.co |
| Qwen2.5-7B-Instruct | 3584, 28 layers, 28 heads, 4 KV heads, 32768 | its config.json on huggingface.co |
| Qwen3-8B | 36 layers, 32 heads, 8 KV heads, head_dim 128, 40960 | its config.json on huggingface.co |
| Llama 2 7B, Llama 3.1 8B | 4096, 32 layers, 32 heads; KV heads 32 and 8; 4096 and 131072 | copies: NousResearch/Llama-2-7b-hf and NousResearch/Meta-Llama-3.1-8B |

## Could not confirm

- No real model was converted, timed or tested. Times are the best-case calculator of 7-inference/prefill-and-decode plus the time to read the cache. The number of weights is held equal for all KV head counts, and the page says so.
- The toy task shows the order of events (error, then repair), not the quality of a language model. One seed on the page, six in the script.
- Meta's own config pages need a login. The page names the copies.
- "One KV head for each part" when a layer is split over GPUs is our reading of the paper's sentence.
- Harder exercises 1 and 3 were not run, and the page says so.
- Times in Pyodide. The slowest cells (`b1-cell`, `d2-steps`) take 0.2 seconds in a terminal.

## Browser list

- `<share-board>`: all five buttons, slider by keyboard, 390 px, both themes. At 32 KV heads the boxes are 9 units wide.
- The flow `share-the-notes` with 32, 8 and 1 KV heads, and the question in step 3.
- `b2-cell`, `d2-steps`: under 3 seconds in the page.
