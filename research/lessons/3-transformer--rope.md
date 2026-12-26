# Claims sheet: 3-transformer/rope

Written 2026-12-26. Pages and files were downloaded and read as text.

## Where the numbers come from

`code/_lib/attention.py` (unchanged) and `code/_lib/positions.py`: the head of the self-attention lesson with queries and keys of two numbers, turned by one clock hour per word. `code/3-transformer/rope.py` asserts the lesson's numbers. `widgets/positions-logic.js` holds a copy of the arithmetic, compared with Python over 300 random tables. No model runs and nothing is trained.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Turning, not adding | "The key idea is to encode relative position by multiplying the context representations with a rotation matrix" | arXiv 2104.09864, section 1 |
| The goal | "we require the inner product … to be formulated by a function g, which takes only the word embeddings x_m, x_n, and their relative position m − n" | same, 3.1 |
| Speeds | θ_i = 10000^(−2(i−1)/d), i ∈ [1, 2, …, d/2] | same, 3.2.2 |
| Fading with distance | "this setting provides a long-term decay property" | same, 3.3 |
| Comparison of 2021 | "it either matches or surpasses all other methods currently available for injecting positional information into transformers" | blog.eleuther.ai/rotary-embeddings, 2021-04-20 |
| The code, halves layout | `rotate_half`; `q_embed = (q * cos) + (rotate_half(q) * sin)` | transformers, modeling_llama.py, main, opened 2026-12-26 |
| Neighbours layout | `xq.float().reshape(*xq.shape[:-1], -1, 2)` seen as complex numbers | meta-llama/llama, llama/model.py, opened 2026-12-26 |
| Reordering | "# permute for sliced rotary", used for q_proj and k_proj | transformers, convert_llama_weights_to_hf.py, opened 2026-12-26 |
| Base 10,000 | `theta: float = 10000.0` | meta-llama/llama, llama/model.py |
| Base 500,000 | `rope_theta: float = 500000` | meta-llama/llama3, llama/model.py, opened 2026-12-26 |
| SmolLM2 135M | `"rope_theta": 100000`, `"hidden_size": 576`, `"num_attention_heads": 9`, `"max_position_embeddings": 8192`, `"rope_scaling": null` | huggingface.co/HuggingFaceTB/SmolLM2-135M, config.json, opened 2026-12-26. 576 / 9 = 64 is ours |
| Qwen3 0.6B | `"rope_theta": 1000000`, `"head_dim": 128`, `"max_position_embeddings": 40960`, `"rope_scaling": null` | huggingface.co/Qwen/Qwen3-0.6B, config.json, opened 2026-12-26 |
| Weak beyond training length | "positional encodings that have weak extrapolation properties (e.g., RoPE …)" | arXiv 2306.15595v2, section 1 |
| Position interpolation | "instead of extrapolation, we directly down-scale the position indices"; "to up to 32768 with minimal fine-tuning (within 1000 steps)" | same, section 1 and abstract |

Ours: 128 multiplications and 64 additions for 64 numbers (two each and one per output number).

## Could not confirm

- "Common bugs" and "the text gets worse the further it goes" are reasoned from the mechanism. Not reproduced in a real model.
- "The newer files use a larger base" is said of the four files in the table only.
- "You cannot change the base after training" follows from the mechanism. Methods that change the base on purpose exist and need care. Not covered.
- Nothing here was run with PyTorch. The five lines of Hugging Face code are quoted, not run.

## Browser list

- `<turn-board>` at 390 px and wide, both themes: two sliders, four buttons, the letters q and k beside their arrows in all directions.
- **Both one place later** stops at position 24 and is disabled there.
- The flow `rope-score`: with the start, with equal positions, and with **Turn only the query**.
- The `<right-now>` table and the wide tables at 390 px.
