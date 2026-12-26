# Claims sheet: 7-inference/kv-cache

Written 2026-12-26. Pages were downloaded and read as text on that day.

## Where the numbers come from

`code/7-inference/kv-cache.py` asserts the numbers of the lesson. It uses `code/_lib/attention.py` unchanged, `code/_lib/small_gpt.py` (random weights, never trained) and the calculator in `code/_lib/two_phases.py`. The 565 and 33 ms in Step 4 are one terminal run. Later runs gave 355 / 26 and 450 / 29. Every cell was run in terminal Python: starters fail, solutions pass, the likely wrong answers fail. The widget's arithmetic was compared with the Python for all four words. The page has no NumPy cell.

## Claims

| Claim | Quote | Source |
|---|---|---|
| The core code | `self.cache_k = torch.cat([self.cache_k, keys_new], dim=1)` and the same for `cache_v` | magazine.sebastianraschka.com/p/coding-the-kv-cache-in-llms, 2025-06-17 |
| Speed-up | "a ~5x speed-up with a small 124 M parameter model and a short 200-token sequence length", "On a Mac Mini with M4 chip (CPU)" | same |
| Price | "adds more complexity to the code, increases memory requirements [...] and can't be used during training" | same |
| Reset | "the queries of a new prompt will attend to stale keys left over from the previous sequence" | same |
| Per step cost | "attention cost per step is quadratic with sequence length"; "attention cost per step is linear with sequence length" | huggingface.co/docs/transformers/main/en/cache_explanation |
| Not in training | "Caching should only be used for inference" | same |
| Dynamic and static | "The DynamicCache is the default cache class for all models"; StaticCache "pre-allocates a specific maximum cache size"; "should be very good if you generate with several sequence of more or less the same lengths" | huggingface.co/docs/transformers/main/en/kv_cache |
| Old rows are reused, one new row per step | "only the new key and value vector [...] are computed at this iteration" | arXiv 2309.06180 (HTML version) |
| GPT-2 | n_embd 768, n_layer 12, n_head 12, n_ctx 1024 | huggingface.co/openai-community/gpt2, config.json |
| SmolLM2-135M | hidden_size 576, 30 layers, 9 heads, num_key_value_heads 3, max_position_embeddings 8192, use_cache true | huggingface.co/HuggingFaceTB/SmolLM2-135M, config.json |
| Mistral-7B-v0.1 | hidden_size 4096, 32 layers, 32 heads, num_key_value_heads 8, max_position_embeddings 32768, sliding_window 4096, use_cache true | huggingface.co/mistralai/Mistral-7B-v0.1, config.json |
| Qwen2.5-7B-Instruct | hidden_size 3584, 28 layers, 28 heads, num_key_value_heads 4, max_position_embeddings 32768, use_cache true | huggingface.co/Qwen/Qwen2.5-7B-Instruct, config.json |

The names in the GPT-2 config are `n_embd`, `n_layer` and `n_head`. The lesson's cell writes them with the newer names, so that one function reads all four.

## Could not confirm

- No real model was run with or without a cache here. The PyTorch lines are quoted, not run.
- The 29 GB of copies for `torch.cat` is our arithmetic (219,900 rows × 131,072 bytes), not a measurement.
- The behaviour of a full window with RoPE is reasoned, not measured. The page calls it an approximation to test.
- Harder exercises 1 and 3 were not run. The aliasing bug in "Two answers from one prompt" is asserted in the script.
- Times in Pyodide. In a terminal the slowest cell (`s4-race`) takes about 0.6 seconds.

## Browser list

- `<notes-board>`: four words, cache on and off, the table at 390 px, both themes, keyboard.
- The flow `ask-the-store` for the first word (empty store) and the last, with the cache off, and the question in step 3.
- `s4-race` and `d2-cut`: under 3 seconds in the page.
- Links to planned lessons (prompt caching, paged attention, grouped-query attention).
- The glossary entry `kv-cache` still points to the GPU serving lesson. Changed on 2026-12-26: it now points to `7-inference/kv-cache~the-idea`.
