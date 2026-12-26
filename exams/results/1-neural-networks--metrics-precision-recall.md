# Exam result: Classical ML 3: precision, recall and the confusion matrix

Date: 2026-12-26. Zero-knowledge learner, lesson only (with its catch-up cards).

**Score: 12 right, 0 partly right, 0 wrong, 0 not taught. Pass** (mark: 10 of 12, none wrong on 1, 3 and 5).

1. Right. TP 40, FP 20, FN 10, TN 930; 80%, 67%, 2.1%, 97%; 95%.
2. Right. Precision, then recall; the review team never sees recall.
3. Right. 90%, then 8.3%; recall, false positive rate and AUC unchanged.
4. Right. 19 of 380 is 5%, 19 of 34 is 56%.
5. Right. "Honest" as positive, the 361, name the class.
6. Right. Highest threshold that works, 45 to 135 flags, no threshold repairs it.
7. Right. 0.75, still 0.75, nothing flagged.
8. Right. 0.75, about 0.01, the random level differs.
9. Right. Said the lesson gives no real figure.
10. Right. Cannot be told apart, 55% to 90%, more frauds.
11. Right. About 20 misses, rough because it rests on one fraud. The learner said the lesson gave the rule only for 2 frauds.
12. Right. Counts, measures, "never fraud", 0.61, ten times the honest payments, what to report. The learner said the four counts and the 0.61 figures with more honest payments were not written in the text.

## What was changed

- The four counts at 0.5 are now stated in the text of step 2.
- Experiment 1 now gives the 0.61 figures with ten times the honest payments (false alarms 5 to 50, precision 75% to 23%), as checked by the lesson's code.
- "Labels you never get" now says that an estimate from 1 fraud is rougher than one from 2.
- A confusing phrase in the first recall card ("true positives of the world") was removed.
- Exam and rubric unchanged.

## Source check

Opened the four listed sources: the 0.5 default and threshold tuning, the confusion matrix layout and `ravel` order, average precision and its warning on straight lines, the Google guidance on accuracy and recall, and the Saito and Rehmsmeier abstract. All hold.
