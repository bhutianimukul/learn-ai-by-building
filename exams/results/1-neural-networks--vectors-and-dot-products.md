# Exam result: Vectors and dot products

Date: 2026-12-26. Zero-knowledge learner, lesson only.

**Score: 10 right, 2 partly, 0 wrong. Pass** (mark: 10 of 12, none wrong on 2, 5 and 9).

1. By hand: right.
2. The colleague's claim: right.
3. Three signs: right.
4. Read the symbols: right.
5. One search, one winner: right.
6. A quiet bug: right.
7. A new query: partly. Scores and winner right. The learner was unsure how softmax divides the share, because the lesson did not say.
8. Why the root: right.
9. The trap (GPT-2's scores): right, answered "not taught".
10. Explain a score: right.
11. A half-normalised index: right.
12. Follow the word: partly. Stopped at the logits, because the lesson did not say how the next token is picked.

## Changed in the lesson after the exam

- Step 4 now says what softmax computes, and that a small lead takes a large share.
- "The next word" now says that softmax turns the logits into shares and that the token is picked using them.
- nanoGPT is now described as a program that can train and run GPT-2, not as a version of GPT-2.

The two additions were not examined again.

## Outside claims checked against their sources

The paper's description of attention and its reason for dividing by √dₖ, the nanoGPT lines and default sizes, Python's note on `zip`, 3Blue1Brown's description of the dot product, and that NumPy refuses `@` on sizes that do not match. All hold. A sentence-transformers page also confirms that some embedding models are tuned for the dot product and give embeddings of different lengths.
