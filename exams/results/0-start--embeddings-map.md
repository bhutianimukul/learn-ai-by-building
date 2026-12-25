# Exam result: Embeddings

Run on 2026-12-25, after the walk-through. Learner: a small-model agent that read only the lesson, its five catch-up cards and its two case-study cards. Grader: the orchestrator, against the rubric in `exams/0-start/embeddings-map.md`.

**Score: 13 of 13 right. Pass** (mark: 11 of 13, none wrong on 1, 2 and 10).

- All by-hand values match (2, 1.414, 0.707, −1, 1; 30.7 GB and 5.1 GB; under one cent for the handbook).
- The trap (how HNSW works) was correctly answered "not taught".
- On the cache question it separated what the lesson measured from what it would need to measure on the bot's own model.
- The handbook trace stopped in the right places: how to cut the pieces, how an index works, and how a chat model writes the answer.
