# Exam: Scaling by √d and the causal mask

Lessons the learner may read: `lessons/3-transformer/scaling-and-the-causal-mask.md`, the two lessons before it, `lessons/3-transformer/attention-the-idea.md` and `lessons/3-transformer/self-attention.md`, and the catch-up cards `content/catchups/dot-product.md`, `content/catchups/softmax.md` and `content/catchups/slope-by-nudging.md`. Nothing else. The learner is a strong software engineer, new to machine learning.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 7.

## Questions

1. **The size.** Queries and keys have 256 random numbers each, with mean 0 and variance 1. (a) What is the typical size of a score? (b) By what do you divide? (c) What is the typical size after that?
2. **By hand.** One query is `[2, 0, 1, 1]`. The keys are A `[1, 5, 0, 0]`, B `[0, 1, 2, 2]` and C `[3, 0, 1, 1]`. The word that asks is B, the second of three. Give the raw scores, the scores after the division, and the scores that go into softmax.
3. **The slope.** A share is 0.9. (a) What is its slope with respect to its own score? (b) At which share is the slope largest, and how large is it? (c) Why is a share of almost 0 as bad for training as a share of almost 1?
4. **Ten starts.** A colleague trains a wide head without the division. Three runs of ten work. They say: "Then I raise the learning rate tenfold." What did that change in the lesson, and why?
5. **Too good.** A new GPT reaches a training loss far below any known result. The texts it writes are nonsense. (a) What do you suspect? (b) Which test proves it, and what must not happen? (c) Name the argument of PyTorch's function that is a likely cause.
6. **The coins.** In the coin experiment, explain the three numbers 0.007, 2.066 and 0.693.
7. **Order.** Somebody runs softmax first and then writes 0 into the shares of later words. (a) Name two things that are wrong. (b) How can it be repaired, and when does the repair still fail?
8. **Divided by d.** A bug divides by d instead of √d, with d = 256. What does the head do, and why?
9. **Not a limit.** After training, a head with the division still has a share of 0.99 in many rows. Is the division broken? Use what the lesson says about numbers of size 3.
10. **nan.** A batch with short texts, padded at the left, gives `nan` in some rows. (a) Why? (b) What do you do?
11. **Trace.** `slept` has the query `[1, 0]`, `cat` has the key `[3, 0]` and the value `[4, 0]`. The other three raw scores in the row of `slept` are 0, 0 and 1. Follow this pair through the complete formula: score, divided score, share (given: 0.674), what arrives. What would the share have been without the division?
12. **Beyond the lesson.** Which division, if any, does a current model of a big lab use in its attention, and does it use anything else to keep scores small?

## Rubric

1. (a) About 16. (b) √256 = 16. (c) About 1.
2. Raw: A 2, B 4, C 8. d is 4, so divide by 2: 1, 2, 4. Into softmax: 1, 2, −∞.
3. (a) 0.9 × 0.1 = 0.09. (b) At 0.5, it is 0.25. (c) share × (1 − share) is near 0 at both ends, so a wrong winner and the right loser both hardly move.
4. Nothing: again 3 of 10, against 10 of 10 with the division. A step is rate times slope, and the slope is almost 0. (With a tenth of the rate 50 steps were too few for both.)
5. (a) A leak from the future: the causal mask is missing or wrong. (b) Change the last token. No earlier output may move. Comparing with the loss while writing also counts. (c) `is_causal`, which is False by default.
6. 0.007: training loss without the mask, the head copies the next coin from the input. 2.066: the same head while writing, the coin is not there yet and the head is sure of nonsense. 0.693: ln 2, the loss of saying 50%, the best honest result, reached with the mask in both cases.
7. (a) Rows do not add up to 1. How much is left depends on the hidden words, so it leaks. (b) Divide each row by its sum. It fails when the visible shares were rounded to 0, because a hidden score was very high: 0 divided by 0.
8. The typical size becomes 16 / 256 = 0.06. All shares are nearly equal: a plain average, whatever the content.
9. No. It only corrects for the length of the vectors, assuming numbers of size 1. Training may make the numbers larger when a sharp choice is useful. It is a good start, not a limit.
10. (a) An early position sees only padding, so every score in the row is −∞, and softmax gives nan. (b) Let such a row see itself and ignore its output.
11. Score 3. Divided by √2 = 1.41: 2.12. Share 0.674. Arrives: 0.674 × [4, 0] = [2.70, 0]. Without the division: 0.81.
12. The lesson does not say. It shows the paper of 2017, nanoGPT and PyTorch's function. A good answer says so and names where to look: the model's config or its published code.
