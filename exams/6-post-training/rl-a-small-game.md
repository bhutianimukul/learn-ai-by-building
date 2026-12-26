# Exam: RL basics 2: a small game solved by code

Lessons the learner may read: `lessons/6-post-training/rl-a-small-game.md`, `lessons/6-post-training/rl-rewards-and-policies.md`, and the card `openai-boat-race` in `content/wild.json`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 9.

## Questions

1. **Name the parts.** A program solves a support ticket in up to 15 steps: it searches, reads, writes a reply, and at the end a check says solved or not. Name the state, an action, the episode, the reward, and the credit assignment problem.
2. **By hand.** The number for "right" on a square is 0.40. The learner goes right, gets reward 0 and lands on a square whose four numbers are 0.1, 0.8, 0 and −1. Gamma is 0.9 and the step is 0.5. (a) The target? (b) The new number? (c) The same move ends the game with reward 1 instead: target and new number?
3. **First win.** A new learner reaches the goal for the first time after 40 moves and never saw a reward before. How many numbers change in that game, and which? What has to happen before the start square learns something?
4. **Two routes.** One route takes 4 moves to a goal that pays 1, another takes 7 moves. Gamma is 0.9 and other moves pay 0. (a) What is each worth at the start? (b) Which one is better with gamma 1?
5. **The helpful bonus.** A teammate wants to add +0.2 for every move that ends on a checkpoint. The goal pays +1, gamma is 0.9. (a) What is the checkpoint worth if the learner can stay on it? (b) What will it learn? (c) What did the lesson see, in numbers? (d) How would you repair the reward?
6. **It works on my machine.** After 200 games one run took the 10-move route. A colleague says the code has a bug. What does the lesson say, and what would you do?
7. **Holes in the table.** In step 3 the top right corner says 0.00 although it is worth 0.81. Is the learner broken? What does the lesson say about where the learned numbers are right, and what would convergence need?
8. **No future.** Someone sets gamma to 0 "to make training simpler". What does the learner become, how many squares know a good move afterwards, and what happened to the length of the games?
9. **The trap.** How many games would this learner need on a map of 100 by 100 squares, and does Q-learning or Sarsa need fewer? Answer, or say precisely why you cannot and what you would do.
10. **Two targets.** (a) What is the one difference between the targets of Q-learning and Sarsa? (b) The learner explores 2 moves in 10 next to pits. What did the lesson measure? (c) Which would you choose for a robot that keeps exploring while it works, and why?
11. **From grid to language model.** (a) Fill in state, action, episode and reward for a model that writes an answer. (b) Why does the table not work there? Give the lesson's count. (c) Why is training from one reward per answer harder than training from examples?
12. **Cumulative trace.** Take the lesson's map, an empty table, gamma 0.9 and step 0.5. The short route is walked three times. Give the numbers of the last three squares before the goal after each walk. Then say what these numbers approach, and how you could have had the final values without playing at all.

## Rubric

1. State: the ticket and everything done so far. Action: the next step, for example a search. Episode: one ticket from start to the check. Reward: solved or not, at the end. Credit assignment: finding out which of the up to 15 steps earned the result.
2. (a) 0 + 0.9 × 0.8 = 0.72. (b) 0.40 + 0.5 × 0.32 = 0.56. (c) Target 1, new number 0.70. Wrong if the next square is added in (c), or if anything other than the highest number is used in (a).
3. One: the number of the last move, on the square beside the goal. All earlier moves had reward 0 and landed on squares with only 0s. Later visits must pass it back, about one square per visit, until the start square leads to a square with a number above 0.
4. (a) 0.9³ = 0.729 and 0.9⁶ = 0.531. (b) Both are worth 1, so neither is better. Wrong if the exponents are 4 and 7: the last move itself is not discounted.
5. (a) 0.2 ÷ (1 − 0.9) = 2. (b) To stay on the checkpoint and never go to the goal, since 2 is more than 1. (c) With 0.3: worth 3, 20 of 20 learners stayed, 9.0 reward in 30 moves, by pushing into the edge of the map. (d) Pay for the result only, or make sure the bonus can be collected once per game. Any repair that rules out collecting it twice is right. Making the bonus only slightly smaller is not, unless its total stays below the goal's.
6. Not a bug by itself: 6 of 100 learners took the 10-move route after 200 games. They met the long way first and had not yet explored enough of the short one. Run many seeds and report the counts, train longer or explore more. A bonus for noting that one run in either direction proves little.
7. No. It learns only where it goes. On its own route the numbers were right to three decimals. Elsewhere they were off by up to 0.81. Convergence needs all pairs of square and move to keep being updated, with suitable step sizes.
8. It becomes a separate bandit on every square and learns only moves that are paid at once. One square, beside the goal, has a number above 0, instead of 13. Late games took 49.0 moves on average instead of 6.3. It still avoids moves into a pit.
9. Right: cannot be answered from the lesson. It measured one map with 15 squares to move from, and never compared how many games the two methods need. A good answer says to build the map and measure, with many seeds, and may note that random moves would find a far goal much more rarely. Wrong if a number of games is given as fact.
10. (a) Q-learning uses the best number on the next square. Sarsa uses the number of the move it will really make next. (b) Falls in 22% of the later games for Q-learning and 12% for Sarsa. All 12 Q-learners preferred the short route, 7 of 12 Sarsa learners the long one. The spread for Sarsa was 6% to 22%. (c) Sarsa, or another on-policy method, because its numbers include its own exploring mistakes. If it stops exploring later, Q-learning's route is the better one.
11. (a) The prompt and the text so far; the next token; one complete answer; a score for the finished answer. (b) Too many states: 50,000 tokens and 10 positions give about 10⁴⁷ texts, against 60 numbers on the grid, and almost every text is new. (c) Examples give a right answer for every token. One score at the end is shared by the whole text.
12. After walk 1: 0, 0, 0.5. After walk 2: 0, 0.225, 0.75. After walk 3: 0.101, 0.45, 0.875. They approach 0.81, 0.9 and 1. Without playing: value iteration, applying the Bellman equation to every square again and again, which needs the rules of the game. Right needs walks 1 and 2 correct and value iteration or "from the rules".
