# Exam result: Production 1: access control per user

## Round 1

Date: 2026-12-26. Zero-knowledge learner, lesson only (plus the catch-up cards and the case-study card).

Score: 9 right, 3 partly, 0 wrong. Fail (10 of 12 needed, none wrong on 1, 3 and 5). The changes below were then tested in round 2.

| Q | Result | Note |
|---|---|---|
| 1 | right | |
| 2 | right | |
| 3 | partly | Said that three other documents, not the letters of Ana, Ben and Chloe, took the places. The lesson's wording invited this. Lesson fixed. |
| 4 | right | |
| 5 | right | |
| 6 | right | Said that the lesson did not give a wrong `can_read` as its example. Lesson fixed. |
| 7 | right | |
| 8 | right | |
| 9 | partly | Correctly said that the product cannot be judged (intended). Gave no way to find out the speed: the lesson was silent. Lesson fixed. |
| 10 | partly | Did not connect the 5 cases to "ids only": the lesson did not say so. Lesson fixed. Left out the caution about small collections, which the question did not ask for. Question fixed. |
| 11 | right | |
| 12 | right | |

### Changed after round 1

- Lesson, Experiment 1: names whose letters took the three places.
- Lesson, "Step 3": a test that takes its answers from `can_read` would pass that bug inside `can_read`.
- Lesson, "Two worlds": the 5 cases are the ids-only interface.
- Lesson, "Why the order matters more with vectors": no speed was measured; time filtering on your own data.
- Exam, question 10(b): also asks how far the counts carry over to a large collection.
- Claims sheet: notes the quote check below.

### Outside claims checked against their sources

Compared with the page text: the OWASP, Elastic and Slack quotes (lesson and case-study card), and also those from Azure AI Search, PostgreSQL 19 and pgvector. All the quoted words match.

## Round 2

Date: 2026-12-26. A new zero-knowledge learner, lesson only (plus the catch-up cards and the case-study card). Round 1 failed; this is a second attempt on the changed lesson.

Score: 11 right, 1 partly, 0 wrong. Pass.

| Q | Result | Note |
|---|---|---|
| 1 | right | |
| 2 | right | |
| 3 | partly | Right that raising k is no fix, but said it works until 51 hidden documents are above the user's own; with k = 50 it already fails at 50. The lesson said 51. Lesson fixed. |
| 4 | right | |
| 5 | right | |
| 6 | right | |
| 7 | right | |
| 8 | right | |
| 9 | right | Said that the product and its speed cannot be judged, and how to find out. The vendor is left unnamed on purpose. |
| 10 | right | Said that the carry-over to a large collection is only cautioned, not measured. That is what the lesson can claim. |
| 11 | right | |
| 12 | right | Named eight places. Read "measure" as a number or time limit and marked some as not taught. Question reworded. |

### Changed after round 2

- Lesson, Experiment 1: 51 hidden documents corrected to 50.
- Exam, question 12: "one measure for each" is now "one thing to do about each".

These two changes have not been tested with a new learner.
