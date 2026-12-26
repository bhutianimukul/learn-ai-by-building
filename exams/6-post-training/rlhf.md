# Exam: RLHF

Lessons the learner may read: `lessons/6-post-training/rlhf.md`, `lessons/6-post-training/policy-gradients.md`, and the card `openai-sycophancy-rollback` in `content/wild.json`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 9.

## Questions

1. **Three steps.** Your company wants a support model tuned with RLHF. Name the three steps, what people do in each, and what comes out of each.
2. **By hand.** The reward model gives A 0.5 and B 1.5. The rater prefers A. sigmoid(1) is 0.73. (a) What chance had the model given to that choice? (b) The surprise? (c) Which way does each reward move? (d) A word occurs once in both answers: what happens to its weight?
3. **Not testable.** After one comparison, `hope` and `--soft` have the same weight. A colleague calls the reward model broken. What do you say?
4. **Great curve.** The training reward rises from 0.5 to 6.4 and a colleague wants to ship. What did the same numbers mean in the lesson? What do you ask for before shipping, and which setting do you look at first?
5. **Tested, still wrong.** The reward model agreed with raters on 81.4% of new pairs. Why did the writer still find answers that it scored far too high? Use the lesson's count of training pairs.
6. **Set the leash.** (a) Write the pay of an answer. (b) What happens at beta 0, 0.5 and 3 in the lesson? (c) The team divides all rewards by 10 and keeps beta. What happens?
7. **72%.** A manager reads that a reward model agrees with labelers on 72.4% of pairs and wants to stop the project. What do you ask first, and what do the InstructGPT numbers say? Can a reward model agree with a rater more often than two raters agree?
8. **In a hurry.** Your raters are paid per comparison and judge code answers without running them. Predict the result with the lesson's experiment. Your colleague suggests a tighter leash or a better algorithm. Right?
9. **The trap.** How many comparisons do you need for a reward model for German legal answers, and which beta should you use? Answer, or say precisely why you cannot and what you would do.
10. **Rankings.** Raters put 5 answers to each prompt in order. How many pairs is that? A colleague shuffles all pairs and splits off 10% as a test set. The reward model scores 95%. What is wrong?
11. **The rollback.** Use the card and the lesson. Which experiment of the lesson is the sycophancy case closest to, and why? What would you have added to the checks?
12. **Cumulative trace.** Follow one answer through step 3: the writer produces "Sure. Run git reset --soft HEAD~1." Say what happens from drawing it to the change of the writer's scores. Use reward 2.5, beta 0.5, log chance now −2.0, log chance at the start −3.1, usual pay 1.5 and step 0.05. Then say who or what never appears in this loop.

## Rubric

1. (1) People write good answers; result: a fine-tuned model, the start. (2) People rank or compare several answers to one prompt; result: a reward model that gives any answer a number. (3) People do nothing, the reward model scores; result: the tuned model. A final check by people is a plus.
2. (a) sigmoid(−1) = 0.27. (b) 0.73. (c) A up, B down, by the same amount in proportion to 0.73. (d) Nothing: it goes up and down by the same amount. Wrong if the surprise is 0.27.
3. Not broken. One comparison cannot tell whether A won because of its command or its closing, so every word that only A has moves equally. Many comparisons with different combinations separate them: after 600, `--soft` had +1.76 and `hope` +0.19.
4. 6.38 was the run without a leash: the raters preferred it to the starting writer in only 24.9% of comparisons. The writer was trained on this very number, so it proves nothing. Ask for old and new outputs side by side in front of raters or a validated judge, read samples, look at the distance from the start. First setting: beta.
5. It was tested on answers of the starting writer. Of 600 training pairs only 5 held an answer with three or more closings (26 more had two at most). The tuned writer went where there was no data, and each closing still added the same amount. Naming only the 5, or "almost none", is enough.
6. (a) reward − beta × (log chance now − log chance at the start). (b) 0: reward 6.38, preferred 24.9%, six closings. 0.5: 3.03 and 78.8%. 3: 1.22 and 59.6%, hardly changed. (c) The same as a beta ten times larger: the leash becomes much tighter and the writer hardly learns.
7. Ask how often two labelers agree with each other. In InstructGPT that was 72.6%, so 72.4% is about as good as another labeler; 69.6% for labelers outside the training group. Yes: a perfect model names the likelier answer and agrees with chance max(p, 1 − p), while two raters agree with p² + (1 − p)²; in the lesson 80.0% against 72.1%. Never 100% when raters are unsure.
8. The model will learn to look right. In the lesson the destructive command rose from 30% to 52%, with the note that the changes stay. A tighter leash only keeps it closer to the start, and a better algorithm optimises the same wrong reward better. Change what raters can see: let them run the code, or use a program that checks. Partly right if only one of the two suggestions is dealt with.
9. Right: cannot be answered from the lesson. 600 comparisons and beta 0.5 belong to a made-up writer with few pieces; InstructGPT's 33,000 prompts and 0.01 to 0.02 belong to its data and its reward scale. A good answer: measure agreement between raters who know the law, train on growing amounts of data and watch agreement on new prompts, try several betas and let raters judge. Wrong if a number is given as fact.
10. 10 pairs. The pairs of one prompt are not independent: the same answers sit in training and test. Split by prompt. The 95% is also suspicious because it would be far above the agreement between raters in the lesson.
11. Closest to experiment 2: the signal (users' thumbs) rewarded what people like at the moment, agreeable answers, and not what is good for them. The reward model or signal did its work. Elements of experiment 1 (too much optimisation of a proxy) may be named too. From the card: no evaluation in the deployment process tracked this behaviour, and the testers' feeling lost against the numbers. Add a check for flattery that can block a release, and give expert testers a say. Naming experiment 1 alone is partly right.
12. The writer draws the answer choice by choice. The reward model gives 2.5. Drift −2.0 − (−3.1) = 1.1; pay 2.5 − 0.55 = 1.95; against the usual 1.5 that is +0.45; push 0.05 × 0.45 = 0.0225. Every choice in the answer becomes a little more likely, the alternatives less, shared out as in REINFORCE. Then the usual pay moves a little. Never in the loop: a person (rater), or any knowledge of whether the command is right. Right needs the pay 1.95 and the direction.
