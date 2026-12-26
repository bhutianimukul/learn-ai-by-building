# Claims: Gradient descent

All pages opened 2026-12-26.

| Claim | Quote | Source |
|---|---|---|
| Choosing the rate | "This is more of an art than a science, and most guidance on this subject should be regarded with some skepticism." | Goodfellow et al., ch. 8, https://www.deeplearningbook.org/contents/optimization.html (2016) |
| Batch size and error | "one based on 100 examples and another based on 10,000 examples. The latter requires 100 times more computation than the former but reduces the standard error of the mean only by a factor of 10" | same |
| Random batches | "It is also crucial that the minibatches be selected randomly"; "Many datasets are most naturally arranged in a way where successive examples are highly correlated" | same |
| Noise does not vanish at the lowest point | "a source of noise ... that does not vanish even when we arrive at a minimum" | same |
| Saddle points, small gradients | "local minima are rare, and saddle points are more common"; "neural networks often do not arrive at a region of small gradient" | same |
| SGD's rule | `p = p − lr * g` when momentum and the other options are 0, their defaults | https://docs.pytorch.org/docs/2.16/generated/torch.optim.SGD.html |
| DataLoader does not shuffle by default | "shuffle (bool, optional) – set to True to have the data reshuffled at every epoch (default: False)" | https://docs.pytorch.org/docs/2.9/data.html |
| nanoGPT's settings | `gradient_accumulation_steps = 5 * 8`, `batch_size = 12`, `block_size = 1024`, `learning_rate = 6e-4`; `loss = loss / gradient_accumulation_steps`; AdamW in model.py | https://github.com/karpathy/nanoGPT/blob/master/train.py |
| DeepSeek-V3's rate | "we first linearly increase it from 0 to 2.2 × 10−4 during the first 2K steps"; later a cosine decay to 2.2 × 10−5; AdamW. (The last 500B tokens use 2.2 × 10−5 and then 7.3 × 10−6: left out of the lesson.) | https://arxiv.org/html/2412.19437 (2024-12-27) |
| SmolLM2's rates | "a peak learning rate of 5.0 × 10−4"; SFT "for 2 epochs, using a global batch size of 128 ... and a learning rate of 3.0 × 10−4" | https://arxiv.org/html/2502.02737 (2025-02-04) |
| Largest useful batch | "gradient noise scale predicts the largest useful batch size across many domains" | https://arxiv.org/abs/1812.06162 (2018-12-14) |
| Linear scaling rule | "no loss of accuracy when training with large minibatch sizes up to 8192 images"; "linear scaling rule" | https://arxiv.org/abs/1706.02677 (2017-06-08) |
| Overfit one batch | "Overfit a single batch of only a few examples" | https://karpathy.github.io/2019/04/25/recipe/ (2019-04-25) |
| Wild card | see the claims sheet of `loss-functions` | https://huggingface.co/blog/gradient_accumulation (2024-10-16) |

Everything else on the page is computed by `code/1-neural-networks/gradient-descent.py` from made-up data.

## Could not confirm

- Learning rates or batch sizes of closed models. The lesson gives none.
- "Try rates in factors of about three" and "it can often rise too" are common practice in our words, not a sourced rule.

## Browser list

1. `<descent-bench>` at 390 px and wide, both themes: rings, path, cross, and the message when the weights leave the map (batch 64, rate 0.155, 10 steps).
2. Flow `one-batch-step` at step 0 and after a blow-up: long numbers inside their boxes.
3. KaTeX in "Why against the slope, and why only a little".
4. All eight cells in Pyodide.
