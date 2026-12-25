# Exam: Just enough statistics for evals

Lessons the learner may read: `lessons/11-evals/just-enough-statistics.md` and the catch-up card `content/catchups/eval-basics.md`. Nothing else. The learner has never studied statistics. A calculator is allowed.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 9.

## Questions

1. **By hand.** Ten grades: seven passes and three failures. Give the mean, the variance and the standard deviation, once by distances and once by the short cut. Say in plain words what the last number means.
2. **The drop.** Last week the bot scored 80% on 100 messages. This week it scored 76% on 100 new messages. Nobody changed anything. A manager asks what broke. Answer with a number and its meaning.
3. **The most likely score.** A colleague says: "If the bot is truly at 80%, a test of 20 will say 80%, or something is wrong with the test." Correct them, with the lesson's count and range.
4. **The price of precision.** A team has 50 examples and a standard error of about 6 points. They want 3 points, and then 1.5. How many examples does each step need? What does the lesson suggest thinking about before the second step?
5. **Free data.** To get a smaller error, someone runs a greedy model (same input, same reply) on 100 messages five times and reports on 500 rows. What will the formula do, what is the truth, and which assumption broke? Give the lesson's own numbers for its similar experiment.
6. **Read the code.** A function computes `math.sqrt(p * (1 - p)) / n`. For p = 0.8 and n = 100, what does it print, what should it print, and how would you find the bug without knowing the formula?
7. **Two words.** A dashboard shows "± 40 points" beside a pass rate of 80% on 1,000 examples, and it does not shrink as examples are added. What did the author compute, what should it be, and what is its value?
8. **A perfect score.** A new version scores 20 of 20 and the report says "100%, standard error 0". What would you write instead, and which count from the lesson supports you?
9. **The trap.** The lesson's prompt B scored 32% and prompt A 24% on the same 100 messages. Using only this lesson, can you say whether B is really better? Say what the lesson does let you state, and where it sends you.
10. **Families.** A reading eval has 500 questions about 25 documents, 20 for each. The plain standard error is 1.8 points. Is that number honest? What is the family here? What does the lesson's repair do, and what did it change for prompt A and prompt B? What real example does the paper give?
11. **An alert.** A service is truly right 80% of the time and scores a fresh random sample of 20 answers every hour. An alert fires at 14 passes or fewer. How often does it fire when nothing is wrong? Give the number, say how the lesson gets it in two different ways, and suggest one change.
12. **Cumulative trace.** Follow one number, "76%, n = 100", from the first message to the report. Say what is random at each point, what each of mean, variance, standard deviation and standard error describes along the way, the final line you would print, and three things this line still cannot tell the reader.

## Rubric

1. Mean 0.7. By distances: seven of 0.3 (squared 0.09) and three of −0.7 (squared 0.49): 0.63 + 1.47 = 2.1, divided by 10 is 0.21. Short cut: 0.7 × 0.3 = 0.21. Standard deviation about 0.46: the typical distance of a single grade from the mean. It is not the error of the score.
2. At 80% and n = 100 the standard error is 4 points, so scores from 72% to 88% are ordinary. 76% is one standard error away. The answer: nothing in this number says anything broke. Good extra: the difference between two separate scores has an even larger error (about 5.7), and today's failures should still be read. Wrong if it claims proof that nothing changed.
3. 80% is the most likely single score, but it comes up only about 1 time in 5 (446 of 2,000 simulated, 0.2182 exactly). Scores in the simulation ran from 10 to 20 of 20. A different score is the usual case.
4. 200 examples for 3 points (four times 50), 800 for 1.5 points (sixteen times). The error shrinks with √n. Before the second step: whether better examples or a better check are the better buy. They must be independent examples.
5. The formula shrinks by √5, about 2.2 times, because it knows only the number of rows. The truth is the error for 100 messages: the copies carry no new information. Broken assumption: independent draws. Lesson: 100 messages copied ten times moved prompt A's error from 4.3 (4.27) to about 1.4 (1.35) points, and counting messages gave 4.27 again.
6. Prints 0.004 (0.4 points). Should print 0.04 (4 points). It divides by n instead of √n. Find it by simulating many evals at that p and n and comparing the counted standard deviation of the scores with the function's answer.
7. The standard deviation of single grades, √(0.8 × 0.2) = 0.4, which does not shrink with n. It should be the standard error: 0.4 ÷ √1000 = about 1.3 points.
8. Something like "20 of 20 passed. 20 examples cannot rule out a system that still fails some messages." Support: a system truly right 95% of the time scores 20 of 20 in about 37% of evals, and one at 90% in about 12%. The formula gives 0 because p × (1 − p) is 0 at 100%. Mentions that the next lesson builds a range that works here.
9. No. The lesson gives each prompt's own rate, error and range (A 24%, 4.3 points, 15% to 33%; B 32%, 4.7 points, 23% to 41%) and tells the reader not to decide from the overlap, because both prompts answered the same messages and a comparison should use that. It sends the reader to "Is B really better than A?". Also acceptable: by template the errors are larger still, 6.1 and 7.7. Wrong if it declares B better, or declares that there is no difference.
10. Not honest: questions about one document tend to succeed or fail together, so there are fewer than 500 independent facts. The family is the document. The repair adds the signed distances from the mean within each family before squaring, so errors that point the same way pile up. A went from 4.3 to 6.1 points and B from 4.7 to 7.7. Paper: DROP, 0.44 plain against 1.34 by passage, about 3 times.
11. About 20% of the time (0.1958), so roughly one hour in five. Two ways: simulate many evals and count those with 14 or fewer, or add the binomial chances for 0 to 14. A change: a larger sample, a lower limit chosen with `chance_of`, or acting only when it repeats.
12. The examples are a random draw from all the messages the bot could get (and, if the model does not always answer the same, the reply is random too). Each graded reply is a 1 or a 0. Mean: 0.76, the pass rate. Variance: 0.76 × 0.24 = 0.18. Standard deviation: about 0.43, the spread of single grades. Standard error: 0.43 ÷ 10 = about 4.3 points, the typical miss of the whole score. Line: "76%, standard error 4.3 points, n = 100, ordinary range 67% to 85%". Three limits, any of: the examples may not look like real traffic, the check may be wrong, examples may come in families, one run does not show the model's own variation, the prompt was tuned on the set, the model may change.

## Changes after a learner run

None yet. No learner has taken this exam.
