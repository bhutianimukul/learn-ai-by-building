# Claims sheet: 2-language-models/rnns-and-lstms

Written 2026-12-26. Every page below was opened on that date and read as plain text (arXiv papers in their ar5iv copies; dates from the arXiv abstract pages; the abstracts of 1997 and 2000 from the Europe PMC record).

## Where the numbers come from

`code/_lib/memory_lab.py`, and the made-up names of `code/_lib/names_lab.py`. Every number is printed by a cell or asserted in `code/2-language-models/rnns-and-lstms.py`. Both backward passes were compared with nudging for every weight of a small network (difference below 1e-10). The widget's port was compared with the Python on 12 settings, 1,008 numbers: largest relative difference 2e-12.

**Not run here: the cell `d3-numpy`** (NumPy is not installed on this machine). The page says so. Its check compares it with the plain Python version, so CI will show whether it is right.

## Claims and sources

| Claim in the lesson | Quote | Source |
|---|---|---|
| LSTM, 1997, over 1,000 steps | "LSTM can learn to bridge minimal time lags in excess of 1000 discrete-time steps by enforcing constant error flow"; "Our experiments with artificial data" | https://doi.org/10.1162/neco.1997.9.8.1735, abstract |
| The forget gate came in 2000 | "Without resets, the state may grow indefinitely"; "a novel, adaptive 'forget gate'" | https://doi.org/10.1162/089976600300015015, abstract |
| Bias of 1 | "We found that adding a bias of 1 to the LSTM's forget gate closes the gap between the LSTM and the GRU." | https://proceedings.mlr.press/v37/jozefowicz15.html, abstract |
| The four parts of an LSTM | input, forget, cell and output gates | https://docs.pytorch.org/docs/2.16/generated/torch.nn.LSTM.html |
| Reversing the source | "reversing the order of the words in all source sentences (but not target sentences) improved the LSTM's performance markedly, because doing so introduced many short term dependencies" | https://arxiv.org/abs/1409.3215, abstract |
| Four layers, 1,000 cells | "deep LSTMs with 4 layers, with 1000 cells at each layer" | same, 3.4 |
| The bottleneck | "we conjecture that the use of a fixed-length vector is a bottleneck" | https://arxiv.org/abs/1409.0473, abstract |
| Quality and length | "RNNencdec dramatically drops as the length of the sentences increases"; "shows no performance deterioration even with sentences of length 50 or more" | same, 5.1 |
| Standard for text | "have been firmly established as state of the art approaches in sequence modeling" | https://arxiv.org/abs/1706.03762, 1 |
| No parallel training | "This inherently sequential nature precludes parallelization within training examples" | same |
| Windows of 25 letters | `seq_length = 25 # number of steps to unroll the RNN for` | https://gist.github.com/karpathy/d4dee566867f8291f086 |
| Mamba is recurrent | "Selective SSMs, and by extension the Mamba architecture, are fully recurrent models"; "scaling linearly in sequence length" | https://arxiv.org/abs/2312.00752 |
| State space models train in parallel | "To avoid the sequential recurrence ... it can still be parallelized with a work-efficient parallel scan algorithm" | https://arxiv.org/abs/2312.00752 |

## Could not confirm

- The full texts of the 1997, 2000 and 2015 papers were not read, only their abstracts.
- "Small models on streams, for example sensors": a general statement without a source.
- The PyTorch row of the bug table (`detach()`) is described, not run.

## Browser list

1. `<memory-fade>`: all 12 settings at 390 px and wide, both themes. The names RNN and LSTM must not cover the lines where the two cross (weights 3, forget bias 3).
2. The flow `correction-walks-back`, both widths, seven columns at 360 units; the question at stop 4.
3. The cell `d3-numpy`: starter fails, solution passes.
4. Times in Pyodide: Step 4 (0.6 s in terminal Python), Experiment 1 (1.3 s), Experiment 2 (0.5 s).
5. Hand notes stay inside their pictures.
