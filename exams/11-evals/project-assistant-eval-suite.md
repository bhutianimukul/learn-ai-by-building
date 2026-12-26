# Exam: Project: the assistant gets an eval suite

Lessons the learner may read: `lessons/11-evals/project-assistant-eval-suite.md` and the catch-up card `content/catchups/eval-basics.md`. Nothing else. The learner is a senior software engineer who has never built an eval suite.

Pass mark: 10 of 12 right, and none wrong on questions 1, 5 and 9.

## Questions

1. **The green number.** A change moves an assistant from 60 to 66 of 100. 70 questions have an answer in the documents, and 30 do not. Before: 55 of 70 and 5 of 30. After: 38 of 70 and 28 of 30. (a) What happened? (b) What does the lesson's gate do with it, with `allowed=2`?
2. **Name it.** Give the lesson's name for each: (a) no document has the price, and the reply says "about $100". (b) The right document was found, and the reply says "Not in the documents." (c) The right document was not found, and the reply says "Not in the documents." (d) The right document was found, and the reply says "immediately" where it says "within 5 minutes".
3. **What to fix first.** For `live` the lesson counts 16, 3 and 1. (a) Which names are these? (b) `rule` fixes most of the 16. Why is it still not the repair?
4. **Read the four counts.** On held-out replies a judge has caught 7, missed 3, false alarms 1, cleared 7. (a) Both rates. (b) Why report held-out numbers and not those of the practice half? (c) What would you add when you show the first rate to a manager?
5. **One hundred percent.** A team builds the judge into the product: replies that it fails are not sent. A week later the dashboard says that 100% of the replies pass. (a) Explain it with the lesson's numbers. (b) Name two signals that would still be worth something.
6. **A refusal and the judge.** The judge returns `None` for "Not in the documents." (a) Why? (b) An assistant refuses every question. What does a dashboard show that has only the judge's pass rate, and what must stand beside it?
7. **Exit codes.** Give the gate's answer for each: (a) 3 of 36 grades are missing. (b) One must-pass question fails, and 20 others are won. (c) The known slice lost 2 and won 0, the rest is equal. (d) The set has a new question.
8. **The tidy set.** A pull request changes the prompt and deletes 11 questions. (a) What does the gate say? (b) The author runs both versions on the smaller set. What does it say now, and why is that no proof? (c) Which rule of the repository helps?
9. **The trap.** "How well does a large, current model do as a judge of this assistant, according to this lesson?" Answer.
10. **Correct the rate.** A judge catches 80% and clears 95%. On live traffic it passes 87%. (a) Estimate the true pass rate. (b) In the lesson the corrected number was 37%, the truth 44%, the range 0% to 56%. What does that teach?
11. **Follow one question.** "May I read a pickup code to a customer on the phone?" (a19). Follow it through `live`, `rule` and `check`: the kind of reply, the name of the failure or none, its slice, and what it does to the gate's answer.
12. **Your own suite.** An assistant answers questions about a company's expense rules. Write at most twelve lines: cases and slices, four failure names, must-pass questions, the judge and its test, the gate, what happens on live traffic, who may change the set.

## Rubric

1. (a) It now refuses, or fails, many questions that it could answer (55 to 38), and gains on those without an answer (5 to 28). (b) It stops it, exit code 1: the known slice lost 17 more than it won (at least), over the 2 allowed. Wrong if it is merged because the total rose.
2. (a) makes up an answer. (b) refuses, though it could answer. (c) search missed it. (d) wrong fact. All four, one slip in wording is fine.
3. (a) Makes up an answer 16, wrong fact 3, search missed it 1. (b) It creates 14 refusals of questions that it could answer. Known falls from 16 to 5 of 20.
4. (a) Catch rate 7 of 10 = 70%, clear rate 7 of 8 = 87.5%. (b) The judge's word limit was chosen on the practice half, so its result there may be too good. (c) The range: with 10 failures it is somewhere between 40% and 89%, or that the sample is very small.
5. (a) All failing replies are removed before the judge looks. In the lesson 21 of 21 passed, and 15 were right. (b) Two of: the wanted answers of the set, a different kind of judge, a person who reads a few replies each week, the share of good replies that the filter throws away.
6. (a) A refusal claims nothing, so there is nothing for the documents to support. (b) No failures at all, so it looks perfect or empty. The share of refusals must stand beside it.
7. (a) 2. (b) 1. (c) 0, because 2 are allowed. (d) 2, because the fingerprint of the set differs. All four.
8. (a) 2: different sets. (b) 0. The questions that would object are gone, among them one that must pass. (c) A change of the set is its own pull request with its own reviewer.
9. It does not say. The judge on the page is a word rule. The one recorded model judge is a small model on another assistant (2 of 11 caught, 8 of 8 cleared), and the lesson says that no larger model was recorded as a judge. Wrong if a rate for a large model is given.
10. (a) (0.87 + 0.80 − 1) ÷ (0.80 + 0.95 − 1) = 0.67 ÷ 0.75 = about 89%. (b) The correction can overshoot when the rates come from few labels. Report the range, and label more.
11. `live`: "No, never read a pickup code out loud over the phone." Right, no failure, known slice. `rule`: "Not in the documents.", so "refuses, though it could answer". It is one of the 11 lost known questions, and it is on the must-pass list, so it alone gives exit code 1. `check`: the reply of `live` is kept, because the documents support it. It passes, and does not stop the gate.
12. Open. A good answer has: two slices that want opposite things (rules cover it, rules do not), failure names that come from reading, must-pass questions with real damage (such as paying a private expense), code checks for amounts, a judge tested on labelled held-out replies with both rates, a gate with a limit for each slice and "cannot tell", a live sample with the refusal share and a person who also reads passed replies, and a separate review for changes of the set.
