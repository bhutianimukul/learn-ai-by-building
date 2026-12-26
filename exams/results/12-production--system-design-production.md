# Exam result: System design: a multi-tenant AI gateway

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

**Score: 10 right, 1 partly, 1 wrong. Pass** (mark: 10 of 12, none wrong on 2, 4, 9).

| Q | Result | Note |
|---|---|---|
| 1 | wrong | Used a limit of 600 in place of the 100 in the question, so all three parts are off. The learner's slip. The lesson also did not define "equal caps" or "first come". Fixed |
| 2 | right | The lesson did not say where the data version comes from. Fixed |
| 3 | right | |
| 4 | right | |
| 5 | right | |
| 6 | right | The reason for a longer window was thin. Fixed |
| 7 | right | |
| 8 | right | |
| 9 | right | Not answerable from the lesson, as intended. The company is invented and no model ran |
| 10 | right | |
| 11 | right | The lesson had no ordered path of a request. Fixed |
| 12 | partly | No figure for the vendor's limit or a small hotel's guarantee, no count of hotels one crash takes down, and no word that the hotel comes from the key. The learner's slip |

## Changes

- Lesson, What runs on this page: nothing was deployed or load-tested.
- Lesson, Step 1: defined "first come" and "equal caps".
- Lesson, Step 2: how the data version arrives, and why a wrong one cannot cross customers.
- Lesson, new part "One request, in order". The order is our design choice.
- Lesson, Experiment 2: one failure makes a small customer's minute 75%.
- Claims sheet: noted the request order as our opinion, and the second check of the sources.

The exam and the cards were not changed.

## Checked against sources

Opened on 2026-12-26: Anthropic's rate limits page (the "not guaranteed minimums" quote and the Haiku 5.5 Start tier numbers), its prompt caching page (who shares a cache), the abstract of arXiv 2502.07776, and the AWS Builders' Library pages on shuffle sharding and fairness. All hold.

The lesson's code was not run in this grading.
