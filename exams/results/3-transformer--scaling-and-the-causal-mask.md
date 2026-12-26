# Exam result: Scaling by √d and the causal mask

Date: 2026-12-26

Reader: zero-knowledge learner, lesson only

**Score: 10 right, 2 partly, 0 wrong, 0 not taught. Pass** (mark: 10 of 12, none wrong on 2, 5 and 7).

| Question | Score | Note |
|---|---|---|
| 1. The size | right | |
| 2. By hand | right | |
| 3. The slope | right | |
| 4. Ten starts | right | |
| 5. Too good | right | |
| 6. The coins | right | |
| 7. Order | right | |
| 8. Divided by d | right | |
| 9. Not a limit | right | |
| 10. nan | right | |
| 11. Trace | partly | called the share without division not computable; the question did not give the rest of the row |
| 12. Beyond the lesson | partly | said it is not taught, but not where to look; the lesson did not say |

## What was changed

- Exam, question 11: gives the other three raw scores of the row. Rubric unchanged.
- Lesson, "What to do with this as an engineer", item 1: for a particular model, read its published code and config.

## Source check

Opened the paper, nanoGPT's model.py and the two PyTorch 2.16 pages. Confirmed: the quoted reason for the root, the variance footnote, dₖ = 64 and the mask sentence; nanoGPT's lines and its call with `is_causal=True`; `is_causal=False` as the default; the opposite meanings of `True` in the two PyTorch functions. No claim needed correcting.
