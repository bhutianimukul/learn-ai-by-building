# Exam result: 12-production/cicd-canary-and-rollback

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

Score: 11 right, 1 partly, 0 wrong. Pass (mark: 10 of 12, none wrong on 2, 4 and 9).

1. The flat line: right
2. Four verdicts: right
3. Monday, 09:00: right
4. Plan the wait: right
5. "Make it 1%, to be safe": right
6. 17 in 100: right
7. All rows together: right
8. Back to zero: right
9. The trap: right
10. Shadow or canary?: partly. (c) The lesson did not say what to do when a mistake is cheap.
11. The story: right. (b) Two places in the lesson matched, and the bug row gave only one cause.
12. Design it: right. The eval gate and must-pass list were left out.

## Changed

- Lesson, shadow traffic: added when to go straight to a small canary.
- Lesson, bugs table: the "users complain" row now also names what nobody measures.
- Lesson, step 2: "half the drop costs about four times the wait" is now "about three times", as the table shows.
- Lesson, the Anthropic case: the two companies said which evaluations they would add or improve, not that they had all been added.
- Exam: question 11 (b) now asks for the interview question only.

## Outside claims checked at the source

- Google SRE Workbook: the definition of canarying and control, the 1% overall error rate, before and after, "no more than a dozen", one canary at a time, teeing.
- Argo Rollouts: abort on failure, pause on an inconclusive run, `setWeight`, `interval`, `successCondition`.
- OpenAI: the offline evals and A/B test, the testers, the dates and the 24 hours of rollback.
- Anthropic: canary groups and evaluations that did not capture the degradation. One sentence about what followed was corrected.
- Haybittle–Peto: p of 0.001 at interim looks and 0.05 at the end (Wikipedia; the original papers were not opened).
