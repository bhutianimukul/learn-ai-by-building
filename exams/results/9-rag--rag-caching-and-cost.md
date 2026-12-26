# Exam result: Production RAG, caching and cost

## Round 2

2026-12-26, a new zero-knowledge learner, lesson only, after the repairs from round 1. **Round 1 failed.**

**Score: 11 right, 1 partly right, 0 wrong. Pass** (mark: 10 of 12, none wrong on 3, 5 and 10).

1. Split the bill: right.
2. Two weeks of work: right.
3. What is in the key: right.
4. Two versions: right.
5. Before or after: right.
6. A wonderful release: right.
7. The empty search: right. The learner noted that removing a stored bad reply was not taught. The question did not ask for it.
8. Another company's 60%: right.
9. Room: right.
10. The trap: partly. It promised no number, but did not say how to find out (own logs, own token counts, measured latency). The question did not ask.
11. New embedding model: right.
12. Cumulative trace: right.

### Changed after round 2

- Lesson: a bad reply that is already stored has to be deleted, and its sources help to find it.
- Exam: question 10 now asks how to find out. The rubric is unchanged.

The learner was not run again after these changes.

## Round 1 (failed)

2026-12-26, zero-knowledge learner, lesson only.

**Score: 7 right, 5 partly right, 0 wrong. Fail** (mark: 10 of 12, none wrong on 3, 5 and 10).

1. Split the bill: right.
2. Two weeks of work: right.
3. What is in the key: right.
4. Two versions: right.
5. Before or after: partly. All figures and the verdict are right, but it did not say that the traffic is invented. The question did not ask.
6. A wonderful release: right.
7. The empty search: right.
8. Another company's 60%: partly. It left out the other levers (smaller model, fewer pages). The question did not ask.
9. Room: right.
10. The trap: partly. It promised no number, but did not say to measure latency or token counts. The lesson did not say to measure time.
11. New embedding model: partly. It did not say to embed everything again. The lesson did not say it.
12. Cumulative trace: partly. The steps paid were right, but the first visit was added up wrongly ($0.005876 for $0.005636), a slip.

### Changed after round 1

- Lesson: a model change now has a full repair (model name in the key, embed all documents again).
- Lesson: the log advice now includes the time of each step, and says no time was measured.
- Lesson: the saving of the nightly cache with the small model is $297 a month, not $300.
- Exam: questions 5, 8 and 12 now ask for, or state, what the rubric assumes. The rubric is unchanged.

### Outside claims checked

Opened on 2026-12-26 and confirmed: Anthropic model prices, the 512-token minimum of the prompt cache, OpenAI embedding prices, the Voyage reranker price and token formula, and LangChain's embedding cache statements.
