# Exam: Classical ML 5, gradient boosting

Lessons the learner may read: `lessons/1-neural-networks/gradient-boosting.md`, the catch-up cards `content/catchups/slope-by-nudging.md` and `content/catchups/python-zip-enumerate.md`, and the case-study card `uber-deepeta` in `content/wild.json`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 1, 4 and 6.

## Questions

1. **By hand.** The start is 10 seconds, the rate 0.1. A call took 18. Tree 1 puts it in a leaf that says +6. What is the new guess, and what is left over for tree 2? Why does the leaf not say +8?
2. **The word.** A colleague asks where the gradient is, since a tree has no slopes. Answer for a squared miss and for yes/no labels. What moves here, compared with a neural network?
3. **Forest or boosting.** Both add up many trees. Name two differences in how the trees are grown. For which of the two can too many trees do harm, and why?
4. **Stopping.** You trained 300 rounds. The miss on the training calls was smallest at round 300, on the kept-aside calls at round 272, and you also have 1,000 test calls. Which number of trees do you ship, and what would be wrong with each of the other two ways to choose?
5. **Whole steps.** Someone sets the rate to 1 "to save time". What happened in the lesson after 200 trees, on own and on new calls, against a rate of 0.1? Explain why small steps help, and name their price.
6. **The long report.** Training calls had up to 1,000 output tokens. What does the model say for 4,000, and why? Do more trees help? Give two repairs.
7. **Five models.** Put the line, one tree, the forest and boosting in order of their miss on new calls. Then: a line with three hand-made columns got 1.01. What does that teach, and what does the table not show?
8. **Rotation.** What does it mean to rotate a table, what did it do to boosting and to the line in the lesson, and what does that say about why trees suit tables?
9. **Depth.** Miss after 300 trees: 1.75 at depth 1, 1.34 at depth 2, 1.36 at depth 3. Explain with the planted rule.
10. **A careful leaf.** With λ = 1, what value does a leaf get whose calls have +6, +4 and +5 left over? And a leaf with one call at +6? Why is that useful? What does γ do?
11. **The trap.** By how many percent did Uber's mean absolute error fall when it replaced XGBoost?
12. **Cumulative.** Build the "about N seconds" estimate for your product. Go from the log to production: columns, a baseline, splits, training, choosing settings, checks before launch, what you show the user, and what you watch.

## Rubric

1. 10.6; 7.4 is left over. The leaf holds the average leftover of all calls in it.
2. The tree is fitted to minus the slope of the loss with respect to the guess: truth − guess for half the squared miss, label − probability for cross-entropy (with the score as the guess). The guesses move, not weights; the tree is the step and carries it over to new calls.
3. Two of: forest trees are independent, boosted ones depend on all before; forest trees are big and overfit, boosted ones are small and underfit; a forest averages, boosting adds with a rate; a forest can be grown in parallel. Boosting: later rounds fit the accidents of the training calls.
4. 272. The training calls always vote for more trees. Choosing on the test calls makes the final score too good; they are for one final score.
5. Rate 1 (depth 3): 0.04 on its own calls, 1.66 on new ones, against 0.57 and 1.35. It was best after about five trees (1.49). A split is partly accident; at a small rate little of it goes in and later trees see nearly the same leftovers, so what is real adds up. Price: more trees, slower training and prediction.
6. 11.4 seconds, the same as for 1,000 (the rule says 41). All cuts lie inside the training range, so it lands in the same leaves. More trees do not help. Repairs: predict seconds per token, a line for the trend and boosting for its leftovers, collect long calls; logging inputs out of range is an acceptable second.
7. Line 2.23, tree 1.95, forest 1.58, boosting 1.33. Knowledge of the system, put into columns, can beat a better model. The table does not show which model wins on other data, and no neural network was trained.
8. Each new column is a mixture of all old ones, with no information lost. Boosting went from 1.33 to 2.04, the line stayed at 2.23. Trees profit from columns that mean something one by one.
9. Depth 1 can only add effects of single columns. "Attached counts unless cached" and "output costs more in the afternoon" need columns together, so depth 2. The rule combines only pairs, so depth 3 finds nothing more.
10. 15 / (3 + 1) = 3.75, and 6 / (1 + 1) = 3. Leaves with little evidence are pulled harder towards zero. γ is a fixed price per split: a split must gain more than that.
11. It cannot be answered: the card says that the post gives no figure. Wrong if a percentage is given.
12. A good answer: columns known *before* the call starts (the number of output tokens is not known then: use a limit or an estimate), stored at decision time; the average and a line as baselines; train, kept-aside and test sets, preferably by time; a small rate, a depth of a few questions, number of trees from the kept-aside set; a check of inputs outside the range and perhaps a monotone constraint; a range instead of one number; watch the typical miss per week and retrain when a provider or model changes. Right needs a baseline, three separate sets, the range problem, and monitoring. Noticing that output tokens are not known in advance is a strong plus.
