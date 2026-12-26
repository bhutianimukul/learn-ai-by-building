# Exam: Better RAG 2: reranking

Lessons the learner may read: `lessons/9-rag/reranking.md` and the catch-up cards `content/catchups/cosine-similarity.md` and `content/catchups/python-slicing.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 10.

## Questions

1. **By hand.** The first search returns a, b, c, d, e. The cross-encoder's scores are a −3, b 1.5, c −8, d 4, e 9. The depth is 4. (a) Write the final order. (b) How many pairs did the model read? (c) Why is e not first?
2. **The missing page.** A user complains that the right page is not in the first five. The first search has it at place 42 and you rerank 20. A colleague wants to buy a better reranker. (a) Will it help? (b) What do you change, and what does it cost? (c) What did the lesson measure for exactly this case?
3. **Do it all.** A manager asks why you do not drop the first search and let the careful model read all two million passages. Use the lesson's time per piece to answer, and say why the second question is not cheaper than the first.
4. **Two servers.** You have 100 ms for reranking. Which depth fits on each of the lesson's two machines? What do you conclude for your own service?
5. **The filter.** A teammate ships: "if the best score is below 0, answer I don't know". (a) What happens to questions in everyday words? (b) What happens to "How long does the battery of a BX-220 last?" and why? (c) What did a cutoff chosen on practice questions do on the held-out ones?
6. **Read the board.** Give the lesson's held-out numbers before reranking and at depth 50: MRR, right piece first, right piece in the first five. Which of the three changed little? What happened on the practice questions, and why does the lesson print that?
7. **Padding.** Pairs have 20, 100, 30 and 90 tokens, and a batch holds two. (a) How many tokens does the model compute in the given order? (b) And sorted by length? (c) What must you not forget when the scores come back?
8. **The best idea.** On practice, joining the reranked list with the embedding list scored 0.876, the best of all. Why did the lesson not recommend it? What is the general rule?
9. **Old policy.** The reranker puts the 2024 refund policy above the current one. Is it broken? What do you do?
10. **The trap.** How much will adding a reranker improve the share of correct *answers* of your company's assistant? Give the number, or explain precisely why you cannot, and what you would measure.
11. **Seven against two.** Someone writes in a report: "Reranking helps: 7 questions better, 2 worse, proven." Correct the sentence, with the numbers of the lesson.
12. **Cumulative trace.** Trace "My kid has a fever, do I still get my salary if I stay with them?" through the search with depth 10: what the first stage does and where the right piece is, what the model reads and how often, what comes out, what the final order is, what goes into the prompt, and what the user would get if the reranking service were down.

## Rubric

1. (a) d, b, a, c, e. (b) 4. (c) It is below the depth: it was never read by the second stage, so it keeps its place behind the others.
2. (a) No. The model never reads the page, so it stays at 42. (b) A greater depth (50 or more), which costs time that grows with every piece, or a better first search. (c) At depth 5, 10 and 20 the piece stayed at 42; at 50 it went to place 2.
3. About 5.3 ms a piece, so 2,000,000 pieces take about 10,700 seconds, roughly three hours, for one question. The question is part of the input, so nothing can be stored or reused for the next one.
4. 20 on the first (93 ms; 50 take 267) and 10 on the second (89 ms; 20 take 177). Same type of server, about half the speed: measure on the hardware you will use.
5. (a) All 8 held-out ones are refused although the library answers them; their best scores are all below −5. (b) It passes with 5.15, because the page about the batteries of the BX-200 and BX-210 looks like an answer; the model does not notice that there is no BX-220. (c) Cutoff 1.39: on practice it refused 6 of 6 and kept 21 of 32; held out it refused 4 of 6 and kept 22 of 32. So it is a poor test for "no answer".
6. MRR 0.774 to 0.875, first 17 to 18, in five 20 to 24. The first place hardly changed. On practice MRR rose only from 0.751 to 0.787 and embeddings alone had 0.813, so a reranker is not better by nature and has to be measured.
7. (a) 2 × 100 + 2 × 90 = 380. (b) Sorted 20, 30, 90, 100: 2 × 30 + 2 × 100 = 260. (c) To match each score back to its piece, because the order changed.
8. On the held-out questions it scored 0.752, below the reranker (0.875) and below the first search (0.774). It was the best of three tries on 24 questions, so it was partly luck. Choose on one set and report on another that was not used for choosing.
9. Not broken: both texts fit the question and the date is not in the text. It happened in 2 of 6 such questions. Filter or weight by date outside the reranker, or remove the old version.
10. It cannot be answered. The lesson measured the place of the right piece on 24 invented questions, not answers, with one small model; practice and held-out gains differed. It depends on the first search, the questions, the reranker and how many pieces the model reads. Measure recall at the depth, then recall at the number you send, then the answers themselves, on own labelled questions. Wrong if any gain is promised.
11. If reranking made no difference, a split at least this uneven would come up 18% of the time, so it is not proof. Practice points the same way (4 better, 1 worse), which supports some gain; its size is uncertain.
12. BM25 and embeddings each order the 82 pieces and are joined by position; the right piece (leave to care for someone) is at 7. The cross-encoder reads the question with each of the first 10 pieces, so 10 readings, about 45 to 90 ms depending on the machine. One raw score per piece comes out; the right one has −9.22, the highest. Sorted, it goes from 7 to 1, and the other 72 keep their places behind. The first few, for example 5, go into the prompt. With the service down, after a timeout, the order of the first search: the right piece at 7 would miss a prompt of 5.
