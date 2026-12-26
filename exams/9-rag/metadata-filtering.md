# Exam: Metadata filtering

Lessons the learner may read: `lessons/9-rag/metadata-filtering.md` and the catch-up cards `content/catchups/vectors.md` and `content/catchups/python-comprehensions.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 3, 5 and 10.

## Questions

1. **By hand.** 2,000 of 50,000 tickets are in Dutch. A search fetches the 40 nearest tickets and then keeps the Dutch ones. (a) How many are left on average, if language has nothing to do with the subject? (b) Name a case in which the real number is far below that.
2. **Three prices.** A filter lets 8 of the lesson's 600 notes pass. Give the results out of 5 and the comparisons for each of the three places of the filter, and say in one sentence why the third number is what it is.
3. **The clever shortcut.** A colleague changes the walk so that it never visits a note that fails the filter. In a test with a filter that half of the notes pass, it is faster and just as good. They want to ship it. (a) What happens with a filter that 9% pass? Give the lesson's numbers. (b) Why? (c) Why is this worse than getting too few results?
4. **Write the rule.** Write the planner in two or three lines of code or pseudocode. What must it know before it can decide, and where does a database get that from without counting?
5. **Same share, different result.** Two filters pass 37% and 34% of the notes. With filtering afterwards and a list of 20, one gives 4.9 of 5 on average, and the other gives 1 for "The lock is frozen". Explain. Would a list of 40 help?
6. **The upgrade.** A team moves to pgvector 1.0. Some searches that used to return 2 rows now return 10, and some have become slow. Explain both with one change. Which searches will be the slowest?
7. **The limit.** Vectors have 768 numbers of 4 bytes each. Qdrant's default limit for comparing directly is 10,000 KB. Up to about how many matches does it compare directly? Is that result exact or approximate?
8. **Two filters.** You added extra links for `city` and for `product`. Searches with one of them are right. A search with both is right only 4.05 times out of 5. Why? What does Qdrant offer for this, and what does it cost?
9. **The order of work.** Someone loads two million vectors into Qdrant and then creates the index on `customer`. What is missing, and what is the repair?
10. **The trap.** Your table has 3 million rows. Filtering first is right every time and costs one comparison for each match. How many milliseconds will a filter with 40,000 matches take? Give the number, or explain precisely why you cannot, and what you would do.
11. **The assistant's filter.** A model turns questions into filters. It writes `city = "aldham"` and the search returns nothing. (a) What went wrong, and what check do you add? (b) A second developer wants the model to set `customer_id` as well. What do you say?
12. **Cumulative trace.** Trace "The lock is frozen, only Aldham" through filtering during the walk with ef = 20: where the walk starts, which notes it may step on, which get a place on the list, when it stops, and what comes out (how many results and how good; note numbers are not needed). Then say what changes if the filter is Wexcombe, and what the planner with a limit of 150 would do in both cases.

## Rubric

1. (a) 40 × 2,000 / 50,000 = 1.6. (b) Any case where the matches are far from the question, for example a question about a subject that Dutch customers rarely write about. Must say that the average only holds when the filter has nothing to do with the meaning.
2. First: 5 of 5, 8 comparisons. Afterwards: 0.17 of 5, about 97. During: 5 of 5, 600. The list has 20 places and only 8 notes can fill them, so it never gets full and nothing stops the walk.
3. (a) Five results come back, 0.65 of them right on average (for "A customer wants money back": 9 comparisons, none right). (b) The links were made for the whole collection; without the notes that fail, the graph falls into islands and the walk stays on one. (c) Nobody sees it: five results look normal. Too few results are at least visible.
4. For example: `if matches <= limit: filter first, else: walk with the filter`. It needs the number of matches. A database estimates it from the index on the field.
5. The second filter (product is app) is tied to the meaning: app notes lie elsewhere on the map, so the neighbours of the frozen lock are nearly all about lockers. City is spread evenly. A list of 40 still holds one.
6. Since 1.0 the scan continues by default until enough rows are found (iterative scan). So results that were missing now appear, and the extra scanning takes time. The slowest are those with rare matches or matches far from the question; a limit of about 20,000 visited rows ends them.
7. 768 × 4 bytes = 3 KB, so about 3,300 matches. Exact.
8. Links inside each city and inside each product do not guarantee links among notes that have both. ACORN: when a neighbour does not match, also look at its neighbours. Typically 2 to 10 times slower by Qdrant's own words, off by default.
9. The extra links for the filter: they are only made when the field was indexed before the graph was built. Rebuild the graph. Better: create the index before loading.
10. It cannot be answered. The lesson counted comparisons on 600 invented notes and measured no time. The time depends on the length of the vectors, the hardware, memory and the database. Measure it on the own table, and compare with the walk for the same filter. Wrong if any number of milliseconds is given as fact.
11. (a) The stored value is `Aldham`; nothing matches the other spelling. Give the model the allowed values and check its reply against the list before searching; tell the user when a filter gives nothing. (b) No. A filter that protects data comes from the session, never from the model.
12. Starts at note 0. It may step on every note, matching or not, because they connect the matches. Only notes from Aldham get one of the 20 places. It stops when the list is full and the nearest open note is farther away than the last on the list. The best 5 of the list come out, all right, about 320 comparisons on average (the player shows 297 for this question; not required). Wexcombe: 8 notes cannot fill 20 places, so it compares all 600. The planner filters first in both cases: 55 and 8 comparisons.
