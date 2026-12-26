# Exam: Gradient descent

Lessons the learner may read: `lessons/1-neural-networks/gradient-descent.md`, the catch-up cards `content/catchups/weights.md` and `content/catchups/training-vs-inference.md`, and the card in `content/wild.json` that lists this lesson (`huggingface-accumulated-loss`). Nothing else. The learner writes software and is new to machine learning.

Pass mark: 10 of 12 right, and none wrong on questions 1, 3 and 9.

## Questions

1. **One step.** A weight is 4, its slope is +6 and the learning rate is 0.5. What is the new weight, and why does it move that way? What would a slope of 0 mean?
2. **Votes.** The model is `w * x + b` with `w = 1` and `b = 0`. The batch is `(2, 5)` and `(4, 6)`. Compute both slopes, then the weights after one step at rate 0.1.
3. **Three curves.** Run A falls slowly in a nearly straight line. Run B swings, grows and prints `nan`. Run C falls fast, then stays flat but noisy. Say what is probably wrong with each and what you try next.
4. **The edge.** (a) A bowl has a curvature of 8. Which learning rates make the distance grow? (b) Show it with the factor for a rate of 0.3. (c) Why did 0.1 work and 0.19 fail for the lesson's three replies?
5. **The creep.** After one step at rate 0.1 the loss was 0.33, but after 20 steps `b` was still 0.938 and not 1. Explain, and describe the fix from the lesson with its numbers. What must you not forget when the model is served?
6. **Reading once.** For the same 64 replies, one full step ended at a loss of 3.983, eight steps on batches of 8 at 0.331 and 64 steps on single replies at 0.676. Explain both differences.
7. **Four times the batch.** A teammate raises the batch from 256 to 1,024 and expects slopes four times as exact. What do they get, and at what cost? What must they do with the learning rate?
8. **Yesterday wins.** A nightly job trains on a log in date order with small batches. The model is good on last week's kind of request and bad on the rest. What is going on, and what are the fix and the library default behind it?
9. **The trap.** Which learning rate and batch size did OpenAI use to train GPT-6 Luna, and should you copy them? Answer, or say exactly what the lesson lets you say.
10. **In parts.** A batch is worked through as a part of 10 examples with an average slope of 3 and a part of 30 with an average slope of 1. (a) What is the correct slope? (b) What does averaging the averages give? (c) Why may nanoGPT divide by the number of parts?
11. **Finished?** The loss has jumped between 0.302 and 1.171 for 20 epochs with batches of 1. What is happening, how do you test it, and what did the lesson measure?
12. **Cumulative.** Describe one training step of a real language model with accumulation, from the shuffled data to the new weights. Then name two differences between the lesson's loop and that of a large model.

## Rubric

1. 4 − 0.5 × 6 = 1. A positive slope means that raising the weight raises the loss, so it goes down. A slope of 0 is flat ground: the step does not move it. It may be the lowest point (or, in a network, a saddle point).
2. Misses: 2 − 5 = −3 and 4 − 6 = −2. Slope of w: (2 × −3 × 2 + 2 × −2 × 4) ÷ 2 = (−12 − 16) ÷ 2 = −14. Slope of b: (−6 − 4) ÷ 2 = −5. New w = 1 + 1.4 = 2.4, new b = 0.5.
3. A: rate probably too small; raise it about three times on a short run. B: rate too large; divide by 10. C: possibly rattling around the lowest point because of small batches; lower the rate or raise the batch and see if the loss drops. Wrong if A and B are swapped.
4. (a) Above 2 ÷ 8 = 0.25. (b) 1 − 0.3 × 8 = −1.4: each step lands on the other side, 1.4 times as far. (c) The sharpest curvature there is 11.09, so the edge is 0.180.
5. The valley is sharp in one direction (11.09) and 46 times flatter in the other (0.24). The rate must suit the sharp one, so the flat one closes only 2.4% per step. Centring x makes the ratio 1.5 and the edge 1.0, and 56 steps become 5. Subtract the same average when serving.
6. All three read the same 64 replies. Eight rough steps go further than one exact step, since a rough slope points roughly the right way. Single replies are so rough that the weights are thrown around, and the last ones leave their mark.
7. Errors half as large, because the error falls with the square root of the size, for four times the reading per step. Tune the rate again; it can often rise, and the linear scaling rule is a starting point to test, not a law.
8. The last batches of every pass hold only recent requests and pull the weights to them; nothing after them pulls back. Shuffle. PyTorch's `DataLoader` has `shuffle` off by default. In the lesson the loss on all data was 2.50 in log order and 1.16 shuffled.
9. The lesson does not say, and gives no settings for any closed model. It gives published ones, for example nanoGPT 0.0006, DeepSeek-V3 0.00022 and SmolLM2 0.0005, and says they belong to one model and one optimiser each. Find your own by short runs. Wrong if a value for the closed model is stated.
10. (a) (10 × 3 + 30 × 1) ÷ 40 = 1.5. (b) 2. (c) Its parts all hold the same number of tokens, so both ways agree.
11. At the lowest point the average slope is zero, but the slope of one example is not, so it keeps moving. Test: cut the rate. In the lesson, 0.05 to 0.005 brought the average from 0.581 to 0.306, with 0.301 the lowest possible.
12. Take the next shuffled batch, split it into parts that fit in memory; for each part compute the loss and the slopes (backpropagation) and add them, weighed by size; divide by the total; move all weights once against the slopes, times the rate; clear the slopes. Two differences, any of: AdamW with a memory and a step length per weight; a rate that rises, holds and falls; batches counted in hundreds of thousands of tokens or more; slopes from backpropagation and not from hand-written formulas; many machines.
