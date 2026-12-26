# Exam result: Classical ML 2, logistic regression

Run on 2026-12-26. Zero-knowledge learner, lesson only. Graded against the rubric in `exams/1-neural-networks/logistic-regression.md`.

**Score: 12 right, 0 partly right, 0 wrong, 0 not taught. Pass** (mark: 10 of 12, none wrong on 3, 5 and 9).

1. Three steps: right.
2. Two calls: right.
3. The threshold: right.
4. The line: right. The lesson gave the three positions at 300 words without saying which threshold each belongs to.
5. 24.5%: right.
6. One step: right.
7. No end: right. The learner called the last part of the question unclear: it did not say which case it meant.
8. Doubled: right.
9. The trap: right. It said that no size is given.
10. Library: right.
11. Inside a network: right.
12. Cumulative: right. The learner called it unclear because the lesson has no single pipeline. The question asks for one built from its parts, so it stays.

## Changed

- Lesson: the three line positions now name their thresholds (0.1, 0.5, 0.9).
- Lesson: "nearly still at 3" now reads "nearly still at 300 words".
- Question 7: now asks what the slope settled at once the growth was stopped. The rubric is unchanged.

## Sources checked

The Google ad paper, the scikit-learn 1.10 defaults and deprecation of `C`, the scikit-learn pages on regularisation and calibration, Google's rule 14 and Anthropic's probe note were opened and support what the lesson says about them.

The page states that the training calls are a set chosen because it came out well, and gives the range over 12 draws (0.42 to 1.09).
