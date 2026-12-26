# Exam: Vectors and dot products

Lessons the learner may read: `lessons/1-neural-networks/vectors-and-dot-products.md` and the catch-up cards `content/catchups/vectors.md` and `content/catchups/dot-product.md`. Nothing else. The learner is a strong software engineer who has forgotten school maths.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 9.

## Questions

1. **By hand.** *a* is `[4, 3]` and *b* is `[1, 7]`. (a) Compute the dot product. (b) How long is the shadow of *b* on *a*? (c) What becomes of both numbers when *a* is doubled to `[8, 6]`?
2. **The colleague's claim.** "The dot product measures similarity, so a vector always scores highest with itself." Give a counterexample with numbers, and say what the score mixes.
3. **Three signs.** For *a* = `[4, 3]`, the scores of three vectors are 50, 0 and −25. What does each sign tell you about the direction? A teammate reads 0 as "the opposite meaning". Answer.
4. **Read the symbols.** A paper says: score = Σ qᵢkᵢ / √d. Write it as Python for two lists `q` and `k`, and say in words what each part is.
5. **One search, one winner.** The same document comes first for almost every query. Scores are raw dot products. (a) What do you check first? (b) What is the fix? (c) Why does attention not use the same fix?
6. **A quiet bug.** One key was stored with 767 numbers instead of 768. The scoring function uses `zip`. (a) What happens? (b) How would you catch it? (c) Which mix-up can no size check catch, and what do you store against it?
7. **A new query.** The keys are the lesson's: `the [0, 0, 0]`, `tired [0, 0, 2]`, `cat [2, 1, 0]`, `slept [0, 1, 0]`. The query is `[0, 1, 3]`. (a) Give the four scores. (b) Which word wins? (c) Without computing softmax: about how is the share divided, and what will the output be close to? The values are `[0, 0]`, `[0, 3]`, `[4, 0]`, `[0, 2]`.
8. **Why the root.** Random vectors with 64 numbers get a typical score of about 8. (a) What do you expect for 256 numbers, and for 1,024? (b) Why does it not grow four times when the size grows four times? (c) What goes wrong in softmax without the division?
9. **The trap.** "How large are the scores that GPT-2 gives `cat` when it reads `slept` in this sentence, and does it look at `cat` most?" Answer.
10. **Explain a score.** A score is 5, from a query `[2, 1, -1]` and a key `[2, 1, 0]`. (a) Split it by position. (b) Can you do the same with a real embedding of 768 numbers, and what would you learn from it? (c) What would it mean if one position dominated every score?
11. **A half-normalised index.** All documents were divided by their length. The queries were not. (a) Is the ranking for one query right? (b) A rule says "show only results above 0.5". What happens? (c) How do you repair it?
12. **Follow the word.** Trace how `slept` gets its new vector and how a model then chooses the next token. Name the vector operation at each step, and one place where this lesson simplified.

## Rubric

1. (a) 4×1 + 3×7 = 25. (b) 25 / 5 = 5. (c) The dot product doubles to 50. The shadow stays 5.
2. For example `[2, 1]` scores 5 with itself and 8 with `[4, 0]`. The score mixes how well the directions match with both lengths. Any correct counterexample counts.
3. Positive: roughly the same way. Zero: a right angle, nothing to do with each other. Negative: against. Opposite would be negative, so the teammate is wrong.
4. `sum(x * y for x, y in zip(q, k, strict=True)) / math.sqrt(len(q))` or the same with an index. Σ is a loop that adds, i the position, d the number of numbers in the vector. `strict=True` is not needed for a pass.
5. (a) The lengths of the vectors. (b) Divide by the lengths, best once when storing, so that the score is the cosine. (c) The model learned the lengths of its keys and can use them to say that a word matters. Dividing them away would remove that.
6. (a) `zip` stops at the shorter list, so a number comes back and the last position is ignored. No error. (b) `strict=True`, an assert when storing, or NumPy's `@`, which refuses. (c) Two models with the same vector size. Store the model's name with each vector.
7. (a) 0, 6, 1, 1. (b) `tired`. (c) Nearly everything goes to `tired`, since 6 is far above 1. The output is close to `[0, 3]`. An exact share (about 0.984) is not required.
8. (a) About 16 and about 32. (b) Positive and negative products partly cancel, so the typical size grows with the root of the size. (c) Large differences between scores give nearly all the share to one word by chance, and the gradients become tiny, so training hardly moves.
9. The lesson does not say. All its vectors were invented by hand and no model ran. The lesson's 5 and 0.975 are not GPT-2's. Wrong if a number is given as a fact about GPT-2.
10. (a) 4 + 1 + 0. (b) The arithmetic works, but nobody knows what a position means, so it names a position and explains nothing. (c) A sign of a scaling problem.
11. (a) Yes. The query's length multiplies every score alike. (b) The limit is wrong: a long query passes too much, a short one too little. (c) Normalise the queries as well.
12. Dot product of the query of `slept` with every key. Softmax makes shares. Each value is scaled by its share, and all are added. The result is added to the word's own vector. After the last layer: dot product of the final vector with one stored vector for each token, giving logits, then softmax and a choice. Simplified, one of: invented numbers with named positions, no division by √d, no hiding of later words, very small vectors.
