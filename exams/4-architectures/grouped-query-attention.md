# Exam: Grouped-query attention

Lessons the learner may read: `lessons/4-architectures/grouped-query-attention.md`, the lesson before it, `lessons/4-architectures/why-attention-is-expensive.md`, and the catch-up cards `content/catchups/dot-product.md`, `content/catchups/softmax.md` and `content/catchups/model-size-and-memory.md`. Nothing else. The learner is a strong software engineer, new to machine learning.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 7.

## Questions

1. **Why these two.** Why does GQA share keys and values, and not queries?
2. **What shrinks?** A model with 24 query heads goes from 24 to 6 KV heads. Say for each whether it changes, and by how much: the KV cache, the number of scores, W_Q, W_K.
3. **Find the group.** 32 query heads, 4 KV heads, neighbours in a group, counted from 0. Which KV heads do the query heads 0, 7, 8 and 30 use?
4. **Memory.** A model has 40 layers, 40 query heads, 10 KV heads, 100 numbers per key and 2 bytes per number. (a) How many bytes does one token need in the cache? (b) How many would it be without sharing?
5. **The port.** You load a trained GQA model into your own code. All shapes fit, the cache has the right size, and the text is poor. What do you suspect first, why is there no error, and which test finds it?
6. **By hand.** Two heads with one row each: `[2, 0]` and `[4, 6]`. You convert to one KV head as the paper does. What is the new row?
7. **The shortcut.** To save memory, a colleague changes `num_key_value_heads` from 32 to 8 in the config of a finished model. What happens? What would a correct conversion need? Use the lesson's toy numbers to say why averaging alone is not enough.
8. **First token.** After a change to a model with GQA, users still wait equally long for the first token of a long prompt, but the text then comes faster. Is something broken? Explain.
9. **How far down?** From the lesson's calculation with 32,768 tokens: 9.45 ms with 32 KV heads, 5.61 with 8, 4.48 with 1. Why does the last step save so little? What did the GQA paper find for quality at 8 and at 1?
10. **Measured, not saved.** You built GQA with 2 of 4 KV heads. The output is right, but the cache is as large as before. What is the likely mistake?
11. **Trace.** Follow one new token through one layer of a model with 32 query heads and 8 KV heads: what is computed, what is stored, what does query head 13 read, and how many scores does the token need for each earlier token?
12. **Beyond the lesson.** How much worse would Llama 3.1 8B answer if it had been trained with 1 KV head instead of 8?

## Rubric

1. Keys and values of all old tokens are kept in the cache and read again for each new token. A query is used once and is gone. So only sharing keys and values saves memory and reading.
2. Cache: 4 times smaller. Scores: the same. W_Q: the same. W_K: 4 times smaller (W_V too).
3. A group has 8 heads: 0, 0, 1, 3.
4. (a) 2 × 40 × 10 × 100 × 2 = 160,000 bytes. (b) 4 times as much: 640,000.
5. The rule that assigns query heads to KV heads: in turn (0, 1, 0, 1) and not neighbours (0, 0, 1, 1). All KV heads have the same shape, so any assignment runs. Compare the scores with those of the original program for a few prompts.
6. The average: `[3, 3]`.
7. The weights no longer fit (W_K and W_V have the shape for 32), so loading fails or gives nonsense. A correct conversion averages the heads of each group and then trains further; the paper used 5% of the original training. In the toy, averaging raised the loss from 0.04 to 2.55, and 30 more steps brought it back to 0.04, because the queries had learned to fit their own old keys.
8. No. Prefill is limited by arithmetic, and all scores are still computed. Decode is limited by reading from memory, and the cache to read is smaller.
9. The weights must be read in any case (4.32 ms), and with 8 KV heads most of the cache is already gone. The paper: 47.1 on average with 8 KV heads and 46.6 with 1, against 47.2 for full multi-head.
10. The keys and values were repeated for every query head before they were stored. Store once per KV head and repeat, or look up the group, when reading.
11. 32 queries, 8 keys and 8 values are computed. The 8 keys and values are stored. Query head 13 reads KV head 3 (13 divided by 4, rounded down). 32 scores for each earlier token, one for each query head. Then each query head mixes the values of its group.
12. The lesson does not say. It quotes results for T5 models, which are built differently, and its toy says nothing about the quality of a language model. One would have to train and test it.
