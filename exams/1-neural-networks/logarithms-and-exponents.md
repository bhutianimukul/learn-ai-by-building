# Exam: Logarithms and exponents

Lessons the learner may read: `lessons/1-neural-networks/logarithms-and-exponents.md` and the catch-up cards `content/catchups/probability-distribution-basics.md` and `content/catchups/softmax.md`. Nothing else. The learner is a software engineer who has forgotten school maths and knows nothing about what is inside a model. A calculator, or `math.log` and `math.exp`, is allowed.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 7.

## Questions

1. **In plain words.** A colleague asks: "What is a logarithm, and why is a logprob always negative?" Answer with an example in base 10 and one with a probability. When is a logprob exactly 0?
2. **All zeros.** A script scores 5,000-token documents by multiplying the token probabilities. Every document gets 0.0, so the ranking is useless. (a) What happened, and what is its name? (b) Why was there no error? (c) What do you change, and why does the change keep the ranking right?
3. **Reading differences.** Reply A has a log probability of −40 and reply B has −42. Which is likelier, and by about what factor? Use the lesson's table of `exp`.
4. **By hand.** Scores are 1, 0, −1 for `cat`, `dog`, `door`. (a) Compute the softmax, using the lesson's `exp` table. (b) A teammate says "add 5 to each score to make them all positive first". What does that change? (c) What is the loss if the correct token is `dog`?
5. **It worked on my laptop.** A softmax written in plain Python passes its tests with scores up to 120. In the training job, which uses 32-bit numbers, it returns `nan`. (a) Explain the chain of events from the score to `nan`. (b) Give the fix in one line of code. (c) At which score does plain `exp` fail in 32 bits, and in 16 bits?
6. **Formats.** A teammate reads the lesson's table and says "our 16-bit format cannot hold anything above 65,504". What does the lesson say they must check first, and why?
7. **Infinite loss.** The loss of a training run is fine for hours, then `inf` on one example. The code computes `probs = softmax(scores)` with the biggest score subtracted, then `-log(probs[correct])`. (a) What is special about that example? (b) Why did subtracting the biggest score not help? (c) What should the code do? (d) A colleague proposes `-log(probs[correct] + 1e-9)`. What does the lesson say about that?
8. **First step.** A new model with a vocabulary of 50,257 tokens starts training. The first loss is 30.1. What should it be about, why, and what are the two explanations the lesson gives?
9. **An API answer.** An API returns `logprob: -0.36` for a token. (a) What is that as a percentage? (b) Does it say that the statement is true? (c) In another reply one token has `-9999.0`. What is that value, and what happens to an average if you keep it?
10. **Sum or average.** Candidate X has token probabilities 0.5 and 0.4. Candidate Y has eight tokens of 0.8 each. (a) Which has the higher sum of logs, and which has the lower perplexity? Give the four numbers. (b) When does the lesson say to use each?
11. **Two kinds of adding.** You hold the logs of the probabilities of `Yes` (0.4) and `yes` (0.3). (a) A colleague adds the two logs. What did they compute? (b) Which function do you need, what does it do inside, and what probability results?
12. **Cumulative trace, and a limit.** Trace one training example from the model's raw scores to one loss number, using this lesson: each step, what it guards against, and what the result means. Then: does the lesson tell you how the loss changes the model's weights, or what "cross-entropy" measures?

## Rubric

1. A log asks how many times you multiply: `log10(1000)` = 3 because 10 × 10 × 10 = 1,000. A probability is between 0 and 1, and the log of such a number is below 0, for example log(0.5) = −0.693. It is 0 when the probability is 1. "Never above 0" is the exact form.
2. (a) The product became smaller than the smallest positive float (about 5 × 10⁻³²⁴) and was rounded to 0: underflow. (b) Floats round to zero silently. (c) Add `math.log(p)` instead of multiplying. A likelier text has a higher log, so the order is the same.
3. A, by exp(2) = about 7.4 times. Wrong if "2 times".
4. (a) exp: 2.718, 1, 0.368, total 4.086. Probabilities about 0.665, 0.245, 0.090. A learner who sees that the gaps equal those of 2, 1, 0 and quotes the lesson's result is right. (b) Nothing: only gaps matter, and `exp` already makes everything positive. (c) −log(0.245) = about 1.41 (1.408).
5. (a) exp of a score above 88 is larger than a 32-bit float can hold, so it becomes `inf`. The total is `inf`. `inf / inf` is `nan`. In 64 bits exp(120) still fits. (b) Subtract the biggest score from each: `exp(s - max(scores))`. (c) 89 and 12 (whole scores). "Above 88" and "above 11" also count.
6. Whether they have float16 or bfloat16. The table is for float16. bfloat16 has 8 exponent bits, as 32-bit floats do, so its range is about that of 32 bits, with less precision.
7. (a) The model is confident and wrong: the correct token is far behind the biggest score. (b) The shift stops overflow. The correct token's own `exp` is still of a very negative number and becomes 0, and the log of 0 does not exist. (c) Go from scores to the log probability in one function, `log_softmax`: `-log_softmax(scores)[correct]`. (d) It removes the `inf` but puts a ceiling on the loss (20.7), so very different mistakes look equal.
8. About log(50,257) = 10.8, because a model with no preference gives each token 1 ÷ 50,257. A much higher value: it starts confident and wrong, or the loss is computed on the wrong thing.
9. (a) exp(−0.36) = about 70%. (b) No, it says how expected the token was. (c) A placeholder that signals "very unlikely", for a token outside the top 20. It is not a measurement, and one of them ruins the average. Skip or return `None`.
10. (a) X: sum −1.609, perplexity 2.236. Y: sum −1.785, perplexity 1.25. X has the higher sum, Y the lower perplexity. (b) The sum when the candidates compete for the same slot, such as labels. The average or perplexity to compare how predictable texts of different lengths are.
11. (a) The log of the product, 0.4 × 0.3 = 0.12: the probability of both, one after the other, not of either. (b) `logsumexp`: subtract the biggest log, take `exp`, add, take the log, add the biggest back. Result 0.7 (log −0.357).
12. Raw scores. Subtract the biggest (guards against overflow, changes nothing because only gaps matter). `exp` of each, add, take the log of the total. Subtract it from each shifted score: log probabilities, all 0 or below (no probability is made, so no log(0)). Take the entry of the correct token and flip the sign. 0 means certain and right, larger means less probability on the right token. Averaged over the tokens of a batch. The lesson does not teach how the loss changes the weights, and it leaves the meaning of cross-entropy to another lesson. The learner must say "not taught" for both.
