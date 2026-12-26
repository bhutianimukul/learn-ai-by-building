# Exam: Position 2, RoPE

Lessons the learner may read: `lessons/3-transformer/rope.md`, the lesson before it, `lessons/3-transformer/positional-encoding.md`, `lessons/3-transformer/self-attention.md`, and the catch-up cards `content/catchups/dot-product.md`, `content/catchups/softmax.md` and `content/catchups/numpy-matmul.md`. Nothing else. The learner is a strong software engineer, new to machine learning.

Pass mark: 10 of 12 right, and none wrong on questions 1, 4 and 6.

## Questions

1. **The idea.** Explain to a colleague without school maths why the score depends only on the distance, when each word is turned by its own position.
2. **By hand.** One hour per word. The query is `[2, 0]` and the key is `[4, 0]`. Give the score for (a) the positions 5 and 5, (b) 9 and 7, (c) 9 and 6, (d) 109 and 107.
3. **Turn it.** Turn the arrow `[2, 1]` by a right angle against the clock. Use the two formulas with c = 0 and s = 1. What is its length before and after?
4. **What is turned?** Which of Q, K and V does RoPE turn, where in the model, and what would go wrong if values were turned too?
5. **Half the work.** A colleague turns only the queries. (a) On what does the score depend then? (b) Which simple test finds this? (c) What did the lesson's two numbers for `cat` show?
6. **The cache.** A model writes well without a KV cache and badly with it. (a) What do you suspect? (b) In the lesson's example, at which distance does the code see `tired`, and at which should it? (c) Why is there no error?
7. **Speeds.** A query has 4 numbers and the base is 10000. (a) How many pairs, and how far do they turn per word? (b) `[1, 0, 1, 0]` stands at position 2. By how much is each pair turned? (c) Why not one speed for all?
8. **Loaded weights.** You load a model into your own code. The shift test passes and all shapes fit, but the scores differ from the original program for texts of more than one word. (a) Name a likely cause. (b) Why does the shift test not find it? (c) What fixes it?
9. **The base.** Two models have the bases 10,000 and 1,000,000. (a) What is the average fit of equal arrows at distance 1,000 in each, for 64 numbers? (b) Why may you not simply raise the base of a finished model?
10. **A longer text.** A model with RoPE was trained on 4,096 tokens. You need 16,384. (a) Why is it not enough that the formula works for every position? (b) By which factor would position interpolation scale the positions, and what becomes of position 12,000? (c) What is the price?
11. **Trace.** `slept` has the query `[1, 0]` at position 3, `tired` has the key `[0, 2]` at position 1, one hour per word. (a) What was the score without turning? (b) Give both turned arrows, roughly. (c) What is the score now? (d) Is this a mistake of RoPE?
12. **Why did they?** Why did one particular vendor choose exactly 1,000,000 as the base of its model, and not 500,000?

## Rubric

1. A dot product depends on the two lengths and on the angle between the arrows. A turn keeps the lengths. If one is turned by 103 steps and the other by 102, there is one more step between them, the same as with 3 and 2. The common part of the turns cancels.
2. (a) 8. (b) 2 hours, fit 0.5: 4. (c) 3 hours: 0. (d) 4, as in (b).
3. New right = 2 · 0 − 1 · 1 = −1, new up = 2 · 1 + 1 · 0 = 2, so `[−1, 2]`. The length is √5, about 2.24, both times.
4. Q and K, after W_Q and W_K, in every layer. Values are not turned. Position should decide how much is taken, not what arrives; a turned value would depend on the absolute place and nothing cancels it.
5. (a) On the position of the word that asks, not on the distance. (b) The shift test: add 100 to all positions and compare the scores. (c) 0 at the start and −2.6 a hundred words later.
6. (a) New tokens get position 0 again (or a wrong count). (b) It sees `tired` one place ahead. It should be two places back. (c) The shapes are right, and a turn works for every number.
7. (a) Two pairs: 1 and 0.01 per word. (b) 2 and 0.02. (c) One clock repeats, so far positions could not be told apart. Slow pairs separate what the fast ones confuse. (Fit at long distance is also accepted.)
8. (a) The layout of the pairs: neighbours against halves. (A wrong base is also accepted, with a fitting (b): it also depends only on the distance.) (b) The wrong version still depends only on the distance. (c) Reorder the weights, or use the layout of the original. Compare on a text of several words.
9. (a) 0.28 and 0.47. (b) W_Q and W_K were learned for the old speeds. The base is part of the model.
10. (a) The model never saw such distances in training. (b) One quarter. Position 12,000 becomes 3,000. (c) Neighbours stand only a quarter step apart, which the model does not know, so a short extra training is usual.
11. (a) 0. (b) Query turned by 3 hours: `[0, 1]`. Key turned by 1 hour: `[−1, 1.73]`. (c) 1.73. (d) No. The matrices were chosen by hand for a head without turning. A model learns them while the turning is on.
12. The lesson cannot answer this. It says what a larger base does, and shows which value some files have. It gives no vendor's reason. A good answer says so and does not invent one.
