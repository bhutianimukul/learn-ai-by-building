# Claims sheet: 1-neural-networks/a-neuron

Sources opened 2026-12-26, fetched as raw files or page text. All other numbers on the page come from `code/_lib/one_neuron.py` and are asserted in `code/1-neural-networks/a-neuron.py`.

| Claim in the lesson | Quote or value | Source |
|---|---|---|
| XOR and the backlash | "Critics including Marvin Minsky pointed out several of the flaws of the linear model family, such as its inability to learn the XOR function, which led to a backlash against the entire neural network approach." | https://www.deeplearningbook.org/contents/mlp.html (2016) |
| Networks and the brain | "loosely inspired by neuroscience"; "It is best to think of feedforward networks as function approximation machines" | same |
| A neuron in micrograd is weights, a bias and an activation | `act = sum((wi*xi for wi,xi in zip(self.w, x)), self.b)` then `relu()` | https://github.com/karpathy/micrograd/blob/master/micrograd/nn.py |
| Keys are pattern detectors | "feed-forward layers act as pattern detectors over the input across all layers" / "the key vectors K in feed-forward layers act as pattern detectors over the input sequence" | https://arxiv.org/abs/2012.14913 (2020-12-29) |
| 16 layers, 4,096 per layer, 160 sampled | "a 16-layer transformer language model", "d = 1024 and dm = 4096", "We randomly sample 10 keys per layer (160 in total)" | same, section 3.1 |
| Who described the patterns, and what they found | "We let human experts (NLP graduate students) annotate the top-25 prefixes"; "Experts were able to identify at least one pattern for every key, with an average of 3.6 identified patterns per key" | same, sections 3.1 and 3.2 |
| The examples | Table 1: Ends with "substitutes"; Ends with a time range; TV shows | same |
| SmolLM2-135M sizes | `hidden_size` 576, `intermediate_size` 1536, `num_hidden_layers` 30, `hidden_act` silu | https://huggingface.co/HuggingFaceTB/SmolLM2-135M/blob/main/config.json |
| Two dot products per hidden neuron | `self.down_proj(self.act_fn(self.gate_proj(x)) * self.up_proj(x))`; `bias=config.mlp_bias` | https://github.com/huggingface/transformers/blob/main/src/transformers/models/llama/modeling_llama.py |
| nanoGPT sizes | `n_layer` 12, `n_embd` 768, `4 * config.n_embd`, `nn.GELU()`, `bias: bool = True` | https://github.com/karpathy/nanoGPT/blob/master/model.py |

## Could not confirm

- SmolLM2's config does not name `mlp_bias`. "No bias" is confirmed by arithmetic: without any biases the parts add up to exactly 134,515,008 (see `code/1-neural-networks/an-mlp.py`, step 7).
- The micrograd video was not watched. Its chapter list was read from the video's description.

## Browser list

- `<neuron-bench>` at 1280 and 390 px: sliders with the keyboard, the plot, the red rings, the table inside the box.
- In Play, AND with b moved to −1.5 shows 4 of 4.
- Flow `neuron-pass`: wide and narrow, after training, and with XOR near zero (the "hardly changes" line).
- Hand notes: the filled dots in both themes. The three Harder and Break it cells run in Pyodide.
