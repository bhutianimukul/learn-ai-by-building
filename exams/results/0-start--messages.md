# Exam result: Messages

Run on 2026-12-25, after the walk-through. Learner: a small-model agent that read only the lesson, its catch-up cards and its case-study card. Grader: the orchestrator, against the rubric in `exams/0-start/messages.md`.

**Score: 12 right, 1 partly right, 0 wrong. Pass** (mark: 11 of 13, none wrong on 1, 3 and 13).

- **Question 1 (trace), partly right.** It had the two requests, the whole list sent again, and a model that keeps nothing. It left out that the system prompt is sent again and that the list is flattened into one text. The lesson teaches both.
- Question 13 (the trap): refused both numbers, and noted that "5 minutes" is about threads and 59% is one company's whole bill.
- All by-hand answers match (9, 25 and 10 messages; 1,050, 1,650, 5,400 and 1,800 tokens).
