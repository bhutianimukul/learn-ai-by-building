# Claims sheet: 9-rag/reranking

## Fixed before any run (2026-12-26)

Written before the embedding model or the cross-encoder had seen a question of `code/_lib/pieces.py`.

- **Data.** 82 pieces, 64 questions with an answer (32 practice, 32 held out), 12 without one (6 and 6), 6 with an outdated look-alike (practice only). Labels are exact pieces of text. All ours.
- **First search.** Reciprocal rank fusion (k = 60) of BM25 and cosine similarity, over the whole library: `fuse` of the lesson on hybrid search, unchanged. BM25 alone and cosine alone are reported beside it.
- **Reranking.** The first N of that list, sorted by the cross-encoder's raw score. Equal scores keep the order of the first search. What lies below N stays below, in its old order.
- **N** is 5, 10, 20, 50 or 82 (everything). Chosen on practice: the smallest N whose MRR is within 0.01 of the best MRR. The held-out table shows every N, and the text leads with the chosen one.
- **Main number.** MRR of the first right piece, over the 24 questions of one split that ask for one fact (words, everyday, code).
- **Beside it.** Right piece first, in the first 3, in the first 5; the same per kind (8 each); questions that moved up and down. For the 8 questions with two facts: the share of facts in the first 5.
- **No answer.** A cutoff on the best score of the list: refuse below it. Chosen on practice as the value with the highest mean of (questions with an answer kept) and (questions without one refused); between equal values, the middle of the widest gap. Same procedure for the best cosine. Held out: both counts, with 6 questions without an answer, which is very few.
- **Outdated.** Out of 6, how often the new version stands above the old one. Practice only, no claim beyond "the score knows nothing about dates".
- **Time.** Median of 9 batches, after 2 that do not count, on one runner. Reported with the machine's name, against the time to embed one question.
- Nothing in the questions, labels or rules changes after the held-out scores are opened. If something must, the lesson says so.

## Chosen on practice, before the held-out scores were opened (2026-12-26)

- **Depth: all 82.** MRR over 24 questions: hybrid 0.751; reranked 5: 0.777, 10: 0.776, 20: 0.775, 50: 0.787, 82: 0.807. Only 82 is within 0.01 of the best. One question (pe6, at place 80 in the first list) makes most of the gap between 50 and 82.
- Cosine alone has 0.813 on practice, more than any reranked hybrid list. Noted here so that the held-out table cannot hide it.
- **Cutoff on the cross-encoder's best score: 1.39** (keeps 21 of 32, refuses 6 of 6). On the best cosine: 0.3453 (keeps 30 of 32, refuses 4 of 6).
- **One idea added after seeing practice:** join the cosine list and the reranked list with reciprocal rank fusion, k = 60. It was the best of three joins tried on practice (0.876; hybrid with reranked 0.808; words, meaning and reranked 0.810). Scored once on the held-out questions, and called what it is.

## Model

- `Xenova/ms-marco-MiniLM-L-6-v2`, commit `a09144355adeed5f58c8ed011d209bf8ee5a1fec`, `onnx/model_quantized.onnx`, 23,143,499 bytes. An ONNX copy of `cross-encoder/ms-marco-MiniLM-L-6-v2`. Hugging Face API, 2026-12-26.
- Its page gives an example with 8-bit scores 8.663 and -11.246. The recorder repeats it and stops if a score is more than 0.5 away.
- The original's page: licence apache-2.0, "trained on the MS Marco Passage Ranking task". https://huggingface.co/cross-encoder/ms-marco-MiniLM-L6-v2, 2026-12-26. The ONNX copy states no licence of its own.

## Held-out result (opened once, after the choices above)

Hybrid 0.774 / 17 first / 20 in five. Reranked at 5: 0.808, 10: 0.876, 20: 0.855, 50: 0.875, 82: 0.875. 7 better, 2 worse. The join chosen on practice: 0.752. Cutoff 1.39: keeps 22 of 32, refuses 4 of 6. The cosine cutoff 0.3453: keeps 27 of 32, refuses 3 of 6. All in `code/9-rag/reranking.py`, except the cosine cutoff.

## Outside claims (all opened 2026-12-26)

- Nogueira and Cho, arXiv 1901.04085v5: "outperforming the previous state of the art by 27% (relative) in MRR@10". Table 1: BM25 (Lucene, no tuning) 16.5 and BERT Large 35.8 on the evaluation set. "each paired with the top 1,000 passages retrieved with BM25", input at most 512 tokens, the [CLS] vector into a single layer, cross-entropy loss, non-relevant passages from BM25's top 1,000.
- Jacob et al., arXiv 2411.11767v2: "their effectiveness gradually declines and can even degrade quality beyond a certain limit"; "phantom hits".
- Model page, https://huggingface.co/cross-encoder/ms-marco-MiniLM-L6-v2: nDCG@10 and docs per second for TinyBERT-L2 (69.84, 9000), MiniLM-L6 (74.30, 1800), MiniLM-L12 (74.31, 960); "Runtime was computed on a V100 GPU". 6 layers and 512 tokens: config.json and tokenizer_config.json.
- Sentence Transformers: "retrieves a large list of e.g. 100 possible hits".
- Anthropic, 2024-09-19: top 150, then top 20; failure rate 5.7% to 2.9% without and to 1.9% with reranking.
- Elastic: "This technique makes sense on a small top-k result set, as one of the final steps in a pipeline."
- Cohere: "you can pass up to 10,000 documents in one request" (v5.0 pro and fast); "you can't assume that a document with a relevance score of 0.9109375 is twice as relevant"; threshold from 30 to 50 of your own queries.

## Could not confirm

- A licence for the ONNX copy of the model. Its page states none; the original is apache-2.0. We publish scores, not weights.
- Whether a larger reranker does better on everyday wording. Not tested, and the lesson says so.
- Whether small sorted batches are faster in time. Only tokens were counted.

## Browser list

1. `<rerank-lab>`: loads, 82 options in five groups, both lists and the board at depths none to all; error text when `pair_scores.py` is missing.
2. 390 px: the lists stack, long questions do not widen the page, the six depth buttons wrap.
3. The flow `rerank-steps`: four steps, the question before the last one, a new question in the box redraws it, narrow and wide. Step 2 (question and piece as text) must not overflow. Depth "none" shows the quiet message.
4. Keyboard, both themes, reduced motion.
5. All eight cells in the browser: each loads eight supplied files.
6. The three hand notes and the summary note: no text runs out of the frame.
