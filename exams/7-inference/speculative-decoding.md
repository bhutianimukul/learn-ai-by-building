# Exam: Speculative decoding

Lessons the learner may read: `lessons/7-inference/speculative-decoding.md`, the two lessons it builds on, `lessons/7-inference/prefill-and-decode.md` and `lessons/7-inference/kv-cache.md`, and the catch-up cards `content/catchups/probability-distribution-basics.md`, `content/catchups/generate-loop.md` and `content/catchups/expected-value.md`. Nothing else. The learner is a strong software engineer, new to machine learning.

Pass mark: 10 of 12 right, and none wrong on questions 2, 3 and 5.

## Questions

1. **Why it can work.** Checking five guessed tokens in one pass takes about as long as producing one token. Explain why. Under which condition is this no longer true?
2. **By hand.** The target's row is `a` 0.6, `b` 0.3, `c` 0.1. The draft model's row is `a` 0.3, `b` 0.3, `c` 0.4. Give the chance to be kept for each letter, the share of guesses that is kept, and the row for the replacement after a refusal.
3. **Exact.** With the rows of question 2, show for `a` and for `c` that the final probability is the target's.
4. **One round.** The draft model guesses four tokens. The rolls say: keep, keep, refuse, keep. How many new tokens does the round give, and where does each come from? What happens to the fourth guess, and why? What if all four had been kept?
5. **Code review.** After a refusal a colleague draws the replacement from the target's row. All tests that compare the text "by eye" pass. What is wrong, in which direction are the results off, and which test finds it?
6. **The cheap draft model.** A manager fears that a tiny draft model will lower the quality of the answers. Answer with the lesson's numbers for the blind draft model, and say what really gets worse.
7. **Calculate.** The chance to keep a guess is 0.5, the price of a guess is 0.2 target passes. Calculate the speed with 1 guess and with 3 guesses. Which is better? What would you do if the chance were 0.15?
8. **A server's report.** A request shows: 50 passes, 200 drafted tokens (4 each time), 30 kept, histogram `[35, 5, 5, 5, 0]`. Calculate the draft acceptance rate and the tokens per pass. Check that the histogram fits the 30. In how many passes was the first guess wrong?
9. **Only at noon.** Speculative decoding made a server twice as fast in the test. At noon, with many users, it is slower than without. Explain, using the 6 positions for 3.69 tokens from the lesson.
10. **The unanswerable one.** You serve Qwen3-8B with Qwen3-0.6B as the draft model and 5 guesses. How many times as fast will it be?
11. **Without a model.** Your product lets users edit long configuration files: the model prints the whole file with small changes. Which way of guessing do you try first, and how does it work? What is q for its guesses?
12. **Cumulative trace.** The text so far has 100 tokens, all in both caches except the newest one. The target's cache holds 99 rows. The draft model guesses 3 tokens. The first two are kept, the third is refused. Trace the round: how many tokens does the target read in its pass, how many rows of probabilities does it give, which new tokens join the text, how long is the text then, and how many rows of the target's cache are still right?

## Rubric

1. At low load a pass is limited by bringing the weights from memory, once per pass, however many tokens it reads. The arithmetic for five tokens fits into that time. No longer true when the arithmetic units are fully used: many requests in the batch, or very many positions (about 295 in the lesson's calculator).
2. Kept: `a` min(1, 0.6/0.3) = 1, `b` 1, `c` 0.1/0.4 = 0.25. Share: 0.3 + 0.3 + 0.1 = 0.7. Leftover: `a` 0.3, others 0, so the replacement is always `a` (1, 0, 0). All three parts are needed.
3. `a`: guessed and kept 0.3 × 1 = 0.3, plus refused 0.3 × 1 = 0.3, together 0.6. `c`: 0.4 × 0.25 = 0.1, plus 0.3 × 0 = 0, together 0.1.
4. Three: two kept guesses, and a replacement drawn from the leftover (target minus draft) at the third place. The fourth guess is thrown away and not judged: it was made for a text with the refused token in it. All four kept: five new tokens, the last from the target's extra row.
5. The kept guesses have already filled part of the target's row. Drawing from the full row gives those tokens again, so tokens the draft model likes come too often (in the lesson `r` 27% instead of 20%, `d` 15% instead of 20%). Test: many draws of the next token for one fixed text, compared with the target's row.
6. Quality does not change: the names broke the rule in 0.79% (target alone), 0.81% and 0.83% (blind), while the simple draft model alone broke it in 40%. What gets worse is the speed: blind guesses gave 1.43 letters a pass, 0.65 times the speed at a price of 0.3.
7. One guess: (1 + 0.5) ÷ 1.2 = 1.25. Three: (1 + 0.5 + 0.25 + 0.125) ÷ 1.6 = 1.17. One is better. With 0.15 the chance is below the price 0.2: do not speculate (or find a cheaper way to guess).
8. 30 ÷ 200 = 0.15. 1 + 30 ÷ 50 = 1.6. 5 × 1 + 5 × 2 + 5 × 3 = 30. In 35 of 50 passes the first guess was wrong. Extra: the 0.15 is not the chance α, because it includes guesses that were never judged.
9. Refused guesses are extra arithmetic: 6 positions for 3.69 tokens is 1.63 times the work. On an idle GPU that work uses waiting units. At noon the units are busy, so the extra work takes time from other requests.
10. The lesson does not say. It depends on the acceptance rate on the own traffic, the price of a guess on the hardware, and the load. The pair appears in no measurement of the lesson. A right answer says that it must be measured, and may name the papers' numbers as other cases. Any number as a prediction is wrong.
11. N-gram or prompt lookup: find the last n tokens earlier in the text and propose the tokens that followed there. No second model, nearly free. In the lesson 23 tokens took 8 passes. q is 1 for the proposed token, so the chance to keep it is p (with greedy picking: kept if it is the best token).
12. The target reads 4 tokens: the newest one and the 3 guesses. It gives 4 rows. New tokens: the two kept guesses and one replacement, so the text has 103 tokens. After the pass the cache has 103 rows. Right are 102: the 100 of the text and the 2 kept guesses. The row of the refused guess must be cut. The replacement is read in the next pass. An answer that keeps the refused row is wrong.
