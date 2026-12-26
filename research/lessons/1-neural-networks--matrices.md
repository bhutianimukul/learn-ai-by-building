# Claims sheet: 1-neural-networks/matrices

Written 2026-12-26. Pages were downloaded and read as text.

## Where the numbers come from

`code/_lib/mat_ops.py`: small invented matrices. `code/1-neural-networks/matrices.py` asserts the lesson's numbers, with plain lists. The widget holds a copy of the arithmetic: 300 matrices, with and without a second one, compared with Python, no difference. No model runs, and the page says so.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Columns are landing places | "you can interpret the columns as the two special vectors where î and ĵ land"; "you only need to record where the two basis vectors î and ĵ go, and everything else will follow" | 3blue1brown.com/lessons/linear-transformations, 2016-08-07 |
| What linear looks like | "all lines must remain lines, without getting curved, and the origin must remain fixed in place" | same |
| Product means one after the other | "multiplying two matrices like this has the geometric meaning of applying one transformation after another"; "composition always has to be read right-to-left" | 3blue1brown.com/lessons/matrix-multiplication, 2016-08-08 |
| PyTorch's layer | "Applies an affine linear transformation to the incoming data: y = xA^T + b"; weight "of shape (out_features, in_features)" | docs.pytorch.org/docs/2.16/generated/torch.nn.Linear.html, opened 2026-12-26 |
| nanoGPT's matrices | `c_attn = nn.Linear(config.n_embd, 3 * config.n_embd, …)`; `c_fc = nn.Linear(config.n_embd, 4 * config.n_embd, …)`; `lm_head = nn.Linear(config.n_embd, config.vocab_size, bias=False)`; `self.transformer.wte.weight = self.lm_head.weight`; `n_embd: int = 768`; `vocab_size: int = 50304` | github.com/karpathy/nanoGPT, model.py, opened 2026-12-26 |
| Shared matrix, and rows in the paper | "we share the same weight matrix between the two embedding layers and the pre-softmax linear transformation"; FFN(x) = max(0, xW₁ + b₁)W₂ + b₂ | arXiv 1706.03762v7, 3.4 and 3.3 |
| LoRA | "freezes the pre-trained model weights and injects trainable rank decomposition matrices into each layer of the Transformer architecture" | arXiv 2106.09685, abstract, 2021 |

The lesson quotes 3Blue1Brown's sentences with `[1, 0]` and `[0, 1]` outside the quotation marks, where the page has î and ĵ.

Ours: the counts 1,769,472, 2,359,296 and 38,633,472; the counts of multiplications; the 768 × 8 example.

## Could not confirm

- **NumPy.** It is not installed on the author's machine. Step 4 ran only with a small imitation, kept outside the project. The page says so. The same layer is asserted with plain lists in the script. CI runs the cell with the real library.
- "Most of the numbers in a language model sit in matrices": follows from nanoGPT's definitions, not counted for other models.

## Browser list

- `<matrix-board>`: presets, the four sliders, the second matrix and its order, a vector outside the picture, at 390 px and wide, both themes.
- The flow `matrix-two-readings` with negative halves such as −1.5 at 390 px.
- Step 4 with the real NumPy, and the message when `.T` is missing.
- **Mv** and **AB** in bold, and the letter ᵀ.
