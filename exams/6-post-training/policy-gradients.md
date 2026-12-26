# Exam: RL basics 3: policy gradients

Lessons the learner may read: `lessons/6-post-training/policy-gradients.md`, `lessons/6-post-training/rl-a-small-game.md` and `lessons/6-post-training/rl-rewards-and-policies.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 9.

## Questions

1. **Two kinds of learner.** The epsilon-greedy bandit of RL basics 1 and the learner of this lesson both end up showing `example`. What does each one store, how does each one explore, and which of them can tell you what `example` earns?
2. **By hand.** Three scores are 0, so each chance is 1/3. The step is 0.3 and the baseline is 0.5. The policy draws `short` and there is no thumb. (a) The push? (b) The change of each score? (c) What do the changes add up to?
3. **No thumb, no baseline.** Same situation without a baseline. What changes, and why can this learner still find the best style?
4. **One point for everybody.** A teammate adds 1 to every reward so that no user "counts as zero". (a) What did the lesson measure with and without a baseline? (b) Explain why it goes wrong although the differences are the same.
5. **Faster, please.** A colleague raises the step from 0.1 to 2 and shows you one run that reached 99% `example` very soon. What do you answer, with numbers? Why can such a run not repair itself?
6. **Returns.** A game has rewards 0, 0, 1, 0, −1 and gamma is 0.5. Compute the return of every move. Which moves become more likely if the baseline is 0?
7. **The long way.** On the grid all 12 learners took the 10-move route. (a) Is that a bug? (b) Why does it happen? (c) What happened with a small head start for the short route, and what does it suggest about language models?
8. **Same average.** Someone says: "A baseline cheats, it changes the gradient." Answer with the argument and with the lesson's three noise numbers.
9. **The trap.** How many answers per prompt do you need to sample so that REINFORCE trains a 7-billion-parameter model as well as PPO does? Answer, or say precisely why you cannot and what you would do.
10. **Old logs.** You have a log of 2 million answers from last month's model, each with a reward. May you run the rule of this lesson on them? What should have been stored?
11. **From three bars to a language model.** (a) What are the scores, the draw and the return in a language model? (b) Write the loss per token and say how it relates to ordinary training on examples. (c) What does a negative weight mean?
12. **Cumulative trace.** Take the walk right, right, up, right, right, down on the grid: it reaches the goal, gamma is 0.9, the table is new, the baseline of every square is 0 and the step is 0.2. (a) Give the return of the first and of the last move. (b) By how much does the score of the last move change, and by how much each of the other three on that square? (c) How many squares learn something from this one win, and how many did in Q-learning? (d) Name one price REINFORCE pays for that.

## Rubric

1. The first stores an average reward per action and explores with probability epsilon. The second stores one score per action and explores because it draws with the chances. Only the first can say about what `example` earns (0.65); the second knows what to do, not what it is worth.
2. (a) 0.3 × (0 − 0.5) = −0.15. (b) `short`: −0.15 × 2/3 = −0.10. The other two: +0.15 × 1/3 = +0.05 each. (c) 0. Wrong if `short` goes up or all three move the same way.
3. The push is 0, so nothing changes. Good styles are pushed up more often because they are paid more often. With rewards 0 and 1 all 30 runs were right.
4. (a) 1,000 users, 30 runs: 22 of 30 favoured `example` without a baseline, 8 `steps`; 30 of 30 with it. (b) Every push is upwards, whatever was shown, so what is drawn first becomes likely and is drawn again. The rule reacts to the size of rewards, not only to differences. "More noise around the same average" is also right.
5. One run proves little: with step 2, 24 of 30 runs favoured `example` and 6 were stuck (5 on `steps`, 1 on `short`). With step 0.1 all 30 were right after 1,000 users. In a stuck run the other styles have a chance near 0, so they are almost never shown and cannot earn a push. The learner makes its own data.
6. From the back: −1, −0.5, 1 − 0.25 = 0.75, 0.375, 0.1875. In playing order 0.1875, 0.375, 0.75, −0.5, −1. The first three become more likely, the last two less likely.
7. (a) No. (b) The policy draws its moves and stumbles; the short route lies between pits (96% of untrained games end in a pit), so those moves get bad returns early and become unlikely before the policy is steady. It learns from what it does itself, stumbles included. (c) With a lead of 1 on the six moves, 12 of 12 ended on the short route. The starting policy decides which good behaviour is ever tried, and a language model starts from one that already writes sensible text.
8. The chances add up to 1, so their slopes add up to 0 and a constant times 0 is 0: the average push is unchanged, +0.050 in the exercise. Only the noise changes: 0.354 with no baseline, 0.230 with 0.5, 2.638 with −5. The condition is that the baseline does not depend on the action.
9. Right: cannot be answered from the lesson. It trained three scores and a small grid. It only cites one 2024 paper in which REINFORCE-style variants outperformed PPO in its tests, and calls that unsettled. A good answer proposes to measure: same prompts, several seeds, a fixed evaluation, different sample counts. Wrong if a number is given as fact.
10. Not as if they were new. The rule is an average over the current policy's own choices, and the log comes from another policy. Stored should be the probability each choice had when it was drawn, so that one can correct for the difference; the correction gets noisy when the two policies are far apart.
11. (a) One score per vocabulary token, computed by the network; sampling the next token; usually the score of the whole answer, shared by its tokens. (b) −(reward − baseline) × log p(token), on text the model wrote. Ordinary training is −log p(token): the same with weight 1, on text from somebody else. (c) The answer was worse than usual: make these tokens less likely.
12. (a) 0.9⁵ = 0.59 and 1. (b) Push 0.2 × 1 = 0.2, chances 1/4: +0.15 for the move, −0.05 for each of the others. (c) All six squares on the route, against one in Q-learning. (d) Noise: one last move decides the return of every move before it; or it needs fresh games from the current policy; or it settled on the longer route. Any one.
