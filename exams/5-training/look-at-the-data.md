# Exam: Dataset engineering 1: look at the data by hand

Lessons the learner may read: `lessons/5-training/look-at-the-data.md` and the catch-up cards `content/catchups/training-vs-inference.md` and `content/catchups/python-comprehensions.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 3 and 6.

## Questions

1. **The green light.** A colleague says: "Training ran without errors and the loss went down, so the rows must be fine." What does the training code check about a reply, and what does it not check?
2. **Ten minutes.** Someone read the first 20 rows of a file and reports that it is clean. What did the lesson's experiment show, with its numbers? What should they do instead in the same ten minutes?
3. **Only 5%.** 5 of 100 rows hold an old price. 9 rows name the price. What share of its chance does the counting model give to the old price, and why is it not 5%? What does the lesson claim about a large model here?
4. **Two rows.** One row asks about opening hours and answers about baskets. The next asks about baskets and answers about opening hours. What do you suspect, and what do you do about the two rows and the rest of the file?
5. **The pile.** Each of ten rows is polite and correct, and all ten start with the same two words. Is there a fault? How do you find it if you read rows one at a time?
6. **The rule.** `looks_cut` flags replies without an end mark. Give its caught, missed and false alarms on the 100 rows. Which change makes it usable, and which faulty row can it never find?
7. **Clean of personal data?** You read 100 random rows from a file of a million and saw no personal data. (a) If 1% of the rows hold some, how likely was that? (b) What may you say about the share? (c) How many rows would you need to read to see at least one with 95% certainty, if 1% are bad? (d) What else do you do, and what if that finds some?
8. **Two averages.** You drew 5 rows from each of four sources. The sources have 30, 40, 20 and 10 rows, and the bad shares in your sample are 20%, 40%, 40% and 60%. Estimate the share of bad rows in the whole file. What would the plain average say? Which question does your estimate answer, and what is a sample with equal parts good for?
9. **It did it.** A row's reply is "I have ended the ride and taken the hour off your bill." It was true when a colleague wrote it. Why does the lesson call this kind the most serious fault in the file, and what decides what to do with such rows?
10. **Other lesson, same habit.** What is the difference between this work and reading a model's outputs in an error analysis? Name two.
11. **Trace.** You receive 20,000 old support chats and forum posts for fine-tuning. Describe your first day in order, up to the page you send. Say what is on that page.
12. **The trap.** By how many points did Loopwheel's fine-tuned model improve after the 37 rows were removed? Answer, or say precisely why you cannot and what the lesson has instead.

## Rubric

1. The loss measures how surprised the model is by the reply, which is taken as right. No part checks truth, whether it answers the question, or whether it is complete.
2. The first 20 had 0 faulty rows, the whole file 37 of 100: the edited saved replies came first. Draw a few rows at random from every source, with a fixed seed. Bonus: random samples of 20 ranged from 10% to 75%.
3. 5 of 9, 56%. Only the 9 rows that speak about the price vote on it. For a large model the lesson claims no percentage, only that the reply is its target too.
4. The export joined questions and replies at the wrong place. Repair the export and run it again, and look for more. Do not patch two rows.
5. Yes, a fault of the pile: a model would learn to always begin that way. Found by counting openings per source (10 of 10).
6. 5 caught, 1 missed, 8 false alarms, all from the forum. Limit it to the chats: 5 caught and no false alarm. It never finds "go to: 1.", which ends in a full stop.
7. (a) 0.99 to the power of 100, about 37%. (b) Probably below 3%, not "none". (c) 299. (d) Search the whole file with rules, tell the person responsible if something is found. All of a, b and d are needed.
8. 30 × 0.2 + 40 × 0.4 + 20 × 0.4 + 10 × 0.6 = 6 + 16 + 8 + 6 = 36, so 36%. Plain: 40%. The weighted one estimates the file. Equal parts are good for finding faults in every source.
9. The model learns to say that something was done while nothing was done. If the system has tools, the row should show the request and its result first; if not, the reply must not promise.
10. Outputs are symptoms, rows are targets or causes. There you fix a prompt or system, here rows, so each tag must lead to something that works for all rows. Other sensible differences from the text count.
11. Ask who may read them; sources; shape per source; draw from each source with a seed; read about 100 with the facts beside; tag; count by source; decide per tag; test rules against tags. The page: what was read, the table, three rows per tag with ids, one decision with an owner per tag, what was not checked.
12. Nobody trained such a model: the company and rows are made up and no language model was trained. What exists is a counting model that moved from 56% old price to always 20 after the 5 old-price rows were dropped. Any number of points is wrong.
