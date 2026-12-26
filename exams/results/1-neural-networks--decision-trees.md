# Exam result: Classical ML 4, decision trees

Run on 2026-12-26, zero-knowledge learner, lesson only.

**Score: 12 right, 0 partly, 0 wrong, 0 not taught. Pass** (mark: 10 of 12, none wrong on 2, 4 and 7).

1. Right. Both questions, 89% and where it comes from, and the same leaf for 5,000 words.
2. Right. 0.189, and why the pure group wins.
3. Right. Splitting off a single call; 0.459.
4. Right. 82.8% against 90.0%, 47 leaves, 30 with one or two calls, 0% or 100%.
5. Right. Both defaults, 3 and 5, random tie-breaking.
6. Right. Three cures with their numbers; pruning needs kept-aside calls.
7. Right. Every first gain is 0; two ways out.
8. Right. Only the order counts; the slanted border.
9. Right. 81.1% and 87.8%, and why depth 2 still wins.
10. Right. Many different values; shuffle on new calls; 0.9 points.
11. Right. The lesson measured no times, and the answer says so.
12. Right. Columns, limits, checks on other runs, and no claim of cause.

**Changed in the lesson**

- Step 3 now states the second cut outright (3.05, where 3 was planted).
- Experiment 2: growing far and pruning needs a tree that may ask a question with no gain, and the `grow` of the lesson stops there. The text now says so.
- The permutation result for the coin now says that the score rises when it is shuffled.

**Sources checked:** the scikit-learn pages for the classifier defaults and tie-breaking, the decision tree guide (starting values, NP-complete, extrapolation, instability, missing values), permutation importance and forests. The claims tried hold.
