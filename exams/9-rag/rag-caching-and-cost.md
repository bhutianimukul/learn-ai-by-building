# Exam: Production RAG, caching and cost

Lessons the learner may read: `lessons/9-rag/rag-caching-and-cost.md` and the catch-up cards `content/catchups/token-pricing.md` and `content/catchups/embedding.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 3, 5 and 10.

## Questions

1. **Split the bill.** Prices per million tokens: embedding $0.02, reranker $0.05, input $2, output $10. A question has 20 tokens. The reranker gets 40 candidates of 400 tokens. The model reads 500 tokens of rules, 5 pages of 400 tokens and the question, and writes 200 tokens. Compute the cost of each step. Which step do you cache first?
2. **Two weeks of work.** A team built an embedding cache for questions. The hit rate is 54%, and the bill did not move. Explain with a number from the lesson. Where would an embedding cache have paid, and how much in the lesson's example?
3. **What is in the key?** The key of cached answers is `hash(question + page ids)`. Name the three kinds of change after which users get old answers, and repair the key.
4. **Two versions.** In the lesson, the search cache uses the version of the whole index, and the answer cache the version of each page. Why not the same for both? What did the three edits cost in searches and in answers?
5. **Before or after?** Compare the answer cache before the search (entries for ever, and 24 hours) with the one after it: dollars and stale answers. A colleague says "24 hours is a good compromise". Answer, and say how far these numbers hold. When is a cache before the search still right?
6. **A wonderful release.** The hit rate rose from 53% to 95% and the bill fell to a ninth. What do you suspect, which test proves it, and what did it do in the lesson?
7. **The empty search.** A function begins `if store.get(key): return store[key]`. Searches without a result run again each time. Why? Repair it. Then: a reply was cut off by the token limit and has been served from the cache since. What is the rule?
8. **Another company's 60%.** A blog post reports 60% saved with answer caching. Your logs show that 90% of the questions are asked only once. What do you expect, what do you do before you build, and what else could cut the bill?
9. **Room.** A cache has room for 2 entries and drops the least recently used. The keys come in this order: a, b, a, c, b, a. Mark each as hit or miss. In the lesson, room for 50 gave 500 hits of 541 possible with 459 different questions. Why is so little room enough?
10. **The trap.** "With the caches of this lesson, how many milliseconds faster is an answer, and how much will our company save?" Answer, and say how you would find out.
11. **New embedding model.** The team switched to another embedding model with vectors of the same length. Since then new documents are found badly, and nothing is logged. The embedding cache has the text as its key. Explain and repair.
12. **Cumulative trace.** Three caches as in step 4. Follow "How large a refund can a support agent approve?" on Monday at 9:00, then "how large a refund can a support agent approve " at 10:00, and the first question again after the refund page, one of the pages behind this answer, was edited. For each visit say which of embedding, reranking and answer is paid, and the cost with the lesson's prices ($0.00000024, $0.000512, $0.005124). What changes at the third visit if there is only a cache before the search, for ever?

## Rubric

1. Embed: 20 × 0.02 / 1M = $0.0000004. Rerank: 40 × 420 = 16,800 tokens, $0.00084. Answer: 2,520 × 2 + 200 × 10 = 7,040, $0.00704. Total about $0.00788, of which the answer is 89%. Cache the answer first (after the search).
2. Embedding a question is about 0.004% of its cost ($0.0002 of $5.64 for 1,000). It pays for documents in the indexing job: a million chunks of 500 tokens each night cost $300 a month with the small model, against $3 if only the changed 1% is embedded ($1,950 against $19.50 with the large one).
3. An edited page (same id), a new prompt or rules, another model. Key: question, pages with versions or fingerprints, prompt version, model. The order of the pages belongs in as well (they stand in a list).
4. An edit to any page can change which pages rank best, so the search entry depends on the whole index. An answer depends only on the pages it was written from. 47 extra searches (506 against 459), 9 extra answers (468 against 459). With the index version in the answer key, every edit would throw all answers away (506 paid).
5. Before, for ever: $2.59, 140 stale. 24 hours: $2.89, 25 stale. After: $2.66, 0 stale. The compromise is worse in both respects on this traffic. Before is right when speed matters and somebody has agreed how old an answer may be. Also mention that the traffic is invented.
6. The key forgets something, so different questions collide. Test pairs that must stay apart (E41 and E17, BX-200 and BX-210), print keys. In the lesson: $0.31 instead of $2.66, 186 of 1,000 questions answered from the wrong first page.
7. An empty list counts as false, so it looks like "not there". Use `key in store`. Rule: store only good answers. `make` raises an exception for a cut off, refused or failed reply, so nothing is stored.
8. About 92% of the bill is left, so 8% saved. The saving follows the traffic. Before building: take a week of logs, clean the questions, count the repeats. Look at other levers: a smaller model, fewer pages.
9. a miss, b miss, a hit, c miss (b is dropped, a was just used), b miss (a is dropped), a miss. One hit. Popular questions stay, and one-time questions pass through and would never hit anyway.
10. Neither can be answered. No time was measured, no model was called. The 53% belongs to invented traffic with 45% one-time questions and assumed token counts. Say how to find out: own logs, own token counts, measured latency. Wrong if a number is promised.
11. The cache returns vectors of the old model for texts it already knows, and new vectors for others. Same length, so nothing fails, and the two kinds cannot be compared. Put the model name into the key (LangChain: the namespace), throw the mixed index away and embed everything again.
12. First: all three, $0.005636. Second: `clean` gives the same key, search hit and answer hit, nothing is paid, $0. Third: the index version changed, so the search misses. The embedding is a hit. Reranking is paid, the page is v2, so the answer is paid: $0.005636 (minus the tiny embedding). With a cache before the search, for ever: nothing is paid, and the old answer goes out, stale.
