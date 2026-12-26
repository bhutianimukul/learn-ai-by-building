# Claims sheet: 3-transformer/self-attention

Written 2026-12-26. Pages were downloaded and read as text.

## Where the numbers come from

`code/_lib/attention.py`: the four words of the lesson before, and three matrices chosen by hand so that `slept` gets the scores 0, 0, 3, 1 again. `code/3-transformer/self-attention.py` asserts the lesson's numbers. `widgets/attention-logic.js` holds a copy of the arithmetic, compared with Python over 300 random heads. No language model runs, and the page says so. The exercise `d2-learn` really trains 12 numbers, with two seeds.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Formula 1 | Attention(Q, K, V) = softmax(QKᵀ/√dₖ)V | arXiv 1706.03762v7, 3.2.1 |
| Cost | Table 1, self-attention: O(n² · d) per layer | same, section 4 |
| Encoder-decoder attention | "the queries come from the previous decoder layer", "the memory keys and values come from the output of the encoder" | same, 3.2.3 |
| A head in code | `self.query = nn.Linear(n_embd, head_size, bias=False)`; `wei = q @ k.transpose(-2,-1) * k.shape[-1]**-0.5`; `out = wei @ v` | github.com/karpathy/ng-video-lecture, gpt.py, opened 2026-12-26 |
| Self and cross | ""self-attention" just means that the keys and values are produced from the same source as queries. In "cross-attention", the queries still get produced from x, but the keys and values come from some other, external source" | Karpathy, gpt-dev.ipynb, notes, opened 2026-12-26 |
| nanoGPT's sizes | `n_embd: int = 768`; `n_head: int = 12`; `self.c_attn = nn.Linear(config.n_embd, 3 * config.n_embd, …)`; `C // self.n_head` | github.com/karpathy/nanoGPT, model.py, opened 2026-12-26 |

Ours: 147,456 numbers in one head and 1,769,472 in twelve, without the bias.

## Could not confirm

- **NumPy.** Not installed on the author's machine. The cell `s5-numpy` was not run at all. The page says so. It compares itself with the plain version. It has no check, so CI only proves that it runs.
- "If you train after the swap, it works": follows from the two matrices having the same role before training. Not run.
- The time of `d2-learn` in Pyodide was not measured. In terminal Python both runs together take under half a second.

## Browser list

- `<head-board>` at 390 px and wide, both themes: word buttons, six sliders, three presets, the table with −∞ rows.
- The flow `one-word-asks`: with the first word, with **Ask nothing**, and with a matrix full of 3 and −3.
- `s5-numpy` with the real NumPy: the last line must say True.
- `d2-learn`: how long it takes in the page. It should stay under 3 seconds.
- The formula with KaTeX.
