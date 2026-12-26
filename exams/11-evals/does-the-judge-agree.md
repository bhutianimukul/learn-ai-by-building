# Exam: Does the judge agree with a human?

Lessons the learner may read: `lessons/11-evals/does-the-judge-agree.md` and the catch-up card `content/catchups/eval-basics.md`. Nothing else. The learner is a software engineer with no statistics beyond school.

Pass mark: 10 of 12 right, and none wrong on questions 1, 4 and 11.

## Questions

1. **The sales call.** A vendor's judge "agrees with human reviewers in 96% of cases". In your logs about 4 replies in 100 are bad. What do you ask, and which judge would reach 96% without reading anything?
2. **Four counts.** A person and a judge read 100 replies. Both say fail: 12. Only the person says fail: 8. Only the judge says fail: 4. Both say pass: 76. Give the catch rate, the clear rate and the agreement.
3. **Kappa by hand.** For the counts of question 2, compute the agreement expected by chance, and kappa to two decimals. Say in one sentence what the number means.
4. **Correct it.** A judge has a catch rate of 70% and a clear rate of 90%. On last week's replies it reports a pass rate of 75%. What would a person report? Then: for which judges must you not do this calculation?
5. **Two packages.** You take the true positive rate from one tool and pass it to a function of another tool. The corrected pass rate looks odd, and there is no error. What is the likely cause, and how do you test for it?
6. **0.08 to 0.49.** A colleague moves the judge's cut-off, kappa on 29 labelled replies goes from 0.08 to 0.49, and they want to ship. What happened in the lesson when this was tried on new replies, why, and what do you ask the colleague for?
7. **2 of 11.** The judge caught 2 of 11 bad replies in the held-out set. The range is 5% to 48%. (a) Is that enough to reject the judge? (b) If it had caught 10 of 11, would that be enough to accept it for blocking replies? Give the reason in both cases.
8. **The queue.** A judge catches 80% and clears 90%. You run it on 1,000 replies, of which 50 are bad. How many flags does the reviewer get, and how many of them are real? What happens to the share of real ones when the app improves?
9. **Two kappas.** Team X reports a kappa of 0.70 for its judge, team Y 0.39 for the same judge on other traffic. Must one of them have made a mistake?
10. **Version B wins.** The judge passes 78% of version A's replies and 85% of version B's. B writes longer replies. Why might B not be better, and what do you add to the labelled set?
11. **What does GPT score?** Your lead reads the lesson and asks: "What catch rate does a strong hosted model reach on these held-out replies?" What do you answer?
12. **The whole plan.** You have 150 labelled replies for one failure, 70 bad and 80 good, and a first judge prompt. Write the steps from here to a number on a dashboard, and what stands beside that number. Say what makes you start again.

## Rubric

1. Ask for the catch rate and the clear rate with their counts, above all how many bad replies were in the set and how many it caught. A judge that passes everything agrees on 96 of 100.
2. Catch 12 ÷ 20 = 60%. Clear 76 ÷ 80 = 95%. Agreement 88%.
3. The person fails 20%, the judge 16%. Chance = 0.20 × 0.16 + 0.80 × 0.84 = 0.032 + 0.672 = 0.704. Kappa = (0.88 − 0.704) ÷ 0.296 = 0.59. The judge covers a bit more than half of the way from chance to perfect. 0.60 from rounding is fine.
4. (0.75 + 0.70 − 1) ÷ (0.70 + 0.90 − 1) = 0.45 ÷ 0.60 = 75%. Not when catch + clear is close to 1 (power near 0), because it divides by almost nothing. Extra credit for noticing that here the errors cancel.
5. One tool counts a failure as positive and the other a pass, so catch and clear were swapped. Test with an uneven invented judge whose answer you know, such as 60% and 95%.
6. Kappa on the held-out replies was −0.21, worse than chance. The best of many cut-offs fits the replies on which it was chosen. Ask for the result on labelled replies that had no part in choosing the cut-off, used once.
7. (a) Yes: even the upper end, 48%, misses half of the bad replies. (b) No: with 11 replies the range stays wide, so the true rate could be clearly lower; and for blocking the clear rate matters most, which this number does not describe. Right needs the width of the range.
8. 40 caught + 95 false alarms = 135 flags, 40 real, about 30%. When bad replies become rarer, the share of real flags falls, although the judge is the same.
9. No. Kappa depends on the share of bad replies: the lesson's invented judge has 0.70 at 50% bad and 0.39 at 5%. Compare the two rates instead.
10. The judge may miss more failures in long replies, so its errors differ between the versions. Label replies of both versions, measure the two rates for each, and correct each pass rate with its own rates.
11. Right: the lesson does not say. It recorded one small model and says that nothing in it is a statement about larger ones. Propose to run the same prompt on the same labels once, and to give the range with it. Wrong if any number is given.
12. Split: a few examples for the prompt, a dev part, a test part put aside, each of the last two with a good number of both kinds. Improve on dev by reading disagreements. Decide the needed rates in advance. Test once. If good enough, freeze model, prompt, examples and parser. Judge a sample of traffic, correct the rate. Beside it: the range, the judge's version, the number of labels, the date. Start again when the judge or its prompt changes, when traffic or the kinds of failure change, or after the test part was used to choose something. Right needs the untouched part, the single use, the correction or the two rates, and one trigger to start again.
