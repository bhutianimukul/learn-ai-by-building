# Exam result: Scale 2: queues, serverless against always-on

Run on 2026-12-26. Zero-knowledge learner, lesson only (with its catch-up card).

**Score: 11 right, 1 partly right, 0 wrong. Pass** (mark: 10 of 12, none wrong on 2, 5 and 9).

- Question 1, right.
- Question 2, right. It could not explain $30.58 against 180 × 105 s (about $30.9). The lesson's code gives 178 cold starts: 2 requests arrive while the GPU is still loading and add no billed time.
- Question 3, right.
- Question 4, right.
- Question 5, right.
- Question 6, right. The wording of (c) suggested that the calendar was better in people, which it is not.
- Question 7, right.
- Question 8, right.
- Question 9, partly right. It gave no time and no cost and said what to measure, but did not say that the lesson has no Modal price or that the provider's own price is needed.
- Question 10, right.
- Question 11, right.
- Question 12, right. It left out that a service should refuse to start with an empty key.

## Changed

- Lesson: the first reveal now explains 178 × 105 s; "every person waits a minute and a half" corrected, as 2 wait less.
- Lesson: the quote "for fast answers" was not on the Runpod page; replaced by its words, "for max responsiveness".
- Lesson: the Cloud Run start of about 5 seconds is now tied to L4 and Blackwell GPUs.
- Lesson: the advice to rerun step 2 now includes your provider's price.
- Note: "all wait 90 s" is now "178 wait 90 s".
- Exam: question 6(c) reworded; rubric 2 says 178 of 180; rubric 12 no longer suggests that the 8 to 18 machine runs at night.

## Sources checked

Opened on 2026-12-26: Runpod prices, billing and endpoint settings; Cloud Run GPU, autoscaling, billing and GPU best practices; Modal cold start. The prices and the other checked claims hold. The page says that none of the three services was used and that the 90 s cold start was chosen.
