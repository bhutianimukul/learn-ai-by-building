# Exam: Classical ML 7: dimensionality reduction

Lessons the learner may read: `lessons/1-neural-networks/dimensionality-reduction.md` and the catch-up cards `content/catchups/dot-product.md` and `content/catchups/vectors.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 4, 6 and 9.

## Questions

1. **By hand.** The lesson's machine B sits at `[-4, -2]` from the average, and the best direction is `[0.894, 0.447]`. (a) What is its shadow? (b) How much of B is lost? (c) Machine C at `[-1, 2]` gets the shadow 0. What does that mean for telling C, D and E apart afterwards?
2. **The covariance table.** The table of the five machines is `[[6.8, 2.4], [2.4, 3.2]]`. (a) What do 6.8 and 3.2 say? (b) What does the positive 2.4 say? (c) The best direction has a spread of 8. What share is kept, and which two numbers make the denominator?
3. **One multiplication.** Multiply the table of question 2 with `[2, 1]` and with `[-1, 2]`. What is special about both results, and what does that explain about how fast power iteration settled?
4. **The better score.** A teammate removes the standardising step. The share kept by two directions rises from 97.5% to 99.96%, and the teammate calls it an improvement. What happened in the lesson's fleet, and what do you answer?
5. **A changed unit.** Overnight, a metrics team starts reporting requests per minute in place of per second. Your PCA is fitted on raw values each morning. What does the lesson say happens, and what is the fix?
6. **The hidden outage.** You draw 60 machines on two components that keep 97.5% of the spread. One machine is broken and nobody sees it on the map. (a) Why can that happen? (b) Give the lesson's numbers for its place on the map and in the lost part. (c) What would you alert on?
7. **Five customer types.** A slide shows a t-SNE plot with five islands. The speaker says: "Type 1 is our largest group, types 1 and 2 are the most different, and there are exactly five types." Judge each of the three claims.
8. **The first step of t-SNE.** In the exercise, one group was 10 times as wide as the other. (a) What were the average bell widths, and what is the consequence for the plot? (b) What happened to the share across the gap when the gap grew from 100 to 1,000, and what does that mean?
9. **The trap.** Your index holds one million embeddings of 1,536 numbers. You use PCA to store 256 numbers each. What recall@10 will search have afterwards? Give the number, or say precisely why you cannot and what the lesson does let you say.
10. **Offline good, online bad.** A model uses two PCA scores. Offline it does well. The live service computes averages and spreads on the rows of each request batch. (a) What is wrong? (b) What should be saved at training time? (c) Why is t-SNE from scikit-learn not usable in this place at all?
11. **A very wide table.** You have rows of 1,536 columns. (a) How many cells does the covariance table have? (b) How can you do a round of power iteration without it? (c) After about how many rounds would building the table have paid off?
12. **Cumulative trace.** Follow one new machine from its five raw metrics to a decision "looks normal" or "look at this one", using only what the lesson builds. Name each saved number that is used and say where the lesson stops.

## Rubric

1. (a) About −4.47 (`-4 × 0.894 − 2 × 0.447`). (b) Nothing: B lies on the line. (c) All three have the same number, so they cannot be told apart. Their difference was in the part lost.
2. (a) The variance of CPU and of memory: average squared distance from the average. (b) The two tend to be high in the same machines. (c) 80%, 8 out of 6.8 + 3.2 = 10. Wrong if the 2.4s are added to the total.
3. `[16, 8]`, 8 times the input, and `[-2, 4]`, 2 times the input: both are stretched and not turned (eigenvectors with eigenvalues 8 and 2). Each round the second part shrinks to a quarter relative to the first, so after 5 rounds it is down by a factor of about 1,000.
4. In raw units, requests (spread 23,850) and open files (17,728) dwarf CPU (102), so the two directions are nearly those two columns alone. The share is high because the largest columns were kept, and CPU, network and memory are nearly absent. A high share is no proof of a good map: the units decide it. Keep standardising. Wrong if the answer accepts 99.96% as better.
5. The first direction becomes requests and nothing else, though the machines did not change. Fix: standardise. A good answer adds that averages, spreads and directions should be fitted once and saved, and that a unit change then needs a new fit.
6. (a) The share is an average over all rows. The map keeps the shared pattern, and a fault breaks that pattern, so it goes to the part dropped. (b) Place 16 of 60 by distance on the map; first in what was lost, 1.33 against 0.33 for the next and 0.12 on average. (c) The reconstruction error. All three parts needed.
7. Largest: not supported, island size means nothing in t-SNE (the count of points can be counted in the data, which a good answer may say). Most different: not supported, distances between islands may mean nothing. Exactly five: a hypothesis only, since clumps can come from settings, and even from noise. Repeat with other settings and test in the original columns.
8. (a) 0.48 and 4.77: ten times as wide, so shares inside the groups come out the same and the size of a group is gone from the data. (b) From about 1e-30 to 0 after rounding: both mean "not a neighbour", so how far is lost at this perplexity.
9. No number. The lesson ran no search on reduced embeddings. It lets you say that storage falls from 6.1 GB to 1.0 GB at 4 bytes a number, and that recall must be measured on your own queries before and after. Wrong if any recall figure is given.
10. (a) The live rows are scaled with other numbers than the training rows. (b) The averages, spreads and directions, fitted on training rows, as one versioned file. (c) It offers `fit_transform` and no `transform`: a new row has no place on an old map.
11. (a) About 2.4 million (1,536²). (b) Two passes over the rows: a score per row, then a dot product of each column with the scores, then cut to length 1. (c) About 768 rounds.
12. Subtract the saved averages, divide by the saved spreads, take a dot product with each of the two saved directions, rebuild the five values from the two scores, add up the squared differences, and compare with what is usual (average 0.12 in the fleet, 1.33 for the broken one). The lesson stops at the threshold: it gives no rule for one and points to anomaly detection. A good answer says the data was made up, so these numbers cannot be reused.
