# Exam result: 12-production/fallbacks-and-outages

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

Score: 10 right, 2 partly, 0 wrong. Pass (mark: 10 of 12, none wrong on 2, 5 and 9).

1. Move on or stop: right
2. What the breaker changes: right
3. Read the log: partly. Said the provider came back after the first probe failed. The log cannot show that, and step 3 of the lesson says so by example.
4. At night: right
5. It worked, and it failed: partly. Part (b) was unclear, so the limits and counts were not given.
6. Json trouble: right
7. 99.99%: right
8. Late results: right
9. Two real incidents: right
10. The vendor does it for me: right
11. The trap: right
12. Cumulative trace: right. The lesson did not say how a skipped model is recorded; now stated.

## Changed

- Lesson: a model that a breaker skips is not listed in `failed`.
- Lesson: shared trouble of 0.5% takes half of the gain from a second provider, not "nearly all" (432 minutes to 220, against 4).
- Exam: question 5(b) now asks for the backup limits and the unanswered counts. Rubric unchanged.

## Outside claims checked at the source

OpenAI's write-up of 10 June 2025 (peak and hours), Anthropic's postmortem (quotes and the 16% figure), Anthropic's server-side fallback, refusals and ramp-limit pages, the AWS article, the Salesforce design and Microsoft's circuit breaker page. All held.
