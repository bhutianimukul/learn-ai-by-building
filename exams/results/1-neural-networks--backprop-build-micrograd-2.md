# Exam result: Backpropagation 2: gradients flow back

Date: 2026-12-26. Zero-knowledge learner, lesson only.

**Score: 12 right, 0 partly, 0 wrong. Pass** (mark: 10 of 12, none wrong on 2, 4 and 5).

1. Local slopes: right.
2. A walk by hand: right.
3. Half of everything: right.
4. The order: right.
5. Two walks: right. The learner gave the reason for -90 but found no arithmetic behind it in the lesson.
6. The price: right.
7. A new operation: right.
8. The corner: right.
9. A smaller nudge: right.
10. The trap (PyTorch speed): right, answered "not taught".
11. RecursionError: right.
12. Cumulative trace: right. The learner had to take `lift` from the lesson before, because this lesson's class does not have it.

## Changed in the lesson after the exam

- "Leftover slopes" now works through the numbers that lead to -90.
- Step 1 now says that the class built in the steps has no `lift`, so both sides must be Values, and that the ready-made engine in the cells after Step 4 has it.

The two additions were not examined again. The exam and rubric are unchanged.

## Outside claims checked against their sources

Karpathy's sentence that micrograd runs the same algorithm as `loss.backward()`; micrograd's `engine.py` (recursive ordering, and it reads the inputs' numbers during the walk); PyTorch's tutorial on `retain_graph`, gradients on leaves only and the default starting slope of 1; its notes on the error for changed saved arrays and on non-differentiable points; and its pages for `gradcheck`, `backward` and `zero_grad`. The video chapter title about a value used more than once is also there. All hold. PyTorch was not run.
