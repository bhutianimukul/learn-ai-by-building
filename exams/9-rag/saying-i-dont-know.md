# Exam: Saying "I don't know"

Lessons the learner may read: `lessons/9-rag/saying-i-dont-know.md` and the catch-up cards `content/catchups/system-prompt.md` and `content/catchups/expected-value.md`. Nothing else. The learner has built a RAG pipeline that answers everything.

Pass mark: 10 of 12 right, and none wrong on questions 1, 4 and 9.

## Questions

1. **Name them.** Give the lesson's outcome for each. (a) The answer was in the prompt, the reply is "Not in the documents". (b) Nothing in the prompt answers, the reply gives a price. (c) The handbook has the answer, the search missed that document, the reply is "Not in the documents". (d) The answer was in the prompt, the reply gives another number.
2. **Half a test.** A team adds "say so if you don't know" and tests it on 50 questions that have no answer: 45 are refused. They ship. (a) What did they not measure? (b) What did the lesson find on the 18 practice questions?
3. **Highest score, no answer.** "What is the emergency number that is printed on each locker?" has the highest score of all. (a) Why? (b) Why is no threshold the repair? (c) The model, asked without the rule, answered "112", and the score passed the threshold of 3.53. Which later gate stopped that answer, and by which rule?
4. **By hand.** Five questions with (score, answer in the prompt?, is the model's reply right?): A (6, yes, right), B (5, no, wrong), C (4, yes, right), D (3, no, wrong), E (2, no, wrong). Refuse below t. A wrong refusal costs 1. (a) Give the four counts for t = 4. (b) What does t = 4 cost at a price of 1, and at a price of 3? (c) And t = 6, at the same two prices? (d) Going by cost alone, what do you choose at each price?
5. **The price.** (a) What happened in the lesson when a wrong answer became 3 times as bad as a wrong refusal? (b) Why did the arithmetic do this? (c) What should you improve instead of the threshold?
6. **Small talk.** Users of the new chat window write long messages, and wrong answers go up, although nothing else changed. (a) Explain it. (b) Which repair does the lesson build, and what does it repair? (c) What does it not repair?
7. **3.53.** (a) How was it chosen? (b) Why was the result on the practice half flattering? (c) What did the range from 3.31 to 3.53 show? (d) What would you do before you use such a number in a real product?
8. **Which gate where?** Give one advantage and one weakness of each of the three gates.
9. **The trap.** Your company replaces the small model by a current large one and keeps the rule in the prompt. How many of the 36 questions will be refused wrongly? Give the number, or explain precisely why you cannot and what the lesson's sources lead you to expect.
10. **Accuracy on answered questions: 97%.** A vendor shows this number. (a) What do you ask for? (b) How can anyone reach 100%? (c) What happened in the lesson's table between the thresholds 3.53 and 4?
11. **Tuesday.** The share of refusals jumps from 12% to 70% in an hour. (a) Name two likely causes. (b) What should have happened instead if the search was down? (c) What should a good refusal show the user?
12. **Cumulative trace.** Trace "How much does the BT-7704 battery cost?" through the system with a threshold of 3.53 and the check of the answer: search, score 3.19, gate 1, model, gate 3, outcome. Facts for the trace: the best document, `battery-swap`, names the part and says when to replace it, but gives no price, and no other document in the prompt does. Without the rule, the model replies "The cost of the BT-7704 battery is around $100." Then the same with the threshold at 0. Then say what the outcome would be with a threshold of 3 and no check.

## Rubric

1. (a) Refused wrongly. (b) Answered wrong. (c) Refused rightly, because the answer was not in the prompt; the search failed. (d) Answered wrong. All four needed.
2. (a) How many questions with an answer are now refused. (b) The rule cut right answers from 8 to 3 and refused 7 questions wrongly, while wrong answers fell from 10 to 3.
3. (a) It repeats the document's own words. (b) The score says that the words fit, not that the fact is there; a threshold above it would refuse everything. (c) The check of the answer: 112 is a number that the documents lack.
4. (a) Answered right 2 (A, C), answered wrong 1 (B), refused rightly 2 (D, E), refused wrongly 0. (b) 1 and 3. (c) t = 6: A answered right, B, D, E refused rightly, C refused wrongly: 1 and 1. (d) At price 1 they are equal; at price 3 choose 6.
5. (a) The threshold went to 5.49, and only 3 of 18 questions were answered; 7 good ones were refused. (b) Some questions without an answer score higher than most with one, so stopping them stops the good ones. (c) The signal, for example with a check of the answer.
6. (a) BM25 adds points for every matching word, so longer messages score higher and pass the fixed threshold. (b) The relative score: divide by the sum of the idf weights of the question's words; it repairs the effect of length. (c) It does not tell near misses from questions with an answer.
7. (a) As the cheapest among the scores that occur in the practice half, at equal prices. (b) It was picked because it was best there. (c) All of these thresholds gave equal practice counts, but between 4 and 2 wrong answers on the held-out half. (d) Label hundreds of questions, give intervals, confirm on held-out ones, and choose again after changes.
8. Threshold: cheap, saves the model call, sees only the question and the words, not a missing fact. Rule: the model has read the documents; it refuses many good questions, and is the model's own choice. Check: catches inventions whatever the score; needs the full reply, so no streaming, and lets wrong combinations pass.
9. It cannot be answered: no larger model was tested on these questions. The sufficient-context paper leads you to expect fewer wrong refusals and more wrong answers where the context is not enough. Run the 36 questions and count. Any stated number is wrong.
10. (a) Coverage: the share of questions that got an answer, and the wrong refusals. (b) By answering only a few sure ones. (c) Coverage fell from 9 to 5 and risk rose from 3 of 9 to 2 of 5.
11. (a) Two of: an index that was not loaded, a search outage, a new prompt, a new kind of question, or changed documents that moved the scores. (b) An error path, not "Not in the documents". (c) What was searched, the nearest documents as links, a next step.
12. Best document battery-swap, 3.19 below 3.53: refused in code, the model is not called, refused rightly. With 0: the model replies "around $100", the check finds 100 in no document, refused rightly. With 3 and no check: 3.19 passes, answered wrong.
