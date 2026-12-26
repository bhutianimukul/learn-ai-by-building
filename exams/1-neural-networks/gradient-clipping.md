# Exam: Gradient clipping

Lessons the learner may read: `lessons/1-neural-networks/gradient-clipping.md` and the catch-up cards `content/catchups/slope-by-nudging.md` and `content/catchups/vectors.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 1, 4 and 6.

## Questions

1. **Trace.** Plain gradient descent, rate 0.1, limit 2. The slopes of the first and second weight are 6 and −8, and both weights are 1. Give (a) the norm, (b) the factor of the clip, (c) the clipped slopes, (d) the new weights, (e) the length of the step, (f) the length the step would have had without the clip.
2. **Fifty rounds.** A loop multiplies its signal by the same local slope 50 times. What is left for local slopes of 0.9, 1 and 1.1, and what are the two failures called? Which one does clipping help with?
3. **Dead run.** A run was fine for 74 steps, and since step 75 the loss is 0.49 and does not move at all. The loss is not `nan`. Explain what happened, why the run cannot recover by itself, and what you do now.
4. **Choose a limit.** You have logged the norms of a healthy run: typically 0.4, with rare spikes of 300. A colleague proposes a limit of 0.04 "to be safe", another one 200. Say what goes wrong with each, and propose a way to choose.
5. **All clipped.** The dashboard shows that 97% of the steps are clipped. What does the learning rate mean now, how long is each step with plain gradient descent, and what do you do?
6. **NaN.** Clipping at 1 is on, and yet all weights are `nan`. (a) How can one infinite slope get through a clip? (b) What check do you add, and where? (c) What does PyTorch's function do by default?
7. **By value.** The slopes are 40 and 0.5, the limit is 1. Give the result by value and by norm. Which changes the direction, and by how much according to the lesson?
8. **"We use Adam."** A teammate removes the clipping, since Adam divides by the size of the slopes anyway. Use the lesson's experiment to answer.
9. **16 bits.** After switching to 16-bit training with a loss scale of 65,536, the model hardly learns. The code clips at 1 and then unscales. The true norm is about 0.5. Compute what arrives at the optimiser, and give the right order of the steps.
10. **The rare case.** Nine batches have slope −1 and one has +20. (a) What is the average without clipping? (b) And if each batch is clipped at 1 first? (c) When is that good, when is it bad, and what do you look at?
11. **Spike in spite of clipping.** A large run has a loss spike although clipping is on. What did the PaLM team report about this, what did they do, and what does it say about the batches?
12. **The trap.** At which value does Claude's training clip the global norm? Answer, or say precisely why you cannot and what the lesson has instead.

## Rubric

1. (a) √(36 + 64) = 10. (b) 2/10 = 0.2. (c) 1.2 and −1.6. (d) 1 − 0.12 = 0.88 and 1 + 0.16 = 1.16. (e) 0.1 × 2 = 0.2. (f) 0.1 × 10 = 1.
2. 0.005, 1 and 117. Vanishing and exploding gradients. Clipping helps only with exploding: it shortens and never lifts.
3. One step with a huge gradient (174.6 in the lesson, at a cliff) moved the weights far away, by rate × norm. Out there the ground is flat, the slopes are 0, so there is nothing to walk back on. Remedy: go back to a checkpoint, and clip.
4. 0.04 is below typical: every step is clipped and has the same tiny length, a slow run in disguise. 200 is close to the spike: a step of rate × 200 still jumps out. Set it several times above typical (for example 2 to 4), test, and watch the share of clipped steps. The exact number is not required.
5. Nearly every step has length rate × limit, whatever the slope. The limit sets the step, the rate alone no longer does. Compare the limit with the typical norm and raise it, or find out why the norms are larger than expected (sum in place of average, clipping before unscaling, another model).
6. (a) Infinity divided by infinity is `nan`, and a single `nan` makes the norm and then every slope `nan`. (b) Check that the norm is finite before the step; if not, skip the step, count it, alert. (c) It does not stop: `error_if_nonfinite` is off by default.
7. By value [1, 0.5], by norm about [1.0, 0.0125]. By value turns the step by 25.8 degrees; by norm does not turn it.
8. The spike of 1,000 stays in Adam's running average of squares. Fifty steps later the step is 4% of normal, 2,000 steps later 8%, and it takes over 5,800 steps to reach half. With slopes limited to 5 it is 98.5% after fifty steps. Clip before Adam sees the slopes.
9. The scaled norm is 32,768, clipped to 1, unscaled to 1/65,536 = 0.000015. Right order: add up, average, unscale, take the norm (log, check finite), clip, optimiser step, clear.
10. (a) +1.1. (b) −0.8, the opposite direction. (c) Good if the batch is broken, bad if it is a rare but important case. Look at the batches behind the largest norms.
11. About 20 spikes in the loss of the largest model despite clipping. They restarted from a checkpoint about 100 steps before the spike and skipped 200 to 500 batches. The same batches caused no spike with other weights, so it was the combination, not bad data as such.
12. The lesson does not say, and nothing in it allows a conclusion. It has 1.0 for GPT-3, PaLM and nanoGPT's defaults. "Probably 1.0" presented as a fact is wrong.
