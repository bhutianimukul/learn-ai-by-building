# Exam result: Logarithms and exponents

2026-12-26, zero-knowledge learner, lesson only.

**Score: 12 right, 0 partly, 0 wrong, 0 not taught, out of 12. Pass** (mark: 10 right, none wrong on 2, 5 or 7).

1. Right: what a log is, why a logprob is never above 0, and when it is 0.
2. Right: underflow, the silent rounding, and adding logs.
3. Right: A, about 7.4 times.
4. Right: 0.665, 0.245, 0.090; adding 5 changes nothing; loss 1.41.
5. Right: `inf / inf`, the shift, 89 and 12. The learner noticed that the bug table said 88 and 11.
6. Right: check whether the format is float16 or bfloat16.
7. Right: confident and wrong, `log(0)`, `log_softmax`, and the ceiling of `1e-9`.
8. Right: about 10.8, with both explanations.
9. Right: about 70%, not a truth claim, and the placeholder.
10. Right: all four numbers and both uses.
11. Right: the sum of logs is the product; `logsumexp` gives 0.7.
12. Right: the trace, and both "not taught" points.

## Changed

- The "Common bugs" table now gives the same overflow limits as "Break it": plain `exp` overflows from 89 in 32 bits and from 12 in 16 bits, in whole scores.

## Outside claims checked against their sources

PyTorch's `log_softmax` warning, PyTorch's float16 and bfloat16 bit layouts, OpenAI's `-9999.0` value, Karpathy's "verify loss @ init", and the Deep Learning book's chapter 4 on stabilising softmax and log softmax. All five hold.
