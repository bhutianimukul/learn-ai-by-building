# Exam: Keyword against semantic, side by side

Lessons the learner may read: `lessons/9-rag/keyword-vs-semantic.md` and the catch-up cards `content/catchups/embedding.md`, `content/catchups/cosine-similarity.md` and `content/catchups/python-comprehensions.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 3, 6 and 10.

## Questions

1. **By hand.** Places of the right page (words, meaning): A (1, 1), B (not found, 14), C (2, 6), D (4, 3). (a) Give the winner of each under the lesson's first rule. (b) Under "only one side has it in the first 3", which questions still count, and for whom? (c) On how many does at least one side have it in the first 3?
2. **The rule of thumb.** A colleague says: "Codes go to keyword search, the embedding cannot find them." What did the lesson find for the questions with words and codes, and why does that not prove the colleague wrong for a large manual?
3. **A win you should not trust.** BM25 puts the courier page first for "A driver left the company, how do we remove their access?". (a) What earned the points? (b) How do you find that out? (c) What happens to this question when small words are removed?
4. **A total that did not move.** After small words are removed, BM25 still has 18 right pages first. Your manager concludes that the change did nothing. Correct them with the details.
5. **Friday.** "Is it safe to release on Friday evening?" is won by words, 1 against 8. "The doors are frozen shut" is won by meaning, 1 against 15. Explain both.
6. **The presentation.** A slide says: "Semantic search beats keyword search 10 to 5 on our 30 questions, so we remove keyword search." Give three separate objections with numbers from the lesson.
7. **Sign test.** (a) Compute the value for 1 win against 3 by hand. (b) What does the 0.302 for 5 against 10 mean in one sentence? (c) With 15 decided questions, which split falls below 5%?
8. **BT7704.** A customer types `BT7704`, and the keyword search returns nothing, although the page about the battery contains the part. (a) Why? (b) Describe the repair and the side on which it must be applied. (c) Name one price of it.
9. **Send it to the right one.** Somebody wants to save money by choosing one search per question: with a digit, keyword; otherwise meaning. What did the lesson measure for this rule, what would a perfect chooser reach, and why is the choice hard?
10. **The trap.** For your company's wiki, which of the two searches will win, and by how much? Answer with a number, or explain why you cannot and what you would do.
11. **The same model, new questions.** What did the EntityQuestions paper measure for DPR and BM25 on its two question sets? What conclusion do the two rows allow?
12. **Cumulative trace.** Trace "The machine has lost its internet connection" (words: error-e17 first; meaning: lost-laptop 0.374, error-e17 0.296). How does each side get its order, what is the right page, who wins under the first rule and under "first 3", was the win fair, and what would you do with a search system that shows this pattern often?

## Rubric

1. (a) A tie, B meaning, C words, D meaning. (b) C for words only (2 is in, 6 is not). A has both, B has neither, D: 4 is out and 3 is in, so D counts for meaning. So C for words and D for meaning. (c) A, C, D: 3.
2. On the ten questions with the document's own words or codes, words won none: nine ties and one win for meaning. In 25 pages other words such as "error" and "battery" are enough. The margin for the code was small for meaning (E17 page 0.574, E41 page 0.500), so with hundreds of similar pages the wrong one may pass. The lesson calls this reasoning, not a measurement.
3. (a) `a`, `the`, `do` and `we`, 100% small words. (b) List the points per matching word (`explain`) and compute the share. (c) The page is not found at all, and the win is gone.
4. Two questions (q12, q14) moved up to first and two (q13, q18) fell from first to not found. The ledger went from 5, 10, 15 to 4, 10, 16. Several others are now not returned. Print the changed ids, not only totals.
5. Friday: the exact word is in the deploy page ("after 15:00 on a Friday") and earns the most points; the model turns the whole question into one point, nearest to "Support hours". Frozen: the page says "freezing", so BM25 shares only `the` or nothing useful; meaning places the two close.
6. Any three: a split of 5 to 10 happens in about 30% of tests between equal searches; the five questions words won would be lost (at least one side first on 27, meaning alone 23); the rule matters (2 to 4 within the first five); on the reports words led 22 to 12; the questions were written, so their style decides; ties are half of the set.
7. (a) n = 4, 16 results, 1 + 4 = 5, doubled 10, 10/16 = 0.625. (b) If both were equally good, a split at least this uneven, either way, would still appear in about 30% of such tests. Wrong if it is called the probability that they are equal. (c) 3 against 12, 0.035.
8. (a) The tokenizer keeps `bt-7704` as one word, and `bt7704` is another word. (b) Add the joined code as an extra word, keep the originals, on the pages and on the questions, and not twice. (c) It also makes words such as `to40`, so the index grows; it must be tested on own codes.
9. 23 of 30 on the handbook (the same as always meaning) and 28 of 60 on the reports, below always words with 37. A perfect chooser: 27 and 42. Whether the page uses the question's words is not visible in the question; you learn it by searching.
10. It cannot be answered from the lesson. The leader changed between the two collections, and neither total was strong evidence. Collect 30 or more real questions, mark right pages first, choose the rule, run both, read the wins, look at the ledger. Wrong if a number or a certain winner is given.
11. Right passage in the first 20. Natural Questions: DPR 80.1%, BM25 64.4%. EntityQuestions: DPR 49.7%, BM25 72.0%. The leader changes with the questions, for the same model. It does not show how newer models behave.
12. BM25 adds points per shared word: `connection` 1.32 and `has` 0.81 are most of it. Meaning compares one cosine per page. Right page: error-e17. First rule: words win, 1 against 2. First 3: both have it, so it does not count. Partly fair: `connection` is a real word of the subject, small words earned 40%. Often seen: both sides find it near the top, so join the lists and perhaps rerank; do not remove a side because of it.
