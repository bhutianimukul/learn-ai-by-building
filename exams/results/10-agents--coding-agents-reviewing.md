# Exam result: Coding agents at work 2: reviewing their code

Run on 2026-12-26, zero-knowledge learner, lesson only.

**Score: 12 right, 0 partly, 0 wrong, 0 not taught. Pass** (mark: 10 of 12, none wrong on 2, 4 and 9).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | 5 and 7, the 20-order test, and input, result, wanted. |
| 2 | Right | Pipeline, tests, code. Group comes before size. |
| 3 | Right | 119 both times, only the test got looser, the scanner and the new test on the old code. The learner could not see where 120 comes from; see change 1. |
| 4 | Right | Red, red, green with a reason. It found nothing on a red test under "no change in behaviour"; see change 2. |
| 5 | Right | Both cases, request lost, 1000 and one key. |
| 6 | Right | A customer with no amount, and a second currency. |
| 7 | Right | Request changes, then approve. It could not tell what an answered question becomes; see change 3. |
| 8 | Right | Four of five fully run and all with a bug, and what a gap is good for. |
| 9 | Right | No rate can be given. It did not repeat that the scanner found one of five, which the question does not need. |
| 10 | Right | The quoted sentence, no run, no approval. |
| 11 | Right | 25 becomes 10, why nobody saw it, `ast` and its limits. |
| 12 | Right | Claim, pipeline and tests, inputs with the role in the key, callers, findings, decision. |

The learner's section citations support the answers.

## Changes

1. Lesson, step 2: added why the removed test expected 120 (7 + 7 + 7 of tax on 99 cents). Checked against the lesson's code.
2. Lesson, experiment 2: added what a red test means when the claim is "no change in behaviour".
3. Exam, question 7(b): the author's answer now says that the loop is not slow, so the question has one result. The rubric is unchanged.

## Source check

Opened the sources of the five riskiest outside claims: Claude Code Review (four stages, no building or running, the no-findings and no-approval sentences, plans), the fresh-context subagent, ImpossibleBench's monitor numbers and its "backward compatibility" case, the GitHub guide's quotes and ten-minute plan, and the Codex pages (P0 and P1, rules, 100%). All hold.

## Labels

The page says that the five changes were made for the lesson and by no coding agent, and that the `REVIEW.md` example was not run. The lesson has no `settings.json` example.
