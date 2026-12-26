# Exam result: Backpropagation 1: a value that remembers

Run on 2026-12-26. Learner: zero-knowledge learner, lesson only (with its catch-up cards). Grader: a separate agent, against the exam's rubric.

**Score: 12 right, 0 partly, 0 wrong. Pass** (mark: 10 of 12, none wrong on 2, 4 and 9).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | The float keeps only the number; `data`, `op` and `parents`. |
| 2 | Right | 4 Values, 14.0, `*`, the sum then `a`, and both leaves. |
| 3 | Right | -7.0, `lift(other) - self`, and why `a - a` hides it. |
| 4 | Right | 9.0, 0.0, run the forward pass again, and the spreadsheet. |
| 5 | Right | Two nudged replays, divided by `2h`, -6 and its meaning. |
| 6 | Right | A lost use, a lost order, and why micrograd can use a set. |
| 7 | Right | Shared Values, 21 and 2,097,151, and the set of seen Values. |
| 8 | Right | Nothing about the `if`, the subtraction because 81 is more than 50, and the branch not taken. The learner found part (b) unclear. |
| 9 | Right | The cause, 703 and how it adds up, `.data` and the FAQ's advice. |
| 10 | Right | Gave no number and said the lesson has none. This is the intended trap. |
| 11 | Right | Sign and parents, and why a function cannot be saved. |
| 12 | Right | All the rubric requires. One slip: it wrote the formula as `(1.0 - (p * 2.0))`, while the code prints `(1 - (p * 2))`, because a lifted whole number stays an integer. |

## Misses

None.

## Question 8(b)

The learner said the wording did not match the lesson's function. The answer in the rubric (81) is correct for the function: three multiplications of `y`, which starts at `x`, give `x` to the 4th power. The wording "multiplied by itself three times" could also be read as 27, and the question did not show the loop. It is now stated with the function's own steps. It did not mislead the learner, who answered from the function.

## Question 10

Not a gap. The lesson gives no size for PyTorch's record, and the question tests that the reader does not invent one.

## Outside claims checked

Confirmed against the sources on 2026-12-26: micrograd's set of parents, function per step, lack of `__eq__` and size of about 100 lines; microgpt's stored slopes; the PyTorch 2.16 autograd quotes; the FAQ's advice on accumulating history; and the `no_grad` statement on memory.

## Changes

Question 8(b) of the exam reworded. The rubric and the lesson are unchanged.

The reworded question has not been retaken.
