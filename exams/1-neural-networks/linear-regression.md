# Exam: Classical ML 1, linear regression

Lessons the learner may read: `lessons/1-neural-networks/linear-regression.md` and the catch-up cards `content/catchups/weights.md` and `content/catchups/dot-product.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 4, 6 and 9.

## Questions

1. **By hand.** A queue held 10, 14 and 24 jobs at hours 0, 1 and 2. Find the best line with the lesson's formula. Then give the three misses and a test that your line is right.
2. **Two readings.** A colleague computes the growth of a disk from the first and the last reading only. Give the lesson's numbers for that rule and for the best line on the same disk, and say why they differ.
3. **Read the weights.** A fit gives 0.5 s fixed, 0.1 s per 1,000 tokens read, 1.5 s per 100 tokens written. (a) How long does a call take that reads 20,000 tokens and writes 300? (b) What is the constant 1 in every row for?
4. **The calm window.** An alert fits a line through the last 24 hours and says 52 hours left. The disk is full 6 hours later. Was the fit wrong? What does the lesson's experiment show, and what do you change? What does the change cost?
5. **Which road?** Choose the formula or gradient descent, with a reason: (a) 2 million rows, 30 columns, squared error; (b) 100,000 columns; (c) a network with bends between its layers.
6. **Fifteen seconds per hundred tokens.** A new version of a latency model has the weight 15.8 for tokens written and −3.6 for characters written. Guesses for normal calls are as good as before. (a) What happened? (b) What did tokens weigh before, and where did that go? (c) Name the danger, with the lesson's example. (d) Give two cures.
7. **The penalty.** What does ridge regression add, where does it go in the equations, and which weight is left out? What did penalties of 0, 1 and 1,000 do to the loss on new calls?
8. **R² of −0.09.** What does a negative R² on kept-aside data mean? And why can a model with a typical miss of 0.3 s have an R² near zero on another data set?
9. **The trap.** The page prints the Prometheus expression `predict_linear(free_bytes[4h], 6 * 3600) < 0`. How often did this alert fire falsely in the authors' tests?
10. **Too far.** Gradient descent on the calls needs a rate of 0.005. At 0.01 the weights explode. Which column is to blame, what is the cure, and what must you then do when you serve the model? Does the formula need the cure?
11. **Curves.** A teammate says that linear regression can only draw straight lines. Correct the teammate, and explain how a power law becomes a line.
12. **Cumulative.** You get a log of 10,000 model calls with tokens read, tokens written, characters written and seconds. Describe, step by step, how you build, check and ship a model of the time per call with this lesson, and three things that can make it fail later.

## Rubric

1. Averages: hour 1, 16 jobs. Distances −1, 0, 1 and −6, −2, 8. Products 6, 0, 8: together 14. Spread 2. Slope 7, start 16 − 7 = 9. Guesses 9, 16, 23; misses (guess minus truth) −1, 2, −1. They add up to 0, which they must on the best line with an intercept. Signs may be reversed throughout.
2. Two readings: 11 GB in 4 hours, 2.75 GB an hour, full in 13.8 hours. The best line: 3 GB an hour, 12.7 hours (12.67). The first reading lies 1 GB above the line, and the two-reading rule believes it completely, while the line lets all five vote.
3. (a) 0.5 + 20 × 0.1 + 3 × 1.5 = 7.0 s. (b) It carries the intercept, so that the fixed part is a weight like the others.
4. The fit was the best line for its window, and the window held two stories: 20 calm hours at 0.5 GB and 4 hours at 6 GB. One line gives their average, about 0.97 GB an hour. The 12-hour window said 22.2, the 4-hour window 6.0. Change: a short window, next to the long one or joined with "already fairly full", chosen by replaying past incidents. Cost: a short window reacts to noise, such as a nightly backup. Wrong if the answer says that the maths was wrong or that more data in the window would help.
5. (a) Formula (or a library's least squares): few columns, nothing to tune, and many rows are no problem. (b) Gradient descent: the table of all pairs has 10 billion cells, 80 GB. (c) Gradient descent: with a bend, "slope = 0" has no such solution.
6. (a) Characters written was added, a column that says the same as tokens (collinear). Only the joint effect is fixed by the data, and the noise decides the split. (b) About 1.5; 15.83 − 4 × 3.58 = 1.51. (c) When one of the two breaks, the weights no longer cancel: characters sent as 0 turned about 7 s into 65 s (53 s with the other half's weights). (d) Drop one of the columns, or add a penalty (ridge). Right needs a, c with the idea of a broken counter, and one cure.
7. The squared weights times a penalty are added to what is kept low; the penalty is added to the diagonal of the table; the intercept is left out. Loss on new calls: 0.134, 0.102, 1.868. Too large a penalty flattens useful weights.
8. Worse than always answering the average of the training data, on that data. R² compares with the spread of the data: if all calls take about the same time, the lazy model is already good, so the same miss earns little. Report the typical miss in units too.
9. It cannot be answered. The page says that the expression was not run, and gives no false alarm rate. A good answer adds how to find out: replay past data with several windows. Wrong if a number is given.
10. The column with the largest numbers, thousands of tokens read. Standardise: subtract the average and divide by the typical distance from it. Compute both on the training rows, store them with the weights and apply the same ones when serving. The formula does not need it (a penalty does).
11. Linear means linear in the weights. A column may be `x²` or `log(x)`, so the fit can be a curve, but you must think of the column. For `y = a · xᵇ`, take logs of both sides: `log y = log a + b · log x`, a line with slope `b`.
12. A good answer: keep some calls aside; rows with a constant 1, tokens read and tokens written; leave out characters, since they repeat tokens (or use a penalty); fit by formula or library; check that the misses add up to about 0 and plot them; measure the typical miss and R² on the kept-aside calls against the average; read the weights as fixed time and time per token; ship the weights with column order and units, clip impossible outputs, flag inputs outside the seen range. Failures: extrapolation or a change in the service, a broken or reordered column, load that makes waiting time not a line, a refit on a bad hour. Right needs kept-aside data, the twin column and two failures.
