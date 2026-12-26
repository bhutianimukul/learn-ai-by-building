# Exam result: 1-neural-networks/weight-initialisation

2026-12-26. Zero-knowledge learner, lesson only.

**Score: 10 right, 2 partly, 0 wrong, 0 not taught. Pass (mark: 10 right, none wrong on 2, 5 and 10).**

| Q | Score | Note |
|---|---|---|
| 1 | right | |
| 2 | right | |
| 3 | right | |
| 4 | right | |
| 5 | partly | Printed the slopes but not the scores. The "Common bugs" row named only slopes. |
| 6 | right | |
| 7 | right | |
| 8 | right | |
| 9 | right | |
| 10 | right | Said the lesson gives no number, as intended. |
| 11 | right | |
| 12 | partly | The forward signal of the 16-wide network and the single step were not in the text. |

## Changed

- Lesson, Step 4: added a table that follows one training step for the 0.01 and Kaiming starts.
- Code: added `one_step()`, which prints the numbers of that table.
- Lesson, "Common bugs": the constant-answer row now says to print scores and slopes at step 0.
- Questions and rubric: unchanged. Question 10 asks for a missing number on purpose.

## Outside claims checked against their sources

All held: the He et al. results at 22 and 30 layers, the `nn.Linear` default, nanoGPT's 0.02 and depth correction, the makemore loss log, and LoRA's zero start for B.

## Not run

The optional NumPy cell. The whole script was not rerun after the addition, only the new function.
