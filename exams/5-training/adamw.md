# Exam: AdamW

Lessons the learner may read: `lessons/5-training/adamw.md` and the catch-up cards `content/catchups/slope-by-nudging.md` and `content/catchups/weights.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 1, 4 and 6.

## Questions

1. **Trace.** One weight stands at 2. Its first slope is −50. The rate is 0.1, the decay 0.5, and the keeps are 0.9 and 0.999. For the first AdamW step give (a) the raw running mean, (b) the raw mean of squares, (c) both after the correction, (d) the usual size, (e) the ratio, (f) the new weight.
2. **Two weights.** At the first step one weight has a slope of 100 and another of −0.1. The rate is 0.1 and there is no decay. How far and in which direction does each move with plain gradient descent, and with Adam? Why?
3. **Agreement.** Weight A gets the slopes +10, −10, +10, −10 and so on. Weight B gets 0.5 every time. After forty steps, which of them moves further per step with Adam, and what does the lesson say the ratio measures?
4. **The W.** A teammate writes `Adam(weight_decay=0.1)` in PyTorch and says "that is AdamW". (a) What is the difference? (b) What happens to weights with steep slopes and to weights with small slopes? Use the lesson's numbers. (c) How do you find out in one step which version you have?
5. **No correction.** Without the bias correction, is the first step too long or too short, by which factor, and why do the two mistakes not cancel? Is step 2 already fine?
6. **The resume.** After a crash the loss was 0.0012 at the save and 0.45 one step after the restart. The weights were loaded correctly. What was forgotten, why does it cause a jump, and what belongs in a checkpoint?
7. **It hovers.** A run with AdamW and a constant rate reaches a loss and then wobbles around it. A colleague says: "Adam adapts its steps, so the rate cannot be the reason." Answer with the lesson's experiment.
8. **The rare token.** A token occurs in one step of 100. How much less than a common one does its weight travel with plain gradient descent and with Adam? Explain the factor for Adam. Name one trap.
9. **Memory.** You plan to train a model with 3 billion weights, everything stored in 4 bytes. How much do the weights take, how much does AdamW add, and what is still missing from this sum?
10. **Turned valley.** "Adam always beats plain gradient descent." Give the lesson's counterexample with its numbers and the reason.
11. **Settings.** You read `betas=(0.9, 0.95)`, `eps=1e-8`, `weight_decay=0.1` in a training script. Say what each one is in this lesson's words. Over roughly how many steps does the second memory look back? Which weights does nanoGPT exclude from the decay?
12. **The trap.** Which optimiser and which weight decay does OpenAI use to train GPT-6? Answer, or say precisely why you cannot and what the lesson has instead.

## Rubric

1. (a) 0.1 × −50 = −5. (b) 0.001 × 2,500 = 2.5. (c) −5 ÷ 0.1 = −50, and 2.5 ÷ 0.001 = 2,500. (d) 50. (e) −1. (f) 2 + 0.1 × 1 − 0.1 × 0.5 × 2 = 2.1 − 0.1 = 2.0. Any answer that puts the decay inside the division is wrong.
2. Plain: −10 and +0.01. Adam: −0.1 and +0.1. The usual size at step 1 is the slope's own size, so only the sign is left and the rate sets the length.
3. B: its ratio is 1, a full step. A's ratio is about 0.05 (0.053 in the lesson). The ratio measures how much the recent slopes agree, not how steep they are.
4. (a) In `Adam` the pull is added to the slope and so is divided by the usual size (unless `decoupled_weight_decay=True`). (b) Idle weights: steep slopes keep 0.889, small slopes fall to 0.000; outside both end at 0.361. (c) Print the class, or take one step with a fresh optimiser and all slopes at 0: with AdamW every weight shrinks by the same share.
5. Too long, by 3.16. The mean is 10 times too small, but the usual size is a root, so about 32 times too small. No: with steady slopes the factor rises to 6.57 at step 12 and is still 1.26 after 1,000 steps. Naming the exact later values is not required, the direction is.
6. The optimiser's memory (both averages, with the step counter). The empty memory compares a tiny slope with itself, gets a ratio of 1 and takes a full step near the bottom. With the memory the next loss was 0.0112. A checkpoint: weights, both averages, step counter.
7. Near the bottom, slopes and usual size shrink together, so the step stays about as long as the rate allows. Ten noisy runs: 0.0656 with a constant rate, 0.0033 with a cosine shape. Lower the rate, use a schedule.
8. 100 times less with plain, about 10 times less with Adam (0.967 against 10). The mean square contains the zeros: 1/100, and its root is 1/10. Trap: momentum keeps moving it on old news, or the decay pulls at every step.
9. 12 GB for the weights, 24 GB for AdamW (2 × 4 × 3 billion). Missing: the slopes and the activations.
10. The same valley turned by 45 degrees: after 100 steps Adam has a loss of 0.0461 (rate 0.1) or 0.0498 (rate 0.03), plain gradient descent 0.0342. Both weights are steep there, so a rate per weight does not help.
11. The keep of the running mean, the keep of the mean of squares, the tiny number against division by 0, the decay applied outside. About 20 steps, 1 ÷ (1 − 0.95). Biases and layer normalisation (everything with fewer than two dimensions).
12. The lesson does not say, and nothing in it allows a conclusion. It has GPT-3 (2020): Adam's keeps 0.9 and 0.95 and a weight decay of 0.1. Presenting that as GPT-6's setting is wrong.
