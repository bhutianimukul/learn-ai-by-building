# Exam: Matrices

Lessons the learner may read: `lessons/1-neural-networks/matrices.md`, the lesson before it, `lessons/1-neural-networks/vectors-and-dot-products.md`, and the catch-up cards `content/catchups/dot-product.md`, `content/catchups/vectors.md` and `content/catchups/numpy-shapes.md`. Nothing else. The learner is a strong software engineer who has forgotten school maths.

Pass mark: 10 of 12 right, and none wrong on questions 3, 5 and 9.

## Questions

1. **Two readings.** The matrix is `[[1, 3], [2, 0]]` and the vector is `[2, 1]`. (a) Compute the result by rows. (b) Compute it by columns. (c) Where does `[0, 1]` land?
2. **A black box.** A function takes 3 numbers and returns 2. You are told that it is a matrix. f([1,0,0]) = [1, 4], f([0,1,0]) = [0, 2], f([0,0,1]) = [5, 0]. (a) Write the matrix. (b) What is f([1, 1, 1])? (c) Later you learn that f also has a bias. What was wrong with your method, and how do you repair it?
3. **Order.** The code says `y = A @ B @ x`, with `x` a column. (a) Which matrix touches `x` first? (b) A teammate swaps A and B "since multiplication is symmetric". Give the lesson's counterexample with numbers. (c) What may the teammate change freely?
4. **Shapes.** Which of these fit, and what comes out? (a) (4, 3) @ (3, 2). (b) (4, 3) @ (2, 3). (c) (1, 768) @ (768, 50304). (d) (10, 64) @ the transpose of (10, 64).
5. **It runs, and it is wrong.** A layer with a 768 × 768 weight gives nonsense after a port from another framework. No error is raised. (a) Your first suspicion? (b) Why was there no error? (c) The unit test uses the identity matrix and passes. Why, and which test do you write?
6. **Deeper is better.** A teammate stacks 20 linear layers without anything between them and sees no gain over one. (a) Explain. (b) What do you add, and why does it help? (c) The lesson shows a tiny example that works only with it. Which function does it compute?
7. **Count.** A layer takes 512 numbers and returns 2,048. (a) Its weight shape in PyTorch. (b) Number of weights, and of biases. (c) Multiplications for one token.
8. **The bill.** A is (2000, 2000), B is (2000, 2000), and v is (2000, 1). (a) Multiplications for (A B) v and for A (B v). (b) Is the result the same? (c) May you conclude that the second is exactly that many times faster on your machine?
9. **The trap.** "What does row 7 of nanoGPT's `c_attn` matrix ask of a token, and what is its largest number?" Answer.
10. **Thin pair.** Instead of training a 1,000 × 1,000 matrix, somebody trains a (1000, 4) and a (4, 1000) matrix. (a) How many numbers each way? (b) What is the shape of the product, and what is lost? (c) Which known method uses this idea, and what does it do with the original matrix?
11. **Lookup.** (a) Write the fetch of row 2 from a table with 4 rows as a matrix product. (b) Why does no program compute it like that? (c) What is the view good for?
12. **Follow one word.** `cat` is the row `[2, 1, 0]` in X. Follow it through the lesson's layer (`W = [[2, 1, -1], [0, 1, 1]]`, bias `[0, 10]`), then through ReLU. Then say where queries, keys and values come from in nanoGPT, and how all attention scores are computed at once, with shapes for T words, where each query and each key has d numbers.

## Rubric

1. (a) 1×2 + 3×1 = 5 and 2×2 + 0×1 = 4: `[5, 4]`. (b) 2×[1, 2] + 1×[3, 0] = [5, 4]. (c) `[3, 0]`, the second column.
2. (a) `[[1, 0, 5], [4, 2, 0]]`. (b) [6, 6]. (c) The bias is in every answer, so it went into every column. Call f on [0, 0, 0] first, which gives the bias, and subtract it from the other answers. 4 calls.
3. (a) B. (b) Stretch then turn sends [3, 1] to [-1, 6]. Turn then stretch sends it to [-2, 3]. (c) The brackets.
4. (a) (4, 2). (b) Does not fit: 3 and 2 differ. (c) (1, 50304). (d) (10, 10).
5. (a) The weight is transposed: stored "in first" where the code expects "out first". (b) It is square, so all sizes fit. (c) The identity matrix is the same when transposed. Test with sizes that all differ, or with a matrix that is not symmetric, against one known input and output.
6. (a) A chain of matrices is one matrix, so 20 layers can do exactly what one can. (b) An activation function between the layers, such as ReLU. It bends, which no matrix can, so the layers no longer melt into one. (c) The absolute value: 3 for both 3 and −3.
7. (a) (2048, 512). (b) 1,048,576 weights and 2,048 biases. (c) 1,048,576.
8. (a) 8,000,000,000 + 4,000,000 = 8,004,000,000 against 8,000,000. (b) Yes. (Tiny rounding differences may be mentioned.) (c) No. The count ignores memory and hardware.
9. The lesson does not say. It gives the matrix's shape and its count, 768 in and 2,304 out. Its values come from training and no model was opened. A row is a question to the input, but what it asks has no name. Wrong if an answer invents a number or a meaning.
10. (a) 1,000,000 against 8,000. (b) (1000, 1000). Everything passes through 4 numbers, so the output can move in at most 4 independent directions: rank 4 at most. (c) LoRA. It freezes the original and adds the product of the thin pair to it.
11. (a) `[0, 0, 1, 0]` as a matrix with one row, times the table. (b) It would do rows × columns multiplications to copy one row. Reading the row is enough. (c) It shows that the table is a layer like others, so it can be trained like others, and it can be shared with the last layer.
12. W gives [5, 1]. With the bias [5, 11]. ReLU changes nothing, since both are positive. In nanoGPT one matrix, 768 in and 2,304 out, makes query, key and value, cut into three pieces of 768. All scores: `Q @ K.T`, (T, d) @ (d, T) gives (T, T). Row i, column j is how much word i looks at word j.
