# Claims: Perplexity (2026-12-26)

All results about names come from code/_lib/names_lab.py, code/_lib/name_net.py and code/2-language-models/perplexity.py, which asserts the numbers the lesson quotes. Run in terminal Python 3.14.3. No language model was run, and no NumPy is used.

## Claims and sources

| Claim in the lesson | Quote | Source |
|---|---|---|
| Definition | "the inverse probability of the test set (one over the probability of the test set), normalized by the number of words (or tokens)"; eq. 3.14 | Jurafsky and Martin, ch. 3, draft of August 19, 2026, 3.3, https://web.stanford.edu/~jurafsky/slp3/3.pdf |
| Three colours, 3 and 1.89 | "P(red) = 0.8 P(green) = 0.1 P(blue) = 0.1"; "0.04096^(−1/5) = 0.527^(−1) = 1.89" | same, 3.3.1, eq. 3.18 to 3.21 |
| 0.528 (the book prints 0.527) | our arithmetic: 0.04096 ** 0.2 = 0.5278 | computed |
| WSJ | "38 million words from the Wall Street Journal newspaper"; "1.5 million word test set"; "Unigram Bigram Trigram / 962 170 109" | same, 3.3 |
| Test text kept out | "without any knowledge of the test set, or else the perplexity will be artificially low" | same |
| Vocabularies | "only comparable if they use identical vocabularies" | same |
| Not the task | "An (intrinsic) improvement in perplexity does not guarantee an (extrinsic) improvement"; "should be confirmed by an end-to-end evaluation on a real task" | same |
| exp of the loss | "Perplexity is defined as the exponentiated average negative log-likelihood of a sequence" | https://huggingface.co/docs/transformers/perplexity |
| Tokenization | "the tokenization procedure has a direct impact on a model's perplexity" | same |
| BERT | "is not well defined for masked language models like BERT" | same |
| 19.44 and 16.44 | "stride = 1024, i.e. no overlap, the resulting PPL is 19.44"; "stride = 512 ... jumps down to 16.44"; model gpt2-large, data wikitext-2-raw-v1 | same |
| 24% and 8% | "a test perplexity difference of about 24% on Brown and about 8% on AP News" | Bengio et al. 2003, 4.2, https://www.jmlr.org/papers/volume3/bengio03a/bengio03a.pdf |

## Could not confirm

- The production advice (alarm on a fixed text, padding counted by mistake) is general practice, without a source.
- The limit of 4.86 ignores that `make_names` skips repeated names. On 5,000 further names the recipe gives 4.80 and the network 5.92.

## Not run

- Nothing was run in a browser.

## Browser list

1. `<ppl-desk>`: all five models, the slider at 0 (`emma` with "1 letter back": no finite number) and at 10, an empty box, 390 px.
2. The flow `one-name-one-number`: a 12-letter name at 390 px, a zero probability (quiet message), the question at the second-last stop.
3. Seconds in Pyodide for "Step 2", "Step 3", "Harder 1" and "Harder 2" (each trains the network once or twice).
4. Hand notes and the summary note stay inside their pictures.
