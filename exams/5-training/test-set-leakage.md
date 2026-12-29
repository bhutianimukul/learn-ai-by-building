# Exam: Dataset engineering 4: do not leak the test set

Lessons the learner may read: `lessons/5-training/test-set-leakage.md` and the catch-up cards `content/catchups/training-vs-inference.md` and `content/catchups/python-comprehensions.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 6.

## Questions

1. **How can it be?** No test row was in the training set, and still the test measured memory. Explain it with the lesson's numbers for one split.
2. **By hand.** A test has 200 rows. 150 have a close copy in training and all of them are answered correctly. On the other 50 the model gets 30 right. What does the report show? What is the score on the fresh rows? If always giving the same answer gets 62% on them, what do you say about the model?
3. **Two audits.** An audit with keys finds 40 leaked rows, one by similarity finds 65. What are the 25 in between? Name one kind of leak that neither of them finds, and what would find it.
4. **The green check.** "We removed exact duplicates, then split at random, and a check shows no equal rows on both sides." What happened in the lesson with exactly this procedure? What do you do instead?
5. **What was it worth?** Give the copycat's average by row and by group, and the constant answer's by group. What is the inflation? Why does the narrow range by row make things worse?
6. **Which side?** Your test set must stay fixed because old scores depend on it. An audit finds that 300 of its 1,000 rows have relatives in training. What do you remove, from where, and what do you do afterwards? What is wrong with removing the 300 from the test?
7. **Not the honest score.** In Step 2 the copycat got 84% on the rows without a copy. Why is that not the honest score?
8. **The winner.** Two models are compared on the same leaky test: 98% and 96%. A colleague says: "The leak helps both, so the order is right." Answer with the lesson's experiment.
9. **Someone else's report.** A report says 90% on 200 rows. You learn that half of the test rows are leaked, and assume the model gets those right. What is the score on fresh rows, and roughly how sure is it?
10. **One fat group.** By group the score ran from 38% to 73%. Give one reason and two ways to deal with it.
11. **Trace.** You get 5,000 support tickets from 600 customers over 12 months, with labels, and you must deliver a classifier with a score that people can believe. Describe your steps from the raw file to the report.
12. **The trap.** What share of the test questions of the best-known current benchmarks is in the training data of Claude Opus 5.6? Answer, or say precisely why you cannot and what the lesson has instead.

## Rubric

1. 65 of 80 test rows had a close copy in training (a greeting, a missing word), 40 with the same words. The copycat looked up the label: 79 of 80 right.
2. (150 + 30) ÷ 200 = 90%. Fresh: 30 ÷ 50 = 60%. The constant answer is at 62%, so there is no sign of skill beyond it; with 50 rows the difference is within the noise.
3. Copies with a small change: greeting, signature, missing word. Not found: same customer or ticket, a later date, the same answer to another question, people who read the test and tuned on it. Found by a column such as customer or date, knowledge of the source, or a sealed second set.
4. 260 rows left, 0 equal rows, but 46 of 52 test rows with a close copy, and the copycat at 96%. Group by similarity (and customer or ticket), split the groups, audit again.
5. 98% and 56%, constant 54%. 42 points. By row 96% to 100%, by group 38% to 73%: the leaky number is steady, and that makes people trust it.
6. The relatives of the 300 test rows, from training. Then train again, audit again, report old and new scores. Removing them from the test leaves an odd selection (rows without relatives), and old scores can no longer be compared.
7. Those 83 rows are what a random split happened to leave without a relative, mostly texts that were never copied. A constant answer already gets 69% on them. An honest number needs a new split by group.
8. Wrong. The leak rewards memory, so it can change the order. Honestly tested the averages were 68%, 64%, and 64% for the constant answer, with single splits from about 40% to 90%: no clear winner.
9. (0.9 − 0.5) ÷ 0.5 = 80%, on 100 rows: 2 × √(0.8 × 0.2 ÷ 100) = 0.08, so give or take 8 points. If leaked rows score below 100%, the hidden score is higher.
10. An original with 24 copies puts 24 rows into the test at once, right or wrong together. Two of: one row for each group; average inside groups first; report the number of groups.
11. Order: find groups (customer, close copies; think about date); split before anything else, by group and with later months in the test if the model is used on future tickets; say which kind of "new" is measured; audit, it should say 0; all filters, new rows and choices on the training side only, choices on a separate validation part; test sealed; report with the model, a copycat and a constant answer, the number of groups and the range. The split by group or date, the audit and the comparison numbers are needed.
12. The lesson does not say, and nothing in it allows a conclusion. It has numbers for older public sets (about 30% of test questions with a near-copy, 60 to 70% of answers) and points to the lesson on benchmarks. Presenting these as the answer is wrong.
