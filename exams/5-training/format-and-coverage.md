# Exam: Dataset engineering 3: format and check coverage

Lessons the learner may read: `lessons/5-training/format-and-coverage.md` and the catch-up cards `content/catchups/training-vs-inference.md` and `content/catchups/python-comprehensions.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 3, 5 and 7.

## Questions

1. **The file.** What is JSONL? Name four of the things the lesson's checker looks for in a line. Why is `{"prompt": "How old?", "completion": "16 or older."}` a problem although nothing in it is wrong?
2. **The zero.** A colleague counts cells with a plain counter over the rows and reports "no empty cells". What went wrong, and what is the repair?
3. **The invisible gap.** Topics were named by reading the training rows, and every cell of the table is filled. Users still get bad answers about one subject. Explain how that can be, and what should have been done.
4. **All or good.** How many rows does Loopwheel have about the price, and how many are good? Why does the lesson count only good rows?
5. **How many to write?** 200 real questions were collected, 30 of them about invoices. The file should have 600 rows, and each topic at least 20. There are 55 good rows about invoices. How many must be written? And for a topic with 4 questions and 12 good rows?
6. **Which holes matter?** The lesson's table has 12 empty cells. How many of them matter, and why not all? How many of the 50 questions fall into them?
7. **Six rows.** What did six more rows about the price do to the score, and what did six rows about lost things do? What did three rows about lost things do? What do you conclude about "the cell has 3 rows, so it is covered"?
8. **The curve.** For one topic the score on held-back questions is 40% with 50 rows, 61% with 100, 62% with 200 and 62% with 400. What do you decide? What did the lesson's curve look like at six rows?
9. **Short and friendly.** After fine-tuning, a model never writes more than a few sentences, also when users need steps. Name two causes from the lesson, and how you would check each. Which published result supports the first?
10. **Refusals.** A team adds many examples of polite refusing. What can happen in use, and what is the lesson's advice?
11. **Trace.** You get 63 clean rows and nothing else. Go from there to a file that is ready for training, step by step. Say what you compute, what you compare it with, and what you test afterwards.
12. **The trap.** How many rows per topic did OpenAI use to train GPT-6 on customer support? Answer, or say precisely why you cannot and what the lesson has instead on how many rows are enough.

## Rubric

1. A text file with one complete JSON object on each line. Four of: valid JSON, has messages, known roles, no empty text, the reply (assistant) last. The row is in another common shape; mixed shapes in one file are the problem, the trainer reads one.
2. A counter holds only cells it has seen. Begin with 0 for every pair of topic and length.
3. A topic no row is about is not on the list, so there is no line and no zero. Take the topics from what users ask (traffic), keep and read "other". Also accept in addition: faulty rows, too few rows, a missing dimension. The first point is needed.
4. 15 and 9. A cell of faulty rows teaches the mistake, which is worse than an empty one.
5. 30/200 × 600 = 90, minus 55 = 35. Second: 4/200 × 600 = 12, but at least 20, so 20 − 12 = 8.
6. 7. The other five are not asked for in week 1. 18 of 50.
7. Price: 29 of 50, unchanged (one more on price, one less on ride). Lost: 33, with 4 of 7. Three rows: 0 of 7, total 29. A number in a cell is not coverage; test on held-back questions of that cell. Good answers add that the sample is small.
8. Stop writing rows here, the curve is flat from about 100. Money and time go to another cell. The lesson's curve was still rising: 0 up to three rows, then 0.47, 2.33, 4.
9. The rows are short (or a filter removed long ones); the trainer's limit cuts long rows. Check: lengths of replies in the file before and after each filter, and the number of rows cut at the limit. LongWriter: at most 500, 1,000 and 2,000 words in the rows gave about 600, 900 and 1,800.
10. Too many refusals in use, because the mix is learned (OpenAI's example: 60% in the data, 5% wanted). Add for each refusal a similar question that should be answered; count reactions as a dimension.
11. Order: one shape and checker; topics from real questions; table with zeros; demand by topic and length; gaps; list with share and floor; write rows, which go through reading, checking and removing copies; count rows cut by the limit; hold back questions for each gap and score by cell, perhaps a learning curve. The comparison with real questions and the score by cell are needed.
12. The lesson does not say, and nothing in it allows a conclusion. It has published facts about others: LIMA's 1,000 rows with draws by group, LongWriter's 6,000 long rows. Presenting one as OpenAI's is wrong.
