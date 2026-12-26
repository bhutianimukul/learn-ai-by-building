# Exam: Residual connections and normalisation

Lessons the learner may read: `lessons/3-transformer/residuals-and-layernorm.md` and the catch-up cards `content/catchups/vectors.md`, `content/catchups/neuron.md` and `content/catchups/slope-by-nudging.md`. Nothing else. The learner is a strong software engineer, new to machine learning.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 8.

## Questions

1. **One step.** Write one step of a pre-norm block as code. Say in one line each what the plus and the norm are for.
2. **By hand.** Apply layer normalisation without gain and shift to `[10, 40]`. Then to `[100, 400]`. Ignore the tiny EPS. What do the two results show?
3. **Blame.** A plain stack has 10 layers, and each passes back half of the blame. (a) Which part of the blame reaches the first layer? (b) What changes with a residual connection, and why?
4. **Which piece is missing?** Four teams train a 12-layer stack. A: the loss stays at its first value. B: the loss jumps to huge numbers. C: it learns, but clearly worse than the reference, and the slopes look healthy. D: it learns well. Match them to: both pieces, plus only, norm only, nothing. Use the lesson's experiments.
5. **Deeper is worse.** A 40-layer network has a higher *training* loss than a 10-layer one. A colleague says "overfitting, add dropout". Answer.
6. **The tidy-up.** A pull request changes `x = x + attn(norm(x))` into two lines: `x = norm(x)` and `x = x + attn(x)`. All tests on shapes pass. What has changed? What is this order called, and which paper used it?
7. **The final norm.** Why does a pre-norm model have one more norm after its last block, and what may go wrong if you forget it?
8. **The leak.** A new layer norm computes `x.mean()` and `x.std()` over the whole table of tokens. Training loss looks great. (a) What is wrong? (b) Which test finds it?
9. **RMSNorm.** (a) What does it leave out? (b) What do layer norm and RMSNorm do if you add 10 to every number of a row? (c) What did its authors measure?
10. **Counting.** A pre-norm model has 24 layers and 1,024 numbers per token. Its layer norms have a gain and a shift. How many weights are in all the norms? How many do the residual connections need?
11. **Fixed learning rate.** In Experiment 1, the stack with the plus only exploded at a learning rate of 0.05. Is the plus alone therefore useless? Use the lesson's second number.
12. **Not in the lesson.** Which normalisation, and in which place, does the newest model of your provider use, and does it use a different one in its feed-forward part? If you cannot say, where would you look?

## Rubric

1. `x = x + part(norm(x))`. The plus keeps the word and lets blame through without shrinking it. The norm gives the part an input of a fixed size, so slopes stay in a usable range.
2. Mean 25, spread 15: `[-1, 1]`. The second: the same. The size is gone, the pattern stays.
3. (a) 1/1024, about 0.001. (b) The blame arrives by two roads that are added: the blame itself plus what the layer sends back. The first road multiplies by nothing.
4. A: nothing. B: plus only. C: norm only. D: both.
5. Overfitting would show a *low* training loss and a worse loss on held-out data. Here training itself fails. Look at signal and slope sizes per layer, and check the shortcut and the norms. Dropout would not help.
6. The norm now sits on the main road: the change is added to the tidy copy and the raw row is lost. Repeated, it is post-norm, the order of the 2017 paper (Attention Is All You Need). Less of the input survives, and training needs more care (a warm-up).
7. The road itself is never normalised and its size grows with depth. The output layer would read numbers whose size depends on the depth.
8. (a) The statistics include later tokens, so the future leaks into earlier rows although the mask hides it. The loss will not hold in real use. (b) Change only the last token and check that no earlier row changes. The fix: mean and spread per row (`axis=-1, keepdims=True`).
9. (a) The mean and the shift. (b) Layer norm gives the same result. RMSNorm does not: `[12, 11, 10]` becomes `[1.09, 1.0, 0.91]`, nearly flat. (c) Comparable performance, and a running time 7% to 64% lower on their models.
10. 2 × 24 + 1 = 49 norms. 49 × 2 × 1,024 = 100,352. The residual connections need none.
11. No. With 0.01 it learned, to 0.183. It is fragile: the usable learning rate depends on depth and starting weights. With the norm the same start learned at 0.05, to 0.155.
12. The lesson does not say. It covers the 2017 paper, GPT-2, nanoGPT and Llama 3. A good answer says so and names where to look: the model's published code or its config file, if there is one.
