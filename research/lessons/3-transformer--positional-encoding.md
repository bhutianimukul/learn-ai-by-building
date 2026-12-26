# Claims sheet: 3-transformer/positional-encoding

Written 2026-12-26. Pages were downloaded and read as text.

## Where the numbers come from

`code/_lib/attention.py` (unchanged) and `code/_lib/positions.py`: the same four words, two empty places per word, a clock with a quarter turn per word, and a look-one-back head chosen by hand. `code/3-transformer/positional-encoding.py` asserts the lesson's numbers. `widgets/positions-logic.js` holds a copy of the arithmetic, compared with Python. No language model runs. `d1-learned` really trains 16 numbers, with three seeds.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Position is added, same size | "The positional encodings have the same dimension d_model as the embeddings, so that the two can be summed." | arXiv 1706.03762v7, 3.5 |
| Formula | PE(pos, 2i) = sin(pos/10000^(2i/d_model)), PE(pos, 2i+1) = cos(…) | same |
| Range of the clocks | "The wavelengths form a geometric progression from 2π to 10000 · 2π" | same. 2π = 6.28, 10000 · 2π = 62,832, ours |
| Why this function | "we hypothesized it would allow the model to easily learn to attend by relative positions, since for any fixed offset k, PE(pos+k) can be represented as a linear function of PE(pos)" | same |
| Learned works as well | "found that the two versions produced nearly identical results (see Table 3 row (E))" | same. Table 3: base BLEU 25.8, row (E) 25.7 |
| Why they chose clocks | "it may allow the model to extrapolate to sequence lengths longer than the ones encountered during training" | same |
| nanoGPT | `wpe = nn.Embedding(config.block_size, config.n_embd)`; `x = self.transformer.drop(tok_emb + pos_emb)`; `assert t <= self.config.block_size, f"Cannot forward sequence of length {t}, block size is only …"` | github.com/karpathy/nanoGPT, model.py, opened 2026-12-26 |
| GPT-2 has 1,024 positions | `"n_positions": 1024` | huggingface.co/openai-community/gpt2, config.json, opened 2026-12-26 |
| No positions at all can work | "NoPE outperforms other explicit positional encoding methods while requiring no additional computation"; "a battery of reasoning and mathematical tasks"; "decoder-only Transformers" | arXiv 2305.19466, abstract |

Ours: 1,024 × 768 = 786,432.

## Could not confirm

- The bugs in "Common bugs" are reasoned from the mechanism. They were not reproduced in a real model.
- "Few training texts were that long, so the late rows had little practice" is shown for the toy only. The lesson says to measure it for a real model.
- "Many current open models neither add clocks nor learn a table" rests on the configurations listed in the claims sheet of `3-transformer/rope`.
- The time of `d1-learned` in Pyodide was not measured. In terminal Python the whole script takes under 0.2 seconds.

## Browser list

- `<order-board>` at 390 px and wide, both themes: two swap buttons whose labels change, two mode buttons, the clock row that appears only with positions.
- The flow `position-hands` with the start order and after two swaps.
- `d1-learned`: the time in the page.
- The two hand notes and the summary note at 390 px.
