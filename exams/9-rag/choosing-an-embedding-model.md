# Exam: Choosing an embedding model

Lessons the learner may read: `lessons/9-rag/choosing-an-embedding-model.md`, the catch-up cards `content/catchups/embedding.md`, `content/catchups/cosine-similarity.md` and `content/catchups/reading-a-benchmark-claim.md`, and the card `swiggy-small-embedding-models` in `content/wild.json`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 3 and 9.

## Questions

1. **The scoreboard argument.** A colleague says: "E5 is 5.5 points ahead of MiniLM on MTEB, so let us switch tonight." Say what the scoreboard is good for, what the lesson found on its own practice questions, and what a switch costs besides money.
2. **Apply the rule.** On 32 practice questions a challenger places 7 better, 1 worse and 24 equal. The chance of such a split with a fair coin is 0.070. (a) How many questions count? (b) What does the lesson's rule decide? (c) What would it decide for 1 better and 9 worse, chance 0.021?
3. **Who won?** Your manager asks: "So which of the three models is best for our handbook?" Answer in three sentences, with the numbers of practice and held out that matter.
4. **Compute.** Four questions have the right piece at places 1, 2, 4 and 1. Give the MRR. A new model gives 1, 1, 5 and 1. How many questions are better, worse and equal?
5. **Cut by hand.** Cut the vector [3, 4, 12] to 2 numbers the right way. Show both steps. What is no longer true if you skip the second one, and how much did skipping it change the ranking in the lesson?
6. **Two models, one trick.** To save memory, a teammate keeps the first 64 numbers of every vector. For Nomic and for MiniLM, say what happened on practice and why they differ. Is 64 safe for Nomic?
7. **The quiet cutoff.** After a move from MiniLM to E5 the assistant never says "I don't know" any more. Search results look good. Explain, with the lesson's numbers, and give the fix.
8. **The missing prefix.** A bug drops `query: ` from the questions sent to E5. (a) What does the model's page say? (b) What did the lesson measure for E5 and for Nomic? (c) Why is a quality score a poor alarm for this bug, and what is a better one?
9. **The trap.** How much better would `voyage-4-large` do than MiniLM on the lesson's 32 held-out questions? Give the answer, or explain why you cannot.
10. **Two bills.** A library has 3 million pieces of 500 tokens. The model costs $0.02 per million tokens and gives 1,536 numbers per vector. Compute the cost of embedding once and the gigabytes of vectors at 4 bytes per number. What changes if you cut to 512, and when may you do that?
11. **How large a test?** A challenger wins 6 to 2 on 32 questions. About how many questions does the lesson say you need at this ratio, why that number, and why might even that fail?
12. **From start to end.** You run a German-language help centre and may not send documents outside your company. Walk through the choice, from shortlist to production. Say what rules models out before any score, what you measure, how you decide, and what you store with the vectors. What happens to E5 small in your first step, and why?

## Rubric

1. A scoreboard makes a shortlist: it averages other texts, and no model wins on all tasks. On the lesson's practice questions E5 was better on 6, worse on 5, equal on 21. A switch means embedding every piece again, a second index or a switchover, and a new cutoff. Needs the first two and one cost.
2. (a) 8. (b) Keep the old model: 0.070 is not below 0.05. (c) Keep it: the split is rare, but the new model is worse. All three needed.
3. Must say that no winner was shown. Practice: MiniLM 0.814, E5 0.830, Nomic 0.864. Held out: 0.737, 0.859, 0.830. Both challengers lean ahead, neither passes the test on either half, and they swap order. By the rule MiniLM stays. Wrong if one model is named the best without that limit.
4. (1 + 0.5 + 0.25 + 1) / 4 = 0.6875. Better 1 (2 to 1), worse 1 (4 to 5), equal 2.
5. Keep [3, 4], length 5, so [0.6, 0.8]. Without it a dot product is no longer a cosine and cutoffs are wrong. The ranking hardly moved: MRR 0.825 against 0.824 for Nomic at 64.
6. Nomic: 0.864 to 0.824, 3 better and 3 worse. MiniLM: 0.814 to 0.645, 1 better and 13 worse. Nomic was trained with the loss on the first numbers too (Matryoshka), MiniLM was not. Not clearly safe: on held out Nomic fell from 0.830 to 0.762, and from 29 to 26 in the first five. 256 showed no loss there.
7. E5's scores in this library run from 0.69 to 0.92, so an old cutoff such as 0.35 passes all 2,624, where MiniLM let 146 through. The order is still right, so search looks fine. Choose a new cutoff on your own questions, and store it with the model's name.
8. (a) The prefix is needed, otherwise performance drops. (b) E5: 0.830 to 0.821 on practice, 0.859 to 0.820 held out, none better, 2 and 3 worse. Nomic: down from 0.864 to 0.822, but up from 0.830 to 0.851. (c) The effect is within the noise of 32 questions, and nothing raises an error. Assert the start of every string that is sent.
9. It cannot be known from the lesson. No hosted model was run. The lesson gives its price ($0.12 per million tokens) and nothing about its quality on these questions. Any number fails.
10. 1,500 million tokens × $0.02 = $30. 3,000,000 × 1,536 × 4 = 18.4 GB. At 512: the same $30 (the price is per token) and 6.1 GB, if the model is trained for cutting.
11. About 96: 12 to 4 has a chance of 0.077, 18 to 6 has 0.023, so three times 32. It is an average case. The real split of 96 new questions may come out less even or more even than expected.
12. Rule out first: language (German), licence, input length, no hosted models, time per query. Then take two or three from a scoreboard that covers the language, run them on your own labelled questions, compare in pairs with the cheapest, with a rule fixed before, and confirm on held-out questions. Store the model's name and version, and the cutoff. E5 small goes out at once: its page says that it works for English texts only (the lesson's shortlist step asks for the language; a learner who says "check its language first" also passes).
