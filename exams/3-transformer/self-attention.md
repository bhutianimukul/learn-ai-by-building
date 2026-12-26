# Exam: Self-attention, queries, keys and values

Lessons the learner may read: `lessons/3-transformer/self-attention.md`, the lesson before it, `lessons/3-transformer/attention-the-idea.md`, and the catch-up cards `content/catchups/dot-product.md`, `content/catchups/softmax.md`, `content/catchups/numpy-matmul.md` and `content/catchups/slope-by-nudging.md`. Nothing else. The learner is a strong software engineer, new to machine learning.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 9.

## Questions

1. **Three roles.** Say in one line each what a query, a key and a value are for, and how a word gets them.
2. **By hand.** `W_Q` is `[[1, 0], [0, 2]]` and `W_K` is `[[0, 1], [1, 0]]`, both (out, in). Word A has the vector `[1, 0]`, word B has `[0, 1]`. (a) Give both queries and both keys. (b) Give the 2 × 2 table of scores. (c) Which word does B look at most, if nothing is hidden?
3. **Shapes.** A text has 10 words with 512 numbers each. Queries and keys have 64 numbers, values have 32. Give the shapes of W_Q and W_V (out, in), Q, the table of scores, and the output.
4. **Longer text.** The same head now reads 20 words. (a) Which shapes change? (b) How do the parameters change? (c) What happens to the work for the scores?
5. **Loaded weights.** You load a trained head into your own code. All shapes fit, no error, and `slept` now looks at `tired` instead of `cat`. (a) Name a likely cause. (b) Why did no test on shapes find it? (c) What do you compare?
6. **Saving parameters.** A colleague uses one matrix for queries and keys. (a) What is always true for the table of scores then? (b) What does that say about language? (c) In the lesson's experiment without any matrices, whom does `cat` look at, and why?
7. **The heat map.** A picture shows that `slept` gives itself 0.11 and `tired` 0.04. Somebody concludes that its own word matters more. Use the values of the lesson to answer.
8. **Double it.** (a) What changes for `slept` if the value of `cat` is doubled? (b) What changes if the key of `cat` is doubled, from `[3, 0]` to `[6, 0]`?
9. **The trap.** "In a trained model, does the first number of a query mean 'a living thing'?" Answer, and use the two training runs of the lesson.
10. **The dictionary.** Compare `d[key]` with attention. What does attention return if no key fits, that is, if all scores are 0? What does a factor of 10 on the scores do in the lesson's example?
11. **The formula.** Match softmax(QKᵀ/√dₖ)V to the lesson's functions. Which piece did the lesson's head leave out, and what would it have changed for `slept`?
12. **A new sentence.** The head reads "the old grey bird sang", with the vector `[1, 1, 0]` for `bird` and `[0, 0, 2]` for `old`. (a) Compute the query of `bird` and the key of `old`, with `W_Q = [[-1, 1, 1], [1, 0, 0]]` and `W_K = [[1, 1, 0], [0, 0, 1]]`. (b) Their score? (c) Why did this work without new numbers in the matrices, when the lesson before would have needed new scores?

## Rubric

1. Query: what I look for. Key: what I can be found by. Value: what I hand over. Each is one learned matrix times the word's own vector.
2. (a) Queries: A `[1, 0]`, B `[0, 2]`. Keys: A `[0, 1]`, B `[1, 0]`. (b) Row A: 0, 1. Row B: 2, 0. (c) A.
3. W_Q (64, 512). W_V (32, 512). Q (10, 64). Scores (10, 10). Output (10, 32).
4. (a) Q, K, V and the output get 20 rows, and the table becomes 20 × 20. (b) Not at all. (c) Four times as much.
5. (a) W_Q and W_K are swapped. (A square matrix without its transpose is also accepted.) (b) Both have the same shape. (c) The scores or outputs for one known sentence, against the original program.
6. (a) It is symmetric (before the future is hidden). (b) A would care about B exactly as much as B about A, and language is not like that. (c) Itself, 0.987. No vector fits it as well as its own copy: the score is 5.
7. The value of `slept` is `[0, 0]`, so its 0.11 brings nothing. `tired` has the value `[0, 4]`, so 0.04 brings 0.16. Shares show where a head looked, not what it took.
8. (a) The shares stay. It receives more: about 6.48 instead of 3.24 in the first place. (b) The score goes from 3 to 6, so the share of `cat` rises and all others fall.
9. No. The labels are a gift of the lesson. Two training runs ended with opposite signs in W_Q and W_K and gave the same shares. Only query and key together mean something.
10. `d[key]` needs an equal key and returns one value or fails. Attention returns a mix of all values. With all scores 0 it returns the plain average. With a factor of 10 the best key wins completely and it acts like a dictionary: `[4, 0]`.
11. QKᵀ is `score_table`, softmax with hiding is in `attend`, times V is the last product. Left out: the division by √dₖ, 1.41 here. `slept` would give `cat` 0.67 instead of 0.81. (The mask is not in this formula.)
12. (a) Query of `bird`: `[0, 1]`. Key of `old`: `[0, 2]`. (b) 2. (c) The matrices make queries and keys from whatever vectors come in, so the scores are computed for each text. Typed scores belong to one sentence.
