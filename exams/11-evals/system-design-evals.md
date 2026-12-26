# Exam: System design: an eval pipeline

Lessons the learner may read: `lessons/11-evals/system-design-evals.md`, the catch-up cards `content/catchups/eval-basics.md` and `content/catchups/token-pricing.md`, and the case-study card `dropbox-dash-eval-gates` in `content/wild.json`. Nothing else. The learner is a senior software engineer who has never designed an eval pipeline.

Pass mark: 10 of 12 right, and none wrong on questions 4, 6 and 9.

## Questions

1. **Sort the checks.** A bank's assistant should get: "the reply has no account number of somebody else" (code), "gives the right opening hours of the main branch" (code, compares with a written answer), "is polite to an angry customer" (a judge), "the judge agrees with our staff" (a person). Give the lesson's place for each, with the reason.
2. **More traffic.** Quillmere grows from 20,000 to 200,000 answers a day. Nothing else changes. How many answers must the large judge read to notice a fall of 5 points in three days? Explain to a manager who expects ten times as many.
3. **Do the sums.** 60 merges a month, 300 examples, the large judge ($0.0075 for an answer and the same for a verdict), 180 pushes with 50 code checks, 200 live answers a day. (a) The bill for a month. (b) Which two of the seven limits does this break, with 80 labels a week?
4. **The good week.** The live score went from 87.4% to 91.6% overnight. No release. Complaints are as usual. (a) What is the most likely cause? (b) How can both of the judge's rates cause it? (c) Which part of a pipeline shows it, and how?
5. **A cheap judge.** A judge catches 60 and clears 90 of 100. (a) What does a fall from 90 to 85 look like through its eyes? (b) For which job can it still be the better buy, and for which not?
6. **One pile.** A team labels only what the judge failed, 150 answers, 60 of them really wrong, and reports a catch rate of 100%. (a) Why is that number empty? (b) What must they read as well? (c) The judge passed 850 answers. They read 85 of these and find 4 wrong ones. Estimate the real catch rate.
7. **Two scores.** Run A: app p41, cases 7c98, judge large-1, rubric r3, 87. Run B: app p44, cases 7c98, judge large-2, rubric r3, 91. (a) May they be compared? (b) What is the cheapest way to make the comparison possible? (c) Which of the four parts may always differ?
8. **What runs again?** The full set has 400 cases. (a) The rubric gets a new sentence. Which stages run, and what do they cost? (b) The app changes. (c) The limit for "allowed to fall" changes.
9. **The trap.** "What catch rate did Quillmere measure for Claude Sonnet 5.6 as a judge, and on how many labels?" Answer.
10. **Tighter limits.** The product owner wants falls of 4 points seen, in 10 minutes, for $600. (a) What do 300, 400 and 600 examples tell you? (b) What could make it possible?
11. **Follow one bad change.** One sentence in the prompt breaks 5 answers in 100. Follow it through the lesson's good first version, net by net: what each net does with it, how long it takes, and how many more wrong answers are given if it gets out. Then say what is different when the full set runs only at night.
12. **Design it.** A travel agency's assistant gives 3,000 answers a day. 98 of 100 are right, and a wrong visa rule is a disaster. Write at most fifteen lines: the fall that must be seen, checks with their places, sizes, the judge and how it is checked, what is stored, what happens on red. Choose your own numbers where you need them.

## Rubric

1. Account number: every answer, because it is code and needs no wanted answer (and it can stop the reply). Opening hours: before release, because it needs a written answer. Politeness: live sample, because a judge costs money for each answer. Agreement: weekly sample, by a person. At least three right with a reason.
2. The same: 1,063 in three days, about 355 a day (or "about 400"). The precision depends on how many answers are read at random, not on the size of the traffic. Wrong if the number grows with the traffic.
3. (a) 60 × 300 × $0.015 = $270, plus 180 × 50 × $0.0075 = $67.50, plus 30 × 200 × $0.0075 = $45: $382.50. (b) Small falls (300 examples show only 5.3 points) and days (1,063 ÷ 200 = 5.3 days). The sum must be right.
4. (a) The judge changed, for example an update by the vendor. (b) It catches fewer wrong answers and has fewer false alarms: both raise the pass rate. (c) An anchor set: labelled answers that never change, judged every night. If its result moves, the ruler moved. Wrong if the learner concludes that the product got better.
5. (a) From 85.0% to 82.5%: a fall of 2.5 points. (b) For a trend on live traffic, because many cheap verdicts make up for it (3,411 cost about $1.28, against $7.97). Not for a decision about one reply, and not for the full set before a merge, where the number of examples is limited by the waiting time.
6. (a) Each wrong answer in that pile was caught by definition, so any judge gets 100%. (b) Answers that the judge passed, chosen at random. (c) 4 of 85 stands for 40 of 850. 60 ÷ (60 + 40) = 60%.
7. (a) No, the judge differs. (b) Let the new judge read the stored answers of run A again. The app need not answer again. (c) The app.
8. (a) Verdicts and report: 400 × $0.0075 = $3.00. The answers stay. (b) All three: $6.00. (c) Only the report, free.
9. None. Quillmere is invented, no model ran, and 90 and 96 are guesses. The page names the model only for its price. Wrong if a measured rate is given.
10. (a) They show falls of 5.3, 4.6 and 3.8 points, and 600 take 15 minutes: no size fits 4 points and 10 minutes. (b) More examples at the same time, which then needs a larger budget too (600 before each merge cost $697.50 in all). Also accepted: a better judge, less luck between runs, or a longer wait. The number for 600 may be missing, if the learner says that more examples are needed and take too long.
11. Every push: 50 code checks pass, because nothing crashes. Before the merge: 400 examples in pairs, 10 minutes, show a fall of 4.6 points or more 8 times in 10, so it is most likely stopped. If not: 400 live answers a day, 1,063 needed, about 2.7 days, about 2,700 more wrong answers (1,000 a day). At night: the change is out before the full set runs, and about two merges share the blame. The order and the 1,000 a day must be right.
12. Open. A good answer has: visa rules as must-pass cases or code checks against a data source, and not only an average; a fall in points with a time; a random live sample sized from it (with the remark that a small fall from 98 needs many answers); labels from both piles; an anchor set; a receipt for each score; who is told on red and how to go back. Wrong if a single average is the only protection against a wrong visa rule.
