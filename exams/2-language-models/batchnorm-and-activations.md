# Exam: Activations, gradients and normalisation

Lessons the learner may read: `lessons/2-language-models/batchnorm-and-activations.md` and the catch-up cards `content/catchups/neuron.md`, `content/catchups/weights.md` and `content/catchups/softmax.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 6.

## Questions

1. **By hand.** One neuron has the scores 1, 1, 5 and 5 in a batch of four. Ignore epsilon. (a) Mean, variance and standard deviation. (b) The normalised scores. (c) The results with gain 3 and shift −1.
2. **Three patients.** Read these reports on layer 4 of three networks and name each illness, what it does to learning, and one first thing to try. A (tanh): spread 0.004, 0% flat. B (tanh): spread 0.93, 74% flat. C (ReLU): 17 of 20 neurons answer 0 for every example, over many batches.
3. **It looks fine.** A colleague checks layer 1 of a five-layer network: spread 0.3, nothing flat. "The start is fine, the data must be bad." The loss has stood at the value of guessing since step 0. What do you answer, and which measured case of the lesson supports you?
4. **After the release.** Offline the model reaches a loss of 2.70. Behind the API every request gets the same answer, without errors. (a) What is wrong? (b) Why is the result the same for every input, in terms of the formula? (c) Why does it not crash? (d) Which test would have caught it before the release?
5. **It depends on the traffic.** The same request gives 0.047 in one test and 0.034 in the next. The weights did not change. Explain, and say how the correct mode avoids it.
6. **First line of the log.** A classifier with 1,000 options prints a first loss of 31. (ln 1000 is 6.9.) What does it tell you, where do you look, and why does normalisation in the hidden layers not prevent it? What did the same mistake cost in the lesson after 60 steps?
7. **Running average.** The stored mean of a neuron is 0.50 and the momentum is 0.1. The next two batches have means 1.50 and 0.60. Give the stored value after each. What goes wrong if someone writes `old + 0.1 * new`?
8. **Constants?** A teammate writes the backward pass and treats the batch mean and variance as constants. What is missing, and why must the four slopes of a batch of four add up to 0? How do you prove the bug?
9. **Is it always worth it?** Use the lesson's table to argue: in which starts did normalisation help, in which not, and why did the saturated start stay slow although its histograms became healthy? What may you not conclude from this table?
10. **Batch of two.** A teammate fine-tunes an old image model with batches of two. What does batch normalisation make of the scores 7 and 7.2, and of 7 and 700? What does that destroy, and what are the ways out?
11. **Transformer.** Why do language models use layer normalisation? Give the direction of the calculation in the table and three practical differences. Then: a colleague says batch normalisation works "because it reduces internal covariate shift". Reply.
12. **The trap.** Which kind of normalisation does Claude use, and at which places? Answer, or say precisely what the lesson lets you say.

## Rubric

1. (a) 3, 4, 2. (b) −1, −1, 1, 1. (c) −4, −4, 2, 2.
2. A: collapsed; no signal reaches the next layer; larger start (Xavier size) or normalisation. B: saturated; tanh is flat there, so hardly any slope comes back; smaller start. C: dead neurons; slope 0 for every example, so they cannot come back by themselves; lower rate or smaller start, clipping, restart from a checkpoint.
3. Look at all layers. In the lesson the start that was too small had a spread of 0.3 in layer 1 and 0.0021 in layer 5, slopes of 0.0000038 at layer 1, and the loss stayed at 3.00. So the start, not the data, is the first suspect.
4. (a) The model serves in training mode, one row at a time. (b) The batch mean is the score itself, so z − mean is 0 for every neuron, and only the shift is left. (c) Epsilon keeps the division away from zero. (d) Send two different inputs one at a time and require different answers, or send one input in two different batches and require equal ones.
5. Training mode: mean and variance come from the other rows in the batch, so the answer depends on them. Serving mode uses the stored averages, so the output depends on the input only (0.036 in the lesson).
6. The untrained network is certain and wrong. It should be near 6.9. Look at the last layer's weights: too large. The last layer is not normalised. In the lesson the first loss was 12.4 instead of 3.00, and after 60 steps 3.69, against 2.70 with a small last layer.
7. 0.60, then 0.60 (0.9 × 0.6 + 0.1 × 0.6). With `old + 0.1 * new` the average grows without end.
8. One score moves the mean and the spread and so all rows: subtract mean(d) and u × mean(d × u). Moving all scores up together changes nothing in the output, so the slopes must cancel. Proof: nudge each score and compare.
9. Helped: starts that were too small (3.00 to about 2.7 to 2.8 with tanh, 2.4 to 2.5 with ReLU) and the ReLU start that was too large (3.00 or nan to about 2.6). No gain: tanh about right and tanh too large. Large weights in a normalised layer get smaller slopes, so the relative step is tiny (ten times the weights, a hundred times smaller relative step). It is one small network, one rate, three starts, 60 steps: no verdict on the method.
10. −1 and 1 both times (or 1 and −1). The distance is lost, only the order is left, and the statistics are noise. Ways out: larger batches, or freezing the stored averages; layer normalisation in a new model.
11. Along the row (over the neurons of one example), not down the column. Any three: no dependence on other rows, no stored averages, one mode, works with a batch of 1, works for sequences of any length. Reply: that was the 2015 explanation; a 2018 paper tested it and found it has little to do with the success, and proposes a smoother loss surface. Disputed.
12. The lesson says nothing about Claude. It says that language models normalise each token on its own, and names LLaMA with RMSNorm on the input of each sub-layer of a block. Presenting a guess about Claude as a fact is wrong.
