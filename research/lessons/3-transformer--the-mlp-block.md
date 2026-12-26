# Claims sheet: 3-transformer/the-mlp-block

Written 2026-12-26. Pages were downloaded and read as text on that day.

## Where the numbers come from

`code/_lib/feed_forward.py`: the four words as they leave the last lesson's Step 1, with an empty fourth position, and neurons chosen by hand. `code/3-transformer/the-mlp-block.py` asserts the lesson's numbers. Every cell was run in terminal Python: solution, starter and two to four wrong answers. The JavaScript copy in `widgets/the-mlp-block.js` was compared with Python on 600 settings (largest gap 4e-8, from its erf series). The race trains blocks of 28 numbers on 40 points with five starts; the cell shows two. No language model runs.

`feed_forward(X, keys, values, bias, act, shift)`, `swiglu(X, keys, gates, values)` and `gelu` are meant for reuse in assembling-a-gpt. `shift` is the bias of the second matrix. values has the shape (hidden, d).

## Claims

| Claim | Quote | Source |
|---|---|---|
| The 2017 form | "applied to each position separately and identically"; FFN(x) = max(0, xW1 + b1)W2 + b2; 512 and 2048 | arXiv 1706.03762, 3.3 |
| SwiGLU, no bias | "FFN_SwiGLU(x, W, V, W2) = (Swish1(xW) ⊗ xV)W2"; "we omit the bias terms" | arXiv 2002.05202, section 2 |
| Two thirds | "we reduce the number of hidden units … by a factor of 2/3"; 3072 → 2048 | same, 2 and 3.1 |
| The table | 524,288 steps: ReLU 1.677, GELU 1.679, Swish 1.683, Bilinear 1.648, GEGLU 1.633, SwiGLU 1.636. "Heldout-set log-perplexity", matched parameters | same, Table 1 |
| Nobody knows why | "We offer no explanation as to why these architectures seem to work; we attribute their success, as all else, to divine benevolence." | same, section 4 |
| GELU | xΦ(x); approximation 0.5x(1 + tanh[√(2/π)(x + 0.044715x³)]) | arXiv 1606.08415 |
| GPT-2 uses the approximation | `return 0.5*x*(1+tf.tanh(np.sqrt(2/np.pi)*(x+0.044715*tf.pow(x, 3))))` | github.com/openai/gpt-2, src/model.py |
| Its Hugging Face name | `"activation_function": "gelu_new"` | huggingface.co/openai-community/gpt2, config.json |
| PyTorch | GELU: `approximate: str = "none"`, or `'tanh'` | github.com/pytorch/pytorch, torch/nn/modules/activation.py |
| nanoGPT's block | `c_fc` 4 × n_embd, `nn.GELU()`, `c_proj`, dropout | github.com/karpathy/nanoGPT, model.py |
| Llama 3's block | `return self.w2(F.silu(self.w1(x)) * self.w3(x))`; `hidden_dim = int(2 * hidden_dim / 3)`; `multiple_of`; `bias=False` | github.com/meta-llama/llama3, llama/model.py |
| SmolLM2-135M | `hidden_act: silu`, `hidden_size: 576`, `intermediate_size: 1536` | its config.json |
| Reading it as memory | "each key correlates with textual patterns in the training examples"; "lower layers tend to capture shallow patterns, while upper layers learn more semantic ones" | arXiv 2012.14913, abstract |

The 59% for SmolLM2 comes from the live lesson an-mlp.

## Could not confirm

- Where the factor 4 comes from: the 2017 paper states the sizes without a derivation. The page says so.
- How long `d0-race` takes in Pyodide. In terminal Python it is about 0.7 seconds on a busy machine.
- That "SwiGLU against ReLU" holds for today's large models at equal cost: only the 2020 paper was read.
- No NumPy cell in this lesson.

## Browser list

- `<fact-bench>` at 390 px and wide, both themes: words, three sliders, four activations, the dot at the edge of the picture.
- The flow `one-word-through` with **No bend** and with large negative weights.
- The time of `d0-race`.
