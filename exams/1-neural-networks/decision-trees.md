# Exam: Classical ML 4, decision trees

Lessons the learner may read: `lessons/1-neural-networks/decision-trees.md`, and the catch-up cards `content/catchups/probability-distribution-basics.md` and `content/catchups/python-comprehensions.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 7.

## Questions

1. **Read it.** In the lesson's depth-2 tree, a new call has 450 words and 6,000 attached tokens. Which questions is it asked, what probability does it get, and where does that number come from? What would a call with 5,000 words and 6,000 tokens get?
2. **By hand.** Eight calls, four rejected. A question divides them into two groups of four: 3 of 4 rejected and 1 of 4 rejected. The entropy of a 3-in-4 group is 0.811. What is the information gain? Another question gives 2 of 2 and 2 of 6, and gains 0.311. Both leave two mistakes. Why does the tree prefer one?
3. **The missing weights.** A colleague's `gain` averages the entropies of the two groups without looking at their sizes. Which kind of question will win too often? What does it give for the 2 of 2 and 2 of 6 question, instead of the right average of 0.689?
4. **100%.** "Our tree is right on all 200 training calls, ship it." What did the lesson's tree do on new calls in this situation, compared with depth 2? What do its leaves look like, and why are its probabilities especially bad?
5. **Library defaults.** You call `DecisionTreeClassifier()` of scikit-learn 1.10 with no settings. Which two defaults lead straight to the situation of question 4, and what does the guide suggest to start with? Two runs give different trees: why?
6. **Three cures.** Name three ways to get the lesson's 82.8% back up, with what each reached. Which of them needs labelled calls that the tree did not grow with?
7. **Exactly one.** An answer is rejected when exactly one of two switches is on. The data is perfect, and your greedy tree returns one leaf with 50%. Why? Give two ways out.
8. **Units.** Someone wants to scale all columns and remove outliers before growing a tree. What do you say? What happened in the lesson when the units changed? For which rule would a new column help much more?
9. **Forest.** Fifty full trees, each on 200 calls drawn with replacement. What did one get on average, and what did they get together? Why does it help, when would it not, and why did depth 2 still win?
10. **The id.** A random id got 17.8% of all gain. Why? What is the better test, and what did it say about the id?
11. **The trap.** How much faster is a decision tree than logistic regression at answering one call, according to the lesson's measurement?
12. **Cumulative.** You have 500 logged agent runs with pass/fail and ten columns, among them a run id and "number of retries". Your team asks where failures gather. Describe how you use a tree, from the columns to what you tell the team, including which settings, which checks and what you may not claim.

## Rubric

1. `length <= 3`: no. `attached <= 3.05`: no. It gets 89%: the share of rejected calls among the 65 training calls in that leaf. 5,000 words: the same leaf and the same 89%, since a tree cannot continue a trend.
2. 1 − 0.811 = 0.189 (both groups have the same entropy, so the weighted average is 0.811). The other one makes a pure group that needs no further question. Entropy rewards less uncertainty, not only fewer mistakes.
3. Questions that split off a single call or a tiny pure group. It gives 0.459 (0.918 / 2).
4. 82.8% on new calls against 90.0% at depth 2. 47 leaves, 30 of them with one or two calls. A leaf with one call says 0% or 100%, which is no evidence for a probability.
5. `max_depth=None` and `min_samples_leaf=1` (pruning off, `ccp_alpha=0.0`, is acceptable as one of them). The guide suggests a depth of 3 and 5 calls per leaf. Ties are broken at random unless `random_state` is fixed.
6. Three of: a depth limit (2 gives 90.0%), at least 5 calls per leaf (90.0%), pruning (3 leaves, 90.0%), a forest (87.8%). Pruning needs kept-aside calls; adding that choosing any limit also needs them is right too.
7. Each switch alone leaves half rejected in both groups, so every first question gains 0 and the greedy search stops. Ways out: add a column "the two differ"; grow without the minimum gain, or force the first question, and prune afterwards.
8. Not needed: only the order of a column matters. With other units the tree had the same 47 leaves and gave the same answers on its 200 calls. A slanted rule such as a sum or ratio: the tree needed 15 leaves and got 94.0%, and a column with the sum would need one cut.
9. 81.1% on average, 87.8% together. The trees make different accidents, which cancel; the shared rule stays. It would not help if they all made the same mistake. Depth 2 won because the planted rule has exactly two questions.
10. An id has many different values, so some cut always fits an accident in the training rows. Shuffle the column on new calls: the score fell by only 0.9 points, against 19.2 for length.
11. It cannot be answered. The lesson measured no times. It says only that an answer takes a few comparisons. Wrong if a factor is given.
12. A good answer: drop the run id, and question "retries" (is it known before the failure, or a consequence of it?). Keep some runs aside. Depth 2 or 3, with a smallest leaf of several runs. Read the first questions, report share *and* count of each leaf. Check the leaves on the kept-aside runs, or shuffle columns. Tell the team it is a lead to where failures gather, not a cause; a cut may be an accident, like the 2.25 in the lesson. Then read some runs of the worst leaf. Right needs a limit, the id or retries problem, a check on other runs and the caution.
