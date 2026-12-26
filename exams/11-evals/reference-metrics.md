# Exam: Reference metrics: exact match, BLEU, ROUGE, embedding similarity

Lessons the learner may read: `lessons/11-evals/reference-metrics.md`, the catch-up cards `content/catchups/eval-basics.md` and `content/catchups/cosine-similarity.md`, and the case card `mercari-small-open-model` in `content/wild.json`. Nothing else. The learner is a software engineer who has never compared two texts with a formula.

Pass mark: 10 of 12 right, and none wrong on questions 3, 6 and 10.

## Questions

1. **By hand.** Reference: "the shop opens at nine". Reply: "the shop closes at nine". Count the matching runs of 1 and of 2 words, give the brevity penalty, and give ROUGE-L. What is BLEU over runs of 1 to 4, and why?
2. **The cheat.** A reply is "free free free free". The reference is "Delivery is free". What does BLEU count for single words, with and without clipping? A second reply is just "free". What stops it from being perfect?
3. **"0.8 is our bar."** A teammate sets ROUGE-L of at least 0.75 as the pass mark for each reply of a help desk. Show with a recorded example from the lesson why that is unsafe, and say what a right reply scored.
4. **Which metric?** Choose one way of checking for each, with a reason: (a) the total of an invoice, (b) whether two bug reports are about the same problem, (c) whether a refactored prompt changed the outputs at all, (d) whether a free-text answer about returns is correct.
5. **The opposite.** An eval uses embedding similarity with "The service was great" as the reference. A tester finds that "The service was terrible" scores high. Is the embedding model broken? Explain, using the numbers the lesson gives for a similar pair.
6. **46 of 48.** Your colleague found a pass mark that agrees with people on 46 of 48 replies and wants to use it on live traffic. What happened in the lesson with such a mark, and why did the first batch look so good?
7. **Two BLEUs.** Two people compute BLEU for the same four prompt versions. One puts version 3 last, the other puts it second. Both have no bug. How can that be, and what does version 3 do that causes it?
8. **A slide says "BLEU 41.2, up from 40.1, against a paper's 39.8".** Which of the two comparisons might mean something, what must you know first, and what is wrong with the other?
9. **Rank it.** Good replies scored 0.9, 0.6 and 0.5 by some metric. Bad ones scored 0.7 and 0.5. Compute the AUC. What would 0.5 mean?
10. **The trap.** What ROUGE-L does Claude Opus 5.6 reach on the twelve questions of the garden shop? Give the number, or say exactly why you cannot.
11. **Better model, lower score.** You switch to a stronger model and ROUGE-L falls from 0.71 to 0.58. People who read samples like it more. Explain, and say what you do with the metric.
12. **Build the eval.** Your product answers questions about travel insurance. You have 200 questions with a written answer each. Plan the checks: what is exact, what is code, what is a judge, and what BLEU, ROUGE or embeddings may still do. Say how you test the plan.

## Rubric

1. Runs of 1 word: 4 of 5 (the, shop, at, nine). Runs of 2: 2 of 4 ("the shop", "at nine"). Penalty 1, same length. ROUGE-L: 4 common of 5 and 5, so 0.8. BLEU is 0, because no run of 3 words matches and one zero makes the product zero. Right needs the counts, 0.8 and the zero with its reason.
2. Without clipping 4 of 4, with clipping 1 of 4, because the reference has "free" once. The single word matches 1 of 1, and the brevity penalty multiplies by e^(1 - 3/1), about 0.14. (Over runs of 1 to 4 it is also 0, because it has no longer runs.) Right needs clipping and the penalty.
3. "The phone line is open on Saturday from 9:00 to 17:00." gets 0.79 against "No, the phone line is open Monday to Friday, from 9:00 to 17:00." and is wrong. "Sorry, we are closed at the weekend." is right and gets 0.09. Other pairs from the lesson count too, such as "It is guaranteed for 24 months." with 0. Right needs one wrong reply above the bar and one right reply below it.
4. (a) exact match after cleaning; (b) embedding similarity; (c) ROUGE-L between old and new output; (d) none of the four: a code check for the facts, or a judge with the reference. At least three right, and (d) must be right.
5. No. The model learned which texts belong together, and opposites are about the same thing. In the lesson "I hate this movie." got 0.725 and "This film is wonderful." 0.716 against "I love this movie."
6. On 32 replies to new questions the mark let 4 of 13 bad replies through and agreed on 26 of 32. The first bad replies were far from the references: refusals, rambling, inventions. The new ones differed in one word. Also counts: the references were written after reading the replies, and the mark was chosen on the same 48. Right needs the result and the loud against quiet reason.
7. One averages the BLEU of each reply, the other adds up all counts first and divides once. Version 3 often refuses with a very short sentence. It has few runs of words, so it hardly weighs in the large sums, while each refusal counts as a full 0 in the average.
8. 41.2 against 40.1 may mean something if both were computed with the same script, settings, references and test set, and the set is large. The comparison with the paper is not valid until its word splitting, casing and number of references are known; the lesson cites differences as high as 1.8 between configurations. Right needs both halves.
9. Pairs: 0.9 beats both, 2. 0.6 beats 0.5 only, 1. 0.5 loses to 0.7 and ties 0.5, 0.5. Total 3.5 of 6 = 0.58. 0.5 means no better than a coin.
10. Right: gives no number. The replies are a recording of one small model, SmolLM2-1.7B-Instruct, and Claude was not run. Good to add: a lower score would not mean worse answers, since the references are close to how the small model writes. Wrong if any number is given.
11. The new model words its answers differently from the references, and distance is all the metric measures. Do not go back on that basis: check with people or a tested judge and with checks on the facts. Then start a new baseline or rewrite the references, and use the metric only to compare within one setup.
12. Exact: amounts, dates, policy codes, yes or no fields. Code: required numbers and words present, forbidden ones absent. Judge: does the reply agree with the written answer on the facts, tested against human labels. BLEU, ROUGE or embeddings: an average over the 200 as a smoke alarm, comparing old and new outputs, grouping, choosing what to read; no pass mark for one reply. Test on replies nobody used to choose settings, with right answers in other words and wrong answers one word away.
