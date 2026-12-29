# Exam: Why full attention is expensive

Lessons the learner may read: `lessons/4-architectures/why-attention-is-expensive.md` and the catch-up cards `content/catchups/dot-product.md` and `content/catchups/softmax.md`. Nothing else. The learner is a strong software engineer, new to machine learning.

Pass mark: 10 of 12 right, and none wrong on questions 1, 4 and 6.

## Questions

1. **Two kinds of work.** Name the two kinds of work in a layer. What happens to each when the text becomes 3 times as long?
2. **Count.** One head has queries and keys with 10 numbers. The text has 100 tokens. The program computes the whole table. How many multiplications do (a) the scores and (b) the mixing need?
3. **The crossing.** A layer has width 1,000 and computes the whole table. (a) At which length do pairs and weights cost the same? (b) Is such a layer closer to linear or to quadratic at 500 tokens?
4. **Out of memory.** A program stores the score tables. It has 32 heads and 2 bytes per number, and it runs out of memory in one layer at about 16,000 tokens. The team buys GPUs with four times the memory. About how long can the texts be now? What would you change instead?
5. **Row by row.** Why can a row of the table be thrown away after use, and does the result change? What happens to the peak memory and to the number of multiplications?
6. **The report.** A colleague doubled the prompt from 500 to 1,000 tokens, saw twice the cost, and writes "our model is linear, so 128,000 tokens cost 128 times as much as 1,000". What is wrong, what does the lesson calculate for this case, and how should they test?
7. **The cache.** Someone says "with a KV cache, attention is linear". In what sense is this right, and in what sense wrong? Use the numbers for 24 letters.
8. **The exponent.** Reading 8,000 tokens takes 2 seconds, 16,000 take 6 seconds. What is the exponent, roughly, and what does it tell you? (log2 of 3 is about 1.58.)
9. **Heads.** A model doubles its number of heads and keeps its width. What happens to the multiplications for pairs, and what to the memory of stored tables?
10. **FlashAttention.** Your team switches to it. Which bill gets smaller, is the answer of the model different, and does the number of scores change? Why could it be faster although it does not compute less?
11. **Blocks.** Softmax needs the total of a whole row. How can you still read the keys in blocks? Name what is kept between blocks, and what must happen when a new block has a higher top score.
12. **Beyond the lesson.** By how many milliseconds does FlashAttention shorten the first token of Llama 3.1 8B at 100,000 tokens on your GPU?

## Rubric

1. Work per token (each token through the weights) and work per pair (scores and mixing). 3 times and 9 times.
2. (a) 100 × 100 × 10 = 100,000. (b) The same, 100,000.
3. (a) n = 6 × width = 6,000 tokens. (b) Closer to linear: pairs are 500 / 6,000, about 8% of the weights' part.
4. About 32,000: four times the memory gives twice the text, the root. Better: do not store the table, compute it row by row or in blocks.
5. Only its own word needs it: scores, shares, mix. The result is the same. Peak memory falls from n² to n cells (4,096 to 64 in the lesson). The multiplications halve only because the hidden half is skipped (32,768 to 16,640), and they still grow with the square.
6. At this length the pairs are about 4% of the work, so the test measured the linear part. The lesson gets 764 times, not 128. Test at the length that will be used.
7. Right for a single step: the new token looks once at each old one. Wrong for the whole text: 2,400 scores one by one with the cache, the same as in one pass, and it grows with the square. Without a cache 20,800, growing towards a cube.
8. log2(6 / 2) = about 1.58. Between linear and quadratic: the part for pairs is already large, and the exponent will rise with longer texts.
9. The multiplications stay the same (twice the heads, half the size). The memory for tables doubles, because each head has its own table.
10. The memory. The result is exact, so the same. The number of scores stays quadratic. It is faster because it moves less data between the GPU's main memory and the chip, and this transport took longer than the arithmetic.
11. Keep the top score, the sum of the powers and the sum of powers times values. With a new top, both old sums shrink by exp(old top − new top). Divide by the total only at the end.
12. The lesson does not say, and it did not run FlashAttention or Llama. It quotes one number of the paper, up to 7.6 times on GPT-2, which must not be carried over. The answer is to measure.
