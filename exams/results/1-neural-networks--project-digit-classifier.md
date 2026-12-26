# Exam result: Project, a classifier, trained and debugged

Run on 2026-12-26. Zero-knowledge learner, lesson only.

**Score: 11 right, 1 partly right, 0 wrong. Pass** (mark: 10 of 12, none wrong on 1, 3 and 5).

- Question 1 (starting loss): right.
- Question 2 (slopes by hand): right.
- Question 3 (98%): right.
- Question 4 (which round): right.
- Question 5 (what next): right.
- Question 6 (four times table): right.
- Question 7 (counting mistakes): right.
- Question 8 (one pixel): right.
- Question 9 (silent bug): right.
- Question 10 (sure or not): right.
- Question 11 (the trap): right. It said that the lesson never measures real handwriting and gave no share.
- Question 12 (cumulative): partly right. It left out a baseline, the own-picture curve and reading the mistakes one by one.

**Changed in the lesson**

- The starting-loss check now states the rule for any number of classes, ln(classes).
- The engineer's checklist now includes a simple baseline.
- "The Predict table above" is now "The Predict numbers above".

The exam is unchanged.

**Outside claims checked against their sources:** the Karpathy recipe quotes (silent failure, starting loss, data inspection, "by far"), the UCI split of 43 people and its 8 by 8 input, and the label-error figures (3.3% across 10 data sets, 6% of the ImageNet validation set, 0.15% for MNIST). All hold.
