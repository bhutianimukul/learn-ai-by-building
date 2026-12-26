# Claims sheet: 3-transformer/scaling-and-the-causal-mask

Written 2026-12-26. Pages were downloaded and read as text.

## Where the numbers come from

`code/3-transformer/scaling-and-the-causal-mask.py` asserts the numbers of the lesson. It uses `code/_lib/attention.py` unchanged. Everything is plain Python with fixed seeds. No language model runs. Every cell was run in terminal Python: starters fail, solutions pass, twelve wrong answers are caught.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Reason for the root | "We suspect that for large values of dk, the dot products grow large in magnitude, pushing the softmax function into regions where it has extremely small gradients" | arXiv 1706.03762, 3.2.1 |
| The footnote | "Then their dot product … has mean 0 and variance dk" | same, footnote 4 |
| dₖ is 64 | "dk = dv = dmodel/h = 64" | same, 3.2.2 |
| The mask | "masking out (setting to −∞) all values in the input of the softmax which correspond to illegal connections" | same, 3.2.3 |
| nanoGPT's lines | `att = (q @ k.transpose(-2, -1)) * (1.0 / math.sqrt(k.size(-1)))`; the call with `is_causal=True` when PyTorch has the function | github.com/karpathy/nanoGPT, model.py, opened 2026-12-26 |
| `is_causal` is off by default | `attn_mask=None, dropout_p=0.0, is_causal=False, scale=None` | docs.pytorch.org 2.16, scaled_dot_product_attention, opened 2026-12-26 |
| True means two things | "In scaled_dot_product_attention(), True indicates values to participate in attention. In MultiheadAttention, True indicates values to be masked out (padding)." | same page |

## Could not confirm

- What current closed models do with their scores. The lesson makes no claim.
- The 16-bit trap was shown with Python's `struct` format, not with a graphics card or PyTorch.
- "Let such a row see itself" for fully hidden rows: our advice, not run in a real batch.
- Times in Pyodide were not measured. In terminal Python the slowest cells take 0.4 s (`b1-cell`) and 0.3 s (`s2-share`).

## Browser list

- `<scale-board>` at 390 px and wide, both themes: five sizes, two switches, new numbers, four words, the shaded table.
- The flow `scale-then-hide`: with both switches off, at d = 1,024, with the first word.
- Time of `b1-cell`, `s2-share` and `s1-size`: under 3 seconds each.
- The formula with KaTeX.
