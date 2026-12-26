# Claims: Embeddings and cosine similarity (2026-12-26)

All results come from code/_lib/word_space.py and code/2-language-models/embeddings-from-scratch.py, which asserts the numbers that the lesson quotes. The text is generated from 18 patterns (seed 1). No dataset and no trained vectors were used. No language model was run.

## Claims and sources

| Claim in the lesson | Quote | Source |
|---|---|---|
| Skip-gram: predict the words around a word | "predict words within a certain range before and after the current word" | Mikolov et al. 2013a, 3.2, https://arxiv.org/abs/1301.3781 |
| Speed | "it takes less than a day to learn high quality word vectors from a 1.6 billion words data set" | same, abstract |
| King and Queen | "vector("King") - vector("Man") + vector("Woman") results in a vector that is closest to the vector representation of the word Queen" | same, introduction (citing earlier work) |
| Real against invented | "the task is to distinguish the target word from draws from the noise distribution using logistic regression, where there are k negative samples for each data sample" (symbols left out here) | Mikolov et al. 2013b, 2.2, https://arxiv.org/abs/1310.4546 |
| How many fakes | "values of k in the range 5–20 are useful for small training datasets, while for large datasets the k can be as small as 2–5" | same |
| Power 3/4 | "the unigram distribution U(w) raised to the 3/4rd power (i.e., U(w)^3/4/Z) outperformed significantly the unigram and the uniform distributions" | same |
| Dropping frequent words | "sub-sampling of frequent words during training results in a significant speedup (around 2x - 10x), and improves accuracy of the representations of less frequent words" | same, introduction |
| 300 numbers | "As before, we used vector dimensionality 300 and context size 5." | same, section 4 |
| GPT-2 small table | `"vocab_size": 50257`, `"n_embd": 768`; the product 38,597,376 is ours | https://huggingface.co/openai-community/gpt2/blob/main/config.json |
| 124 million, `wte = nn.Embedding(...)` | `'gpt2': dict(n_layer=12, n_head=12, n_embd=768),  # 124M params` | https://github.com/karpathy/nanoGPT/blob/master/model.py |
| "I love this movie" at about 0.70 | from this site's own lesson 0-start/embeddings-map and its catch-up card | not run again |

## Could not confirm

- That tokens with the same continuations get similar rows in a language model: argued from the training signal, not measured here. The lesson says "related".
- "Re-embedding only new documents is a classic outage", and the bias and rare-token points under In production: general advice, no source quoted. The cosine of 0.388 across two runs is measured.

## Browser list

1. `<word-table>`: 1,000 examples at a time, to the end, start over, new random start, each word of the select; 390 px; the slanted labels above the grid are not cut off (`horse`, `bread`, `juice`, `water`, `train`).
2. The flow `two-rows-move` before and after training, both widths, and the question at stop 4.
3. Training cells: 0.25 s for one run in terminal Python. Seconds in Pyodide? Experiment 1 trains two tables, the "Harder 2" cell one.
4. Hand notes stay inside their pictures.
