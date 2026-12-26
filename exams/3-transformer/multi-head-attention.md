# Exam: Multiple heads

Lessons the learner may read: `lessons/3-transformer/multi-head-attention.md`, the three lessons before it, `lessons/3-transformer/attention-the-idea.md`, `lessons/3-transformer/self-attention.md` and `lessons/3-transformer/scaling-and-the-causal-mask.md`, and the catch-up cards `content/catchups/dot-product.md`, `content/catchups/softmax.md` and `content/catchups/numpy-matmul.md`. Nothing else. The learner is a strong software engineer, new to machine learning.

Pass mark: 10 of 12 right, and none wrong on questions 1, 4 and 5.

## Questions

1. **One is not enough.** The value of `cat` is `[4, 0]`, the value of `tired` is `[0, 4]`. (a) Why can one head not bring `[4, 4]` to `slept`, whatever its matrices are? (b) Why can two heads?
2. **By hand.** For one word, head 1 collects `[2, 6]` and head 2 collects `[1, 4]`. W_O is `[[1, 0, 0, 0], [0, 0.5, 0, 1], [0, 0, 3, 0]]`. Give the joined row and the result.
3. **Shapes.** A text has 10 tokens with 512 numbers each, and the layer has 8 heads. Give, for one head, the shapes of the queries and of the score table. Then the shape of the joined table and of the layer's output.
4. **The cut.** `row` is the long query `[5, 6, 7, 8, 9, 10]` of one word, and there are 3 heads. (a) What does each head get? (b) By which number is each score divided?
5. **Silent.** A colleague's layer uses `x.view(B, h, T, size)`. No error, all shapes right. (a) What does each head get to see? (b) Write the right version. (c) Which test finds it without reading the code?
6. **Asking louder.** Instead of a second head, somebody adds both query matrices and multiplies the sum by 10. What happened in the lesson, and why?
7. **More heads.** A layer has 768 numbers per token. You go from 12 to 24 heads. What happens to (a) the size of a head, (b) the number of parameters, (c) the number of score tables?
8. **Useless?** You switch off a head, and the result for one test sentence does not change. A colleague wants to delete it. Give two reasons to wait, one of them with numbers from the lesson.
9. **The picture.** Head 1 shows a thick line from `cat` to `tired`. In the lesson's layer this has almost no effect on the result for `cat`. Why?
10. **Head 5.** A blog post says: "Head 5 finds the subject of the sentence." You train the same model again with another seed. What do you expect of head 5? Use the lesson's experiment.
11. **Trace.** Follow the query of `slept` through the fast version: the long query, the cut, whom each head looks at most, what each head collects, the joined row, the result after W_O. Use the lesson's numbers.
12. **Beyond the lesson.** How many heads does the newest model of a big lab use, and how many do its layers really need?

## Rubric

1. (a) Its shares for one word add up to 1, so the two numbers add up to 4 at most. Best of both: `[2, 2]`. (b) Each head has its own row of shares, which adds up to 1 by itself.
2. Joined `[2, 6, 1, 4]`. Result: 2, 0.5 × 6 + 4 = 7, 3 × 1 = 3, so `[2, 7, 3]`.
3. Queries (10, 64). Score table (10, 10). Joined (10, 512). Output (10, 512).
4. (a) `[5, 6]`, `[7, 8]`, `[9, 10]`. (b) √2 = 1.41, the root of the size of one head, not of 6.
5. (a) All numbers of some of the words: a part of the text. With two heads, the first head reads the first half. (b) `x.view(B, T, h, size).transpose(1, 2)`. (c) Change one word and look which positions get another result. All later words should notice. With the wrong cut only `tired` itself did.
6. `slept` collected `[0, 4]`: only `tired`. The scores were 4 and 3, and ten times stronger scores make the difference ten times larger, so softmax picks one winner.
7. (a) From 64 to 32 numbers. (b) The same. (c) Doubles, from 12 to 24 per layer.
8. The sentence may not need this head: without head 1, `cat` changed by 0.01 and `slept` by 1.35. Another head may do the same work. (Testing on other texts, and removing groups of heads, is a good next step.)
9. `cat` collects `[0.03, 3.75]` in head 1, but W_O takes only the first number of head 1. The second number has a weight of 0 and never reaches the result.
10. Nothing in particular. With seed 1 the first head took `tired`, with seed 2 it took `cat`. The number of a head has no meaning across trainings.
11. Long query `[1, 0, 0, 2]`. Cut: `[1, 0]` and `[0, 2]`. Head 1: `cat` with 0.674, collects `[2.7, 0.32]`. Head 2: `tired` with 0.849, collects `[0.2, 3.4]`. Joined `[2.7, 0.32, 0.2, 3.4]`. After W_O `[1.35, 0, 1.7]`.
12. The lesson does not say. It has the paper of 2017 (8 heads), BERT (12 in each layer) and pruning studies from 2019. A good answer says so and names where to look: a published config, and a test that removes heads.
