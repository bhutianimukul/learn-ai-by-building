# Exam result: Break it on purpose

Run on 2026-12-26. Zero-knowledge learner, lesson only (with its case-study card). Graded against the rubric in `exams/12-production/incident-drill.md`.

**Score: 11 right, 1 partly right, 0 wrong. Pass** (mark: 10 of 12, none wrong on 1, 4 and 6).

1. Right. 41% of the failures at 40% of the traffic says nothing against version 7.
2. Right.
3. Right. Germany $0, France $60.
4. Partly. Fault, field and lower cost were right. The learner could not tell which second dashboard the question meant (unclear question).
5. Right. $0.00254.
6. Right.
7. Right.
8. Right.
9. Right. Said that the lesson gives no frequency and no share.
10. Right.
11. Right. Versions and date. The learner found the lesson unclear about which versions.
12. Right.

## What was changed

- Question 4 and its rubric now ask what the error count and the cost showed, not about "two dashboards".
- Lesson, "In real models": says that "version" covers the prompt, the settings and the code, and that the idle state of a session should be logged.
- Lesson, "Actions that get done": the action types of Google's example include "other" too. Claims sheet updated to match.

## Source check

Only the author had checked the claims. Opened the pages behind the riskiest ones: the two Google troubleshooting and postmortem chapters' quotes, the workbook's owner quotes, the example postmortem's action table, the Anthropic postmortem used by the case card, and the OpenTelemetry token attributes. All held except the incomplete list of action types, fixed above.
