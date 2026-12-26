# Exam result: RAG today 4: which one, when

The first exam failed. A second exam, by a new learner, passed.

## Second round

Run on 2026-12-26. Zero-knowledge learner, lesson only.

**Score: 12 right, 0 partly, 0 wrong. Pass** (mark: 10 of 12, none wrong on 1, 3 and 9).

1. Right.
2. Right.
3. Right.
4. Right.
5. Right.
6. Right.
7. Right.
8. Right.
9. Right. Said the lesson cannot tell, and gave the starting table's suggestion as untested.
10. Right.
11. Right.
12. Right.

The learner called 1c, 6c and 9 unclear.

### What was changed after the second round

- Question 1c now asks when the 12 could be the better choice, and for the number that decides. It asked for a kind of product, which the lesson does not name.
- Question 6c now asks for the count and for the misses that remain.
- Question 9 is unchanged. "The lesson cannot tell" is the intended answer, and the question allows it.
- Lesson: two agentic replies start like the status line without repeating it, and one of the 4 grep replies rewords its line. The text now says so.
- Checked by reading all failed replies: the copied lines and the `Search` requests are 11 of agentic search's 22 failures (9 and 2) and 6 of grep's 22 (4 and 2). The numbers in the lesson hold.

## First round

Run on 2026-12-26. Zero-knowledge learner, lesson only.

**Score: 9 right, 3 partly, 0 wrong. Fail** (mark: 10 of 12, none wrong on 1, 3 and 9).

1. Right.
2. Right.
3. Right.
4. Right.
5. Partly. Did not count the 4 replies that asked for a second search as `Search`; the lesson said the model asked in 2 of 30 and 1 of 30.
6. Partly. Could not give the 7 patterns that matched more than 3 files; only the code printed it.
7. Right.
8. Right.
9. Right. Said the lesson cannot tell, and gave the starting table's suggestion as untested.
10. Partly. Did not know the usual bar of 0.05; the lesson did not state it.
11. Right.
12. Right. Did not quote the agentic reply, but said it gave no number and counts as wrong.

### What was changed after the first round

- Second searches: now says how often the code ran one, and that 2 more replies of each way were lost to the strict parser.
- Added how many failures show a copied line or an unaccepted request: 11 of 22 for agentic search, 6 of 22 for grep. No repair was tested. The claims sheet records the count.
- Added the 7 patterns that matched more than 3 files.
- Added the bar of p below 0.05.
- Limited to this model or this test: "fewer right than one search", "Below 1.2, send everything", and "none of these yet" for safety or money.
- The list of advice no longer says it all follows from the numbers.
- "There were 6 here" now says what the 6 are.

## Outside claims

Opened on 2026-12-26, in the first round: Anthropic's pricing, prompt caching and contextual retrieval pages, and the abstracts of Li et al. and Liu et al. The prices, the cache minimums for Sonnet 5.6 and Haiku 4.5, and the quotes hold.
