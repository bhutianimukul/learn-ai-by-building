# Claims sheet: 1-neural-networks/vectors-and-dot-products

Written 2026-12-26. Pages were downloaded and read as text.

## Where the numbers come from

`code/_lib/vec_ops.py`: four words with invented vectors. `code/1-neural-networks/vectors-and-dot-products.py` asserts the lesson's numbers. The widget holds a copy of the arithmetic: 300 pairs of vectors compared with Python, no difference. No model runs, and the page says so.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Length times shadow | "Multiply the length of this projection by the length of v, and you have the dot product v dot w." | 3blue1brown.com/lessons/dot-products, 2016-08-24 |
| What attention does | "We compute the dot products of the query with all keys, divide each by √d_k, and apply a softmax function to obtain the weights on the values." "The output is computed as a weighted sum of the values" | arXiv 1706.03762v7, 3.2 and 3.2.1 |
| Why √d_k | "assume that the components of q and k are independent random variables with mean 0 and variance 1. Then their dot product … has mean 0 and variance d_k." "We suspect that … pushing the softmax function into regions where it has extremely small gradients" | same, 3.2.1 and its footnote |
| nanoGPT's scores, sizes and addition | `att = (q @ k.transpose(-2, -1)) * (1.0 / math.sqrt(k.size(-1)))`; `vocab_size: int = 50304`; `n_embd: int = 768`; `x = x + self.attn(self.ln_1(x))`; `lm_head = nn.Linear(config.n_embd, config.vocab_size, bias=False)` | github.com/karpathy/nanoGPT, model.py, opened 2026-12-26 |
| Plain zip hides a wrong size | "Without the strict=True argument, any bug that results in iterables of different lengths will be silenced" | docs.python.org/3/library/functions.html#zip, opened 2026-12-26 |

Ours: 50,304 × 768 = 38,633,472, the derivation from lengths, the measurements on random vectors (seed 1, 400 pairs), the table of when to normalise, and the advice.

## Could not confirm

- **NumPy.** It is not installed on the author's machine. The cell `d3-numpy` ran only with a small imitation, kept outside the project. The page says so. CI runs it with the real library.
- That attention "uses" key lengths to say that a word matters: the page says that the model *can*. No page was opened for more.
- That some embedding models are trained for the raw dot product: textbook knowledge, no page opened.

## Browser list

- `<dot-board>`: drag both tips with a mouse and by touch, the four buttons, the sliders with the keyboard, at 390 px and wide, both themes.
- The flow `dot-as-shadow` with the default, with a right angle, and with *a* at `[0, 0]` (one quiet line).
- The cell `d3-numpy` with the real NumPy.
- The superscript and subscript letters (ᵢ, ₖ) in the table of symbols and in headings.
