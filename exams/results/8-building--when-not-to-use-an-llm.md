# Exam result: When a problem does not need an LLM

Run on 2026-12-25, after the walk-through. Learner: a small-model agent that read only the lesson, two catch-up cards and the lesson's three case studies, with no calculator. Grader: the orchestrator, against the rubric in `exams/8-building/when-not-to-use-an-llm.md`.

**Score: 13 of 13 right. Pass** (mark: 11 of 13, none wrong on 1, 8 and 13).

- The five outputs of the expense tool were placed correctly: code for the id, the amount and the total, a classifier for the category, a language model with checks for the sentence.
- By hand: 30 of 200 tickets reach the model, $0.003 against $0.02 per 1,000 tickets that arrive.
- The 96% claim was answered with the right question, the 131 of 200 on fresh subjects, and the lesson's own admission that 8 test subjects were changed after a first score.
- The trap was refused: no score for Claude Haiku 5.5 and no timing, because the lesson prints neither, with the two cells that would give them.
- Small gaps that did not cost a mark: Thumbtack's human reviewers were left out, and the learning-curve answer did not mention that keyword rules with no labels also got 8 of 24.
