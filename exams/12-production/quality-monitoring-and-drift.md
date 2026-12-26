# Exam: Observe 2: quality monitoring and drift

Lessons the learner may read: `lessons/12-production/quality-monitoring-and-drift.md`, the catch-up card `content/catchups/eval-basics.md` and the card `anthropic-three-bugs-quality` in `content/wild.json`. Nothing else. The learner is a software engineer who has never run an AI service.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 9.

## Questions

1. **All green.** A colleague says: "Our assistant is fine. Error rate 0.1%, latency flat." Why does this say little about quality, and which two signals would you add? Say for each what it looks at, on how many requests, and whether it needs a judge.
2. **Which case?** The target is 90% and the drift limit is 0.1. Name the likely cause and the next step for each day: (a) range 70% to 85%, drift 0.004; (b) range 86% to 97%, drift 0.38; (c) range 71% to 86%, drift 0.45; (d) range 82% to 94%, drift 0.006.
3. **By hand.** Two topics. Orders were 90% of the questions and are 70% today. Invoices were 10% and are 30%. Orders are answered well in 95% of cases, invoices in 55%, before and now. (a) The pass rate before and now? (b) What does a rollback achieve? (c) Write down the two terms of the drift number, and say whether each is positive or negative.
4. **The morning sample.** The nightly job judges the first 200 requests of each day. The score has been 91% for a month and complaints are rising. (a) What may be wrong? (b) Would the first 400 fix it? (c) What do you do instead, and what does it give you when the job crashes and runs again?
5. **One low day.** On a Tuesday, 82 of 100 judged answers are good, with a target of 90.1%. The range is 73.3% to 88.3%. (a) Is it flagged by the lesson's rule? (b) What did the lesson find when it looked at all 1,000 answers of such a day? (c) Which extra rule removes this alarm, and what did it cost in months B and D?
6. **Yesterday.** A team compares each day's topics with the day before. Drift has been under 0.02 all quarter, yet the invoice share went from 8% to 29%. Explain. What reference do you suggest, and what new duty comes with it?
7. **Small traffic.** An internal tool gets 50 requests a day in five topics. The drift alarm with a limit of 0.1 fires every second or third day. (a) Is something changing? (b) What did the lesson measure for 50 and for 200 requests? (c) Give two repairs.
8. **Split the drop.** Quality fell from 90% to 79% and drift is 0.5. The split says −9.2 points from the mix and −2.1 from the answers. (a) What do you do about the 9.2? (b) Did the answers get worse by 2.1 points? (c) Why not do the split on one day's 100 answers?
9. **The trap.** "What share of real AI services lose quality through input drift, and how many of Claude's answers would the lesson's monitor have flagged in August 2025?" Answer.
10. **The judge.** The daily score drops 6 points. There was no release and no drift. What single extra line on the graph tells you whether to distrust the judge, how is it made, and how do you read it?
11. **Blind spots.** For each fault, say whether the drift number, the judged sample of 100, both or neither would probably show it: (a) 1 in 100 answers is corrupted; (b) returns questions become angrier but stay in the topic "returns"; (c) the price list in the documents is out of date and one question in four is about prices; (d) the model that assigns the topics gets a new version.
12. **Design it.** A travel company answers 5,000 questions a day in three languages and can pay for 200 judge calls a day. Design the monitor: sampling, target, drift inputs, reference, what is on the dashboard, and who gets told what.

## Rubric

1. Wrong answers come back fluent with status 200. Judged sample: answers, about 100 a day, needs a judge. Drift: questions, all requests, only a tag, no judge.
2. (a) Something on our side: prompt, model, documents. List changes. (b) New traffic, quality holds: read some, update the reference. (c) Compare topic by topic, or split into mix and answers. (d) Nothing to do: the range reaches the target.
3. (a) 0.9 × 95 + 0.1 × 55 = 91%; 0.7 × 95 + 0.3 × 55 = 83%. (b) Nothing, no topic got worse. (c) (0.7 − 0.9) × ln(0.7 ÷ 0.9) and (0.3 − 0.1) × ln(0.3 ÷ 0.1). Both are positive. (About 0.05 and 0.22.)
4. (a) The broken topic may be rare in the morning, so it is not in the sample. (b) No: a larger sample from the wrong place stays wrong. (c) Sort all requests by a hash of the id and take the smallest 200. A rerun picks the same ones, so nothing is judged twice.
5. (a) Yes, the whole range is under the target. (b) 878 of 1,000 were good, an ordinary day: a false alarm. (c) Two flagged days in a row. One day later in both months (16 instead of 15, 17 instead of 16).
6. Each step is tiny and the total is large; a moving reference hides it. A fixed period with accepted quality. Somebody must move it on purpose, with date and reason, or it warns forever.
7. (a) Not necessarily: PSI is never negative, so luck always adds. (b) Over 0.1 on 121 of 300 quiet days with 50, on none with 200. (c) Any two: compare weeks, fewer groups, a limit taken from simulated quiet days.
8. (a) Improve the topic that grew, or accept it and update the reference. No rollback. (b) Not shown. In the lesson's month B no rate had changed: the 2.1 was sampling noise. (c) Rare topics have a handful of verdicts, so the result is mostly luck.
9. The lesson cannot answer either. Its traffic is simulated, and it gives no share for real services. For the August 2025 case it gives only what the card says. It adds that 1 bad answer in 100 is far inside the range of a sample of 100. Wrong if a number is invented.
10. A control set: about 50 stored answers with known verdicts, judged again each night. Flat while the daily score falls: the answers changed. Both fall: look at the judge first.
11. (a) Neither. (b) Not the drift number; the sample only if the answers get worse. (c) The judged sample, not drift. (d) Drift moves although the questions did not. Accept a reasoned variant for (b).
12. Open. A good answer has most of: 200 by hash, possibly a fixed number per language with weights; a target from a period judged in full; a flag on the whole range; drift on language and topic with an "other" group; a fixed reference with a date; rate with range and count, shares, cheap counts, control set, release lines, links to traces; personal data removed before judging; a ticket for drift, no page at night.
