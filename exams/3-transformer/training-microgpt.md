# Exam: Training microgpt

Lessons the learner may read: `lessons/3-transformer/training-microgpt.md`, the lesson before it, `lessons/3-transformer/assembling-a-gpt.md`, and the catch-up cards `content/catchups/softmax.md` and `content/catchups/slope-by-nudging.md`. Nothing else. The learner is a strong software engineer, new to machine learning.

Pass mark: 10 of 12 right, and none wrong on questions 1, 4 and 6.

## Questions

1. **Exercises.** The training text is the name `rana`. Write down what the model reads and what it should say. How many predictions come out of it, and how many forward passes are needed?
2. **By hand.** For a name of three places the right symbols got the shares 0.5, 0.25 and 0.125. What is the loss? (−log 0.5 = 0.693.)
3. **Trace a step.** Describe in order what happens between two moves of the weights, and what is kept from one step to the next.
4. **Two lines.** After epoch 3 the training loss still falls. The held-out loss was lowest at epoch 3 and has risen in every epoch since. What is happening, and what do you do?
5. **The first number.** A new model with 100 symbols shows a first loss of 4.6. Good or bad? What about 0.9?
6. **Too good.** A colleague reports a loss of 0.05 after a few minutes on real text. Name two likely mistakes and how you would find them.
7. **The cheap test.** Before a run that costs 2,000 euros you have five minutes. Which test with four examples do you run, what must happen, and what does it mean if it does not?
8. **Trust.** You wrote a backward pass by hand. No error, and the loss falls. Why is this not enough, and what do you do?
9. **Compare.** Our GPT reaches 1.642 and Karpathy's microgpt about 2.37. Is ours better? And is the comparison with the MLP's 1.778 fair?
10. **Flat.** The held-out loss hardly moves between step 1,600 and step 2,000. Give two reasons from the lesson. Why could we tell here that little is left to win, and why is that normally impossible?
11. **Better than the source.** On its training names the stored model has 1.565, but the program that made the names has 1.569. How can that be?
12. **Not in the lesson.** What was the held-out loss of GPT-2 small after the first hour of its original training?

## Rubric

1. Reads `.rana`, should say `rana.`. Five predictions, one forward pass.
2. (0.693 + 1.386 + 2.079) / 3 = 1.386.
3. Take the next few names, forward, the mean of −log of the right shares, backward for all slopes, one step of Adam with the current rate. Kept: the weights and Adam's memory (and the step number for the falling rate).
4. Overfitting: it learns the training text by heart. Take the model of the best held-out loss, then more data, a smaller model or more regularisation. Training on does not help.
5. log(100) = 4.6: exactly what a model that knows nothing should have. 0.9 is bad, far too good before any training: a bug (the loss is computed wrongly, the model is not new, or it sees the answer).
6. The targets are not shifted, or the mask is missing (also accepted: held-out text inside the training text). Print one exercise, run the prefix test, and grade with separate code that asks for the next symbol.
7. Train on the same four examples again and again. Their loss must fall far, well below the best possible on unseen text (here below 1.580; the lesson's run reaches 0.505, and 0 is out of reach). If not, something is broken: slopes, rate, or exercises. The held-out loss may rise in this test. That is expected.
8. A mistake in a slope raises no error, the model just learns worse. Gradient check: nudge single numbers up and down and compare with the formula, at least one per table.
9. No comparison: other names and 27 symbols instead of 20. With the MLP the names are the same, so the grade is comparable. But the GPT has more numbers and had more training, so it does not prove that the design alone is the reason.
10. The rate falls to a tenth, and the floor is near: 1.580 against 1.64. We know the floor because a small program made the names and its chances can be computed. For real text nobody knows them.
11. It has learned some of these particular names by heart. On held-out names it is worse than the program (1.642 against 1.580).
12. The lesson cannot say.
