# Exam result: 12-production/quality-monitoring-and-drift

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

Score: 11 right, 1 partly, 0 wrong. Pass (mark: 10 of 12, none wrong on 2, 4 and 9).

1. All green: right
2. Which case?: right
3. By hand: right
4. The morning sample: right
5. One low day: right
6. Yesterday: right
7. Small traffic: right. The reader could not tell that the lesson's simulation has five topics.
8. Split the drop: right
9. The trap: right
10. The judge: right
11. Blind spots: partly. For (b) the lesson did not say what the judged sample shows when the tone changes inside a topic.
12. Design it: right. Removing personal data before judging was left out.

## Changed

- Lesson: "What runs on this page" now names the five topics.
- Lesson: the warning about drift inside a topic now says that the judged sample shows such a change only if the answers get worse.
- Summary note: "take the first 100" after sorting by hash now reads "take the smallest 100".
- Exam: nothing.

## Outside claims checked at the source

- Evidently's defaults for categorical columns: chi-squared at 0.05 up to 1,000 reference rows, Jensen-Shannon at 0.1 above that, PSI's default limit of 0.1, and the domain classifier for text.
- The quotes from Husain and Shankar on sampling live traces and confidence intervals.
- Anthropic's guide on agent evals: the role of production monitoring and its weak points.
- Anthropic's postmortem, as quoted in the case card: dates, 0.8% and 16%, and the statements about evaluations.
- The MLOps Zoomcamp monitoring module: the tool chain and the quoted line.

All held.
