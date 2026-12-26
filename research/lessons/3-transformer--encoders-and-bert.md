# Claims: Encoders: BERT and masked language models (2026-12-26)

All results come from code/_lib/blank_model.py, code/_lib/blank_weights.py (both new) and code/3-transformer/encoders-and-bert.py, which asserts the main numbers. Run in terminal Python 3.14.3. With `--train` the script trained both models again and got all 566 of 566 weights of blank_weights.py for each. The hand-written slopes agree with nudging (largest gap 6e-11, checked on a wider version of the same code). The names are generated. BERT was not run. No NumPy cell. The widget's copy gave the same probabilities and shares on 808 cases (largest gap 1e-15), and all 8,080 flow pictures kept their labels inside at both widths (text width estimated).

## Claims and sources

| Claim in the lesson | Quote | Source |
|---|---|---|
| "see itself" | "bidirectional conditioning would allow each word to indirectly “see itself”, and the model could trivially predict the target word" | Devlin et al., https://arxiv.org/abs/1810.04805 (text read at https://ar5iv.labs.arxiv.org/html/1810.04805), 2018-10-11, 3.1 |
| 15%, 80/10/10 | "chooses 15% of the token positions at random for prediction ... (1) the [MASK] token 80% of the time (2) a random token 10% of the time (3) the unchanged i-th token 10% of the time" | same, 3.1 |
| Why the rule | "the [MASK] token does not appear during fine-tuning. To mitigate this, we do not always replace..." | same, 3.1 |
| Sizes | "(L=12, H=768, A=12, Total Parameters=110M)", "(L=24, H=1024, A=16, Total Parameters=340M)"; "chosen to have the same model size as OpenAI GPT for comparison purposes" | same, 3 |
| Data, steps | "BooksCorpus (800M words) ... and English Wikipedia (2,500M words)"; "BERT was trained for 1M steps" | same, 3.1 and appendix A.4 |
| [CLS] | "The first token of every sequence is always a special classification token ([CLS])"; "not a meaningful sentence representation without fine-tuning" | same, 3 and footnote 6 |
| Ablation of the rule | MNLI fine-tuned 83.6 to 84.4 over six variants; NER feature-based 94.9 (80/10/10) against 94.0 (100% mask) | same, table 8 |
| ModernBERT | "Trained on 2 trillion tokens with a native 8192 sequence length" | https://arxiv.org/abs/2412.13663, abstract, 2024-12-18 |
| Cost of reading 15 trillion tokens | "This filtering took 6,000 H100 hours, which ... comes to a total of $60,000"; "even with the lowest-cost option of using Google’s Gemini Flash and its low inference cost of $0.075/million tokens, would cost over one million dollars" | https://huggingface.co/blog/modernbert, 2024-12-19 |
| Downloads | "Downloads last month 28,001,650" | https://huggingface.co/google-bert/bert-base-uncased, opened 2026-12-26 |
| 512 tokens | "The sequence length was limited to 128 tokens for 90% of the steps and 512 for the remaining 10%" | same page |
| Perplexity and BERT | "is not well defined for masked language models like BERT" | https://huggingface.co/docs/transformers/perplexity, opened 2026-12-26 |

## Could not confirm

- "A large GPT-style model works well when asked about a gap": general knowledge, not measured here, no source quoted.
- The table "When an encoder still beats a GPT" is advice, not a measurement.
- Only one random start per model is shown. A second start gave the same picture (perplexity 3.35 against 5.73).

## Not run

- Nothing was run in a browser. In terminal Python every cell takes under a second. Pyodide is slower: measure it.

## Browser list

1. `<blank-desk>`: weights load from code/_lib/blank_weights.py, and the flow draws itself after they have; no blank; two blanks; 390 px; keyboard.
2. The flow `fill-one-blank`: both widths, the question at the second stop, both sides and left only.
3. Seconds in Pyodide for Step 3, Experiment 1, Experiment 2 and "Harder 2".
4. The hand notes and the summary note stay inside their pictures.
