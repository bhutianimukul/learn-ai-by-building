# Exam result: LoRA

Run on 2026-12-26. Zero-knowledge learner, lesson only (with its two catch-up cards). Graded against the rubric in `exams/5-training/lora.md`.

**Score: 12 right, 0 partly right, 0 wrong. Pass** (mark: 10 of 12, none wrong on 1, 4 and 6).

- Question 1 (trace): right. All five steps and the check.
- Question 2 (count): right.
- Question 3 (random or zero start): right. The learner noted that the lesson said only indirectly what a random B breaks.
- Question 4 (floor): right. It did not name the next rank to try.
- Question 5 (rank): right.
- Question 6 (applied twice): right.
- Question 7 (merge or not): right.
- Question 8 (going back): right.
- Question 9 (GPT-3): right.
- Question 10 (measured rank): right.
- Question 11 (layers and rate): right.
- Question 12 (the trap): right. It said the lesson does not give the rank and listed what the lesson has instead.

## Changes to the lesson

- "Start as nothing": now says directly that random numbers in both matrices change the outputs before any training.
- Experiment 2: "the same as without the adapter" now gives both losses, 1.5478 and 1.5479.
- Experiment 1: the 2025 study reports no distinct floor on data sets too large for the adapter. The lesson now says so, and the claims sheet has the quote.

## Source check

Opened again: the paper's GPT-3 checkpoint and memory figures, its attention-only setup and its rank 1 result; the 2025 study on attention-only LoRA, learning rate and large data sets; the PEFT defaults and merge calls. All held, apart from the floor point above.
