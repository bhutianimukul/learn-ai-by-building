---
id: top-p
title: Top-p (nucleus sampling)
lesson: 0-start/sampling~top-k-and-top-p-cut-the-tail
check: The sorted probabilities are 0.5, 0.3, 0.1 and 0.1. How many tokens does top-p = 0.7 keep?
answer: 2|two
---
Before a token is picked at random, the unlikely ones are cut off. Top-p decides where to cut. Sort the tokens from most to least likely and add up their probabilities until the sum reaches `p`. Keep those tokens, remove the rest, and scale the kept ones up so that they add up to 1 again.

With probabilities `0.67, 0.22, 0.025, …` and `p = 0.9`: 0.67 + 0.22 = 0.89 is not enough, so the third token is kept too. Three tokens stay, out of 50,257.

The number of tokens kept changes at every step. When the model is sure, one token is enough. When it is unsure, hundreds stay. Top-k, the other common cut, always keeps the same number, `k`.
