# Exam: Classical ML 2, logistic regression

Lessons the learner may read: `lessons/1-neural-networks/logistic-regression.md`, the catch-up cards `content/catchups/dot-product.md` and `content/catchups/probability-distribution-basics.md`, and the case-study card `google-ads-click-prediction` in `content/wild.json`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 3, 5 and 9.

## Questions

1. **Three steps.** A row is `[1, 4, 5]` and the weights are `[-7.07, 0.90, 0.86]`. Compute the score by hand. What are the probability and the decision at a threshold of 0.5, and at 0.8? Which of the steps involves nothing that was trained?
2. **Two calls.** Adding 0.8 to the score lifts one call from 50% to 69%. A colleague expects 19 points for every call. What happens to a call at 2%, and which quantity changes by the same factor for both?
3. **The threshold.** Showing a rejected answer costs 4, a needless strong call costs 1. (a) What is the threshold? (b) What must be true of the probabilities for this to work? (c) What happened to the total cost, and to the number of mistakes, in the lesson when the threshold moved from 0.5 to 0.091?
4. **The line.** You lower the threshold from 0.5 to 0.1. What happens to the decision boundary, to missed rejections and to needless calls? At 300 words, where does the line lie for both thresholds?
5. **24.5%.** A team kept all rejected calls and one in ten fine ones, and trained on that. The classifier predicts 24.5% on real traffic, where the truth is 4.9%. (a) Why? (b) Which part of the model is wrong, and which is right? (c) Give two repairs. (d) Who would not notice?
6. **One step.** A call was rejected and got a probability of 0.2. Its input for "attached" is 5. What does it contribute to the slope of that weight (before averaging), and in which direction does the weight move? How strong would it be at 0.99?
7. **No end.** A classifier trained on six rows has weights that grow with every extra thousand steps. What is going on, where does the line stand, what happens to the probabilities, and what stops it? Once it was stopped, what did the slope settle at?
8. **Doubled.** Someone multiplies all weights by 2. What happens to the decisions at 0.5, to the loss and to the buckets?
9. **The trap.** Google's ad paper thinned its rows and weighed them back. By how many percent did that change the accuracy of the click predictions?
10. **Library.** Your own logistic regression and scikit-learn 1.10 give different weights on the same data. Name the setting to check first and its default. What happened to `C`?
11. **Inside a network.** Where does this model appear in a language model, and what is a linear probe? What did Anthropic report, and which warning comes with it?
12. **Cumulative.** Build a router: for each call, decide between a cheap and a strong model. Go from the log to production with this lesson: labels, features, training, threshold, checks before launch, and what you watch afterwards. Name the trap in the labels.

## Rubric

1. Score −7.07 + 3.6 + 4.3 = 0.83; probability about 0.70 (0.696). At 0.5: yes. At 0.8: no. The decision, a comparison in your own code, involves nothing trained (the sigmoid has no trained numbers either; naming it as well is fine).
2. It goes to about 4% (4.3%). The odds are multiplied by the same factor, about 2.2, in both cases.
3. (a) 1 / (4 + 1) = 0.2. (b) They must be calibrated: among calls given 0.2, about 20% are really rejected. (c) Cost from 481 to 169; mistakes rose from 76 to 133 (45 misses and 31 needless, then 4 misses and 129 needless), but they were cheap ones. Right needs 0.2, calibration and the two costs.
4. The line moves parallel and does not turn, so that more calls are on the yes side. Fewer missed rejections, more needless calls. At 300 words: 5.1 thousand tokens at 0.5, 2.5 at 0.1.
5. (a) In the data it saw, about a third was rejected (490 of 1,441), and the classifier matches the rate of its training data. Keeping one in ten multiplies the odds by 10. (b) The constant is wrong, too high by log(10) = 2.3. The weight of the input is right (0.90), and so is the order of the calls. (c) Add `log(0.1)` to the constant; or count each kept fine row ten times in the loss. Training on all rows also counts. (d) Anyone who only sorts the calls or looks only at the ranking.
6. Miss 0.2 − 1 = −0.8, times 5 = −4. The slope is negative, so the weight goes up. At 0.99: −0.01 × 5 = −0.05, hardly a pull.
7. The rows are perfectly separated, so larger scores always lower the loss and there is no best answer. The line stands nearly still near 3 (300 words). The probabilities go to 0 and 1: at 320 words from 0.66 to 0.88. A penalty on large weights stops it (2.1, 4.9, 9.0 without; it settles at 1.48 with a penalty of 0.1). Stopping early or more data are acceptable extras.
8. Decisions at 0.5 stay the same, since the sign of the score does not change. The loss rises from 0.379 to 0.446. The buckets are overconfident: said 0.03 and happened 0.11, said 0.95 and happened 0.88.
9. It cannot be answered: neither the lesson nor the card gives a size. The card quotes only "a very mild impact on accuracy" and says that no size is given in the passages that were read. Wrong if a percentage is given.
10. The penalty: `alpha`, 1.0 by default, so it is on. `alpha=0` switches it off. `C` is deprecated, was 1/alpha, and goes in 1.14. `max_iter` = 100 is an acceptable second.
11. The last layer: one score per token as a dot product, then softmax; with two classes softmax is the sigmoid of the difference. A linear probe is a linear classifier trained on the numbers inside a layer, to test what can be read from them. Anthropic reports an AUROC above 99% for predicting when a model with a planted backdoor would misbehave. Warning: the models were made for the test, and the signal may be an artifact of how the backdoor was put in.
12. A good answer: log calls with features stored at decision time and the label "rejected"; keep some rows aside; train with cross-entropy, a constant and perhaps a penalty; if fine rows were thinned, repair the constant; check the loss, the buckets and the average guess against the real rate; threshold from the two costs, in config and stored with the model version; after launch watch the average guess against the average outcome, and the escalation share. The trap: an escalated call never gets a label for the cheap model, so a small random share must still go to the cheap model. Right needs the threshold from costs, one calibration check and the label trap.
