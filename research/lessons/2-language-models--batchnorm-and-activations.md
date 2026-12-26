# Claims sheet: 2-language-models/batchnorm-and-activations

Written 2026-12-26. Every page below was opened on that date and read as plain text (arXiv papers in their ar5iv copies; dates from the arXiv abstract pages).

## Where the numbers come from

`code/_lib/norm_lab.py`, one network of five hidden layers. Every number in the lesson is printed by a cell or asserted in `code/2-language-models/batchnorm-and-activations.py`. All cells are plain Python and were run in terminal Python. The backward pass was compared with nudging for ten weights, gains and shifts (difference below 1e-10). The widget's port was compared with the Python on 72 settings, 1,152 numbers: largest relative difference 0.000004, after 60 steps of the saturated network. PyTorch was not run.

## Claims and sources

| Claim in the lesson | Quote | Source |
|---|---|---|
| 14 times fewer steps | "Batch Normalization achieves the same accuracy with 14 times fewer training steps"; other changes: "Increase learning rate", "Remove Dropout" | https://arxiv.org/abs/1502.03167, abstract and 4.2.1 |
| Stored statistics for serving | "we want the output to depend only on the input, deterministically"; "using the population, rather than mini-batch, statistics" | same, 3.1 |
| Internal covariate shift | "We refer to the change in the distributions of internal nodes of a deep network, in the course of training, as Internal Covariate Shift" | same, 2 |
| Acts against overfitting | "we found that it can be either removed or reduced in strength" (dropout) | same, 3.4 |
| The later explanation | "such distributional stability of layer inputs has little to do with the success of BatchNorm"; "makes the optimization landscape significantly smoother" | https://arxiv.org/abs/1805.11604, abstract |
| Layer norm: reasons | "the effect of batch normalization is dependent on the mini-batch size and it is not obvious how to apply it to recurrent neural networks"; "performs exactly the same computation at training and test times"; "appears to require different statistics for different time-steps" | https://arxiv.org/abs/1607.06450 |
| LLaMA | "we normalize the input of each transformer sub-layer, instead of normalizing the output. We use the RMSNorm normalizing function" | https://arxiv.org/abs/2302.13971, 2.2 |
| RMSNorm subtracts no mean | "we hypothesize that re-centering invariance in LayerNorm is dispensable and propose root mean square layer normalization" | https://arxiv.org/abs/1910.07467, abstract |
| PyTorch defaults | "The running estimates are kept with a default momentum of 0.1"; "the elements of γ are set to 1 and the elements of β are set to 0"; variance "via the biased estimator", moving average "via the unbiased estimator" | https://docs.pytorch.org/docs/2.16/generated/torch.nn.BatchNorm1d.html |
| 0.97 as the limit for flat | `(t.abs() > 0.97).float().mean()*100` | notebook of makemore part 3, link in the lesson |
| 0.001 as the healthy step ratio | "these ratios should be ~1e-3, indicate on plot" | same |

## Could not confirm

- The table "What to log" gives rules of thumb. Only the last row has a source; the others describe this lesson's runs.
- The PyTorch rows of the bug table are described, not run.

## Browser list

1. `<layer-xray>`: all 24 settings at 390 px and wide, both themes. The words "collapsed" and "saturated" sit under the slope column.
2. The flow `one-neuron-one-batch`: five steps, both widths; with ReLU, too large, 60 steps, no normalisation it shows a plain message in place of the drawing.
3. Step 4 and both experiments train for 60 or 120 steps (0.5 to 1 second in terminal Python): how long in Pyodide?
4. Hand notes stay inside their pictures.
