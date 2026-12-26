# Exam: Classical ML 3: precision, recall and the confusion matrix

Lessons the learner may read: `lessons/1-neural-networks/metrics-precision-recall.md` and the catch-up cards `content/catchups/python-zip-enumerate.md`, `content/catchups/python-comprehensions.md` and `content/catchups/training-vs-inference.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 1, 3 and 5.

## Questions

1. **Fill the boxes.** A filter reads 1,000 messages. 50 are attacks. It blocks 60 messages, and 40 of those are attacks. (a) Give TP, FP, FN and TN. (b) Compute recall, precision, false positive rate and accuracy. (c) What accuracy has a filter that blocks nothing?
2. **Two complaints.** The review team says "most of what you send us is fine". A customer writes "my stolen card was used six times and nobody noticed". (a) Which measure is behind each complaint? (b) Which one does the review team never see, and why?
3. **The launch surprise.** A test set holds 500 frauds and 500 honest payments. The classifier has a recall of 90% and a false positive rate of 10%. (a) What is its precision there? (b) In production, 1% of 100,000 payments is fraud. What is the precision now, if each group looks the same inside? (c) Which numbers did not change?
4. **Two sentences, both true.** "We bother only 5% of honest customers." "More than half of our flags are wrong." Use the lesson's 19 false alarms to explain how both hold.
5. **98.6%.** A colleague reports precision 98.6% and F1 96.8% for the lesson's classifier at a threshold of 0.5. (a) What did they do? (b) Which box are their "true positives"? (c) What should every such report contain?
6. **The need comes first.** "We must catch at least 85% of fraud." (a) How do you find the threshold, and why the highest one that works? (b) What did it cost in the lesson to go from 85% to 90%, in flags? (c) Can another threshold repair that?
7. **AUC by hand.** Frauds score 0.9 and 0.4. Honest payments score 0.6, 0.4 and 0.1. (a) Compute the AUC by pairs. (b) All scores are divided by ten. What is it now? (c) What happens to the flags at a threshold of 0.5?
8. **Average precision by hand.** The points are (recall 0.5, precision 1.0), (0.5, 0.67), (1.0, 0.5). (a) Compute it. (b) What would random scores get, about, if 1% are positive? (c) Why can you not compare average precisions from two data sets with different shares of positives?
9. **The trap.** What recall do real card fraud systems reach at a false positive rate of 1%? Answer, or say precisely what the lesson allows you to say.
10. **Better by one.** Classifier A catches 15 of 20 frauds, B catches 16 of the same number. (a) Is B better? (b) What did the lesson find about another 20 frauds? (c) What would you collect more of?
11. **Falling flags.** The number of flags per day has halved in a month. (a) Give two explanations. (b) How do you find out which is true? (c) You let 2,000 payments through, check 100 at random, and find 1 fraud. What is your estimate of the misses, and how sure is it?
12. **Follow one payment set.** Trace the lesson's 400 payments from scores to a decision about launch: four counts at 0.5, the measures, the comparison with "never fraud", a better threshold, and what happens with ten times more honest payments. Say what you would report.

## Rubric

1. (a) TP 40, FP 20, FN 10, TN 930. (b) Recall 40/50 = 80%, precision 40/60 = 67%, false positive rate 20/950 = 2.1%, accuracy 970/1,000 = 97%. (c) 95%.
2. (a) Precision, then recall. (b) Recall: nobody shows them the frauds that were not flagged.
3. (a) 450 / (450 + 50) = 90%. (b) 1,000 frauds, 900 caught. 99,000 honest, 9,900 flagged. 900 / 10,800 = 8.3%. (c) Recall and false positive rate (and the ROC curve with its AUC).
4. 19 of 380 honest payments is 5%. 19 of 34 flags is 56%. The same boxes, divided by different groups.
5. (a) They took "honest" as the positive class. (b) Honest payments that were let through, 361 of them. (c) The name of the positive class (and the four counts).
6. (a) Go through the thresholds from the highest down and stop at the first with enough recall. The highest one gives the fewest flags. (b) From 45 to 135 flags for one more fraud. (c) No, the scores of the last frauds lie among the honest ones. Only a better score helps.
7. (a) 0.9 beats all 3. 0.4 loses to 0.6, ties with 0.4 (half), beats 0.1: 1.5. In all 4.5 of 6 = 0.75. (b) Still 0.75, only the order counts. (c) No score is above 0.09, so nothing is flagged.
8. (a) 0.5 × 1.0 + 0 + 0.5 × 0.5 = 0.75. (b) About 0.01. (c) The level of random scores is the share of positives; in the lesson the same scores gave 0.749 and 0.568.
9. Not answerable. The payments are made up and "say nothing about real fraud systems". The lesson explains the measure (one point on the ROC curve) and gives no real figure. Measure it on your own data.
10. (a) Cannot be told. (b) Recall between 55% and 90% in the middle 95% of 2,000 draws of 20. (c) More positives (frauds), not more payments of any kind.
11. (a) Less fraud, or a model that has gone blind to it. (b) Give a random sample of unflagged payments to a person. (c) 1%, so about 20 misses. Very unsure, since it rests on one case.
12. At 0.5: TP 15, FP 19, FN 5, TN 361. Accuracy 94.0%, recall 75%, precision 44%, false positive rate 5%. "Never fraud" has 95% accuracy. 0.61 keeps recall at 75% with 5 false alarms (precision 75%), but it was chosen on the same data. Ten times more honest: at 0.5 precision 7.3% (190 false alarms), recall and AUC (0.943) unchanged. Report: counts, recall and precision for fraud with the real share, the "never" rule, and that 20 frauds are few.
