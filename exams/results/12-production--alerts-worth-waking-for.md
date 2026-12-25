# Exam result: Alerts worth waking up for

2026-12-26, zero-knowledge learner, lesson only

**Score: 12 right, 0 partly, 0 wrong, 0 not taught, of 12. Pass** (mark: 10, none wrong on 2, 5 and 7).

1. Right. Answered 95%, right 84%, and both faults of "98% success".
2. Right. Burn 12, 60 hours, the one-hour rule does not fire.
3. Right. Graph, page, ticket, graph, with reasons.
4. Right. Bad minutes stay in the window; add a 5-minute window and require both.
5. Right. Highest burn 12.5, so never; new rule at burn 5.
6. Right. 10.8 minutes; never at 14.4; the six-hour rule after 180 minutes.
7. Right. Quality indicator from judged samples; go back to the last good version.
8. Right. Burn 10, no page at 14.4; two ways and one cost.
9. Right. The lesson does not say, and the answer gives no number.
10. Right. Judge stopped or changed; no verdicts for an hour is a ticket.
11. Right. 81 false alarms in 1,000 hours, about twice a day.
12. Right. Two indicators with denominators, rules, first action, tests and the refund-only failure.

The learner called two questions unclear. Question 9 is meant to be unanswered by the lesson. Question 12 asks for the learner's own design; the lesson gives the method for targets and sample size, so nothing was added.

## Changes

- Exam, question 8: it asked how to stop "such pages" although its own case does not page at 14.4. It now asks how to stop a quiet service from paging on stray failures. The rubric is unchanged.
- Lesson: no change.

## Outside claims checked

Opened the sources on 2026-12-26. All hold:

- SRE Workbook ch. 5: burn-rate definition, the 1/12 short window, the 14.4, 6 and 1 table, the 90% target that can never alert, the low-traffic options.
- SRE Workbook ch. 2: 100% is the wrong target, written policy and freeze.
- SRE Book ch. 6: the 200-with-wrong-content definition and the tests before a page.
- SRE Book ch. 11: at most 2 incidents per 12-hour shift, median 0.
- Anthropic postmortem: dates, 0.8% and 16%, and the quotes on detection.
