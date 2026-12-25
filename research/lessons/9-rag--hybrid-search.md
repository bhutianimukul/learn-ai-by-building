# Claims sheet: 9-rag/hybrid-search

Written 2026-12-26. All pages opened that day.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| RRF formula, k = 60 | "where k = 60 was fixed during a pilot investigation and not altered during subsequent validation" | https://cormack.uwaterloo.ca/cormacksigir09-rrf.pdf, SIGIR 2009 |
| Pilot joined 30 configurations; k not critical | "combining the results of 30 configurations of Wumpus Search"; "k = 60 was near-optimal, but that the choice was not critical" | same |
| Improved on the best | "almost invariably improved on the best of the combined results" | same |
| A weighted sum does better; RRF is sensitive | "we find RRF to be sensitive to its parameters"; "CC outperforms RRF in in-domain and out-of-domain settings"; "requiring only a small set of training examples" | https://arxiv.org/abs/2210.11934, v2 of 2023-05-04 |
| Elasticsearch defaults | rank_constant "Defaults to 60"; rank_window_size "Defaults to the size parameter" | https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion |
| Qdrant defaults | "is a constant (set to 2 by default)"; "Qdrant uses zero-based rank positions; the top result has r_d = 0" | https://qdrant.tech/documentation/concepts/hybrid-queries/ |
| OpenSearch default | "By default, the rank constant is set to 60" | https://opensearch.org/blog/introducing-reciprocal-rank-fusion-hybrid-search/, 2025-02-12 |
| OpenSearch, six datasets, nDCG@10 | BM25 / neural / hybrid / RRF: NFCorpus 0.3065 0.2174 0.3076 0.2977; ArguAna 0.4258 0.4239 0.4507 0.4476; FIQA 0.2389 0.2004 0.2693 0.2474; Trec-Covid 0.6087 0.2718 0.5905 0.5877; SciDocs 0.155 0.1075 0.1602 0.1525; Quora 0.7424 0.8256 0.8452 0.796; average difference 3.86% | same page. RRF is above the better side on ArguAna and FIQA only (our reading of the table) |
| Anthropic: same design, TS-999 | "Combine and deduplicate results from (3) and (4) using rank fusion techniques"; "Error code TS-999" | https://www.anthropic.com/engineering/contextual-retrieval, 2024-09-19 |

## Our own numbers

`python3 code/9-rag/hybrid-search.py` prints and asserts them. The embeddings are the recording named in `code/_lib/handbook_vectors.py`. The JavaScript fusion agrees with the Python on 602 rankings. All steps of both flows were drawn in a stub for all 34 questions, wide and narrow, to look for text outside the drawing (estimated widths, not a real font).

No wild card: we found no company's own page on a hybrid search in production with measured results. Vendor pages are quoted in the lesson instead.

## Could not confirm

- Which score-rescaling method OpenSearch's "Hybrid" column used. The lesson says only "its method that rescales scores".
- Whether vendors' defaults apply to every version. The pages read are the current ones.

## Browser list

- Play: three lists beside each other on a wide screen and stacked at 390 px; radio buttons and checkboxes by keyboard; both themes.
- Switch a search off: the list empties, the board changes, the player says that both must be on.
- `fusion-steps` with the frozen doors at k = 60 and k = 1, "lockerctl rollback" (BM25 returns one page), and a question with no answer.
- The moving boxes between steps 2, 3 and 5.
- Cells in Pyodide: `d1-blend` and `d2-halves` rank 30 questions about ten times.
