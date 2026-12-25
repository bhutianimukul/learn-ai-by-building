---
id: softmax
title: Softmax
lesson: 0-start/sampling~softmax-scores-become-probabilities
check: Scores 1 and 0 give exp values 2.72 and 1. What is the probability of the first token, to two decimals?
answer: 0.73|.73|73%|73
---
A model gives every token a score, and a score can be any number. Softmax turns a list of scores into probabilities in two moves: take `exp` of every score, which makes it positive, then divide each result by the total, so that they add up to 1.

Scores `2, 1, 0` become `7.39, 2.72, 1`. The total is 11.11, so the probabilities are about `0.665, 0.245, 0.090`.

Only the gaps between scores matter. `102, 101, 100` gives the same three probabilities. One more point of score always means 2.72 times as likely.

```python
import math
exps = [math.exp(s) for s in [2, 1, 0]]
probs = [e / sum(exps) for e in exps]      # [0.665, 0.245, 0.090]
```
