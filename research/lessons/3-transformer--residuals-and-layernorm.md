# Claims sheet: 3-transformer/residuals-and-layernorm

Written 2026-12-26. Pages were downloaded and read as text on that day.

## Where the numbers come from

`code/_lib/residual_stack.py`: tanh layers with random weights, fixed seeds. `code/3-transformer/residuals-and-layernorm.py` asserts the main numbers and prints the rest. Every cell was run in terminal Python: solution, starter and two or three wrong answers. `widgets/residual-logic.js` is a copy, compared with Python on 300 stacks (largest relative gap 2e-12). No language model runs. Training results are for one tiny task and three random starts, and the page says so.

`layer_norm`, `rms_norm`, `add`, `pre_norm(X, part, norm)` and `post_norm` are meant for reuse in assembling-a-gpt.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Deeper plain networks train worse | "The deeper network has higher training error, and thus test error" | arXiv 1512.03385, Figure 1 |
| Not vanishing slopes | "We argue that this optimization difficulty is unlikely to be caused by vanishing gradients. These plain networks are trained with BN" | same, section 4.1 |
| Post-norm in 2017 | "the output of each sub-layer is LayerNorm(x + Sublayer(x))"; "all sub-layers … produce outputs of dimension dmodel = 512" | arXiv 1706.03762, 3.1 |
| GPT-2 moved it | "Layer normalization … was moved to the input of each sub-block"; "an additional layer normalization was added after the final self-attention block"; weights of residual layers scaled "by a factor of 1/√N where N is the number of residual layers" | GPT-2 paper, 2.3 |
| Layer norm | "we also give each neuron its own adaptive bias and gain"; "performs exactly the same computation at training and test times" | arXiv 1607.06450 |
| Warm-up | "the expected gradients of the parameters near the output layer are large"; Pre-LN "gradients are well-behaved at initialization"; "motivates us to remove the warm-up stage" | arXiv 2002.04745, abstract |
| RMSNorm | "re-centering invariance in LayerNorm is dispensable"; "comparable performance against LayerNorm but reduces the running time by 7%∼64% on different models" | arXiv 1910.07467, abstract |
| The block in code | `x = x + self.attn(self.ln_1(x))`; `x = x + self.mlp(self.ln_2(x))`; `ln_f`; `bias` option; 768 numbers, 12 layers | github.com/karpathy/nanoGPT, model.py |
| Llama 3 | `class RMSNorm` with a weight and no bias; `h = x + self.attention(self.attention_norm(x), …)`; a final `self.norm` | github.com/meta-llama/llama3, llama/model.py |

Ours: 25 norms and 38,400 weights; the 4,096 roads; the formula for the blame through layer norm (checked by nudging on three rows).

## Could not confirm

- "about 124 million" for GPT-2 small is taken from the site's own resource entry (Transformer Explainer), not counted here.
- How long `s5-learn`, `b1-cell` and `b2-cell` take in Pyodide. In terminal Python each is about half a second on a busy machine.
- No NumPy cell in this lesson. The line about `x.mean()` was not run in NumPy.

## Browser list

- `<block-tower>` at 390 px and wide, both themes: five buttons, two sliders by keyboard, 2 and 24 layers.
- The flow `there-and-back` with plain, pre-norm, 2 layers, and 24 layers with weight size 3.
- The time of the three training cells.
- The KaTeX formula in Go deeper.
