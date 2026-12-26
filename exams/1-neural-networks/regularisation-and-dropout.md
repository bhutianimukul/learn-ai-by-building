# Exam: Dropout and weight decay

Lessons the learner may read: `lessons/1-neural-networks/regularisation-and-dropout.md` and the catch-up cards `content/catchups/neuron.md` and `content/catchups/slope-by-nudging.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 3, 5 and 9.

## Questions

1. **By hand.** A weight is 5, its slope is 2, the rate is 0.1 and the decay is 0.2. (a) Compute the weight after one step. (b) The same weight with slope 0: what is it after one step, and what happens over many steps?
2. **Dice.** A layer gives `[4, 0.5, 2]`. Dropout has p = 0.2 as PyTorch uses the letter. The dice switch off the second value. (a) What does the next layer receive? (b) What would it receive when the model is used? (c) Why is there a factor at all?
3. **Two answers.** A colleague's fine-tuned classifier gives 0.71 and then 0.64 for exactly the same input. No sampling is involved. What is the first thing you check, what is the fix in PyTorch, and which automatic test would have caught it?
4. **A lucky checkpoint.** A script measures the validation loss with dropout left on and keeps the checkpoint with the lowest value. Using the lesson's five numbers, explain what goes wrong.
5. **The smallest gap.** You compare two settings. A: training loss 0.42, validation loss 0.63. B: training loss 0.67, validation loss 0.69. Someone picks B because the gap is smaller. Who is right, what is B's problem called, and what was the lesson's version of B like?
6. **The paper says 0.8.** A 2014-style paper reports a "p of 0.8" for the input layer. What do you write in `nn.Dropout(...)`, and why?
7. **Who pays?** In the lesson's plain network, the weights on the ten meaningless signals were 0.364 on average and on the two real signals 0.382. With weight decay they were 0.052 and 0.168. Explain why the decay hit one group harder although it treats every weight by the same rule.
8. **Adam.** Your team adds `decay / 2 * w * w` to the loss and trains with Adam. Weights with steep slopes do not seem to shrink. Explain it with the lesson's two numbers, and name the fix.
9. **Trace.** Dropout p = 0.5, hidden values `[2, −1, 3, 4]`, output weights `[1, 1, 1, 0.5]`, output bias 0, no squashing. In training the dice switch off the first and the fourth. (a) Give the thinned values and the output score. (b) Give the score with dropout off. (c) After the step, the first output weight has slope 0 from this row. With rate 0.1 and decay 0.1, what is it now? (d) Why is its slope 0?
10. **Early stopping or a brake?** On the lesson's network, did weight decay find a better network than early stopping? Give the numbers, and say what weight decay did change.
11. **Pretraining.** (a) What do the PaLM paper and nanoGPT's defaults say about dropout? (b) What reason does the lesson give, and how sure is it? (c) A team fine-tunes on 3,000 rows for 5 epochs. What would you tell them about dropout?
12. **The trap.** Which weight decay does Claude use in its pretraining, and would dropout improve it? Answer, or say precisely why you cannot.

## Rubric

1. (a) 5 − 0.1 × (2 + 0.2 × 5) = 5 − 0.3 = **4.7**. (b) 5 − 0.1 × 1 = **4.9**, that is 2% less. Every step multiplies by 0.98, so it fades towards 0.
2. (a) `[5, 0, 2.5]`: survivors divided by 0.8. (b) `[4, 0.5, 2]`. (c) So that the average sum is the same with dropout on and off. Dividing by 0.2 is wrong.
3. Dropout is on while serving: the model is in training mode. `model.eval()`. Test: send one input twice and compare the raw scores.
4. The five values were 0.787, 0.705, 0.634, 0.778 and 0.852 for one unchanged network; with dropout off it is 0.733. Each measurement uses other thinned networks, so "lowest" picks a lucky roll such as 0.634. Measure with dropout off.
5. A is better: its validation loss is lower. B underfits: both losses are near 0.693, the loss of always saying 50%. In the lesson a decay of 0.3 gave a gap of 0.023, 48% right on new builds, and all answers between 0.40 and 0.49.
6. 0.2. In that paper p is the chance of being kept. In PyTorch it is the chance of being zeroed.
7. The pull is proportional to the weight for both. Weights on real signals lower the loss for many rows, so their slope keeps pushing them back. Weights on noise helped few rows and are not pushed back, so they fade.
8. The decay's slope is divided by the weight's usual slope size, as the rest of the slope is. In the lesson, after 1,000 steps a weight with a usual slope of 10 kept 0.990 of its size and one with 0.1 kept 0.368. Fix: apply the decay outside the division (decoupled weight decay, AdamW), and both keep 0.905.
9. (a) `[0, −2, 6, 0]`, score **4**. (b) 2 − 1 + 3 + 2 = **6**. (c) 1 − 0.1 × 0.1 × 1 = **0.99**. (d) The first neuron was switched off, its value was 0, so its output weight had no part in the score.
10. No. Early stopping would keep epoch 5 with 0.621; weight decay ended at 0.633 (lowest 0.615), a difference too small to trust on 100 rows. It made the moment of stopping matter far less: the plain network climbs to 1.086, with decay it stays at 0.633.
11. (a) PaLM was trained without dropout, with 0.1 in most cases for fine-tuning. nanoGPT's default is 0.0 with the comment "for pretraining 0 is good, for finetuning try 0.1+". (b) Pretraining repeats little text, so there is less memorising to fight, while dropout slows training. The lesson marks this as inferred. (c) Small data, several passes: watch the gap, early stopping first, then try about 0.1 or more, chosen on validation.
12. The lesson cannot answer it. It has settings for GPT-3, PaLM, the 2017 Transformer, nanoGPT and SmolLM2, and nothing about Claude. Guessing 0.1 because others use it is wrong. Good answers add that only an experiment could answer the second half.
