# Exam: Classical ML 8: recommendation systems

Lessons the learner may read: `lessons/1-neural-networks/recommendation-systems.md` and the catch-up card `content/catchups/dot-product.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 4, 5 and 9.

## Questions

1. **By hand.** The average is 3.7. A film is usually rated 0.5 above average and a user rates 0.3 below. The user's tastes are `[1, -1]` and the film's are `[0.5, -0.8]`. (a) Guess without tastes. (b) Guess with tastes. (c) For this one film, which parts would be the same for every user?
2. **One nudge.** A user's taste number is 1.0, the film's number in the same place is 0.5, the miss is 1.5, the rate is 0.1 and the rent is 0.1. (a) What does the film's number become? (b) What does the rent do, and what would happen to a number that no rating needs?
3. **Reading the table.** Held-out misses are 0.75, 0.55, 0.40 and 0.43 for 0, 1, 2 and 5 tastes, and the miss on the training ratings falls all the way to 0.21. Which would you choose and why? What must you add before you report 0.40 to anyone?
4. **More of everything.** A colleague raises the tastes to ten and removes the rent. The training miss falls from 0.28 to 0.06. (a) What happened to the held-out miss in the lesson? (b) Explain it by counting numbers and ratings. (c) Which two changes does the lesson say helped the held-out miss?
5. **The perfect loss.** You train on clicks only. The loss is almost 0. Users complain that the recommendations look random. (a) What did the model learn? Give the lesson's evidence. (b) What is the fix, and what happens to the training loss when you apply it? (c) Which baseline did the fixed model fail to beat clearly in the lesson?
6. **New user.** Someone signs up. (a) Why can plain matrix factorisation not serve them? (b) What do you show first? (c) After eight ratings, how do you get their vector without a training run, and what did it do to the miss in the lesson?
7. **The Tuesday bug.** The item vectors were retrained on Tuesday. The user vectors are still Monday's. Both models have the same offline score, yet the lists are nonsense. Why, and what is the rule?
8. **Fifty million items.** Sketch the path of one request in a two-stage system with a two-tower model. Say what is computed ahead of time, what at request time, and what the first stage cannot see.
9. **The trap.** The lesson corrects for popular items with a logarithm. By how much did this improve recommendations in the lesson's own two-tower model? Give the number, or explain why you cannot.
10. **Unfair negatives.** Three items have the same score in a batch. One of them turns up in half of all batches, the other two in one of a hundred. (a) What are the softmax shares before and after the correction? (b) Why is the uncorrected version unfair?
11. **Offline great, online flat.** Give three causes from the lesson, and for each the check or the habit that catches it.
12. **Cumulative trace.** Follow one rating from the table to a changed recommendation: the four parts of the guess, the miss, what is nudged, which other guesses move, and how the final list is made. Say what holes in the table contribute, for ratings and for clicks.

## Rubric

1. (a) 3.9. (b) 5.2: the match is 1 × 0.5 + (−1) × (−0.8) = 1.3. (c) The average and the film's habit. Saying that 5.2 is cut to 5 for display and kept for ordering is a bonus.
2. (a) 0.5 + 0.1 × (1.5 × 1.0 − 0.1 × 0.5) = 0.645. (b) It pulls every number towards 0, so a number that no rating needs shrinks away. It is weight decay.
3. Two tastes: lowest held-out miss. Falling training miss with rising held-out miss is overfitting. The settings were picked on these held-out ratings, so 0.40 is slightly flattering: choose on a validation set and report on a third set.
4. (a) It rose from 0.40 to 0.57. (b) 100 users and films × 11 numbers = 1,100 for 720 ratings, so it can store the noise. (c) Rent (0.45 with ten tastes) and fewer tastes (0.40 with two). Wrong if the lower training miss is called an improvement.
5. (a) To answer 1 to everything: training miss 0.003, unseen films all between 0.98 and 1.02, order right 0.49 of the time, like a coin. (b) Negative sampling: unseen films as zeros. The loss goes up, to 0.361, and the order to 0.67. (c) The list of the most clicked films, also about 0.67. All three parts needed.
6. (a) The user has no row, so no tastes. (b) Popular items, and a request for a few ratings. (c) Fold in: keep the film vectors fixed and solve least squares for this one user. The miss went from 0.73 with nothing known to 0.43 with eight ratings. One rating did not help (0.74). Saying that this was ten made-up users is a bonus.
7. The numbers are not unique: signs can flip and the lists can rotate without changing any guess. Two training runs give different spaces, so vectors from different runs cannot be compared. Publish both sides together under one version.
8. Ahead: all item vectors from the item tower, in a nearest-neighbour index. At request time: one run of the user tower, one search for candidates, then a richer ranking model on that short list, filters for seen items, a popular list as fallback. The first stage cannot see how this user and this item interact, because the towers meet only in the dot product.
9. No number. The lesson trained no two-tower model. It ran only the arithmetic of one batch. It reports from the paper what the fix is and that Google built such a system for YouTube, and gives no improvement figure. Wrong if a figure is given, or if the shares 0.33 and 0.01 are presented as a quality gain.
10. (a) One third each before. After: about 0.5, 0.01, 0.5, with the popular one at 0.01. (b) Popular items are in many batches as somebody else's negative, so they are pushed down fifty times as often merely for being popular.
11. Any three of: a random split that lets the future in (split by time); trained on positives only (look at the scores of unseen items); judged by miss in stars and not by the list (list metrics, A/B test); old logs that favour the old model (log impressions, keep a share for exploration, A/B test); lists of things already bought (filter and test); mixed versions (one version number).
12. Guess = average + user's habit + film's habit + dot product. Miss = stars − guess. The user's habit, the film's habit and both taste lists are nudged by rate × miss, less rent. Other guesses for this user and for this film move too. After many rounds, score the films the user has not rated, sort, take the top few. Holes in a ratings table take no part in training. With clicks, a sample of holes must be used as zeros, though some of them are wrong.
