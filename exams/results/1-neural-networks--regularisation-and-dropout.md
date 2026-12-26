# Exam result: Dropout and weight decay

Date: 2026-12-26. Zero-knowledge learner, lesson only (with its catch-up cards).

**Score: 11 right, 1 partly right, 0 wrong. Pass** (mark: 10 of 12, none wrong on 3, 5 and 9).

1. Right. 4.7, 4.9, fades towards 0.
2. Right. `[5, 0, 2.5]`, unchanged in use, same average sum.
3. Right. Dropout left on, `model.eval()`, same input twice.
4. Right. Five readings, 0.733 with dropout off, 0.634 is a lucky roll.
5. Right. A is better; B underfits, with the decay 0.3 numbers.
6. Right. `nn.Dropout(0.2)`.
7. Right. Signal weights are pushed back by their slope, noise weights are not.
8. Right. 0.990, 0.368, 0.905, AdamW.
9. Right. 4, 6, 0.99, switched-off neuron. The learner said the lesson did not state why the slope is 0.
10. Partly. Correct "no", numbers and change in stopping time, but not that the difference is too small to trust on 100 rows. The lesson did not say it for this comparison.
11. Right. Published settings, inferred reason, advice for a small fine-tune.
12. Right. Said the lesson has nothing about Claude.

## What was changed

- Lesson, "Brake 2: dropout": a switched-off neuron's output weight has slope 0 from that row (matches the training code).
- Lesson, "What the brakes did not do": these differences are too small to trust on 100 rows.
- Claims sheet: added the PyTorch `AdamW` default decay of 0.01.
- Exam and rubric: unchanged.

## Outside claims checked

Confirmed against the sources: the 2014 paper's digit error rates and quotes, GPT-3's weight decay, PaLM's dropout, nanoGPT's defaults and decay rule, and the PyTorch `AdamW` default.
