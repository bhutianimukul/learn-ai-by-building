# Claims sheet: 1-neural-networks/an-mlp

Sources opened 2026-12-26, fetched as raw files or page text. All other numbers come from `code/_lib/small_mlp.py` and are asserted in `code/1-neural-networks/an-mlp.py`.

| Claim in the lesson | Quote or value | Source |
|---|---|---|
| The hand-made XOR network | Equations 6.4 to 6.6: W all ones, c = [0, −1], w = [1, −2], b = 0, with max{0, ·} | https://www.deeplearningbook.org/contents/mlp.html (2016), section 6.1 |
| Universal approximation, and its limit | "We are not guaranteed, however, that the training algorithm will be able to learn that function." | same, section 6.4.1 |
| Deeper networks | "Deeper networks are often able to use far fewer units per layer and far fewer parameters … but they also tend to be harder to optimize." | same, section 6.4 |
| The feed-forward formula | FFN(x) = max(0, xW1 + b1)W2 + b2, "applied to each position separately and identically"; 512 in and out, inner layer 2048 | https://arxiv.org/abs/1706.03762, section 3.3 |
| "two-thirds" | "Feed-forward layers constitute two-thirds of a transformer model's parameters" | https://arxiv.org/abs/2012.14913 (2020-12-29), abstract |
| Keys and values | "each key correlates with textual patterns in the training examples, and each value induces a distribution over the output vocabulary" | same |
| nanoGPT's block | `4 * config.n_embd`, `n_embd` 768, bias on by default | https://github.com/karpathy/nanoGPT/blob/master/model.py |
| SmolLM2-135M's block | 576, 1536, 30 layers; `down_proj(act_fn(gate_proj(x)) * up_proj(x))` | its config.json and transformers' modeling_llama.py |
| 59% | The script adds up every part from the config, with no biases, and reaches 134,515,008 exactly, the count the site already uses | our arithmetic |
| micrograd's demo | `make_moons(n_samples=100, noise=0.1)`, `MLP(2, [16, 16, 1])`, 337 parameters, 100 steps, saved output from 50.0% to 100.0% | https://github.com/karpathy/micrograd, demo.ipynb |
| Layer counting | "2-layer neural network" and "two 16-node hidden layers" | same, README.md |

## Could not confirm

- The NumPy cell (`d3-numpy`) was not run: no NumPy on this machine. The lesson says so. CI installs NumPy and will run it.
- The time of the training cells in a browser. In terminal Python the longest takes about two seconds.

## Browser list

- `<mlp-bench>` at 1280 and 390 px: the buttons, the switch, the slider with the keyboard, the grey area after training, both themes.
- Flow `mlp-pass` with 1, 4 and 16 hidden neurons, activation on and off, wide and narrow.
- The NumPy cell: it must print "same as the loops: True".
- Step 3 and Harder 1: how long they take in Pyodide.
- The second hand note (points before and after the hidden layer).
