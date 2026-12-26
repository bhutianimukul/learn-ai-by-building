# Exam result: Activations, gradients and normalisation

2026-12-26, zero-knowledge learner, lesson only.

**Score: 12 right, 0 partly right, 0 wrong, 0 not taught. Pass** (mark: 10 of 12, none wrong on 2, 4 and 6).

1. By hand: right.
2. Three patients: right.
3. It looks fine: right.
4. After the release: right. The learner found "test in CI" unclear, since the lesson names a check and no CI job.
5. It depends on the traffic: right.
6. First line of the log: right.
7. Running average: right.
8. Constants: right.
9. Is it always worth it: right.
10. Batch of two: right. Layer normalisation for a new model was not named; the lesson did not link it to this bug.
11. Transformer: right.
12. The trap: right. It said that the lesson says nothing about Claude.

## Changed

- Lesson: LLaMA normalises the input of each sub-layer, not of each block (checked against the paper). Exam rubric 12 changed to match.
- Lesson: the sentence on why language models use layer normalisation now names the table rows it means.
- Lesson: the bug row on batches of 2 now says what is lost, marks the last column's entry as a fix, and adds layer normalisation for a new model.
- Exam question 4(d): "test in CI" is now "test ... before the release".

## Sources checked

Five outside claims were opened: the 14 times fewer steps (2015 paper), the 2018 study on why it helps, the LLaMA normalisation, the PyTorch `BatchNorm1d` defaults and variance formulas, and the 0.97 and 0.001 limits in the lecture notebook. The layer-norm paper's reasons were also checked. All held except the LLaMA wording above.
