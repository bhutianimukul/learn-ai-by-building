# Exam result: Load testing

Date: 2026-12-26. Zero-knowledge learner, lesson only (with its two catch-up cards).

**Score: 12 right, 0 partly, 0 wrong, 0 not taught. Pass** (mark: 10 of 12, none wrong on 2, 6 and 9).

1. By hand: right (4 a second, 12 users, 9 seconds).
2. The promise: right.
3. Knee rule: right (10 users).
4. Short ramp: right.
5. Choose the test: right.
6. Whose limit: right. The learner found "the server's processor" ambiguous.
7. The multiplication: right.
8. Servers: right (8).
9. May I: right.
10. Launch day: right. The learner noted that the size of Anthropic's "step" is not given.
11. The trap: right. Gave no number. The learner listed it as "not taught", which is the expected answer.
12. Cumulative trace: right.

## Changed

- Exam question 6: "server's processor" is now "endpoint's processor".
- Lesson, "Check a test with one multiplication": report C was described as Experiment 2's run, but that experiment is an open test with no users. It now says what a closed test would claim with the same numbers.

## Sources checked

Anthropic rate limits (ramp limits), OpenAI rate limits (`slow_down`), LiteLLM benchmarks, Locust wait times and the vLLM benchmark CLI, all opened on 2026-12-26. All five claims hold.

## Open

The lesson quotes "at most one step per minute" without saying what a step is. Anthropic's page says the step varies by model and can change, and that the error message usually states it. That fact is not yet in the claims sheet or the lesson, so it was not added.
