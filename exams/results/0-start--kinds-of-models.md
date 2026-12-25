# Exam result: Base, chat and reasoning models; open and closed

Run on 2026-12-25, after the walk-through. Learner: a small-model agent that read only the lesson, three catch-up cards and the lesson's two case studies, with no calculator. Grader: the orchestrator, against the rubric in `exams/0-start/kinds-of-models.md`.

**Score: 13 of 13 right. Pass** (mark: 11 of 13, none wrong on 1, 4 and 13).

- The trace (`hello` typed into Claude) went from the message list through the chat template to the opened assistant turn and the end marker, and said that Claude's own template and markers are not public.
- The Qwen3 text was written out exactly, with no default system prompt. The bill was $0.049 against $0.009, 5.4 times.
- The trap was refused: no average number of thinking tokens. The answer also showed that the lesson never said whose price $4 and $20 is. It now does.
