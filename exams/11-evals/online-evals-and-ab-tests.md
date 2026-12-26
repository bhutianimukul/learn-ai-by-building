# Exam: Online checks and A/B tests

Lessons the learner may read: `lessons/11-evals/online-evals-and-ab-tests.md` and the catch-up card `content/catchups/eval-basics.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 5.

## Questions

1. **The sad dashboard.** A team judges only conversations with a thumbs down. The dashboard says "quality 27%". (a) What is wrong with the number? (b) Would a perfect judge repair it? (c) What should they judge for the dashboard, and what is their pile good for?
2. **Green or stop?** For each split, planned as half and half, compute the gap in standard errors and decide with the lesson's limit: (a) 5,050 against 4,950. (b) 50,500 against 49,500. (c) 400 against 350.
3. **The hash.** A service picks the version with `bucket(user) < 50`, for every test. (a) What works? (b) What goes wrong in the second test? (c) Give the fix. (d) What would go wrong with `random() < 0.5` on every request?
4. **The disappearing users.** B has a pass rate 3 points higher, and 7% fewer users than A among 40,000. B's code times out on very long questions, and timed-out requests are not logged. (a) Explain how B can win without being better. (b) Why can more users not repair it? (c) What do you change in the logging, and how does a timed-out user count?
5. **Two analysts.** From the same data, one reports "B is better, +0.4 to +2.8 points" (n = 31,000 conversations), the other "no clear difference, −0.9 to +3.7 points" (n = 5,800 users). Users were assigned. Whom do you believe, and why is the other range narrower?
6. **The A/A test.** You run 100 tests of a version against itself on old logs. 21 find a difference. (a) How many do you expect with a 95% range? (b) What is the most likely mistake? (c) Why was it useful to run these tests before the first real one?
7. **No clear difference.** After a test with 600 users per version the range is −4 to +5 points. The manager says: "Good, so the cheaper model is just as good." Answer.
8. **How long?** One user's number has a standard deviation of 0.4. You want to see 2 points. (a) How many users per version with a perfect judge? (b) And with a judge with catch 0.70 and clear 0.80? (c) With 1,000 new users a day in total, how many days is (b)? (d) Why "new" users?
9. **The judge likes B.** The judge says A 75%, B 80%. On A it catches 80% of wrong answers and passes 95% of right ones. On B it catches 60% and passes 95%. (a) Compute the true rate of each. (b) What do you conclude about the judge's 5-point win? (c) How would you obtain the four rates in practice?
10. **Canary or A/B test?** Choose and give one reason: (a) a new version may crash on images. (b) You want to know if a longer answer style makes people come back. (c) Someone wants to add the canary's three days to the A/B test's data.
11. **The trap.** "What gap in standard errors does Microsoft use as its limit for a sample ratio mismatch, and how many of the tests in our industry have one?" Answer from the lesson.
12. **Cumulative.** Your support assistant gets 3,000 conversations a day from 900 users, 250 of them new. A new prompt passed the eval in CI. Plan the next six weeks: what you check in the first days, what you sample and judge, how you assign, what you write down before the start, the order of the analysis, and what would make you stop or throw away the result.

## Rubric

1. (a) The pile was selected for being bad, so it says nothing about all answers. (b) No, the choice of the pile is the problem, not the judge. (c) A random sample, for example by a hash of the conversation id. Their pile is for reading: it shows kinds of failure quickly.
2. (a) 100 / √10,000 = 1.0, fine. (b) 1,000 / √100,000 = 3.2, fine by the limit of 3.5, though close. (c) 50 / √750 = 1.8, fine. Right needs all three numbers (to 0.1) and all three decisions. "The same percentage gives the same answer" is wrong.
3. (a) A user always keeps the version, with no table. (b) The same people get B again, so effects of the first test are mixed into the second. (c) Hash the name of the test together with the user. (d) A user gets both versions, even within one conversation, and the groups no longer contain different people.
4. (a) The users with long, difficult questions are missing from B; those left have easier questions. (b) They would be missing too; the result only becomes more certain and stays wrong. (c) Log the assignment before the model is called, compare everybody assigned, and count a timed-out user as failed. Right needs a and c. Bonus: about 20,700 against 19,300 is about 7 standard errors.
5. The second. Users were assigned, and conversations of one person are alike, so they are not independent. The formula believes that each is fresh news, which makes the range too narrow. Right needs the independence reason. "The first has more data" is wrong.
6. (a) About 5. (b) Counting conversations or messages instead of users. (c) The truth is known (no difference), so it tests the analysis itself.
7. Wrong conclusion. The range includes a loss of 4 points as well as a gain of 5. The test could not tell. To find out, more users are needed, sized for the smallest difference that matters.
8. (a) 16 × 0.16 / 0.0004 = 6,400. (b) The factor is 0.70 + 0.80 − 1 = 0.5, so 1 point is seen: 25,600. (c) 51,200 / 1,000 = 52 days (51.2). (d) A returning user is already counted; another visit adds no person.
9. (a) A: (0.75 − 0.20) / 0.75 = 73.3%. B: (0.80 − 0.40) / 0.55 = 72.7%. (b) No sign that B is better; the 5 points come from the judge. (c) People label about 50 to 100 answers from each version, without seeing the version, and the judge is compared with them for each version.
10. (a) Canary: find harm on a small share, quickly. (b) A/B test: a question of better and how much, over planned time. (c) No: other days, other shares, and it was watched with the option to stop.
11. The lesson does not say which limit Microsoft uses: 3.5 is the lesson's own choice, about 1 in 2,000. It quotes about 6% for experiments at Microsoft, reported in 2019, and nothing for an industry. A single number for either question given as the answer is wrong.
12. Right includes most of: a canary first, its data kept apart; a random sample for the judge, chosen by hash, with the rate corrected, and thumbs down for reading; assignment by a hash of test name and user, logged before the model call; one deciding number, the number of users and the last day written down first, with a few numbers that may only stop; size from 16σ²/δ² with the judge's factor, noticing that 250 new users a day give about 10,500 in six weeks plus at most the present users once; analysis in the order split, per user, range; the judge's rates for each version. Stop for harm. Throw away or repair on a bad split. No stopping at the first good day.
