# Exam result: pgvector: vectors in Postgres

Date: 2026-12-26. Zero-knowledge learner, lesson only (plus the two catch-up cards and the case card). Two rounds, each with a new learner. **The first round failed.**

## Second round, after the repair

Score: 10 right, 2 partly, 0 wrong. Pass (10 of 12 needed, none wrong on 2, 6 and 9).

| Q | Result | Note |
|---|---|---|
| 1 | right | |
| 2 | partly | Verdicts and reasons right. Did not say that the rows are right for the query with no `LIMIT`, and was unsure for `<->`. The lesson showed it only by example. |
| 3 | right | |
| 4 | right | |
| 5 | right | |
| 6 | right | |
| 7 | right | |
| 8 | right | |
| 9 | right | |
| 10 | right | The lesson does not show how to make the shorter form; it now says so. |
| 11 | partly | Part (c): answered no, without saying that the company's word search already ran in Postgres. The question did not ask why. |
| 12 | right | |

### Changed after the second round

The exam was not taken again after these.

- Lesson, step 3: a query that no index can serve still returns exactly what it asks for, only slowly.
- Lesson, interview question on 3,072 numbers: says that the shorter form is not shown here.
- Exam, question 11(c): asks why.

## First round (failed)

Score: 9 right, 3 partly, 0 wrong. Fail.

| Q | Result | Note |
|---|---|---|
| 1 | partly | Could not say which row disappeared after the `DELETE`: the lesson did not print it. |
| 2 | right | |
| 3 | right | |
| 4 | right | |
| 5 | right | |
| 6 | right | |
| 7 | right | |
| 8 | right | |
| 9 | partly | Gave no time, rightly, and named `EXPLAIN`, but not the recall check against an exact run. |
| 10 | right | |
| 11 | partly | Part (c): did not say that the company's word search already ran in Postgres. The lesson drew no conclusion from the case. |
| 12 | right | Could not tell where the team filter stands in the hybrid statement. Question made clear. |

### Changed after the first round

- Lesson, "What runs on this page": says that no SQL of the lesson has run on Postgres.
- Lesson, step 2: names omar's first row before and after the `DELETE`.
- Lesson, step 4: says that time and index use are unknown, and how to find out.
- Lesson, experiment 2: the OR board also keeps 27 in the first three.
- Lesson, after the case card: what the case does not show.
- Exam, question 12: says that the team filter is in both lists. Rubric 11(c) and 12: removed two details that the lesson and card do not teach.
- Claims sheet: removed a browser check for a notebook link that is no longer there.

## Outside claims checked against their sources (first round)

The README's conditions for an index and the reason for the minus sign; the indexable limits (2,000, 4,000, 64,000); the version date, Postgres 15 and the 1.0.0 changes to iterative scans, probes and distance filters; the page layout against `hnsw.h` and `hnswbuild.c`; the Instacart quotes on speed, recall, zero results and tunings. All held.
