---
id: probability-distribution-basics
title: Probability distribution
lesson: 0-start/run-a-tiny-model~one-call-one-list-of-numbers
check: A model gives "girl" 0.6 and "boy" 0.3, and "dog" is the only other token with anything. What does "dog" get?
answer: 0.1|.1|10%|10 percent|10
---
A probability distribution is a list of numbers, one for each possible outcome. Every number is between 0 and 1, and together they add up to 1.

A language model's output is one: a number for every token it knows, saying how likely that token is to come next. Drawn as bars, the bars together always make 100%.

After `there was a little`, a toy model says `girl` 0.6, `boy` 0.3, `dog` 0.1, and 0 for every other token. Check: 0.6 + 0.3 + 0.1 = 1. If `girl` went up to 0.7, the others would have to lose 0.1 between them.
