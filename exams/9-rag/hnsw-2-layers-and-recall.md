# Exam: HNSW 2: layers, and speed against recall

Lessons the learner may read: `lessons/9-rag/hnsw-2-layers-and-recall.md` and the catch-up cards `content/catchups/vectors.md` and `content/catchups/python-comprehensions.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 3, 5 and 8.

## Questions

1. **Draw the pyramid.** An index with M = 8 gets 32,000 notes. (a) How many would you expect on layers 1, 2 and 3? (b) A note has the draw 0.01. On which layers does it stand? (c) What decides the draw?
2. **Trace a search.** Describe what happens to one question in an index with the layers 4, 44 and 400 and `ef` = 10. Say where each part begins, how long the list is on each layer, and which layer decides what is returned.
3. **Friday afternoon.** Recall must go up today, and a rebuild takes six hours. Which of `M`, `ef_construction` and `ef` can you use, what will it cost, and in which case will it not help?
4. **Throw the layers away.** A colleague wants to drop the upper layers, because "they are only 12% of the entries and our 200-note test is faster without them". What did the lesson measure at 200, 800 and 3,200 notes, and what do the layers do and not do?
5. **The cheap build.** Someone built the index with `ef_construction` = 4 and plans to make up for it with `ef`. What happened in the lesson at `ef` 160, what is the explanation, and what did the cheap build save?
6. **Pick a point.** The measured rows are: ef 10 → 0.93 for 50, ef 20 → 0.97 for 80, ef 40 → 0.985 for 130, ef 80 → 0.99 for 230. (a) Which do you take for a target of 0.97? (b) And for 0.995? (c) Your target is 0.98 and the questions you measured with are the ones you tuned on. What do you do before you ship?
7. **Missing rows.** A page asks for 100 results and gets 40. No filter, millions of rows, an HNSW index. What is the likely cause, and what are two ways out?
8. **Size it.** Five million vectors with 768 numbers each, M = 16. Compute the size with the lesson's formula. Then a colleague proposes M = 8 to save memory. How much does it save, and what would you propose instead?
9. **Build order.** In `add`, the note's level is 1 and the index has layers 0 to 3. What happens on each layer? What must happen in addition when a note arrives with level 5?
10. **0.955.** The report says recall@5 is 0.955. A product manager says: "So every user sees 95% of the right answers." What did the lesson find when it looked at the single questions, and when does it matter?
11. **They say the H is useless.** A blog post cites a 2024 study: the hierarchy brings nothing. What did the study find, for which data, what did the lesson measure itself, and what can you honestly conclude?
12. **Which defaults for us?** You have two million product descriptions with 1,536 numbers each. A manager asks you for the best M and ef, today, from the lesson. Answer, or say exactly why you cannot and what you would do.

## Rubric

1. (a) About 4,000, 500 and 62 (divide by 8 each time). (b) Layers 0, 1 and 2: 0.01 is below 1/64 ≈ 0.0156 and not below 1/512 ≈ 0.002; −ln(0.01)/ln(8) ≈ 2.2, rounded down 2. (c) Chance, when the note arrives. It does not depend on the note's place.
2. Start at the fixed start note on the top layer. Walk with a list of 1 to the nearest of the 4. Go down to the same note among the 44, again with a list of 1. Go down to the bottom with all 400 and walk with a list of 10. Results come from the bottom layer only. Right needs the start on top, the hand-over of the found note, and list 1 against ef.
3. Only `ef`. It costs comparisons, so latency, for each search. It does not help when the links are bad (built with too little care), or when the curve is flat below the target. Then only a new build with larger `ef_construction` or `M` helps.
4. With layers against one layer: 43 and 40 at 200, 49 and 63 at 800, 60 and 120 at 3,200. Recall was 1.0 each time. The layers keep the way short when the collection grows. They do not improve the answer. A test with 200 notes shows the one case where they cost. Right needs the direction change with size.
5. Recall 0.725 for 161 comparisons, where the careful build has 1.0 for about half (82). New notes chose bad links, keep them, and later notes search over these links. A longer list walks over the same bad roads. Saved: about 18,000 distances instead of 74,000 in the build. Good: other sets of notes ended between 0.825 and 1.0, so the damage varies.
6. (a) ef 20, 80 comparisons: 0.97 counts, and it is the cheapest that is good enough. (b) None. Look at the build (`ef_construction`, `M`), or measure a longer list first. (c) Check ef 40 on questions that were not used for tuning, and leave a margin. In the lesson ef 10 had 0.995 on the 40 tuning questions and 0.983 on 80 others.
7. `ef` is shorter than k: the list holds only 40 (pgvector's default), and results are limited by it. Raise `ef` to at least 100, better above, or use a scan that goes on (pgvector 1.0 turns it on by default for HNSW). Right needs the cause and both ways out, or one of them plus the version remark.
8. 5,000,000 × (768 × 4 + 2 × 16 × 4) = 5,000,000 × 3,200 = 16.0 GB. With M = 8: 3,136 bytes each, 15.68 GB, so 0.32 GB or 2% saved. Propose smaller vectors (product quantization), because the numbers are 96% of the size. Right needs 16 GB and the conclusion.
9. Layers 3 and 2: only pass through, with a list of 1. Layers 1 and 0: look for neighbours with the list `ef_build`, choose links, store them both ways. With level 5: linked on layers 3 to 0, then the new layers 4 and 5 are opened with this note alone, and it becomes the start of all searches.
10. At 0.955 (M = 4, ef 10): 32 of 40 questions got all five, 7 missed one and 1 missed two. So the average is not what each user sees. It matters when one particular passage is needed; less when five similar results are shown. Fetching more and reranking is a second chance.
11. The study: on larger datasets with many numbers per vector, a flat graph kept all the benefits with less memory. The lesson: on a map with two numbers the layers clearly paid at 800 and 3,200. With 16 numbers they saved some comparisons at 800, and at 3,200 one layer had worse recall in three sets of invented, grouped notes. Conclusion: the layers' value depends on the data and is debated; the bottom layer and its links do most of the work; measure. Wrong if one side is declared simply right.
12. Cannot be answered. The lesson used 400 to 3,200 invented notes with 2 or 16 numbers. It gives starting points only: defaults such as M 16, and hnswlib's remark that vectors with many numbers may need 48 to 64 for high recall. Do: 100 real questions, exact answers, curves for a few M and ef, a target first, a check on other questions. Wrong if a pair is given as "best".
