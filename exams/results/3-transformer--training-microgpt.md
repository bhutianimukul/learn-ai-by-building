# Exam result: Training microgpt

2026-12-26. Zero-knowledge learner, lesson only.

**Score: 10 right, 2 partly, 0 wrong, of 12. Pass** (mark: 10 of 12, none wrong on 1, 4 and 6).

1. Exercises: right.
2. By hand: right.
3. Trace a step: right.
4. Two lines: right.
5. The first number: partly. 4.6 was right. The lesson did not say what a first loss far below log(vocab) means.
6. Too good: right.
7. The cheap test: partly. The lesson gave no pass mark for the four names.
8. Trust: right.
9. Compare: right.
10. Flat: right.
11. Better than the source: right.
12. Not in the lesson: right.

## Changed

- Lesson: a first loss far below log(vocab) is now named as a bug.
- Lesson: the four-names test now says what counts as passed, and why the loss cannot reach 0.
- Lesson: explained why the curve table ends at 1.640 and the stored model has 1.642.
- Exam rubric 5: names the other possible bugs, not only a visible answer.
- Exam rubric 7: "near 0" was wrong for these four names; replaced.

## Outside claims checked

Opened the microgpt gist, the microgpt post and the nanoGPT README: the training loop, the loss and run time, the data and parameter counts, batch sizes in production, and the two nanoGPT runs. All held.
