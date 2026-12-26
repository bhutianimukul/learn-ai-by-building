# Claims: Project: a name generator with your tokenizer (2026-12-26)

All results come from code/_lib/name_kit.py (new; on top of names_lab.py, tokenizer.py and name_net.py, none of them changed) and code/2-language-models/project-name-generator.py, which asserts the numbers the lesson quotes. Run in terminal Python 3.14.3, about 15 seconds. The names are generated. No language model was run. No NumPy cell. The widget's copy of the logic gave the same pieces, ids, names and reports as the Python on 5,800 comparisons, and all 5,280 flow pictures (both widths) kept their labels inside (text width estimated).

## Claims and sources

| Claim in the lesson | Quote | Source |
|---|---|---|
| makemore | "takes one text file as input, where each line is assumed to be one training thing, and generates more things like it"; "autoregressive character-level language model, with a wide choice of models from bigrams all the way to a Transformer"; "sound name-like, but are not already existing names" | https://github.com/karpathy/makemore, README, opened 2026-12-26 |
| Tokenizer made apart from the model; glitch tokens | "The disconnect between tokenizer creation and model training in language models allows for specific inputs, such as the infamous SolidGoldMagikarp token, to induce unwanted model behaviour."; "nearly or entirely absent during model training"; "the prevalence of such tokens across a diverse set of models" | Land and Bartolo, https://arxiv.org/abs/2405.05417, 2024-05-08, abstract |
| nanochat's unit | "`val_bpb` (validation loss in vocab-size-invariant units of bits per byte)" | https://github.com/karpathy/nanochat, README, opened 2026-12-26 |
| Tokenizer changes perplexity | "the tokenization procedure has a direct impact on a model's perplexity which should always be taken into consideration when comparing different models" | https://huggingface.co/docs/transformers/perplexity, opened 2026-12-26 |

## Could not confirm

- "In practice people report the one-cut number": no source, so cut from the lesson on 2026-12-26.
- Whether 5 merges is the best number: only 0, 5, 10, 20, 40 and 80 were tried. Four merges with a slightly different list gave a lower number with one start. The lesson says so.

## Not run

- Nothing was run in a browser. In terminal Python a cell takes 0.2 to 1.7 seconds. Pyodide is slower: measure it.

## Browser list

1. `<name-desk>`: five size buttons, the range slider by keyboard, an empty box, a name with `p`, 390 px.
2. The flow `one-name-piece-by-piece`: both widths, the question at the last stop, a long name.
3. Seconds in Pyodide for "Step 2" (two trainings) and Experiment 2.
4. Step 4 writes to a temporary folder in Pyodide's own file system: check that it works.
5. The hand notes and the summary note stay inside their pictures.
