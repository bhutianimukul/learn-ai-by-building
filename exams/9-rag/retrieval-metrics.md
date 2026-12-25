# Exam: Measuring 1: recall@k, MRR, nDCG

Lessons the learner may read: `lessons/9-rag/retrieval-metrics.md`, the catch-up cards `content/catchups/eval-basics.md`, `content/catchups/python-slicing.md` and `content/catchups/python-zip-enumerate.md`, and the case-study card `dropbox-dash-relevance-labels` in `content/wild.json`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 9.

## Questions

1. **By hand.** A question has two relevant documents, p and q. The search returns x, p, y, z, q. Give recall@1, recall@3, recall@5 and the reciprocal rank.
2. **Which k?** Your assistant passes 5 documents to the model. A colleague shows recall@50 = 0.99 and wants to ship. What do you say, and what do you ask for?
3. **nDCG by hand.** Labels: a = 2, b = 1. The search returns b, a. (log2(3) = 1.58.) (a) Compute DCG, the ideal and nDCG@2. (b) Now the search returns b, x. What is nDCG@2, and what would the buggy version of the lesson's exercise say? (c) What is the bug?
4. **Two winners.** Search A puts the right document at positions 1, 1, 1, 9. Search B puts it at 2, 2, 3, 3. (a) Compute recall@3 and MRR for both. (b) Name one product for which you would choose A and one for B.
5. **The new search lost.** Labels come from the first three results of the current keyword search. A new search by meaning scores lower. (a) Give two separate reasons why this comparison is unfair. (b) What did the lesson's own experiment show? (c) What should be done?
6. **Two points better.** On 30 questions search B has recall@3 of 0.900 and search A 0.833. (a) How many questions is that? (b) What would you look at next? (c) On "right document first" the split was 9 to 4. What does the sign test say, and what does that allow you to claim?
7. **Precision.** Every question in your set has exactly one relevant document. A manager is alarmed that precision@5 is 0.19. What is the highest value it could have, and what do you report instead?
8. **A question with no answer.** Your set contains "Who won the football match yesterday?" and no document answers it. What happens in `recall_at_k`, and how should such questions be handled?
9. **The trap.** The lesson's search by meaning has recall@3 of 0.900. What share of the 30 questions will a chat model answer correctly with it? Give the number, or explain precisely why you cannot and what the lesson lets you say.
10. **The label rule.** Two labellers disagree about an outdated refund policy: one gives it 0 and the other 1. (a) What happens to nDCG when all outdated pages move from 0 to 1, as the lesson measured, and what happened to the searches? (b) What would a team that optimises the second number be rewarded for? (c) What should have existed before labelling began?
11. **Clicks.** Why did Dropbox not use clicks as its labels, and which experiment of the lesson shows the same kind of problem? How did they get labels in volume, and how did they check them?
12. **Cumulative trace.** You are given a new search for the handbook. Describe the whole evaluation: what you need before you start, how you choose k, which metrics you compute and what each one adds, how you compare with BM25, and three things that must stand beside the final numbers.

## Rubric

1. Recall@1 = 0, recall@3 = 0.5, recall@5 = 1, reciprocal rank = 0.5 (p at position 2; q does not matter).
2. The model never sees documents 6 to 50, so recall@50 does not describe the product. Ask for recall@5, the number of questions and the size of the collection, and a baseline (a silly search or BM25). Wrong if 0.99 is accepted.
3. (a) DCG = 1/1 + 2/1.58 = 2.26 (accept 2.26 to 2.27); ideal = 2/1 + 1/1.58 = 2.63; nDCG = 0.86. (b) 1/2.63 = 0.38; the buggy version says 1.0. (c) It takes the best order of the returned documents as its ideal, so a missing answer is forgiven. The ideal must come from all labels.
4. (a) A: recall@3 0.75, MRR (3 + 1/9)/4 = 0.78. B: recall@3 1.0, MRR (0.5 + 0.5 + 0.333 + 0.333)/4 = 0.42. (b) A where people take only the first result, such as a voice assistant; B where the next step reads three documents, such as a chat model.
5. (a) Documents nobody judged count as wrong, even if they are right; and questions that the old search failed were dropped, which removes its failures. (b) On the 25 questions kept, BM25 had recall@3 of 1.00 and meaning 0.88, while on all 30 meaning led by 27 to 25. (c) Pool the top results of all searches, hide which search they came from, judge by a rule, and keep the questions nobody answered. BEIR's TREC-COVID numbers are a bonus.
6. (a) Two. (b) Which questions changed, in both directions (5 to 3 here), by group. (c) About 0.27: equally good searches would split 13 questions that unevenly about 27 times in 100, above the usual 5. So it is not proven that B is better on "first"; it is a reason to go on and to collect more questions.
7. 1/5 = 0.20, so 0.19 is almost perfect. Report recall@5, and MRR or nDCG for the order.
8. The list of relevant documents is empty, so it divides by zero: `ZeroDivisionError`. Do not count it as 0 or 1 by accident. Keep these questions in a separate list and measure how often the system says that it has nothing.
9. It cannot be answered: no chat model ran, and the metrics judge the search and not the answer. The lesson allows this: in 27 of 30 questions the labelled document reaches a model that reads three documents; in 3 it does not, so answers based on the right document cannot be expected there. The model may still be wrong with the right document. Wrong if 90% is given as the share of correct answers.
10. (a) On the five questions concerned nDCG@3 rose from 0.60 to 0.71 (BM25) and from 0.82 to 0.88 (meaning). The searches did not change. (b) For serving outdated pages. (c) A written labelling rule with the hard cases in it.
11. Clicks are "incomplete, influenced by existing rankings, and unevenly distributed". That is like experiment 2: what the old search showed decides what gets labelled. People labelled a small internal set; a language model was tuned to agree with them, measured by mean squared error (0 to 16) on a 1 to 5 scale, and then labelled in volume, offline.
12. Needs: real or realistic questions with labels made by a rule, from all searches compared, including hard ones. k = the number of documents the next step reads. Recall@k (did it arrive), MRR or nDCG@k (order; nDCG with graded labels). Run BM25 on the same questions, count wins and losses per question, look at groups, apply the sign test. Beside the numbers: k, the number of questions, and the list of changed questions (also accepted: where the labels came from, the baseline). Right needs k tied to the product, a per-question comparison and at least two of the three.
