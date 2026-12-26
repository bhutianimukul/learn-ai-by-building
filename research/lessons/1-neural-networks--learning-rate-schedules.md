# Claims sheet: 1-neural-networks/learning-rate-schedules

Written 2026-12-26. Every page below was opened on that date and read as plain text. The arXiv papers were read in their ar5iv copies.

## Where the numbers come from

The data is made up in `code/_lib/rate_plan.py`. Every number is asserted in `code/1-neural-networks/learning-rate-schedules.py`; the comparisons over 40 and 60 starting networks run with `--starts`. The counts of exploded runs did not change when all starting weights were scaled by 1 + 1e-10. No language model was run.

## Claims and sources

| Claim in the lesson | Quote | Source |
|---|---|---|
| Cosine with warm restarts | "each restart the learning rate is initialized to some value and is scheduled to decrease"; "requires 2× to 4× fewer epochs than the currently-used learning rate schedule schemes" | SGDR, https://arxiv.org/abs/1608.03983 |
| LR range test | "It is a 'LR range test'; run your model for several epochs while letting the learning rate increase linearly between low and high LR values." The lesson's finder multiplies the rate by a fixed factor instead | Smith, https://arxiv.org/abs/1506.01186, 3.3 |
| Warmup for large batches | "the linear scaling rule breaks down when the network is changing rapidly, which commonly occurs in early stages of training"; "a transition out of the low learning rate warmup phase can cause the training error to spike" | Goyal et al., https://arxiv.org/abs/1706.02677, 2.2 |
| Removing warmup | "removing the warmup stage increases the training loss from 3 to around 10" | Liu et al., https://arxiv.org/abs/1908.03265 |
| No guarantee | "there is neither guarantee that warmup would bring consistent improvements for various machine learning settings nor guidance on how we should conduct warmup" | same |
| Transformer | "increasing the learning rate linearly for the first warmup_steps training steps, and decreasing it thereafter proportionally to the inverse square root of the step number. We used warmup_steps = 4000." | https://arxiv.org/abs/1706.03762, 5.3 |
| GPT-3 | "we use cosine decay for learning rate down to 10% of its value, over 260 billion tokens"; "There is a linear LR warmup over the first 375 million tokens." | https://arxiv.org/abs/2005.14165, appendix B |
| Llama 3 405B | "AdamW with a peak learning rate of 8 × 10^-5, a linear warm up of 8,000 steps, and a cosine learning rate schedule decaying to 8 × 10^-7 over 1,200,000 steps" | https://arxiv.org/abs/2407.21783, 3.4.1 |
| Small experiments misled | "The initial learning rate was determined based on small-scale experiments. However, these findings did not generalize well to very long training schedules" (image part of the model) | same |
| nanoGPT | `learning_rate = 6e-4`, `warmup_iters = 2000`, `lr_decay_iters = 600000`, `min_lr = 6e-5`, function `get_lr` | https://github.com/karpathy/nanoGPT/blob/master/train.py |
| nanoGPT fine-tuning | `# finetune at constant LR`, `learning_rate = 3e-5`, `decay_lr = False`, `max_iters = 20` | config/finetune_shakespeare.py, same repository |
| PyTorch order | "If you use the learning rate scheduler (calling scheduler.step()) before the optimizer's update (calling optimizer.step()), this will skip the first value of the learning rate schedule." | https://docs.pytorch.org/docs/2.16/optim.html |

## Could not confirm

- GPT-3's peak rate was not looked up. The table says so.
- No PyTorch code was run. The resume bug and the accumulation bug are described, not run.

## Browser list

1. `<rate-lab>`: all four selects; the planned length is disabled for a constant shape; an exploding run (constant, 0.1); 390 px.
2. The flow `one-run-five-stops` for constant, cosine, an exploded run and a plan of 500; both widths; the question at stop 4.
3. Experiment 1 trains 24 networks: how many seconds in Pyodide?
4. Hand notes stay inside their pictures.
