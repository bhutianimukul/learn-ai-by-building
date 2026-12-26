# Exam result: Updates and deletes

Date: 2026-12-26. Zero-knowledge learner, lesson only.

Score: 10 right, 2 partly, 0 wrong. Pass (10 of 12 needed, none wrong on 2, 5 and 11). The score is for the lesson as the learner read it, before the changes below. No second learner run.

| Q | Result | Note |
|---|---|---|
| 1 | right | |
| 2 | right | |
| 3 | right | Called unclear: part (b) did not say up to which night. |
| 4 | partly | Gave 17 of 80 but not the comparison, 80 of 80 with mark and add. The lesson's text did not state it, only the cell's output did. |
| 5 | right | |
| 6 | partly | Gave the lesson's reason, but missed that with the line at the top no note counts as hurt and nothing is repaired. The lesson did not say this. Called unclear. |
| 7 | right | |
| 8 | right | |
| 9 | right | |
| 10 | right | |
| 11 | right | Correctly gave no number. Called unclear: that is the intended answer. It also said the lesson calls the damage "size- and load-dependent", which the lesson does not say. |
| 12 | right | |

## Changed

Lesson:

- Step 3: says what happens when the `cut` line is moved to the top, and why cutting before the walk is still wrong. "Recall stays at 1.0 on these nights" is now "0.995 or more", as in the table of step 4.
- Experiment 2: states that with mark and add all 80 edited notes are found.
- Go deeper: states the distances at 160 deletions, 34,439 against 29,941, as used by the note and the exam.
- "What four tools do": states that none of the four was run for this lesson.

Exam: question 3(b) asks about the ten measured nights. The rubric for question 6 includes the empty list of hurt notes.

The added numbers are asserted in the lesson's code file. The code was read, not run.

## Outside claims checked against their sources

- Qdrant optimizer: mark first, `deleted_threshold` as "more than 20%" at 0.2, `vacuum_min_vector_number` 1000, old segment readable during the rebuild.
- Qdrant points: an existing point is deleted first.
- pgvector: the README sentence on vacuuming and reindexing, and the passes in `hnswvacuum.c`. PostgreSQL: deleted rows remain until a VACUUM.
- hnswlib `mark_deleted` and `replace_deleted`, and the FAISS wiki sentence that HNSW does not support removal.
- The abstracts of the 2024 paper on unreachable points and of FreshDiskANN.

All held. No HNSW library or database was run.
