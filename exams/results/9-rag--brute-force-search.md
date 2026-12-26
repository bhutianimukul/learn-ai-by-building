# Exam result: Vector search by brute force

Date: 2026-12-26. Zero-knowledge learner, lesson only (plus the dot product, matmul and shapes catch-up cards).

Score: 11 right, 1 partly, 0 wrong. Pass (10 of 12 needed, none wrong on 2, 5 and 9).

| Q | Result | Note |
|---|---|---|
| 1 | right | |
| 2 | right | |
| 3 | right | |
| 4 | right | |
| 5 | right | Found the question's six servers against the lesson's four, and could not tell which layout "five rows each" belonged to. Both fixed. |
| 6 | right | |
| 7 | right | |
| 8 | right | |
| 9 | right | Correctly said that no FAISS time can be given. This is intended. |
| 10 | right | |
| 11 | right | |
| 12 | partly | Did not say that the question goes through an embedding model, or that it is scaled to length 1. The first was not stated in the lesson and the second only late in "Go deeper". Lesson fixed. |

## Changed

- Lesson, "Predict": added that an embedding model makes the rows and the question, both of length 1.
- Lesson, experiment 1: it now says that 0.886 and 0.998 both belong to "topics spread out".
- Lesson, timing table: the million-row time now says "computed from the 100,000 rows, not measured".
- Lesson, "Cores": 0.45 s written as 0.452 s, so that the multiplication shown gives 2.26.
- Lesson, "Why keeping the best ten is nearly free": removed an unsourced claim about what database engines and C libraries usually do.
- Lesson, "Distance or dot product": named the three measures.
- Exam, question 5(b): says that the experiment used four servers.

## Checked

- The page says that the million-row time is computed and that FAISS was not run.
- The six recall figures of experiment 1 were recomputed in plain Python. The quoted ones (0.402, 0.886, 0.998, 1.000) match.

## Outside claims checked against their sources

The order inside `argpartition` and ties (NumPy 2.4); pgvector's exact default, its advice for narrow filters and its bytes per vector; FAISS on exact indexes, on few searches, on renumbering after removal and on `float32`; Sentence Transformers on search by hand up to about a million entries. All held.
