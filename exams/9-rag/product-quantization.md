# Exam: Product quantization, shrink the vectors

Lessons the learner may read: `lessons/9-rag/product-quantization.md` and the catch-up cards `content/catchups/embedding.md`, `content/catchups/vectors.md` and `content/catchups/python-comprehensions.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 10.

## Questions

1. **Encode by hand.** Use the two codebooks of the lesson: piece 1 has [1, 0], [0, 1], [0.5, 0.5], [−1, 0]; piece 2 has [1, 0], [0, 1], [0, 0], [0.5, 0.5]. Give the code of [0.1, 0.8, 0.6, 0.5], the rebuilt vector and the squared error.
2. **Look up by hand.** The query is [1, 0, 0, 1]. (a) Write the table. (b) What distance does it give for your code of question 1? (c) What is the exact squared distance to the original vector? (d) Why do they differ?
3. **A memory plan.** 2 million vectors of 768 numbers, 4 bytes each. 48 pieces, 8 bits per piece. Compute the memory of the exact vectors, the codes and the codebooks, and the factor saved on the vectors.
4. **Only 128?** A colleague says: "8 codebooks of 16 centroids are 128 centroids, so all your vectors collapse onto 128 points." Correct them with a number.
5. **0.69 is too low.** With 4-byte codes recall@10 is 0.69. Raise it without a longer code. Describe the two stages, give the recall of the lesson for 50 candidates, and name two costs. Why should you not copy the number 50?
6. **The first week.** The codebooks were trained on the first 64 documents, which come from only 3 of the 25 groups. (a) What happens when documents of other groups are added, and is anything reported? (b) How large was the damage in the lesson, on the invented vectors and on the real embeddings? (c) What do you log?
7. **More pieces do not help.** The first two of eight pieces hold 90% of the squared length. Why does PQ do badly here? Which simple change did the lesson make, with what result, and why did it not change the exact distances?
8. **Rounding or PQ?** You have 16 bytes per vector, later 4. Compare the two methods with the lesson's numbers for both sizes and say what you would choose.
9. **Which half is guilty?** An index with IVF and PQ has recall 0.70. When all cells are visited, it has 0.78. The same cells with uncompressed vectors, at the normal setting, give 0.90. How much does each part lose, and what do you repair first?
10. **The trap.** Your company has 10 million embeddings of 1,536 numbers. You choose 96 pieces of 8 bits. What recall@10 will you get? Answer with a number, or explain why you cannot and what you would do.
11. **After the deploy.** Since this morning the search returns results that look random. No errors are logged. Yesterday somebody trained new codebooks. Explain what happened, why nothing raised an error, and how to prevent it.
12. **Cumulative trace.** 500 vectors of 32 numbers, 8 pieces of 16 centroids, one query, k = 10, 50 originals are read again. Go from the query to the answer. Give the number of multiplications for the table, the number of lookups, the multiplications for the second reading, the bytes per code, and the recall before and after. Compare with exact search, and say what must still be stored.

## Rubric

1. Piece 1: squared distances 1.45, 0.05, 0.25, 1.85, so entry 1. Piece 2: 0.41, 0.61, 0.61, 0.01, so entry 3. Code [1, 3], rebuilt [0, 1, 0.5, 0.5], error 0.05 + 0.01 = 0.06.
2. (a) [[0, 2, 0.5, 4], [2, 0, 1, 0.5]]. (b) 2 + 0.5 = 2.5. (c) 0.81 + 0.64 + 0.36 + 0.25 = 2.06. (d) The table measures the distance to the rebuilt vector. With a wrong code from question 1, accept a consistent sum in (b).
3. Exact: 2,000,000 × 3,072 bytes = 6.144 GB. Codes: 48 bytes each, 0.096 GB. Codebooks: 256 × 768 × 4 = 786,432 bytes, about 0.0008 GB. Factor 64. Wrong if the codebooks are multiplied by the number of pieces.
4. Each piece chooses on its own, so there are 16⁸, about 4.3 billion, rebuilt vectors. 128 is what is stored, not what can be described.
5. Fetch 50 candidates by code, read their original vectors, sort by exact distance, keep 10. Recall 0.99. Costs: the originals must be stored somewhere, and each query reads 50 of them (slow from a disk). 50 was a tenth of that collection. Test the number on your own.
6. (a) They are encoded far from every centroid, the distances get worse, and there is no error or warning. (b) Invented: 0.590 against 0.695, error 0.48 against 0.26. Real: 0.700 against 0.702, no real difference. (c) The mean error of newly added vectors; when it climbs, train again and encode everything again. Both results are needed.
7. Each piece costs the same bits. Two pieces with almost all the information get 2 of 8 numbers, and pieces with almost nothing get the rest. Deal the numbers out to the pieces: 0.465 to 0.760. The same reordering is applied to vectors and queries, and a sum does not depend on the order. OPQ (a learned rotation) is an extra.
8. 16 bytes: rounding 0.92, PQ 0.935, 3 neighbours in 200, no real difference, so the simpler rounding is a good choice. 4 bytes: 0.59 against 0.69, PQ is better, with a second reading of originals. A measurement on own data belongs to the answer.
9. PQ: 1.00 − 0.78 = 0.22. Skipped cells: 1.00 − 0.90 = 0.10. PQ loses more, so repair it first: read originals again, or use longer codes. Visiting more cells cannot pass 0.78.
10. It cannot be answered from the lesson. Its numbers come from 500 invented vectors and 384 embeddings of 384 numbers with 4-bit pieces. The size can be given: 0.96 GB instead of 61.44. For recall: take own queries, compute the true neighbours with exact search on a sample, build, measure, with and without the second reading. Wrong if a recall is promised.
11. Old codes are read with new codebooks. A code is a list of small whole numbers, valid for any codebook of the same size, so nothing fails. Store a codebook version with the codes and refuse a mismatch; after training, encode everything again and measure recall before switching.
12. Table: 8 × 16 × 4 = 512 multiplications. Lookups: 500 × 8 = 4,000, with additions. Sort, take 50. Second reading: 50 × 32 = 1,600 multiplications. Take 10. 4 bytes per code instead of 128. Recall 0.69 before, 0.99 after. Exact search: 16,000 multiplications, recall 1.00. Stored: codes, codebooks and the originals.
