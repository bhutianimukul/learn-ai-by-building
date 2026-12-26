# Exam result: Budgets and graceful failure

2026-12-26. Zero-knowledge learner, lesson only (with its catch-up cards and case-study card). Scored against the rubric as it stood when the exam was taken.

**Score: 10 right, 2 partly right, 0 wrong. Pass** (mark: 10 of 12, none wrong on 3, 4 and 8).

1. How much to hold: right.
2. Which rung: right.
3. The overshoot: right.
4. Whose fault: right.
5. All or none: right. One side remark about which refusal starts the leak was backwards.
6. Two messages: right.
7. The crash: right.
8. Status 429: right.
9. The month: partly right. Did not say how long the vendor's stop lasts. The lesson did not say it.
10. Choosing the number: partly right. Sized the limit on 99 users in 100 and not on the most expensive one, and gave no warning about a longer tail. The question also clashed with the lesson's "$0.08 is above the highest day": in the code the highest day is 6.9 cents, so the lesson is right, and the question had used 8.
11. The trap: right. The lesson gives no quality figure, and the answer said so.
12. Cumulative trace: right.

## Changed

- Lesson: the vendor's cap now says when use starts again; the highest simulated day (6.9 cents) is shown beside the $0.08 sentence; one sentence says the page does not measure the small model's quality; the sweeper's time now covers a hold on a whole agent run.
- Lesson: the LiteLLM sentence now says that its reservation does not cover every scope (agent sessions are one exception).
- Lesson: cut sentences and two interview answers that only repeated other parts.
- Exam, question 10: the proposed limit is $0.09, and the question now asks for a limit that steps none of the listed users down, and for a warning. Rubric figures follow (7.2 and 6.1 cents).

## Outside claims checked

Opened again on 2026-12-26: Anthropic rate and spend limits, OpenAI spend limits, LiteLLM budgets, Google Gemini billing, GitHub Copilot usage-based billing. All held except the LiteLLM scope above.

## Open

- The lesson is still about 7,250 words with code, over the 6,500 limit. What is left is mostly code cells and text that says something once.
- No single end-to-end trace of an agent run was added.
