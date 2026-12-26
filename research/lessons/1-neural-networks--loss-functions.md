# Claims: Loss

All pages opened 2026-12-26.

| Claim | Quote | Source |
|---|---|---|
| Squared error leads to the mean, absolute error to the median | "would give a function that predicts the mean of y for each value of x"; "yields a function that predicts the median value of y for each x" | Goodfellow et al., ch. 6, https://www.deeplearningbook.org/contents/mlp.html (2016) |
| Squared error is a poor fit for saturating outputs | "This is one reason that the cross-entropy cost function is more popular than mean squared error or mean absolute error" | same |
| Squared error comes from a bell curve | "we recover the mean squared error cost ... up to a scaling factor of 1/2 and a term that does not depend on θ" | same |
| CrossEntropyLoss wants raw scores, skips −100, averages over what is left | "unnormalized logits for each class"; `ignore_index = -100`; "the loss is averaged over non-ignored targets"; `label_smoothing = 0.0` | https://docs.pytorch.org/docs/2.16/generated/torch.nn.CrossEntropyLoss.html |
| MSELoss averages over all elements | "The mean operation still operates over all the elements, and divides by N" | https://docs.pytorch.org/docs/2.16/generated/torch.nn.MSELoss.html |
| Huber loss | "less sensitive to outliers than MSELoss" | https://docs.pytorch.org/docs/2.16/generated/torch.nn.HuberLoss.html |
| nanoGPT's loss line | `loss = F.cross_entropy(logits.view(-1, logits.size(-1)), targets.view(-1), ignore_index=-1)` | https://github.com/karpathy/nanoGPT/blob/master/model.py |
| TRL can charge the assistant only | "loss is computed only on the assistant responses, ignoring user or system messages"; `assistant_only_loss : bool = False` | https://huggingface.co/docs/trl/sft_trainer (version list: 1.20.0) |
| A diffusion model trained with squared error | "The training objective of the model is to predict the noise added to the image"; `loss = F.mse_loss(noise_pred, noise)` | https://huggingface.co/docs/diffusers/tutorials/basic_training |
| Wild card: average of averages | "the total loss across all batches in a gradient accumulation step divided by the total number of all non padding tokens in those batches. This is not the same as the average of the per-batch loss values." | https://huggingface.co/blog/gradient_accumulation (2024-10-16) |

Everything else on the page is computed by `code/1-neural-networks/loss-functions.py` from made-up data.

## Could not confirm

- Which losses closed vendors use, and their values. The lesson says nothing about them.
- How large the wrong average was in real training runs. The post gives no number, and the card says so.

## Browser list

1. `<loss-bench>` at 390 px and wide, both themes: the two bar columns, the sliders by keyboard.
2. Flow `who-owns-the-loss`: marks and labels when guess, mean and median are close together, and with the slowest reply at 0 and at 120.
3. KaTeX in "How it looks in a paper".
4. All eight cells in Pyodide. Experiment 2 tries 60,001 answers for each loss: check that it stays quick.
