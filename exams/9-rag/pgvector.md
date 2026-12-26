# Exam: pgvector: vectors in Postgres

Lessons the learner may read: `lessons/9-rag/pgvector.md`, the catch-up cards `content/catchups/embedding.md` and `content/catchups/cosine-similarity.md`, and the case card `instacart-search-in-postgres` in `content/wild.json`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 6 and 9.

## Questions

1. **What moves in.** A team keeps documents and permissions in Postgres and vectors in another store. (a) What does the lesson say is the strongest argument for putting the vectors into Postgres? (b) What happened in step 2 when a person was removed from a team?
2. **Right and slow.** The only vector index is `USING hnsw (embedding vector_cosine_ops)`. For each order, say whether the index can serve it, and why: (a) `ORDER BY embedding <=> q LIMIT 10` (b) `ORDER BY embedding <-> q LIMIT 10` (c) `ORDER BY 1 - (embedding <=> q) DESC LIMIT 10` (d) `ORDER BY embedding <=> q` with no limit. For those it cannot serve, are the rows wrong?
3. **Similarity.** A row has a `<=>` value of 0.25. (a) What is its cosine similarity? (b) Is it nearer or farther than a row with 0.40? (c) Why does `<#>` return a negative number?
4. **Fusion by hand.** Document A is 1st by meaning and not in the word list. Document B is 3rd by meaning and 1st by words. Compute both scores with the constant 60 and name the winner. What happens if somebody writes `1 / (60 + place)` in SQL?
5. **A loud document.** After an import, one help page is the first result for many unrelated questions. The query uses `<#>`. Explain the cause, the numbers in the lesson's experiment, and two ways to prevent it.
6. **Hybrid without effect.** A team ships hybrid search with `plainto_tsquery`. Their evaluation equals that of meaning alone, digit for digit. (a) What is the likely cause? (b) Which count shows it, and what was it in the lesson? (c) What did the OR version change and not change in the lesson's board?
7. **Index size.** Use the lesson's page rule for `m` = 16. (a) How many vectors of 1,024 numbers fit in one page, and how large is the index for 2 million rows? (b) Why is it the same for 1,536 numbers? (c) What does `halfvec` do for 1,536 numbers? (d) Is this a measurement?
8. **The missing page.** A new page is in the table, but no search by meaning finds it. The nightly job selects `WHERE embedded_md5 <> md5(content)`. What is wrong, and what is the fix?
9. **The trap.** How many milliseconds does the hybrid query of step 4 take on a million rows in Postgres with an HNSW index? Give the number, or explain why you cannot, and what you would do.
10. **3,072 numbers.** Your embedding model returns 3,072 numbers. Can pgvector 1.0.0 index them as `vector`? Give two ways out.
11. **Instacart.** (a) What did they have before, and what problem with filtering do they describe? (b) What do they report about speed against FAISS, and about searches with zero results? (c) Does their report show that Postgres suits every search system? Why, or why not?
12. **Trace it.** A person asks "What does error E41 mean?" in a system built like this lesson, with hybrid search whose word query uses AND, and with the team filter of step 2 added to both lists of the step 4 statement. Trace the statement from the question to the five rows. Name each step that can go wrong silently, and what would reveal it.

## Rubric

1. (a) Text, rights and vectors are in one place, so one statement joins them and one transaction changes them. No second store must be told. Stronger than any speed. (b) After one `DELETE`, the next search no longer returned `api-keys`.
2. (a) Yes. (b) No: another distance than the operator class. (c) No: an expression, and descending. (d) No: the README asks for `ORDER BY` and `LIMIT`. The rows are right in all cases: Postgres compares with every row. Wrong if the answer expects an error or wrong rows.
3. (a) 0.75. (b) Nearer: small is near. (c) Postgres scans these indexes in ascending order only, so the inner product is multiplied by −1 to make the best the smallest.
4. A: 1/61 = 0.0164. B: 1/63 + 1/61 = 0.0159 + 0.0164 = 0.0323. B wins. `1 / (60 + place)` divides whole numbers and gives 0 for every row.
5. Its vector is longer than 1, and the inner product grows with length. In the lesson a vector three times as long came first for 10 of 30 questions, and right first answers fell from 23 to 17; `<=>` did not change. Prevent it: a check on `vector_norm(embedding)`, normalising before writing, or `<=>`. Two are enough.
6. (a) The word query joins the words with AND, so most questions match no row. (b) The number of questions with an empty word list: 22 of 30 were empty, 8 had a row. (c) The total stayed at 23 first and 27 in the first three. "Version" questions rose from 6 to 8 and "meaning" questions fell from 7 to 5. Good answers add that 30 questions are few.
7. (a) One per page: 2 million × 8,192 bytes = 16.38 GB. (b) A vector is not split over two pages, and above 948 numbers each fills a page alone. (c) Two per page, so half: 4.10 GB per million, 8.19 GB for 2 million. (d) No. It is arithmetic from the source without the upper layers. `pg_relation_size` gives the real size.
8. A page never embedded has NULL in `embedded_md5`. `NULL <> x` is NULL, so `WHERE` drops the row, and NULL vectors are not indexed. Use `IS DISTINCT FROM`.
9. No number can be given. The lesson ran no Postgres and measured no speed. Do: load your rows, build the index, and time it with `EXPLAIN (ANALYZE, BUFFERS)`; measure recall against an exact run. Wrong if a time is stated.
10. No: `vector` can be indexed up to 2,000 numbers. `halfvec` goes up to 4,000. Or index a shorter form (or bits, up to 64,000) and re-rank with the full vector. Two ways are enough.
11. (a) Word search in Postgres and a separate FAISS service, joined in the application. FAISS could not filter by attributes while searching, so they fetched too many and filtered afterwards, and lost some relevant ones. (b) pgvector was marginally slower for larger retailers and had better recall; searches with zero results fell by 6% in an A/B test. (c) No. These are one company's own numbers, and its word search already ran in Postgres.
12. Embed the question. The filter keeps the rows of the person's teams (a forgotten filter in one of the two lists leaks). By meaning: smallest distance first; with a wrong operator class or an expression it is a silent full scan, shown by `EXPLAIN`; an approximate index can lose rows, shown by comparing with an exact run; a NULL or old vector hides a page, shown by a count or by the hash. By words: `'error' & 'e41' & 'mean'` matches nothing, shown by counting empty lists. Then the shares are added per id: with an empty word list, only the order by meaning is left, in which error-e41 was nearest in step 1 (run there without a filter). Right needs the order and at least three silent faults with their test.
