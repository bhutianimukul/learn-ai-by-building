# Exam: Should you fine-tune at all?

Lessons the learner may read: `lessons/5-training/should-you-fine-tune.md`, the catch-up cards `content/catchups/training-vs-inference.md` and `content/catchups/token-pricing.md`, and the card `thumbtack-llm-behind-a-filter` in `content/wild.json`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 1, 4 and 9.

## Questions

1. **Sort them.** Four failed questions were rerun. A: right with the facts. B: wrong with the facts, right with facts and examples. C: wrong both times. D: right with the facts, wrong again when examples were added. Name the repair that gets the credit for each, and say why the order of the reruns matters.
2. **The manual.** A team wants to fine-tune a model on its 300-page manual, "so that it knows it". The manual changes every month. What do you answer? Use the experiment and at least one study from the lesson.
3. **Payback.** Tuning costs $9,000 once. The prompt costs $2,100 a month today, and the tuned model would cost $600 a month to run. (a) What is the payback time? (b) The base model is expected to be replaced in 5 months. What does the checklist say?
4. **Too good.** A colleague shows a payback of 5.3 months for the ticket job. Which question do you ask about the prompt, and what happened in the lesson when it was answered?
5. **Read the job.** 50 tests, 18 failures: facts repaired 4, examples 3, neither 11. 700 good rows, an owner, payback 4 months. What does the checklist answer, at which question, and which part of that answer is a house rule?
6. **Upper limit.** Facts placed by hand repaired 17 of 22 failures. What will a real search achieve if it finds the right rule 9 times in 10? Why is the rerun an upper limit, and what else should you rerun?
7. **Quality pays.** The machine costs $600 a month, the one-off cost is $6,000 over 12 months, and the cached prompt costs $444 a month. A mistake costs $0.30. How many fewer mistakes a month pay for the tuned model? Can the 50-question test show such a change?
8. **More rows?** A score was 80.8% with 400 rows and 83.2% with 1,600, on 500 test tickets. The margin is about 3.3 points. Would you buy more rows of the same kind? What else might you do?
9. **The trap.** Which score would a current large model reach on the shop's ticket job after a fine-tune on 3,000 rows? Give the number, or say exactly why you cannot and what would tell you.
10. **Icelandic.** Give the four scores before retrieval was added in OpenAI's case, say what adding retrieval did, and explain it with the lesson's split between causes. Name one reason to be careful with this case.
11. **A year later.** The base model of your tuned model is retired. What do you need in the repository, and which question of the checklist was about this?
12. **Whole trace.** An assistant writes product descriptions. They are factually right but the tone is different every time. There are 40 good samples, no test set, and 500 texts a month. Walk through the checklist and say what the team does first, second and third, running it again after each step. Would you expect to reach "try a small fine-tune", and could the bill justify it?

## Rubric

1. A: facts. B: examples. C: neither. D: facts, because it was the first repair that worked; the examples came later and broke it. The reruns go from the cheapest repair to the dearest, and the first that works gets the credit. Right needs all four.
2. Do not train for it. Put the right passage in the prompt with search. In the experiment, with one of four rows corrected the model still gave the old 14 days, 73% sure, while the table needed one edit. Ovadia and others: retrieval consistently outperforms fine-tuning on plain text. Or Gekhman and others: new facts are learned slowly and, once learned, raise made-up answers. A good answer proposes the rerun with the right passage as proof.
3. (a) 9,000 ÷ (2,100 − 600) = 6 months. (b) 6 is longer than 5, so: do not tune for the bill. (The lesson's 12 months is replaced by the expected 5.)
4. Is the fixed part of the prompt cached, or: is this the best prompt we could run? With the cache the bill fell from $1,740 to $444, below the $600 machine, so the payback became never.
5. The largest group is neither (11), so it passes the repair question. Then it stops at the rows: collect rows, because 700 is under 1,000. The 1,000 is the house rule, not a law. The payback is not reached.
6. About 15 (17 × 0.9 = 15.3). The rerun assumes perfect search. Also rerun the failures with no change, to see how many flip by luck, and before shipping rerun the whole test set, because a repair can break questions that were right.
7. 600 + 500 − 444 = 656; 656 ÷ 0.30 = 2,187 (2,186.7 rounded up). That is 0.73 in 100 of 300,000 tickets, and 50 questions cannot see it: a much larger test is needed.
8. Not on this evidence: four times the rows added 2.4 points, inside the margin of 3.3, so it may be luck. Better labels or a different model may do more; a paired comparison is a sharper test.
9. It cannot be known from the lesson. No language model was run or tuned, and the job is invented. Only a trial scored on a held-out test set would tell. Any number is wrong.
10. GPT-4 with no examples 62, with 3 examples 70; tuned on 1,000 examples: GPT-3.5 Turbo 78, GPT-4 87. Retrieval lowered 87 to 83. The knowledge was there and the behaviour was unsteady, so extra context was noise: a repair for the wrong cause. Careful: one case, old models, and the guide itself says to compare again with a current model.
11. The rows, the settings, the test set and the scores, to train and test again on a new base. The owner question (and the 12 months in the payback question).
12. First: build a test set, because nothing can show that a change helped. Second: rerun failures; facts are right already, so the likely repair is examples of the house tone in the prompt. Third: only if neither repairs most failures, the rows question: 40 is far too few. With 500 texts a month the bill saves nothing. Do not expect to reach the trial.
