# Claims sheet: 1-neural-networks/gradient-clipping

Written 2026-12-26. Every page below was opened on that date and read as plain text. The arXiv papers were read in their ar5iv copies.

## Where the numbers come from

The model is the one-neuron example of figure 6 in the 2013 paper, rebuilt in `code/_lib/cliff_loop.py`. Every number is asserted in `code/1-neural-networks/gradient-clipping.py`. The runs near the cliff are sensitive to the last digit of a number, so the weights are rounded to 8 decimals after each step. No language model and no PyTorch was run.

## Claims and sources

| Claim in the lesson | Quote | Source |
|---|---|---|
| The model | "Fig. 6 shows the error surface ℰ50=(σ(x50)−0.7)², where x0=.5 and σ to be the sigmoid function" | Pascanu et al., https://arxiv.org/abs/1211.5063 |
| Clip by norm | "one simple mechanism to deal with a sudden increase in the norm of the gradients is to rescale them whenever they go over a threshold" | same, 3.2 |
| Choosing the limit | "One good heuristic for setting this threshold is to look at statistics on the average norm over a sufficiently large number of updates." | same |
| Necessary condition, 1/4 for the sigmoid | "the largest eigenvalue λ1 is larger than 1/γ"; "For tanh we have γ=1 while for sigmoid we have γ=1/4" | same, 2.1 |
| Value and norm behave alike | "in practice both variants behave similarly"; "to provide a better theoretical foundation" | same |
| GPT-3 | "we clip the global norm of the gradient at 1.0" | https://arxiv.org/abs/2005.14165, appendix B |
| PaLM's limit | "We use global norm gradient clipping (Pascanu et al. (2012)) with a value of 1.0 for all models." | https://arxiv.org/abs/2204.02311, 5 |
| PaLM's spikes | "we observed spikes in the loss roughly 20 times during training, despite the fact that gradient clipping was enabled"; "re-started training from a checkpoint roughly 100 steps before the spike started, and skipped roughly 200–500 data batches"; "spikes only occur due to the combination of specific data batches with a particular model parameter state" | same, 5.1 |
| nanoGPT | `grad_clip = 1.0 # clip gradients at this value, or disable if == 0.0`; `scaler.unscale_(optimizer)` before `clip_grad_norm_` | https://github.com/karpathy/nanoGPT/blob/master/train.py |
| Global norm in PyTorch | "The norm is computed over the norms of the individual gradients of all parameters, as if the norms of the individual gradients were concatenated into a single vector." | https://docs.pytorch.org/docs/2.16/generated/torch.nn.utils.clip_grad_norm_.html |
| No error by default | "error_if_nonfinite (bool, optional) – if True, an error is thrown if the total norm of the gradients from parameters is nan, inf, or -inf. Default: False" | same |
| Unscale first | "Calling scaler.unscale_(optimizer) before clipping enables you to clip unscaled gradients as usual" | https://docs.pytorch.org/docs/2.16/notes/amp_examples.html |

## Could not confirm

- The PyTorch rows of the bug table are described, not run.

## Browser list

1. `<cliff-map>`: every limit and start at 390 px and wide; "off the map" stays inside; both themes (the plateau must be visibly darker or lighter than the valley).
2. The flow `one-long-step` with limit off, 1 and 0.01, both widths; the question at stop 4.
3. Experiment 1 runs 80 short trainings (about half a second in terminal Python): how long in Pyodide?
4. Hand notes stay inside their pictures.
