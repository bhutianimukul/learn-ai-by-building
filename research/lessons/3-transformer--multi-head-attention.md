# Claims sheet: 3-transformer/multi-head-attention

Written 2026-12-26. Pages were downloaded and read as text.

## Where the numbers come from

`code/3-transformer/multi-head-attention.py` asserts the numbers of the lesson. It uses `code/_lib/attention.py` unchanged. The second head's query matrix and W_O are chosen by hand. `d2-learn` really trains 12 or 24 numbers. No language model runs. Every cell except `g1-numpy` was run in terminal Python: starters fail, solutions pass, eleven wrong answers fail.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Formula | MultiHead(Q, K, V) = Concat(head1, ..., headh)W^O | arXiv 1706.03762, 3.2.2 |
| Why several | "With a single attention head, averaging inhibits this." | same |
| 8 heads, 64 numbers, cost | "h = 8 parallel attention layers"; "dk = dv = dmodel/h = 64"; "the total computational cost is similar to that of single-head attention with full dimensionality" | same |
| Number of heads | "single-head attention is 0.9 BLEU worse than the best setting, quality also drops off with too many heads"; Table 3 (A): 24.9, 25.5, 25.8 (base, 8), 25.8 (16), 25.4 (32) | same, 6.2 |
| The list of heads | `out = torch.cat([h(x) for h in self.heads], dim=-1)`; `out = self.dropout(self.proj(out))` | github.com/karpathy/ng-video-lecture, gpt.py, opened 2026-12-26 |
| The cut and the join | `.view(B, T, self.n_head, C // self.n_head).transpose(1, 2)`; `y.transpose(1, 2).contiguous().view(B, T, C)`; `assert config.n_embd % config.n_head == 0` | github.com/karpathy/nanoGPT, model.py, opened 2026-12-26 |
| BERT's heads | Head 8-10, direct objects attend to their verbs, 86.8%. Head 8-11, noun modifiers (e.g., determiners) attend to their noun, 94.3%. [SEP] "as a sort of no-op". 12 layers with 12 heads | arXiv 1906.04341 |
| Pruning | "pruning 38 out of 48 encoder heads results in a drop of only 0.15 BLEU" (English-Russian WMT) | arXiv 1905.09418, abstract |
| Pruning | "a large percentage of attention heads can be removed at test time without significantly impacting performance" | arXiv 1905.10650, abstract |

Ours: 1,769,472 + 589,824 = 2,359,296 parameters, and 12,582,912 cells in 12 score tables at 1,024 tokens.

## Could not confirm

- **NumPy.** Not installed on the author's machine. The cell `g1-numpy` was not run at all, and the page says so. It has no check. Its last line compares it with plain Python.
- The PyTorch lines were not run. That `view(B, h, T, size)` deals out the words was shown with a plain Python version of the same order of numbers.
- "Two heads that start equal stay equal": follows from equal slopes. Not run.
- Harder exercise 3 (three heads) was not run.
- Times in Pyodide were not measured. In terminal Python `d2-learn` takes 0.4 s.

## Browser list

- `<heads-board>` at 390 px and wide, both themes: four words, four and five questions, head 2 off, pictures side by side on wide screens.
- The flow `split-attend-join`: with two heads, with head 2 off, with the first word.
- `g1-numpy` with the real NumPy: the last line must say True.
- `d2-learn`: under 3 seconds in the page.
- The formula with KaTeX.
