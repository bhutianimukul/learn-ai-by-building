# Exam: When a simple baseline beats a neural network or an LLM

Lessons the learner may read: `lessons/1-neural-networks/baseline-first.md`, and the catch-up cards `content/catchups/python-comprehensions.md` and `content/catchups/expected-value.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 1, 3 and 5.

## Questions

1. **96% right.** A colleague's login checker is right on 96% of logins. In the training data 97% of logins are fine. What do you say, and what do you ask for next?
2. **Where the answer comes from.** Someone computes the floor with the most common label of the *test* set. What is wrong, and when would it matter?
3. **A small lead.** On 90 messages, counting words got 37 and the recorded model 43. 16 messages only counting got right, 22 only the model. What can you conclude? Which examples does the test ignore, and why?
4. **The line that won.** Why did the plain line miss by 2.23 seconds and the line with three columns by 1.00? Why could it hardly get better? What makes the comparison with the network a little unfair, and what did the lesson do about it?
5. **By hand.** Simple: 30% wrong, $0 per call, $100 a month. Heavy: 10% wrong, $0.05 per call, $400 a month. A mistake costs $1. Compute both bills for 1,000 requests, and the volume from which heavy is cheaper. What if a mistake costs $0.10?
6. **The win that vanished.** On digits the network beat the simple approach, 92.2% to 85.2%. What happened in the first experiment, what is the general lesson, and what reason to ship the network was left?
7. **Research.** What did the 2019 study of neural recommendation methods find? Give the numbers.
8. **Day one.** A new product needs messages sorted into six categories. There are no labelled messages. Describe the order of steps over the first months, and use the second experiment to explain it.
9. **Sorting out the variants.** One prompt variant got 51 of 90 on the held-out messages, more than the 43 in the table. Why does the lesson not use 51?
10. **Pixels and tables.** Why does the network have a hard time with the call times but do well against the average picture on digits?
11. **The trap.** How many of the 90 messages would Claude have sorted correctly, according to the lesson?
12. **Cumulative.** Your manager wants to replace the keyword rules that route 40,000 support emails a month with a language model. Write the plan: what you measure, on what, how you keep it fair, how you decide, and what stays in place afterwards.

## Rubric

1. The floor is about 97%: always saying "fine" is better, and finds no fraud. Ask for precision and recall on the fraud class (and a simple baseline).
2. In production tomorrow's labels are unknown: the answer must come from training labels. It matters when the mix differs between the two sets; the floor then looks better than it can be.
3. No evidence of a difference: fair coins split 38 flips at least that unevenly 42% of the time. Not proof that they are equal; 90 messages are too few to see a few points. Ignored: examples both got right or both wrong, since they say nothing about which is better.
4. The line cannot say "unless cached" or "between 14:00 and 18:00"; the columns say it. The planted rule itself misses by 0.99 because of luck. Unfair: the rule was planted, so the knowledge was perfect. The script tried ten network settings and chose on calls kept aside: 1.59, still behind. Without the knowledge the network beats the plain line, 1.78 to 2.23.
5. Simple: 100 + 1,000 × 0.30 = $400. Heavy: 400 + 1,000 × (0.05 + 0.10) = $550. Saved per request 0.20 − 0.05 = 0.15, extra fixed 300: 2,000 requests. At $0.10 a mistake it saves 0.02 and costs 0.05 more per call: never.
6. The nearest single picture got 96.3% on the 600 test pictures (in the cell, which tests the first 200 of them: 184 against 171 of 200). A win over a weak baseline says little: give the baseline effort. Left: the network keeps 1,210 numbers, the nearest picture 38,400, and reads all of them for each answer.
7. 18 methods, 7 reproducible with reasonable effort, 6 of those often outperformed by comparably simple heuristics such as nearest neighbours.
8. Prompt a language model first, because it needs no labelled training set; collect and check labels while it runs; test a small classifier at some hundreds of labels; decide again. Counting got 25 with 1, 2 and 5 labels per category, 30 with 10, 33 with 15, 37 with 30. A labelled test set is needed from the start.
9. It was seen only on the held-out set; on the practice messages the other variant was best. Choosing by the held-out result is choosing on the exam, and the score would then be too good.
10. Calls: columns mean something one by one, sharp borders, only some 50 calls in the slow hours. Digits: one pixel says little, the arrangement counts and nobody can write it as a few columns, so learned features help.
11. It cannot be answered: only a recording of SmolLM2-1.7B was used, and the lesson says that it tells nothing about Claude or GPT. Wrong if a number is given.
12. Right needs: the floor; the present rules, updated or accompanied by a simple classifier with the same data and effort; the model; one held-out set of recent labelled emails that nobody tuned on; a check whether the gap is luck; the bill at 40,000 a month with price per call, upkeep and the cost of a wrong route; the baseline kept as fallback and as a test. Pluses: precision and recall for rare queues, a cascade or two votes, measuring again when things change.
