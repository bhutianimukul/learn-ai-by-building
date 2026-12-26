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

## Model

- `Xenova/ms-marco-MiniLM-L-6-v2`, commit `a09144355adeed5f58c8ed011d209bf8ee5a1fec`, `onnx/model_quantized.onnx`, 23,143,499 bytes. An ONNX copy of `cross-encoder/ms-marco-MiniLM-L-6-v2`. Hugging Face API, 2026-12-26.
- Its page gives an example with 8-bit scores 8.663 and -11.246. The recorder repeats it and stops if a score is more than 0.5 away.
- The original's page: licence apache-2.0, "trained on the MS Marco Passage Ranking task". https://huggingface.co/cross-encoder/ms-marco-MiniLM-L6-v2, 2026-12-26. The ONNX copy states no licence of its own.

## Could not confirm

Filled in with the lesson.
