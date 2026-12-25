# Exam result: Better RAG 1: hybrid search

Date: 2026-12-26. Zero-knowledge learner, lesson only (plus the catch-up cards).

Score: 11 right, 1 partly, 0 wrong. Pass (10 of 12 needed, none wrong on 2, 6 and 10).

| Q | Result | Note |
|---|---|---|
| 1 | right | |
| 2 | right | |
| 3 | right | Gave the k = 1 mechanism. Noted that the text had no position for this page. Lesson fixed. |
| 4 | right | |
| 5 | right | |
| 6 | right | |
| 7 | right | |
| 8 | right | |
| 9 | right | |
| 10 | right | Correctly said that it cannot be answered. This is intended. |
| 11 | right | |
| 12 | partly | Did not have the BM25 place or the top fused page: the lesson text did not give them. Lesson fixed. |

## Changed

- Lesson, "Step 2": added that BM25 had the courier page first, which page wins the fused list, and both sums.
- Lesson, "What k does": added the frozen page's position with k = 1 and with k = 60.
- Lesson, "In real models": "dozens of systems" became "the results of many search systems", because the paper's text gives no such count.

## Outside claims checked against their sources

The RRF paper (formula, k = 60, pilot, improvement on the best); OpenSearch's six-dataset table, averages and default; Bruch and others (abstract); Qdrant's default k and zero-based positions; Elasticsearch's defaults; Anthropic's TS-999 example. All held apart from the count noted above.
