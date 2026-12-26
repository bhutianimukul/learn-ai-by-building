# Exam result: IVF: search only the nearby clusters

Run on 2026-12-26, zero-knowledge learner, lesson only (with its two catch-up cards).

**Score: 12 right, 0 partly right, 0 wrong. Pass** (mark: 10 of 12, none wrong on 2, 4 and 9).

1. K-means by hand: right.
2. The price of a question: right.
3. A missing neighbour: right.
4. "More cells are faster": right. The learner found "four numbers" unclear.
5. Choosing the number of cells: right.
6. The green dashboard: right.
7. pgvector: right.
8. Against a graph: right. The learner was unsure what "one situation for each" asked for.
9. The trap: right. It gave no value and said how to measure one.
10. What was measured: right.
11. The filter: right.
12. Cumulative trace: right.

## Changed

- Exam, question 4: asks for "recall and distance count before and after" in place of "four numbers". Rubric unchanged.
- Exam, question 8: asks when the lesson would take each index, in place of "one situation for each". Rubric unchanged.
- Lesson, Predict: the equal cell size is now stated as an assumption, because the built cells hold 13 to 54 notes.

## Checked

- Outside claims against their sources: the pgvector 1.0.0 default for probes and the earlier default of 1, the advice on lists and on creating the index after loading, the ways out for too few results, and the FAISS rule for the number of cells with its reason. All hold. The ways out are spread over two parts of the pgvector README: filtering (partial index, partitioning) and troubleshooting (probes, iterative scan).
- The comparison with HNSW agrees with the two HNSW lessons.
- The lesson says that FAISS and pgvector were not run.
