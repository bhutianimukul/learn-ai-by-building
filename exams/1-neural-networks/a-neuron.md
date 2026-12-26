# Exam: A neuron

Lessons the learner may read: `lessons/1-neural-networks/a-neuron.md` and the catch-up cards `content/catchups/dot-product.md`, `content/catchups/weights.md`, `content/catchups/training-vs-inference.md` and `content/catchups/slope-by-nudging.md`. Nothing else. The learner is a software engineer who is new to machine learning.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 9.

## Questions

1. **By hand.** A neuron has the weights 2 and −1 and the bias −0.5. Give the score for each of the four on/off input pairs, say for which pairs the answer is yes, and put the rule in words.
2. **Slide the line.** Both weights are 1. What does the neuron do with a bias of −1.5, and what with −0.5? What did the bias change on the square, and what did the weights not change?
3. **Read the output.** Two neurons both get all four AND cases on the right side of 0.5. One uses 1, 1, −1.5 and the other 10, 10, −15. How do their losses compare, and why is that so if they draw the same line?
4. **One step.** All three numbers start at 0 and the rule is AND. The slope of the bias is +0.125 and the rate is 2. What is the bias after one step? Why does the sign make sense for AND?
5. **The wrong sign.** A colleague's training loop makes the loss larger on every step. They want to raise the number of steps. What is the likely cause, what line would you look at, and how do you check it?
6. **All zeros.** A neuron without a bias gets an input of only zeros. What does it answer with a sigmoid, before and after any amount of training? Explain with the formula.
7. **Stuck at 0.25.** One neuron is trained on four cases whose wanted answers are 0, 1, 1, 0. The outputs are all 0.5 and the loss is 0.25. A colleague proposes 100 times more steps. What do you say? How did the lesson back this up without relying on training?
8. **Prove it.** Write down the four conditions that XOR puts on w1, w2 and b, and show that they contradict each other.
9. **Repair it.** Name the two ways out of the XOR problem that the lesson gives. For the first, give the extra input and explain the signs of the three learned weights.
10. **Confident and wrong.** An OR neuron starts with a bias of −12. What happens in 1,000 steps, in numbers? Which factor of the slope explains it, and what is that factor at a score of 0 and at a score of 10?
11. **What a real model has.** (a) Where in a transformer do you find these neurons? (b) How many hidden neurons does SmolLM2-135M have, and how do you get that number? (c) Name two ways in which its neurons differ from yours. (d) The 2020 paper found patterns for its sampled neurons. Give one example, and one reason to be careful.
12. **The one the lesson cannot answer.** What does hidden neuron 700 in layer 12 of SmolLM2-135M respond to? Answer, or say exactly why you cannot and how one could find out.

## Rubric

1. Scores: (0,0) −0.5; (0,1) −1.5; (1,0) 1.5; (1,1) 0.5. Yes for (1,0) and (1,1): the answer is just "the first input is on". Three of four scores right with the correct rule is half.
2. −1.5 gives AND (only both on: 0.5), −0.5 gives OR (one on: 0.5). The bias slid the line; the weights, which set its direction, stayed. Must name both rules.
3. About 0.115 against almost 0 (below 0.0005). The line is where the score is zero, and multiplying all three numbers by 10 leaves it. The scores are ten times larger, so the outputs are nearer to 0 and 1 and the misses smaller.
4. 0 − 2 × 0.125 = −0.25. Three of the four wanted answers are 0 and the outputs are all 0.5, so saying yes must become harder.
5. The update adds rate × slope and should subtract it. More steps make it worse. Check: with a small rate the loss must be lower after one step. Naming the learning rate as another possible cause is fine, but the sign must be there.
6. 0.5, always. 0×w1 + 0×w2 = 0 and sigmoid(0) = 0.5; no weight can change it. With a bias it could move.
7. More steps will not help: this is XOR, and one neuron draws one straight line. The lesson tried 2,197 settings, from −3 to 3 in steps of 0.5, and the best got 3 of 4. Credit the inequality proof too. Must distinguish "cannot express" from "did not learn".
8. b ≤ 0; w2 + b > 0; w1 + b > 0; w1 + w2 + b ≤ 0. Adding the middle two: w1 + w2 + 2b > 0, so w1 + w2 + b > −b ≥ 0, against the fourth.
9. A better input made by hand, x1 × x2, which is 1 only when both are on; or hidden neurons that make such an input (an MLP). Weights about +5.2, +5.2, −10.86: each input is a vote for yes, and "both" cancels the two votes.
10. The bias moves only to −11.98, the loss stays at 0.75 and 1 of 4 is right. The factor o(1 − o): 0.25 at score 0, 0.000045 at score 10. The word saturated is welcome, not required.
11. (a) The feed-forward part of each layer. (b) 1,536 × 30 = 46,080. (c) Any two: 576 inputs that are not on/off, SiLU, no bias, a second dot product multiplied in. (d) One of: ends with "substitutes", ends with a time range, TV shows. Care: 3.6 patterns per neuron on average, or one model from 2019.
12. The lesson does not say, and neither do the sizes. One would run many texts through the model, collect those with the strongest answer of that neuron, and look for what they share, as the paper did. Any specific claimed pattern is wrong.
