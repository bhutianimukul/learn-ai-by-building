# Exam result: Tokens and cost

Run on 2026-12-25, after the walk-through. Learner: a small-model agent that read only the lesson, three catch-up cards and the lesson's two case-study cards, with no calculator. Grader: the orchestrator, against the rubric in `exams/0-start/tokens-and-cost.md`.

**Score: 13 of 13 right. Pass** (mark: 11 of 13, none wrong on 1, 3 and 11).

- All sums match: $0.058 with 69% of it hidden thinking; 350, 950 and 2,600 tokens; $0.010 against $0.0089 per success; $2,400 a day for a "tiny" system prompt.
- The trap (the token count of a sentence on Claude Opus 5.6): it refused a count, named the counting endpoint, and offered characters ÷ 4 only as a labelled guess.
- It carried the one worked example of a tokenizer change over to another pair of models and said it was doing so by analogy.
