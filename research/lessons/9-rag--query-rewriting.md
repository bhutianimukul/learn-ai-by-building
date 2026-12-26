# Claims sheet: 9-rag/query-rewriting

## Fixed before any run (2026-12-26)

Written before the model had answered any prompt of `code/_lib/rewrites.py`.

- **Data.** The 82 pieces and 64 questions of `code/_lib/pieces.py`: 32 practice, 32 held out, 8 of each kind (words, everyday, code, two) in each split.
- **Model.** SmolLM2 1.7B Instruct, greedy, one reply per prompt, at most 110 tokens. A small model: a larger one would write better rewrites, and the lesson says so.
- **Search.** Cosine similarity of recorded all-MiniLM-L6-v2 embeddings, so that every method changes only the query. Hybrid search (fusion with BM25, k = 60) is a second table.
- **Methods.**
  - *as asked*: the question itself.
  - *multi-query*: the question and up to 3 lines of the reply, each searched, the lists joined by reciprocal rank fusion (k = 60).
  - *HyDE*: the whole reply is embedded instead of the question. In the second table BM25 also gets the reply.
  - *HyDE with the question*: the mean of the two embeddings.
  - *split*: up to 4 lines of the reply, each searched. The lists take turns: the best of each, then the second of each, without repeats.
  - A reply without a usable line falls back to the question.
- **Main number.** The share of facts settled by the first 5 pieces (`share`), as a mean over the 32 questions of a split. Beside it: the questions with every fact in the first 5, and MRR of the first right piece.
- **Helped or hurt.** For one question: the share is higher or lower than *as asked*. When it is equal, the question counts as unchanged, and moves of the first right piece are reported apart.
- **When each hurts.** The same numbers per kind (8 questions each, so one question is 12.5 points), and we read every rewrite of every question that got worse, in both splits, and say why.
- **Prompts.** They may change after the practice replies. Each change is listed here with its reason. The held-out job runs once, with the final prompts. No choice is made on it.
- **Cost.** Tokens written and seconds per reply, on one runner with a CPU.

## Prompt changes after the practice run

Practice, first prompts, cosine search, mean share of facts in the first 5 (32 questions): as asked 0.891, multi-query 0.688, HyDE 0.766, HyDE with the question 0.922, split 0.781.

- **What we saw.** The worked example about a public library leaked into the replies: "How do I return a book using SMS?" for pw1, a book loan for pe7, pc1 and pc3 (multi-query), a loan for pe5 and pc1 (HyDE), "Can I keep a book longer?" for pc4 (split). Multi-query also changed codes: BT-7704 became "the old locker code".
- **Changed.** Multi-query and HyDE have no worked example any more. Multi-query says to copy codes, names and numbers exactly.
- **Not changed.** The split prompt, although it leaked once, because its form (one part per line, or the question repeated) mostly held. `read_lines` did not change either: two parts on one line (pt6, pt7) stay one query.
- **Final.** The final prompts were not tried on anything before they were fixed. They run once on practice (`rewrites-practice-final`) and once held out (`rewrites-held`), and do not change after that. The lesson shows the first round too.
- **Second table, made exact.** Hybrid: BM25 and cosine both get each rewrite. For HyDE with the question, BM25 gets the question and the reply as one text, and cosine the mean of the two embeddings.
- No choice between methods is made on the held-out questions. The method we would have picked on practice is HyDE with the question, by the first round. We report how it does.

## Results (each run once; 32 questions per split; mean share of facts in the first 5)

| | practice | held out | held out: helped / hurt |
|---|---|---|---|
| as asked | 0.891 | 0.781 | |
| multi-query | 0.797 | 0.828 | 4 / 3 (he1, hc6, ht5) |
| HyDE | 0.797 | 0.781 | 4 / 4 (he1, he7, hc6, ht2) |
| HyDE with the question | 0.922 | 0.828 | 4 / 2 (he1, he7) |
| split | 0.781 | 0.766 | 0 / 1 (ht8) |

- Every fact in the first 5, held out: 24, 25, 24, 26, 24 of 32. MRR, held out: 0.737, 0.773, 0.721, 0.761, 0.727. Practice MRR: 0.820, 0.755, 0.697, 0.792, 0.688. So on practice HyDE with the question had the best share but a lower MRR than the plain search.
- Per kind, held out (words, everyday, code, two): as asked 0.875, 0.625, 0.75, 0.875; multi-query 1.0, 0.75, 0.75, 0.812; HyDE 0.875, 0.625, 0.75, 0.875; HyDE with the question 0.875, 0.625, 0.875, 0.938; split 0.875, 0.625, 0.75, 0.812.
- Hybrid, practice then held out: as asked 0.891, 0.859; multi-query 0.828, 0.891; HyDE 0.766, 0.734; HyDE with the question 0.859, 0.891; split 0.781, 0.906.
- **Why questions got worse (read by hand).** Multi-query: number dropped (hc6, pc8), made generic ("policy on absences", he1; "policy on vacation leave", pe5), changed speaker (pe4), two of three lines about one part (ht5). HyDE: other topic (pc4, he7, pw1), wrong claim that pulls to a neighbour (he1, pw2, ht2, pt8, hc6), "555-1234" (pe4). Split: refers to a missing part (pe5, ht8, pt6), "Can you please repeat your question?" (pe3), example leaked (pc4), changed the question (pe4, pt5).
- **Made after the held-out replies were read, and called so on the page:** the guard for codes (0.828 practice, 0.859 held out), the split with the question kept, the gate on the best similarity (grid of five cutoffs, picked on practice: 0.35).
- All in `code/9-rag/query-rewriting.py`, except the numbers per kind and most of the MRR values.

## Outside claims (all opened 2026-12-26)

- Gao et al., arXiv 2212.10496 (2022-12-20): "is unreal and may contain false details"; "the encoder's dense bottleneck filtering out the incorrect details". Equation 8: mean of N passages and the query. Prompt for web search: "Please write a passage to answer the question". Table 1, TREC DL19, nDCG@10: BM25 50.6, Contriever 44.5, HyDE 61.3. Table 4: with Flan-T5 (11b) 48.9, with GPT (175b) 61.3. Text read at https://ar5iv.labs.arxiv.org/html/2212.10496.
- Weller et al., arXiv 2309.08541v2: "expansion improves scores for weaker models, but generally harms stronger models"; "eleven expansion techniques, twelve datasets", "twenty-four retrieval models". EACL 2024.
- Rackauckas, arXiv 2402.03367v2: "some answers strayed off topic"; average 34.62 s against 19.52 s over ten runs; answers judged by the author.
- Microsoft, https://learn.microsoft.com/en-us/azure/search/semantic-how-to-query-rewrite (updated 2026-11-17): "uses the original query and the rewritten queries to retrieve search results"; count "between 1 and 10"; preview; `OriginalQueryOnly` when rewrites are unavailable.
- Microsoft, https://learn.microsoft.com/en-us/azure/search/agentic-retrieval-overview (updated 2026-11-23): "break down a complex query into smaller, focused subqueries"; "All subqueries run simultaneously".
- Press et al., arXiv 2210.03350v3: the model "explicitly asks itself (and answers) follow-up questions"; "easily plug in a search engine".
- all-MiniLM-L6-v2, https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2: training data lists PAQ, GOOAQ and Yahoo Answers (Question, Answer) pairs and MS MARCO triplets.

## Could not confirm

- How many passages the HyDE paper samples per query. The lesson says "several".
- That a larger model writes better rewrites for this library. Not tested; the lesson says so.
- The time of the same calls on a hosted model. Not measured.
- That the encoder's training is why HyDE gains little here. It is our explanation and fits Weller et al.; we did not test a second encoder.

## Browser list

1. `<rewrite-lab>`: loads three files, 64 options in four groups, five ways; the board shows the lesson's numbers; error text when `rewrite_replies.py` is missing.
2. 390 px: the five radio buttons wrap, long HyDE passages wrap, the board's five columns fit.
3. The flow `rewrite-steps`: four steps for each way, the question before the last one, "as asked" shows the quiet message, narrow and wide.
4. Keyboard, both themes, reduced motion.
5. All eight cells: each loads ten supplied files, two of them large (110 KB and 212 KB).
6. Three hand notes and the summary note: no text runs out of the frame.
