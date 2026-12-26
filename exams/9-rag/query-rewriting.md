# Exam: Better RAG 3: query rewriting

Lessons the learner may read: `lessons/9-rag/query-rewriting.md` and the catch-up card `content/catchups/cosine-similarity.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 10.

## Questions

1. **By hand.** Splitting gives two searches. Their lists are [a, b, c, d] and [c, a, d, b]. (a) Write the list after taking turns. (b) A question has 3 rewordings, and one of them repeats the question. How many searches should multi-query run, and what goes wrong if it runs one more?
2. **The strange source.** An assistant answers "The University Depot is at 123 Main Street" and names no document. The team uses HyDE. (a) What happened? (b) How do you prove it? (c) Does this mean that HyDE cannot find the right page? Use the lesson's example.
3. **A sum for an average.** A colleague says: "To search with the average of two embeddings, I need both vectors." You have only the similarities of each text with every piece. Why is that enough, and what property of the vectors does it need?
4. **The helpdesk.** Multi-query goes live. Questions such as "30 lockers are offline, whom do I call?" get worse. (a) What did the model do? (b) The prompt already says to copy numbers. What do you add? (c) Name something that your addition does not protect.
5. **One example.** A teammate adds a worked example to the rewriting prompt of a small model. What happened when the lesson did this? Give both numbers of questions hurt, and say how you would notice it in production.
6. **Read the table.** On practice, HyDE with the question was the best way. Give the held-out numbers for it, for the plain search and for multi-query. Is it proven that HyDE with the question is the best way? Use the counts of helped and hurt.
7. **Is that time gone?** Explain why splitting moved the right piece from place 1 to 67. What change removed every loss from splitting, and what did that change cost in the lesson's questions?
8. **Save the calls.** A team rewrites only when the best similarity is below 0.35. On practice this kept the full gain with 3 calls. What happened on the held-out questions, and why is it wrong to switch to 0.55 now?
9. **Which first?** Your search uses embeddings only, and users complain about it. A manager wants HyDE next week. What do you try first, and which numbers of the lesson support you? What do you warn about these numbers?
10. **The trap.** How much will HyDE improve your company's search, where a large hosted model writes the passages? Give the number, or explain precisely why you cannot, and what you would measure.
11. **Two studies.** The HyDE paper reports a jump from 44.5 to 61.3. The lesson found 0.781 before and 0.781 after. Give two reasons, both from the lesson, why both can be true. Which general finding by Weller et al. fits?
12. **Cumulative trace.** Trace "My kid has a fever, do I still get my salary if I stay with them?" through HyDE with the question: what the model gets and writes, what is embedded, how the pieces are ordered, where the right piece was and where it ends, what goes into the answer prompt, and what the user gets if the rewriting model does not answer in time.

## Rubric

1. (a) a, c, b, d. (Row 1: a, c. Row 2: b, a: a is there. Row 3: c is there, d. Row 4: both there.) (b) 3: the question and the two different rewordings. A repeated text gives the same list twice, which then counts double in the fusion.
2. (a) The made-up passage went into the answer prompt, or was shown. It is only a search key. (b) Print the final prompt: only retrieved pieces may be in it. (c) No. In the lesson exactly this false passage moved the right piece from place 7 to place 1.
3. The similarity with the average is (d·a + d·b) divided by numbers that are the same for every piece, so ordering by the sum gives the same order. It needs vectors of length 1, so that the recorded similarities are the dot products.
4. (a) It dropped the deciding detail: "Who do I call for help with locker issues?" has no 30 and no offline. (b) A check in code: drop each rewording that lost a code or number of the question, and keep the question itself. (c) Names, or numbers written as words.
5. The example leaked: a question about SMS came back as one about returning a book. It hurt 10 of 32 practice questions, against 3 with the prompt without an example. Nothing crashes, so log the rewrites and read them, or search the log for words of the example.
6. 0.828, 0.781 and 0.828. Not proven: it ties with multi-query, helped 4 and hurt 2, and a split at least that uneven comes up 69% of the time by chance. The gain is one and a half questions of 32.
7. The one line that came back was "Is that time gone?", without the flu and the vacation that "that" pointed at. Keeping the question among the searches removed every loss. It also removed every gain.
8. 5 calls and no gain: 0.781, the same as without rewriting. It rescued one question and lost one. 0.55 looks better only because we have seen the held-out results. Choosing by them turns them into practice questions, and a new held-out set would be needed.
9. Hybrid search. On the held-out questions it lifted the share from 0.781 to 0.859, more than any of the four rewrites with embeddings alone (at most 0.828), and needs no model call. Warn: 32 invented questions, and on practice hybrid gave the same 0.891 as before. Also collect the real failing questions first.
10. It cannot be answered. The lesson measured one small model, one embedding model and 64 invented questions, and did not test a large model. It depends on the search you have, the model's knowledge of the domain and the questions. Measure on own labelled questions: share of facts in the first k, helped and hurt, against the plain and the hybrid search, plus the added time. Wrong if any gain is promised.
11. Any two: the paper's embedding model was trained without labelled questions and answers, while the lesson's was trained on many such pairs; the paper used a 175-billion-parameter model (with 11 billion the score was only 48.9) and the lesson a 1.7-billion one; the paper averages several passages. Weller et al.: expansion improves weaker retrieval models and generally harms stronger ones.
12. The model gets the question and an instruction to write a handbook passage. It writes one about sick employees whose "salary will be withheld". The passage and the question are embedded, and each piece gets the sum of its two similarities. The right piece, about caring for a child, was at 5 and ends at 7, so it is not in the first five. Only the first five real pieces go into the prompt, never the passage. After the timeout, the search runs with the question as asked, and here that would have been better.
