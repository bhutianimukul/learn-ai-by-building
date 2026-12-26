# Exam result: HNSW 2: layers, and speed against recall

Run on 2026-12-26. Zero-knowledge learner, lesson only.

**Score: 12 right, 0 partly right, 0 wrong. Pass** (mark: 10 of 12, none wrong on 3, 5 and 8).

1. Right.
2. Right.
3. Right.
4. Right.
5. Right.
6. Right.
7. Right. The learner could not follow the pgvector sentence about a scan that goes on, and missed an explanation of filters.
8. Right.
9. Right.
10. Right.
11. Right. The learner noted that the 2024 study was quoted only in phrases.
12. Right. The learner could not tell whether 1,536 numbers counts as "many".

## Changed after the exam

- pgvector bullet rewritten: what a scan that goes on does, its name, and from which version it is on by default. Added a link to the lesson on filtering.
- "How large should M be?": says that no exact line for "many" numbers is drawn, and places 1,536 against the sizes the lesson uses.
- The 2024 study: full sentence quoted, followed by a plain restatement.
- Experiment 1: "adds 5 or 11 comparisons" did not match the rounded table beside it. Now "about 11 at most".
- Resource id `faiss-choose-index` changed to `faiss-choose-an-index`.

## Outside claims checked against their sources

pgvector (results limited by the candidate list; iterative scans on by default for HNSW from 1.0), the 2024 study's abstract, hnswlib (ef and k, ranges of M, the recall test, defaults), Qdrant (defaults), FAISS (defaults and memory formula). All held. The exam and rubric were not changed.
