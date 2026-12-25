# Claims sheet: 9-rag/retrieval-metrics

Written 2026-12-26. All pages opened that day.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| nDCG formula with 2^R − 1 and log2(1 + m) | formula (44); "Like precision at k, it is evaluated over some number k of top search results" | https://nlp.stanford.edu/IR-book/html/htmledition/evaluation-of-ranked-retrieval-results-1.html, 2008, read through its web.archive.org copy because the server refused connections |
| Precision at k does not average well | "it does not average well, since the total number of relevant documents for a query has a strong influence on precision at k" | same page |
| MAP definition | formula (43) | same page |
| BEIR reports nDCG@10; reason | "MRR (Mean Reciprocal Rate) and MAP (Mean Average Precision) fail to evaluate tasks with graded relevance judgements" | https://arxiv.org/abs/2104.08663 (PDF, 2021) |
| ANCE 0.654 to 0.735, BM25 0.656 to 0.668 | "for the dense retrieval system ANCE, the performance improves from 0.654 (slightly below BM25) to 0.735, which is 6.7 points above the BM25 performance"; BM25 values from Table 4 | same paper |
| 1 minus recall@20, 5.7% to 1.9% | "1 minus recall@20 as our evaluation metric" | https://www.anthropic.com/engineering/contextual-retrieval, 2024-09-19 |
| scikit-learn's gain is the label itself | `ranked = y_true[...]`, `cumulative_gains = discount.dot(ranked.T)` | sklearn/metrics/_ranking.py, tag 1.10.0; docs page shows 1.10.0 |
| Dropbox card | "tend to be incomplete, influenced by existing rankings, and unevenly distributed"; "Human labeling is expensive and difficult to scale"; "hundreds of thousands—or even millions"; caption "multiplied 100x"; MSE 0 to 16; "diet sprite" | https://dropbox.tech/machine-learning/llm-human-labeling-improving-search-relevance-dropbox-dash, 2026-02-26 |

## Our own numbers

`python3 code/9-rag/retrieval-metrics.py` prints and asserts them. The embeddings are the recording named in `code/_lib/handbook_vectors.py`. The extra labels (`HELPFUL`) are the author's judgement, written after the documents were read and before any nDCG was computed. By then the author had seen where the *answers* rank, not where the helpful pages do.

The JavaScript port (`widgets/handbook-search.js`) agrees with the Python on 3,368 values: 68 rankings, the metrics for k = 1 to 10, and 500 random rankings.

## Could not confirm

- The textbook's own server today (archive copy used). The link may be down for readers.
- `ndcg_at_k` was not compared with scikit-learn's function, because it is not installed here. The formulas were compared by reading.

## Browser list

- Play: slider, 30 small buttons and list at 390 px; both themes; keyboard only.
- `metric-steps` with k = 10 (tall), with k = 1, and with "lockerctl rollback", where BM25 returns one document.
- Cells: first load of `handbook_vectors.py` (270 kB) in Pyodide; each cell should stay under a few seconds.
- The front matter title contains a colon.
- The summary note's three-column table on a phone.
