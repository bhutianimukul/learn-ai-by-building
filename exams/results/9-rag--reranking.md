# Exam result: Better RAG 2: reranking

Run on 2026-12-26. Zero-knowledge learner, lesson only.

**Score: 12 right, 0 partly, 0 wrong. Pass** (mark: 10 of 12, none wrong on 2, 5 and 10).

The changes below came after this run. The exam has not been run again.

1. Right.
2. Right. The places 42 and 2 were given under (a) and (b); (c) gave the wider measurement.
3. Right. About 2 h 57 min from 5.3 ms; the rubric's "roughly three hours" is the same.
4. Right.
5. Right.
6. Right. One side remark misquoted "right piece first five times" as "in the first five"; the sentence was reworded.
7. Right.
8. Right.
9. Right.
10. Right. Said why no number can be given.
11. Right.
12. Right. Said the lesson fixes no number of pieces for the prompt; the lesson now says "say 5".

## What was changed

- "Often third or eighth" now says the best piece is not always first.
- "The reranker helps" is limited to the 24 held-out questions.
- "Is 7 against 2 proof?": both counts compare with the joined first search; on practice, embeddings alone did better.
- Experiment 1: on practice it dropped one read piece from depth 10 up, not "one or two".
- Depth 10 against 82: about the same MRR, one piece fewer in the first five.
- The join comparison: the reranker's 0.807 is at depth 82.
- Training: the wrong passages came from BM25's first 1,000.
- The idea: an example number of pieces for the prompt.
- The "first five times" sentence.

## Outside claims

Opened on 2026-12-26: Nogueira and Cho, Anthropic, Cohere, the model's page, and Jacob et al. The numbers and quotes used by the lesson hold. Elastic and Sentence Transformers were not reopened.

The practice moves (4 better, 1 worse) were checked against the lesson's code, which passes its own checks.
