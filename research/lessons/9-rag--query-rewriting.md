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

## Could not confirm

Filled in with the lesson.
