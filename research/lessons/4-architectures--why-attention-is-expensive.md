# Claims sheet: 4-architectures/why-attention-is-expensive

Written 2026-12-26. Pages were downloaded and read as text on that day.

## Where the numbers come from

`code/4-architectures/why-attention-is-expensive.py` asserts every count. It uses `code/_lib/attention.py` and `code/_lib/small_gpt.py` unchanged and `code/_lib/attention_bill.py` (new: a meter). The clock exponents 1.98 and 2.03 are one terminal run; a second run gave 1.93 and 2.03. All cells ran in terminal Python: starters fail, solutions pass, 15 wrong answers fail. The page has no NumPy cell.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Cost of self-attention | Table 1: Self-Attention O(n²·d), 1 sequential operation, path length 1. Recurrent O(n·d²), O(n), O(n). Restricted O(r·n·d), O(1), O(n/r) | arxiv.org/html/1706.03762v7 |
| When it is faster | "self-attention layers are faster than recurrent layers when the sequence length n is smaller than the representation dimensionality d , which is most often the case with sentence representations used by state-of-the-art models in machine translations" | same |
| Way out | "for tasks involving very long sequences, self-attention could be restricted to considering only a neighborhood of size r" | same |
| d = 512 | "produce outputs of dimension d model = 512" | same |
| Slow and hungry | "Transformers are slow and memory-hungry on long sequences, since the time and memory complexity of self-attention are quadratic in sequence length." | arxiv.org/abs/2205.14135 |
| Faster, less memory | "both runs faster (up to 7.6x on GPT-2 [67], Figure 1 right) and uses less memory —linear in sequence length—than standard attention" | arxiv.org/html/2205.14135 |
| Recomputation | "even with more FLOPs, our recomputation speeds up the backward pass due to reduced HBM accesses" | same |
| Blocks | "compute the softmax values along with extra statistics, and combine the results"; tiling | same |
| GPT-2 | n_ctx 1024, n_embd 768, n_head 12 | huggingface.co/openai-community/gpt2, config.json |
| Mistral-7B-v0.1 | hidden_size 4096, 32 heads, max_position_embeddings 32768, sliding_window 4096 | huggingface.co/mistralai/Mistral-7B-v0.1, config.json |
| Llama 2 7B | max_position_embeddings 4096 | huggingface.co/NousResearch/Llama-2-7b-hf, config.json (a copy, not Meta's page) |
| Llama 3.1 8B | max_position_embeddings 131072 | huggingface.co/NousResearch/Meta-Llama-3.1-8B, config.json (a copy, not Meta's page) |
| 14.48 GB for Mistral's weights | from the claims sheet of 7-inference/prefill-and-decode | not opened again |

## Could not confirm

- No large model and no FlashAttention was run. Large numbers are arithmetic from settings.
- Meta's own config pages (login needed), so the page names the copies.
- 12 × width² assumes a classic feed-forward block of 4 × width. Mistral's own block is a little different (SwiGLU), so the crossing at 24,576 tokens is that of the classic layer. The prefill lesson uses Mistral's real number of weights and only the allowed half of the table.
- Harder exercise 2 was not run, and the page says so.
- Times in Pyodide. The slowest cell (`b2-cell`) takes 0.3 seconds in a terminal.

## Browser list

- `<attention-bill>`: slider by keyboard, both table modes, 390 px, both themes.
- The flow `double-the-text` in both modes, at 256 and at 262,144 tokens: the two text lines under the drawing must fit on a phone.
- `b2-cell` and `d1-exponent`: under 3 seconds in the page.
