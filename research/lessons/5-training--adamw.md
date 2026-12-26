# Claims sheet: 5-training/adamw

Written 2026-12-26. Every page below was opened on that date and read as plain text. The arXiv papers were read in their ar5iv copies, except the Adam paper: its ar5iv copy is empty, so only the abstract on arxiv.org was read.

## Where the numbers come from

The valley and the update are in `code/_lib/valley.py`. Every number of the lesson is asserted in `code/5-training/adamw.py`. No PyTorch and no language model was run. No cell uses NumPy. The JavaScript copy in `widgets/adamw.js` was compared with the Python on 360 settings: no difference above 0.000001.

## Claims and sources

| Claim in the lesson | Quote | Source |
|---|---|---|
| Rare slopes | "also appropriate for non-stationary objectives and problems with very noisy and/or sparse gradients" | Kingma and Ba, https://arxiv.org/abs/1412.6980, abstract |
| Steps do not depend on the scale of a slope (also shown by our run) | "invariant to diagonal rescaling of the gradients" | same |
| Decay inside is weaker for steep weights | "L2 regularization leads to weights with large historic parameter and/or gradient amplitudes being regularized less than they would be when using weight decay" | Loshchilov and Hutter, https://arxiv.org/abs/1711.05101 |
| Same thing for plain gradient descent | "Proposition 1 (Weight decay = L2 reg for standard SGD)" | same, section 2 |
| The paper's decay is multiplied by the schedule only | Algorithm 2, line 12 | same |
| 15%, image classifiers, default rate | "For the default learning rate of 0.001, AdamW achieved 15% relative improvement in test error compared to Adam both on CIFAR-10 … and ImageNet32x32" | same, 4 |
| Limits of the result | "Our results obtained on image classification datasets must be verified on a wider range of tasks" | same, conclusion |
| PyTorch defaults | "lr=0.001, betas=(0.9, 0.999), eps=1e-08, weight_decay=0.01"; the algorithm box multiplies the decay by lr | https://docs.pytorch.org/docs/2.16/generated/torch.optim.AdamW.html |
| `Adam` has a switch | "decoupled_weight_decay=False" in the signature | https://docs.pytorch.org/docs/2.16/generated/torch.optim.Adam.html |
| nanoGPT | `learning_rate = 6e-4 # max learning rate`, `weight_decay = 1e-1`, `beta1 = 0.9`, `beta2 = 0.95` | https://github.com/karpathy/nanoGPT/blob/master/train.py |
| nanoGPT's groups | "all weight tensors in matmuls + embeddings decay, all biases and layernorms don't"; `p.dim() >= 2` | https://github.com/karpathy/nanoGPT/blob/master/model.py |
| GPT-3 | "we use Adam with β1=0.9, β2=0.95, and ε=10−8"; "All models use weight decay of 0.1" | https://arxiv.org/abs/2005.14165, appendix B |

Agreement with neighbours: the halving in about 11,550 steps and PyTorch's 0.01 are the numbers of `regularisation-and-dropout`. That lesson uses a fixed usual size (0.990, 0.368, 0.905); here the running estimate is used, so the numbers differ and the direction is the same.

## Could not confirm

- The body of the Adam paper was not read. The derivation of the correction is our own arithmetic.
- The PyTorch rows of the bug table are described, not run.

## Browser list

1. `<optimiser-parts>`: ticks and four selects at 390 px and wide; "off the map" stays inside; both themes; start (0.5, −0.5) label inside the map.
2. The flow `adamw-one-step` with all parts off, all on, and a runaway run (rate 0.3, all off, step 50); both widths; the question at stop 5.
3. Harder 1 (20 runs of 1,000 steps, twice in the check) and Harder 2 (10,000 steps): time in Pyodide.
4. Hand notes and the summary note stay inside their pictures.
