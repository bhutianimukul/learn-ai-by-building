# Exam: Better RAG 1: hybrid search

Lessons the learner may read: `lessons/9-rag/hybrid-search.md` and the catch-up cards `content/catchups/embedding.md`, `content/catchups/cosine-similarity.md` and `content/catchups/python-zip-enumerate.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 6 and 10.

## Questions

1. **By hand.** List 1: p, q, r. List 2: r, s. Use k = 60. (a) Write the points of each document as fractions. (b) Give the fused order. (c) Why is r ahead of p?
2. **A bad fusion.** A colleague computes `bm25_score + cosine` and is happy because results look sensible. (a) What is wrong? (b) What did the lesson measure? (c) Name two correct ways to join.
3. **A page that fell.** On the frozen doors question, meaning had the right page first and hybrid had it fourth. (a) Show the sums for a page at positions 1 and 15 and one at 1 and 4. (b) State the rule for when a first place beats a page that is second twice, with k = 60. (c) Why does k = 1 treat such a page more kindly?
4. **Different engines.** You move from Elasticsearch to Qdrant, both with RRF and default settings, and the order of results changes. Explain with the numbers in the lesson.
5. **Read the board.** Meaning: first 23, in five 28. Hybrid: first 21, in five 30. (a) Your product shows one answer, the top hit. Which do you prefer on these numbers? (b) Your product gives five pages to a chat model. Which now? (c) How sure can you be?
6. **The outage.** The embedding service was down for three days. No alert fired and users complained only a little. (a) Explain why. (b) What was the search during those days? (c) What do you log and alert on?
7. **A third list.** To improve results, someone adds a second BM25 index with other settings to the fusion. (a) What do you expect, and what did the lesson measure in the extreme case? (b) What makes a third search worth adding?
8. **Page twice.** Every result page shows many documents twice. The fused list alternates between the two searches. What is the likely cause, and what check would catch it?
9. **Tuned weight.** A colleague blends rescaled scores and reports that alpha = 0.8 beats RRF and meaning on the 30 questions. (a) What is the flaw? (b) What happened when the lesson chose on one half and scored the other? (c) When would you use a blend?
10. **The trap.** By how much will hybrid search improve the right-page-first rate on your own company's documents? Give the number, or explain precisely why you cannot and what evidence the lesson gives.
11. **A cutoff.** Product wants to hide weak results: "drop everything with an RRF score under 0.03". What do you answer? What happens with "Who won the football match yesterday?"?
12. **Cumulative trace.** Trace "A driver left the company, how do we remove their access?" through the hybrid search: the two searches, what each returns and where the right page is, how the points are made, which page wins and why, where the right page ends up, and what step you would add next and why.

## Rubric

1. (a) p = 1/61; q = 1/62; r = 1/63 + 1/61; s = 1/62. (b) r, p, then q and s with equal points; by id q comes before s. (c) r is in both lists; two shares are worth about twice one.
2. (a) The scores are in different units: BM25 has no upper limit, a cosine is at most 1, so BM25 decides. (b) BM25's first document stayed first in 25 of 30 questions, and the counts were 20 first and 25 in three, close to BM25 alone (18 and 25). (c) Use positions (RRF), or rescale both to 0..1 for each question and mix with a weight.
3. (a) 1/61 + 1/75 = 0.0297; 1/61 + 1/64 = 0.0320. (b) It must be third or better in the other list. (c) With k = 1 the first place earns 1/2 and the second 1/3, so the top is steep and one confident list carries more. (In the lesson the page is at 3 instead of 4 with k = 1.)
4. Elasticsearch: k = 60, positions from 1, first place 1/61. Qdrant: k = 2 with positions from 0, first place 1/2, which equals k = 1 in the lesson's formula. So Qdrant's default lets high places count far more. The depth can differ too. Compute one document by hand in both.
5. (a) Meaning, 23 against 21. (b) Hybrid, 30 against 28: the right page reaches the model. (c) Not very: these are differences of two questions out of 30, with 5 questions better and 4 worse. Test on own data.
6. (a) The code returned an empty list, and fusing one list with nothing gives that list; results came back and no error reached anyone. (b) BM25 alone (18 of 30 first). (c) The number of results of each side for every request, with an alert when one side is empty for several requests in a row; the name of the silent search.
7. (a) The two keyword lists agree with each other and outvote meaning. BM25 counted twice gave 18 first instead of 21, the same as BM25 alone. (b) That it fails on different questions from the others; or use weights.
8. The two indexes use different ids for the same document (a prefix, for instance), so no document collects points twice. Check that some ids are found by both sides, or print both lists of ids.
9. (a) It was chosen on the same questions it is reported on. (b) One half chose 0.9 and the blend won on the other half (0.830 against 0.817 for meaning and 0.806 for RRF); the other chose 0.8 and the blend lost (0.844 against 0.869 and 0.856). So no stable advantage. (c) With many more labelled questions and a check on questions not used for tuning, repeated when a model or index changes.
10. It cannot be answered. In the lesson hybrid was *worse* at first place than meaning alone (21 against 23) and better in the first five, on 30 questions written by the authors; in OpenSearch's six datasets RRF beat its better side on two and fell below it on four. It depends on the documents, the questions and both searches. Measure each side and both together on your own labelled questions. Wrong if any gain is promised.
11. RRF points come from positions, so they say nothing about quality; a bad list's first result earns the same as a good one's. The football question gets a fused list with normal-looking points. Use the original scores, or another step, to decide whether something fits.
12. BM25 has the courier page at 1; meaning has it at 8. Each list gives 1/(60 + position). The page on erasing personal data is second in both: 2/62 = 0.0323. The courier page: 1/61 + 1/68 = 0.0311, so it is second. That is better than meaning alone and worse than BM25 alone. Next: a careful model that reads the question with each of the first few candidates (reranking), because fusion loses few pages and is weaker at the very top. Right needs both positions, both sums or the reason in words, the final position and the next step.
