# Claims: An MLP language model (2026-12-26)

All results come from code/_lib/names_lab.py, code/_lib/name_net.py and code/2-language-models/mlp-language-model.py, which asserts the numbers the lesson quotes. Run in terminal Python 3.14.3. The names are generated (see the bigram claims sheet). No language model was run. No NumPy cell in this lesson.

## Claims and sources

| Claim in the lesson | Quote | Source |
|---|---|---|
| Curse of dimensionality | "a word sequence on which the model will be tested is likely to be different from all the word sequences seen during training" | Bengio et al. 2003, abstract, https://www.jmlr.org/papers/volume3/bengio03a/bengio03a.pdf, JMLR 3, 1137–1155, published 2/03 |
| The cat and the dog | "having seen the sentence “The cat is walking in the bedroom” in the training corpus should help us generalize to make the sentence “A dog was running in a room” almost as likely" | same, section 1 |
| The design | "y = b +W x +U tanh(d + Hx)" and "x is the word features layer activation vector, which is the concatenation of the input word features from the matrix C". Direct connections W are optional; ours has none | same, section 2, eq. 1 |
| Brown vocabulary | "the vocabulary size to \|V\| = 16, 383" | same, 4.1 |
| 24% | "a test perplexity difference of about 24% on Brown and about 8% on AP News, when taking the MLP versus the n-gram that worked best on the validation set" | same, 4.2 |
| 3 weeks | "we ran only 5 epochs (over 3 weeks using 40 CPUs)" | same, 4.2 |
| Mixing helps | "mixing the output probabilities of the neural network with the interpolated trigram always helps to reduce perplexity"; "make errors ... in different places" | same, 4.2 |
| Karpathy's network | block_size 3, `C = torch.randn((27, 10))`, hidden 200, 11897 parameters, 200,000 steps, batch 32, printed losses 2.1260 (train) and 2.1701 (dev) | https://github.com/karpathy/nn-zero-to-hero, lectures/makemore/makemore_part2_mlp.ipynb |
| makemore has this model | "MLP, following Bengio et al. 2003" | https://github.com/karpathy/makemore, README |

## Could not confirm

- Date and length of the makemore part 2 video: the page gave only its title. The resource says "opened". The video was not watched; the notebook was read.
- "Real training averages many examples because the hardware does them together": general knowledge, no source quoted.
- Results after 20 passes depend on rounding (seen here: 1.695, 1.696, 1.702, and 1.690 in the JavaScript copy). The lesson says "about".

## Not run

- Nothing was run in a browser. Terminal Python trains one pass in about 0.5 s. Pyodide is slower: measure it.

## Browser list

1. `<net-writer>`: the four training buttons (20 passes takes about 0.6 s in Node), an empty box, letters our names do not use, 390 px.
2. The flow `three-letters-through-a-net`: both widths, the question at the third stop, with `mos` (no training example: 4 stops) and with `ill` (6 stops).
3. Seconds in Pyodide for "Step 4", "Experiment 1", "Experiment 2" (two trainings each in the experiments) and "Harder 2".
4. The hand note and the summary note stay inside their pictures.
