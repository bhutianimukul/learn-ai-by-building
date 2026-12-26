# Claims sheet: 1-neural-networks/regularisation-and-dropout

Written 2026-12-26. Every page below was opened on that date and read as plain text. The arXiv papers were read in their ar5iv copies.

## Where the numbers come from

The build log and the network are the ones of the overfitting lesson (same seeds, copied into `code/_lib/two_brakes.py`). Every number is asserted in `code/1-neural-networks/regularisation-and-dropout.py`; the 20-log comparison runs with `--logs`. No language model was run.

## Claims and sources

| Claim in the lesson | Quote | Source |
|---|---|---|
| Dropout prevents co-adaptation | "This prevents units from co-adapting too much." | Srivastava et al. 2014, abstract, https://jmlr.org/papers/volume15/srivastava14a/srivastava14a.pdf |
| In the paper p is the chance to be kept | "each unit is retained with a fixed probability p independent of other units" | same, section 1 |
| Inputs are kept more often | "For the input units, however, the optimal probability of retention is usually closer to 1 than to 0.5." | same |
| Scaling at test time, or 1/p during training | "Another way to achieve the same effect is to scale up the retained activations by multiplying by 1/p at training time and not modifying the weights at test time." | same, section 10 |
| Slower | "A dropout network typically takes 2-3 times longer to train than a standard neural network of the same architecture." | same, conclusion |
| Digits: 1.60 to 1.35 | "achieve an error of about 1.60% (Simard et al., 2003). With dropout the error reduces to 1.35%." | same, 6.1.1 |
| Comparison of methods | Table 9: L2 1.62, Dropout + L2 1.25, Dropout + Max-norm 1.05 | same |
| Thinned networks share weights, full network as average | "it is easy to approximate the effect of averaging the predictions of all these thinned networks" | same, abstract |
| L2 is weight decay for SGD, not for Adam | "equivalent for standard stochastic gradient descent (when rescaled by the learning rate), but as we demonstrate this is not the case for adaptive gradient algorithms, such as Adam" | https://arxiv.org/abs/1711.05101 |
| Steep weights pay less | "weights that tend to have large gradients in f do not get regularized as much as they would with decoupled weight decay" | same |
| Biases left out | "regularizing the bias parameters can introduce a significant amount of underfitting" | Deep Learning, 7.1, https://www.deeplearningbook.org/contents/regularization.html |
| GPT-3 | "All models use weight decay of 0.1 to provide a small amount of regularization" | https://arxiv.org/abs/2005.14165, appendix B |
| PaLM | "The model was trained without dropout, although dropout of 0.1 is used for finetuning in most cases." | https://arxiv.org/abs/2204.02311, section 5 |
| Transformer | "For the base model, we use a rate of P_drop = 0.1." | https://arxiv.org/abs/1706.03762, 5.4 |
| nanoGPT | `dropout = 0.0 # for pretraining 0 is good, for finetuning try 0.1+`, `weight_decay = 1e-1`, `learning_rate = 6e-4`, `max_iters = 600000` | train.py, https://github.com/karpathy/nanoGPT |
| nanoGPT decays 2D tensors only | "all weight tensors in matmuls + embeddings decay, all biases and layernorms don't" | model.py, same |
| PyTorch p is the chance of zero, scaled in training | "randomly zeroes some of the elements of the input tensor with probability p"; "during evaluation the module simply computes an identity function" | https://docs.pytorch.org/docs/2.16/generated/torch.nn.Dropout.html |
| PyTorch AdamW default decay | "weight_decay (float, optional) – weight decay coefficient (default: 1e-2)" | https://docs.pytorch.org/docs/2.16/generated/torch.optim.AdamW.html |
| SmolLM2-135M | `"attention_dropout": 0.0` | config.json, https://huggingface.co/HuggingFaceTB/SmolLM2-135M |

## Could not confirm

- The reason for little dropout in pretraining is common reasoning. The lesson tags it as inferred.
- No PyTorch code was run.

## Browser list

1. `<brake-bench>`: both selects, the redraw, the three-line legend at 390 px.
2. The flow `thin-and-shrink` with brakes off and on, both widths, the question at step 3.
3. Step 3's four trainings in Pyodide: how many seconds?
4. Hand notes stay inside their pictures.
