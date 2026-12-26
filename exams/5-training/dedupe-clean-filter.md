# Exam: Dataset engineering 2: remove duplicates, clean, filter

Lessons the learner may read: `lessons/5-training/dedupe-clean-filter.md` and the catch-up cards `content/catchups/python-comprehensions.md` and `content/catchups/python-slicing.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 3, 5 and 7.

## Questions

1. **The key.** "Yes, until 22:00.", "YES, <br>until 22:00" and "Yes, until 23:00." Which of these get the same key in Step 1, and why? How many keys did the 400 rows have, and how many different raw texts?
2. **Pairs.** How many pairs do 1,000 rows make? Why does the lesson not simply compare all of them?
3. **By hand.** Text A has the signature 5 1 | 7 7 | 2 9 and text B has 5 3 | 7 7 | 9 2, in 3 bands of 2. (a) What is the estimate of the Jaccard index? (b) Do they meet? (c) Is that proof that they are copies?
4. **Why it works.** Explain in two or three sentences why the chance that two texts have the same smallest number is their Jaccard index.
5. **The formula.** Two texts are 50% alike. With 2 bands of 2 numbers, what is the chance that they meet? With 16 bands of 4 it is 64%. What do you change to miss fewer such pairs, and what do you pay?
6. **The silent miss.** A colleague switches from 16 bands of 4 to 4 bands of 16 and is happy that the job is faster. What did that do in the lesson's pool, with numbers? How would you notice it in your own pipeline?
7. **The order.** A pipeline removes copies and then drops rows with HTML tags. What went wrong in the lesson, with numbers? Give two repairs.
8. **The chain.** Two rows are in the same group but only 19% alike. How is that possible? When is it right, and when is it a problem? What do you print to watch for it?
9. **A rule from a paper.** The rule "between 50 and 100,000 words" is well known. What does it do to the 100 rows? What about "at least 10 words"? What is the general advice?
10. **More is better?** A team wants to remove copies across everything they have ever collected. What did the FineWeb team find when they did that, and what did they do instead?
11. **Trace.** You get 5 million support rows from four exports. Describe your pipeline from the raw file to the training set, in order, with what you measure or read at each step. Say which bad rows it will not find.
12. **The trap.** What Jaccard limit and how many hash functions does OpenAI use to remove duplicates for GPT-6? Answer, or say precisely why you cannot and what the lesson has instead.

## Rubric

1. The first two: capitals, tags, signs and spaces go out, digits stay, so 23:00 is another text. 260 keys, 331 raw texts.
2. 1,000 × 999 ÷ 2 = 499,500. The work grows with the square; a million rows make about 500 billion pairs.
3. (a) Places that agree: 5, 7, 7, so 3 of 6 = 50%. The 9 and 2 are in other places and do not count. (b) Yes, the second band agrees completely. (c) No. Meeting makes a candidate, then compare for real.
4. The smallest number over both texts could come from any of their pieces with equal chance. The two smallest are equal exactly when it comes from a shared piece. So the chance is shared pieces divided by all pieces.
5. One band: 0.5 × 0.5 = 0.25. 1 − (1 − 0.25)² = 1 − 0.5625 = 0.4375, about 44%. Fewer numbers in a band, or more bands. Price: more pairs meet and must be compared, or longer signatures.
6. 21 comparisons and only 21 of 350 pairs found (16 of 4: 370 comparisons, 329 found). No error appears. Compare all pairs on a small sample and count what the buckets missed.
7. It kept one copy of each group without looking which, and the filter then dropped it: 85 originals left against 95 the other way, seven good rows gone. Repairs, two of: take the tags out first (97), filter before removing copies, choose the best row of a group. Also accept: count groups without a survivor, as a check.
8. Rows in between connect them (A like B, B like C). Right when they come from the same original, as here. A problem when small steps connect strangers and a group swallows much of the file. Print the largest groups and read rows from both ends.
9. None survives; the longest row has 34 words. "At least 10" drops 13 rows, 5 of them good, for example "You have to be 16 or older." Take the idea, set the number on your own rows by reading both sides of the line.
10. Up to 90% of the oldest snapshots disappeared, models hardly improved, and the kept rest was worse than what was removed (ads, keyword lists). They removed copies inside each snapshot separately.
11. Keep the raw file; repair (tags); filter with reasons, tested on tagged rows, read 20 dropped rows for each rule, report by source; exact copies by key; near copies by shingles, MinHash, bands, real comparison; groups, largest groups checked, best row chosen; mark, do not delete; compare before and after with an evaluation. Copies before the split. Not found: wrong facts, old prices, answers to other questions. The order repair, filter, copies and the last sentence are needed.
12. The lesson does not say, and nothing in it allows a conclusion. It has published settings of others: FineWeb 14 bands of 8 (112), Lee and others 450 of 20 (9,000) with 80%, Gopher 80%. Presenting one of them as OpenAI's is wrong.
