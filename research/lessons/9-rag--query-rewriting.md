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

None yet.

## Could not confirm

Filled in with the lesson.
