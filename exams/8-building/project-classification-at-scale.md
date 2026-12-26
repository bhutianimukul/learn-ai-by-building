# Exam: Project: classification at scale

Lessons the learner may read: `lessons/8-building/project-classification-at-scale.md`, the catch-up cards `content/catchups/eval-basics.md`, `content/catchups/softmax.md` and `content/catchups/numpy-matmul.md`, and the case-study card `thumbtack-embeddings-beat-prompting` in `content/wild.json`. Nothing else. The learner can program and has never built a classifier.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 9.

## Questions

1. **The key.** "Where is my bike?", "  WHERE IS  MY BIKE?" and "Where is my bike" (no question mark) arrive. How many requests does `sort_night` send, and why? Then name everything the lesson wants in the key besides the text.
2. **Two numbers.** A table has, for true safety: 12 called safety, 8 called repair. For true repair: 30 called safety, 170 called repair. No other categories. Compute recall and precision for safety, and say in one sentence each what they mean for the people who work on the safety queue.
3. **A green night.** A colleague improves the prompt and sorts yesterday's messages again. The job sends 0 requests and every label is the same as before. What is wrong, and what is the repair?
4. **The report.** A vendor shows "precision 90% for fraud" on a test set with half fraud. Your traffic has 1 fraud case in 1,000. What can you say about the precision you will see, which of their numbers carries over, and what do you compute?
5. **The full column.** A sorter answers `safety` to 85 of the 90 practice messages, 15 of which are about safety. (a) What can you say about its recall for safety? (b) Why is "17 of 90 right" a worse description than the table? (c) What did the lesson do about it, what did it need, and what did it not need?
6. **One message by hand.** Usual scores: billing 16, repair 13, safety 18. A message scores billing 15, repair 15, safety 18.5. Which category wins before the shift and after it? Show the subtraction.
7. **Where the averages come from.** You compute the usual scores from last week's real traffic, in which 60% of the messages are about delivery. What goes wrong with delivery, and which two repairs does the lesson give?
8. **The training step.** In `train`, what is `P - Y` for a message whose right category got a share of 0.2? What happens to the weights of the words in that message for that category, and what would happen if the minus sign of the step were missing?
9. **The trap.** How many of the 90 held-out messages would Claude Haiku 5.5 sort correctly with the guide prompt, and would the shift help it? Give the numbers, or explain precisely why you cannot and how you would find out.
10. **Ten in one request.** What did packing ten messages into one request save, what did it change in the answers, and what must you do before you use it?
11. **Two winners.** The guide with the shift won on DEV by 8 and lost on HELD by 8. A manager says: "Switch to the winner on HELD." Answer, with the reason, and say which of the two you would use for a safety queue.
12. **Cumulative trace.** Follow the night job from 10,000 messages to a decision about the safety queue. Say how many requests go out and why more than there are different texts, what a failed result does, what is known and not known about the quality of the 10,000 labels, how the table for 10,000 messages is made from 90, what it says about the safety queue for the shifted guide, and what you would do next.

## Rubric

1. Two. The first two have the same plain text; the third lacks the question mark, and the key changes only capitals and spaces. Also in the key: the version of the prompt, the model and the list of categories, everything that can change the answer.
2. Recall 12/20 = 60%: 8 of 20 real cases never reach the queue. Precision 12/42 = about 29%: most of what the people open is not about safety. Both numbers and the right meaning are needed.
3. The cache key has no prompt version, so every text has an old answer. The new prompt never ran. Put the version (and the model) into the key.
4. Precision will be far lower, because the false alarms now come from 999 other cases for each fraud case. Recall carries over (as far as the test cases are like yours), and so does the share of non-fraud that is flagged. Compute the expected table with your own traffic. Wrong if 90% is said to hold.
5. (a) Close to 100%: 15 of 15 in the lesson. From these figures alone, at least 10 of 15. (b) The total does not show that nearly all mistakes are in one column, which is a fault with a pattern that can be repaired. (c) It subtracted from each category's score its average over the 90 practice messages and took the highest. It needed the raw scores of the categories. It needed no labels and no new requests.
6. Before: safety (18.5). After: billing −1, repair +2, safety +0.5, so repair.
7. The average for delivery contains many real delivery messages, so it is too high and delivery wins too rarely (rare categories win too often). Take the averages over a sample with equal parts per category, or use an input without content.
8. 0.2 − 1 = −0.8. The step goes against the gradient, so the weights of those words for the right category go up. Without the minus they would go down, and the classifier would learn the opposite.
9. Gives no number. Only one small model (SmolLM2, 1.7B) was recorded, and the lesson says its numbers say nothing about a larger model. The shift also needs raw scores, which not every API returns. To find out: run the same labelled messages through the model and read the confusion matrix, on enough messages. Wrong if any figure is stated as fact.
10. About 83% fewer input tokens (411 against 2,381 per ten). 71 of 90 labels changed, 22 right against 17, and billing took over much of the place of safety. So it is another prompt: test it on its own. It also mixes messages from strangers.
11. No. 17 were right only with one and 25 only with the other, which chance can do, so 90 messages cannot separate them. Choosing by HELD makes HELD a practice set. Take more messages. For safety: the shifted guide, which found 13 of 15 against 5.
12. 5,047 different texts, 5,100 requests, because about 1 in 100 failed and was sent again. A failed result is not stored, so the text is still missing in the next round. The labels of the 10,000 come from keyword rules of a stand-in, so they say nothing about quality. Each true category's row of shares from the 90 held-out messages is multiplied by how many messages of it the traffic has. Shifted guide, 1% safety: 2,887 in the queue, 87 real, 13 missed, about 3% precision, resting on 15 messages per row. Next: any of more labelled messages, a better model through the same test, or a person for the unsure ones. It must not be trusted to sort alone.
