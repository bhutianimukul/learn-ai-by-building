# Exam: Classical ML 10, anomaly detection

Lessons the learner may read: `lessons/1-neural-networks/anomaly-detection.md` and the catch-up card `content/catchups/probability-distribution-basics.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 9.

## Questions

1. **By hand.** Five readings: 20, 22, 21, 19, 60. Give the median, the MAD and the robust z of the 60. Would the usual limit from the NIST handbook flag it?
2. **Normal at the wrong time.** At 3 am a service needs 215 ms. The mean of all hours is 175.7 ms, the standard deviation 38.9 ms, and at 3 am it usually needs 125 ms. Why is a plain z-score silent? What do you change, and what did the score become in the lesson?
3. **Three faults.** Name the lesson's three faults and say for each whether a plain z-score of latency finds it, and whether a forest on (traffic, latency) finds it. Explain the one that both miss.
4. **Random cuts.** Explain to a colleague how an isolation forest scores one point. Why does it use many trees, why does it stop at a depth limit, and what is added for a group that is still together at the limit?
5. **Silent alarm.** An alert fires at "z above 3", computed over the last 9 readings. A sensor jumps from 10 to a million and nothing fires. Is the code broken? Explain with a number, give the smallest number of readings for which the alarm could fire at all, and the cure.
6. **Always three.** A team runs an isolation forest every night with a contamination of 1% on 300 rows. "It found three anomalies again," says the report, every day for a month. What is going on? Could they use the score as a fixed limit instead? Use the lesson's clean stream.
7. **Compute the score.** The ordinary average path for 256 points is 10.2. What score does a point get with an average path of 5.1, of 10.2 and of 20.4? Which of them is odd? Now you move the code to scikit-learn. What must you watch?
8. **The new normal.** After a deploy every request is 60 ms slower for good. Describe what the lesson's live detector does with flagged values kept out of its memory, and with them let in, with the numbers. Which setting is right?
9. **The trap.** Your service has 40 metrics. Which will find more of its real incidents, a robust z or an isolation forest, and what share will it miss? Answer, or say precisely why you cannot and how you would find out.
10. **Cost of a rule.** 50 metrics, one look a minute, limit 3, bell curve. (a) About how many false alarms a day? (b) What does "two in a row" do to the number on paper, and why should you not trust it? (c) What price does waiting have?
11. **Small samples.** Why does each tree see only 256 rows, even when you own ten million? Name what a clump of similar faults does to its own detection, and give the pair of numbers that the authors report.
12. **Cumulative.** You run an assistant for 2,000 customers and pay per token. Design a detector that notices a customer whose agent runs in circles, from collecting the data to production. Say which columns, which comparison, which detector first, how you set the limit without labels, what happens to an alarm, and two ways it can fail.

## Rubric

1. Median 21. Distances 1, 1, 0, 2, 39, sorted 0, 1, 1, 2, 39: MAD 1. Robust z = 0.6745 × 39 ÷ 1 = 26.3. The limit is 3.5, so yes.
2. (215 − 175.7) ÷ 38.9 = 1.0. The standard deviation is mostly the difference between day and night. Subtract the usual value of the same hour (median over the days) and score the difference with median and MAD: 11.0.
3. Spike: both find it (z 6.3, place 1). Slow night: the z-score misses it (1.0), the forest finds it (place 2), since high latency with little traffic is a lonely point. Quiet afternoon: both miss it (−1.2, place 317 of 336), since traffic 120 and latency 130 are a normal pair at night, and the time is not among the columns.
4. Random column, random place between smallest and largest, keep the side with the point, repeat until alone; few cuts mean odd. One tree is luck, so average (100). Only early isolation matters, so growing stops (8 for 256 rows). For the remaining group the estimate average_path(n) is added.
5. Not broken. The value is inside its own standard deviation: with n values z cannot exceed (n − 1) ÷ √n, 2.67 for 9. At least 11 readings. Median and MAD (or a baseline that leaves the new value out).
6. 1% of 300 is 3: the setting fixes the count, whether or not anything is wrong. The score is relative to its data set: in the clean stream the oddest normal hour had 0.71, the same as a real fault in the other stream. Better: a limit with a unit (robust z on a difference) or one set by replaying the past.
7. 2^(−0.5) = 0.71, 0.5, and 2^(−2) = 0.25. The first is odd. In scikit-learn the sign is reversed: lower is more abnormal; predict gives −1 for outliers.
8. Kept out: 16, 16, 18 and 17 alarms on the four days, and it never stops. Let in: 16, 12, 10, 0, quiet after some days, even if the slowness is a fault. Neither is right for both cases: keep out by default, and let a person or a deploy restart the memory.
9. It cannot be answered. The lesson has three planted faults in made-up data and no rates for real incidents. Find out: replay past months, compare with known incidents, plant faults, count what is found and what else is flagged. Wrong if a winner or a share is stated as a fact.
10. (a) 50 × 1,440 × 0.0027 ≈ 194. (b) It multiplies by 0.0027 again, about 0.5 a day. It assumes independent minutes, and slow minutes come together; real tails are thicker too. (c) Detection is later: a total outage waits as long as a small one.
11. In a big crowd even an odd point has neighbours, and many similar faults protect each other (masking). A thin sample isolates them sooner, and it is cheap. The paper: 0.67 with all 4,096 rows, 0.91 with 128, on one made-up data set, where 0.5 is guessing and 1 is perfect.
12. A good answer: one row per customer and hour (or day) with requests, tokens per request, loop length or cost; compare each customer with their own usual, same hour or weekday; robust z on the difference first, a forest when the combination matters; a smallest spread; limit from replaying past weeks and counting alarms (2,000 customers mean many looks); planted loops as a test; alarm goes to a ticket or a spending limit with a label kept, not a page; failures: new customers without history, growth or a new use case flagged forever, a loop slowly learned as normal, a fault inside its own spread. Right needs own-context comparison, a limit from replay and two failures.
