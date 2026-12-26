# Exam result: Product quantization, shrink the vectors

Run on 2026-12-26, zero-knowledge learner, lesson only (with its catch-up cards).

**Score: 10 right, 1 partly right, 1 wrong. Pass** (mark: 10 of 12, none wrong on 2, 5 and 10).

1. Encode by hand: wrong. The learner encoded the lesson's example vector, not the one asked. A slip.
2. Look up by hand: partly. The table, the lookup for their own code and the reason are right. The exact distance is for the vector of the slip in question 1.
3. A memory plan: right.
4. Only 128: right.
5. Raising 0.69: right.
6. The first week: right. The learner found the question unclear.
7. Unequal pieces: right.
8. Rounding or PQ: right.
9. Which half is guilty: right. The learner had to infer the order of repairs.
10. The trap: right. No recall was promised.
11. After the deploy: right.
12. Cumulative trace: right.

## Changed

- Exam, question 6: the training sample is now described as in the lesson (3 of the 25 groups), and it asks whether anything is reported instead of which error message appears. Rubric unchanged.
- Lesson, "PQ and IVF together": says to repair first the half that loses more, and how.
- Lesson, "Where the memory goes": "Small collections gain nothing" was wrong (the saving is large in proportion, small in size). Now says a small collection does not need it.
- Resource list, Qdrant entry: "Three kinds of compression" is now "Several". The page lists more than three.

## Checked

Outside claims against their sources: the FAISS advice on the number of pieces and on 4-bit codes, the FAISS FAQ method for finding the guilty half, the FAISS paper on asymmetric distance and OPQ, the Qdrant statements on 256 centroids, speed and when to use PQ, and the 39 points per centroid. All hold.

FAISS and Qdrant were not run. The text of the 2011 paper was not opened; the lesson rests nothing on it.
