# Exam: Loss

Lessons the learner may read: `lessons/1-neural-networks/loss-functions.md`, the catch-up cards `content/catchups/training-vs-inference.md` and `content/catchups/probability-distribution-basics.md`, and the card in `content/wild.json` that lists this lesson (`huggingface-accumulated-loss`). Nothing else. The learner writes software and is new to machine learning.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 9.

## Questions

1. **The dashboard.** A model predicts how long a job takes. For a kind of job that took 9, 10, 10, 11 and 60 seconds it always says 20. A colleague calls this a bug, since no job took 20 seconds. What was the model most likely trained on, and is it a bug?
2. **Two models.** Model A always answers 10 and model B always answers 20, for the five times above. Give both losses of each model, and say which model is better.
3. **By hand.** The true values are 2, 4 and 12. (a) Which single answer has the lowest mean squared error? (b) The lowest mean absolute error? (c) 12 turns out to be 120. What are the two answers now?
4. **Reading a table.** A model gives the right answer a probability of 0.01, and after an update 0.001. By how much does each of the two prices for a choice change, and what does that say about what each one punishes?
5. **Stuck.** A yes/no classifier uses a sigmoid and squared error. Some examples are badly wrong from the start and stay wrong. Explain the cause in terms of slopes, with the lesson's numbers, and give the fix.
6. **The mask.** A chat has 90 user tokens and 10 assistant tokens. The prices of the assistant's tokens add up to 5. (a) What is the loss of the reply? (b) What would a program report that divides by all tokens? (c) Why is that number dangerous?
7. **A promise.** You must show customers a delivery time that is kept about nine times in ten. Which loss do you use, with which prices for late and early? What did the lesson's example give?
8. **Lower is better?** Run 1 has a loss of 0.21 with label smoothing 0.1. Run 2 has 0.05 with no smoothing. A teammate ships run 2. What is wrong with the comparison?
9. **The trap.** Which loss does Claude Opus 5.6 use in its fine-tuning, and what value did it reach? Answer, or explain exactly what the lesson lets you say.
10. **One bad row.** In the lesson, one row was logged in milliseconds. What did each loss answer afterwards, and why does this not prove that the absolute loss is better?
11. **Right in parts.** In the case-study card, what was averaged wrongly, and why did nobody see an error? Work it out for two parts: 10 charged tokens with a mean loss of 2.0, and 90 with a mean loss of 1.0.
12. **Cumulative.** You fine-tune a small model on 500 support chats. Describe the loss from the model's output to one number: which function, on which tokens, divided by what. Then name three things you print or check before trusting it.

## Rubric

1. Squared error, which leads to the mean: (9 + 10 + 10 + 11 + 60) ÷ 5 = 20. Not a bug in the code: the model does what it was charged for. If the typical value is wanted, use absolute error (10); if a promise is wanted, a percentile. Good answers check that the 60 is real.
2. A: squared 500.4, absolute 10.4. B: squared 400.4, absolute 16. Neither is better until the loss is chosen: B by squares, A by plain misses. Wrong if one is called better without naming the loss.
3. (a) 6, the mean. (b) 4, the median. (c) Mean 126 ÷ 3 = 42; median still 4.
4. Squared goes from 0.980 to 0.998, about 0.018. Cross-entropy goes from 4.605 to 6.908, about 2.3. The squared price can never pass 1, so it hardly tells the two apart. Cross-entropy adds 2.3 for every factor of ten and punishes being confident and wrong.
5. The squared price is flat near its ceiling of 1, so its slope is almost zero when the model is sure and wrong (saturation). At a score of −6 (p = 0.0025) the push was 0.0049, against 0.9975 for cross-entropy. After 100 steps p was still 0.0048, against 0.9892. Fix: cross-entropy. Right needs the small slope and the fix.
6. (a) 5 ÷ 10 = 0.5. (b) 5 ÷ 100 = 0.05. (c) It looks better when the question is longer, although the reply is no better, so runs and examples cannot be compared.
7. Pinball loss with q = 0.9: being late costs 0.9 a second, being early 0.1. In the example the promise was 30 seconds, kept for 10 of 11 deliveries. Swapped prices are wrong.
8. With smoothing the lowest possible loss is above 0 (with two choices and 0.1 it is 0.199, at p = 0.95), so losses from different settings do not compare. Compare both with the same loss or a metric on the same data.
9. The lesson does not say. It names no loss for any closed model and gives no value. It supports only this: language models such as nanoGPT are trained with cross-entropy on the next token, and TRL can charge the assistant's tokens only. Wrong if a value or a fact about the closed model is stated.
10. Squared wanted 12,008 and absolute still 10. The absolute loss ignores how far away a value is, so it also ignored the customer who really waited 60 seconds. The loss cannot tell a typo from a real slow reply. Read the rows with the highest loss first.
11. The means of the parts were averaged, although the parts held different numbers of tokens. The right value is the total loss divided by the total number of tokens. Average of means: 1.5. Right: (10 × 2.0 + 90 × 1.0) ÷ 100 = 1.1. Nothing crashed, because 1.5 is a plausible loss; the sign was that losses did not match between runs with the setting on and off.
12. The model gives raw scores for each next token; cross-entropy is minus the log of the probability of the token that really came, computed from the scores. Only the assistant's tokens are charged. Divide by the number of charged tokens. Any three: print the charged tokens as text; add masked tokens and see that the loss does not change; read the examples with the highest loss; feed one perfect example; alert on the largest loss in a batch.
