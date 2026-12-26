# Exam: Assembling a GPT

Lessons the learner may read: `lessons/3-transformer/assembling-a-gpt.md`, and the catch-up cards `content/catchups/embedding.md`, `content/catchups/softmax.md` and `content/catchups/parameters.md`. Nothing else. The learner is a strong software engineer, new to machine learning.

Pass mark: 10 of 12 right, and none wrong on questions 1, 3 and 6.

## Questions

1. **Trace.** A GPT has a vocabulary of 100 symbols, d = 32 and 5 blocks. A text of 7 symbols goes in. Give the shape after the entrance, after block 3, after the final norm and after U.
2. **Rows for what?** Why does the model produce a row of scores for every symbol, when you only want the next one? When do you compute only the last row?
3. **Count.** A model like ours (no biases, no trained numbers in the norms, separate E and U) has 50 symbols, room for 20, d = 10 and 3 blocks. How many trained numbers?
4. **Twice as wide.** You double d and keep everything else. What happens to the numbers of one block, and what to those of E?
5. **Missing information.** The row of the last symbol shows no trace of an earlier symbol. Which part do you suspect, and why only that one?
6. **Too good.** A colleague's GPT has a training loss far below everything you know, after minutes. All shapes are right. (a) What is probably missing? (b) Describe a test that shows it without any training.
7. **Too long.** Users send texts longer than the model's limit, and an index error comes back. (a) Which table causes it? (b) Somebody adds rows to that table, without training. What happens?
8. **It learns anyway.** Someone forgot to add P to a model with 6 blocks. The loss still falls, and the model reacts a little to the order of words. How is this possible? How would you prove the bug?
9. **The first loss.** A new model has a vocabulary of 50,257 and reports a loss of 35 before the first step. What do you expect instead, and what does 35 tell you?
10. **The paper says 117M.** How would you find out how large GPT-2 small is, and what is the result?
11. **Cost of the exit.** In GPT-2 small, how does the work of the output table for one row compare with that of one block? What follows for generating text?
12. **Not in the lesson.** Which names will this model write after it has been trained for ten rounds?

## Rubric

1. (7, 32), (7, 32), (7, 32), (7, 100).
2. In training every row is an exercise: each predicts the symbol after it, and the mask hides the answer. For generating, only the last row is needed, so nanoGPT computes only that one.
3. E 500 + P 200 + 3 × 12 × 100 = 3,600 + U 500 = 4,800.
4. The block: four times as many (12 × d²). E: twice as many (vocab × d).
5. Attention. It is the only step that reads across rows. Everything else works on each row alone.
6. (a) The mask. The model sees the answer. (b) The prefix test: scores for a text and for a shorter beginning of it. The shared rows must be equal.
7. (a) P, the learned positions. No other table contains the length. (b) The code runs, but the new rows are untrained: the model never saw those places.
8. The mask leaks order: in block 1 each symbol has seen a different set of earlier symbols, and later blocks can read that. Proof: a model with one block. Swap two earlier symbols: without P the last row is identical.
9. About log(50257) = 10.82, because a new model gives every token about the same share. 35 means that its scores are too large at the start: it is confidently wrong. Check the start sizes, U first.
10. Compute it from the config: about 124.4 million (124,439,808). The paper's number was wrong, and OpenAI's repository says so.
11. 50,257 × 768 = 38.6 million multiplications, more than five blocks of about 7.1 million each. Compute the scores only for the last row.
12. The lesson cannot say. Its model is untrained and all its predictions are near 5%. The next lesson trains it.
