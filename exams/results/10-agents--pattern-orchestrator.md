# Exam result: Patterns 5: orchestrator and workers

2026-12-26, zero-knowledge learner, lesson only.

**Score: 11 right, 1 partly right, 0 wrong. Passed** (mark: 10 of 12, none wrong on 3, 5 and 9).

1. Which pattern: right.
2. The clock: right (15 s, 25 s, no change).
3. A plan arrives: right.
4. One down: partly. No results and the others still running were right. The answer said the 467 and 145 tokens paid for the two other workers. They are the bill of all four. The lesson's own sentence caused this.
5. Two limits: right.
6. It says something else today: right.
7. An empty reason: right.
8. The bill: right.
9. The trap: right. Gave no rate.
10. Places: right (9 s, 7 s, no).
11. Ten workers: right.
12. Trace: right. The learner had to infer the seconds of each call, which the text did not state in one place.

The learner called 9, 11 and 12 unclear.

## Changed in the lesson

- Experiment 1: said that all four workers are on the bill (467 in, 145 out), not only the two still running.
- "Code along": stated the seconds of each call and what the price page says (question 12).
- "A second chance": said that the retry may take as long again (question 11).
- "In real models": said that Anthropic's post gives no rate for badly made plans (question 9).
- Step 4: said what "half the waiting" and "twice the reading" are each compared with.
- Cut sentences that repeated others, in Step 3, Step 4, the engineer's list, "Where the tokens go" and two interview answers. The lesson is 66 words shorter and still over its length limit: what remains is not plain repetition.

The exam was not changed and has not been run again.

## Outside claims checked against their sources

All held: Anthropic's 90.2% with its models, the token multiples, the parallel subagents and time saved, the early errors, the unsuited tasks and the bottleneck; the guide's definition and its difference from parallelization; Python's `gather`, `wait_for` and `TaskGroup` behaviour; LangChain's three duties.
