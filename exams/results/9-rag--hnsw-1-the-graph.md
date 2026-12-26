# Exam result: HNSW 1: a graph you can walk

Run on 2026-12-26. Zero-knowledge learner, lesson only (with its catch-up cards).

**Score: 11 right, 1 partly right, 0 wrong. Pass** (mark: 10 of 12, none wrong on 2, 4 and 7).

1. Walk by hand: right.
2. One result: right. The learner found the lesson thin on how far a small distance can be trusted.
3. The dial: right.
4. Nothing moves: right.
5. Save half the memory: right.
6. Choose the links: right.
7. Same limit, two results: partly right. It gave both reachable counts and recalls, but not that the nearest rule drops the long links between groups, and it could not say why the better graph stores fewer links. The lesson did not explain the second.
8. The nightly import: right.
9. The check: right.
10. Ten times as many: right. It had to infer the recall at 100 notes.
11. More links for everybody: right.
12. Your vendor: right. It refused to give a number.

## Changed after the run

- Lesson: says that a small distance proves nothing.
- Lesson: explains why the spread-out rule stores fewer links.
- Lesson: clearer reason why sorted arrival makes no long links.
- Lesson: states the recall at 100 and 300 notes, and that the 19-link hub is at 100 notes.
- Lesson: "most vector databases" is now "many", as no source supports "most".
- Lesson: the paper's sentence on lost connectivity is now tied to graphs that link only to the closest elements, which is what it is about.
- Exam, question 5: says that the index is built with the change and that the test uses a correct graph. The rubric is unchanged.

The five riskiest outside claims (the paper on building, bridges, the link rule and hubs, and the pgvector and hnswlib quotes) were checked in the sources and hold. The changed lesson was not given to a new learner.
