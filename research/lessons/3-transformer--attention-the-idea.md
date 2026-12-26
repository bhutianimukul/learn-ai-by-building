# Claims sheet: 3-transformer/attention-the-idea

Written 2026-12-26. Pages were downloaded and read as text.

## Where the numbers come from

`code/_lib/attention.py`: four words, invented vectors (the same as in the matrices lesson). `code/3-transformer/attention-the-idea.py` asserts the lesson's numbers. `widgets/attention-logic.js` holds a copy of the arithmetic, compared with Python over 300 random inputs. No model runs, and the page says so.

The library also has `head(X, WQ, WK, WV, mask=, scale=, source=)` for self-attention, scaling, the causal mask, several heads and cross-attention.

## Claims

| Claim | Quote | Source |
|---|---|---|
| The three versions, and their names | "version 1: averaging past context with for loops, the weakest form of aggregation"; "the trick in self-attention: matrix multiply as weighted aggregation"; "version 3: adding softmax" | youtube.com/watch?v=kCc8FmEb1nY, chapter list, published 2023-01-17 |
| No order; texts in a batch are separate; no mask in an encoder | "There is no notion of space. Attention simply acts over a set of vectors."; "processed completely independently and never "talk" to each other"; "just delete the single line that does masking with `tril`" | Karpathy, gpt-dev.ipynb, notes, opened 2026-12-26 |
| nanoGPT's written-out attention | the four `att` lines; `block_size: int = 1024`; `self.register_buffer("bias", torch.tril(…))` | github.com/karpathy/nanoGPT, model.py, opened 2026-12-26 |
| Origin | "the use of a fixed-length vector is a bottleneck"; "automatically (soft-)search for parts of a source sentence that are relevant to predicting a target word" | arXiv 1409.0473, abstract, 2014-09-01 |

Ours: 1,048,576 and 524,800 cells; 500,500 additions; the shares at 100 and 1,000 words; log(n − 1).

## Could not confirm

- **NumPy.** Not installed on the author's machine. The cell `d0-numpy` was not run at all. The page says so. It compares itself with the plain version. It has no check, so CI only proves that it runs.
- "Each layer has several such tables" follows from `n_head: int = 12` in nanoGPT, not counted for other models.

## Browser list

- `<look-back-board>` at 390 px and wide, both themes: word buttons, sliders, a hidden word shows −∞ and a disabled slider, both presets.
- Curves from `slept` to `the` must stay inside the picture.
- The flow `look-back-row`: with a score of 8, with the first word, and with all scores equal.
- `d0-numpy` with the real NumPy: both lines must say True.
