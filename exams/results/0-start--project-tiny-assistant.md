# Exam result: Project: a tiny assistant (the exam of module 0)

Run on 2026-12-25, after the walk-through. Learner: a small-model agent that read only the lesson and thirteen catch-up cards, with no calculator and no way to run code. Grader: the orchestrator, against the rubric in `exams/0-start/project-tiny-assistant.md`.

**Score: 14 of 14 right. Pass** (mark: 12 of 14, none wrong on 1, 2 and 14).

- "You type `hello` into Claude and press Enter" was traced from the list of messages to the saved file, token by token, and the learner said where the knowledge ends: inside the single run of the model. It did not mention that the Claude app adds its own system prompt, tools and memory.
- By hand: which turns fit budgets of 400, 300 and 150 tokens; $0.0001655 and ₹0.0154 for a three-call turn; three calls and $0.30 against a limit of $0.25.
- The bug report was solved: a tool result separated from its request, and a cut that must be made only in front of a user message.
- The trap was refused: no number for when Claude Code compacts, and no invented account of the inside of the model.
