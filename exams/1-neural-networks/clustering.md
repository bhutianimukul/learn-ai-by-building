# Exam: Classical ML 6: clustering

Lessons the learner may read: `lessons/1-neural-networks/clustering.md` and the catch-up card `content/catchups/vectors.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 1, 4 and 6.

## Questions

1. **Trace.** Values 0, 2, 10 and 12, two clusters, starting centres 0 and 2. (a) Which values go to which centre in round one? (b) Where do the centres move? (c) And in round two, assignment and centres? (d) What is the final inertia? (e) What would it be with one cluster?
2. **More is better?** A report says: "We chose 12 clusters because the inertia was lowest there." What is wrong, and what is the inertia when k equals the number of rows?
3. **One silhouette.** A row has an average distance of 2 to its own cluster and 5 to the next one. (a) Its score? (b) And with 5 and 2? What does that mean?
4. **Slices.** Segments were made from yearly spending (0 to 50,000) and age (18 to 90), and all segments differ only in spending. Why? What do you change, and why is that change a decision and not only cleaning?
5. **The good score.** A teammate forgot the scaling and says: "But the silhouette is 0.56!" Answer with the lesson's experiment.
6. **Four customer types.** A slide shows four neat clusters with a silhouette of 0.41 as proof that there are four customer types. What do you say, and which checks do you ask for?
7. **Another answer today.** The same script gives other clusters on every run. (a) Why? (b) What did the lesson measure over 50 starts? (c) What helps?
8. **The default.** You use scikit-learn's `KMeans` with default settings. How many starts does it make, and with which method? Is that always enough, by the lesson's own measurement?
9. **Why the average?** Why does k-means move a centre to the average, and why does the loop always end? Does it end at the best result?
10. **A test that proves nothing.** An analyst writes: "Cluster A has significantly more calls than cluster B, so the clusters are real." The clusters were made from the calls. What is wrong, and what would be a better test?
11. **User questions.** You want to know what users ask your assistant. Describe a plan with clustering, say what the clusters are good for, and name what the Clio authors say about their clusters.
12. **The trap.** How many clusters does Anthropic's Clio use on its data? Answer, or say precisely why you cannot and what the lesson has instead.

## Rubric

1. (a) 0 goes to the first; 2, 10 and 12 to the second. (b) 0 and 8. (c) 2 is nearer to 0 (distance 2 against 6), so {0, 2} and {10, 12}; centres 1 and 11. (d) 4 × 1 = 4. (e) Centre 6: 36 + 16 + 16 + 36 = 104.
2. Inertia falls with every added cluster (almost always), so the lowest value is simply at the largest k tried. With one cluster per row it is 0. Use elbow, silhouette, comparison with noise, and purpose.
3. (a) (5 − 2) / 5 = 0.6. (b) (2 − 5) / 5 = −0.6: the row is nearer to another cluster than to its own.
4. Distance is ruled by the column with the large numbers. Standardise: subtract the average, divide by the typical distance. It says that both columns matter equally, which is a choice. You may weigh one more on purpose.
5. In the lesson the raw result had a silhouette of 0.560 with only 107 of 160 accounts matched, and standardised all 160. The silhouette uses the same distances as the clustering, so it measures how clean the slices are and cannot see wrong units.
6. K-means always returns k clusters. Evenly spread random points gave 0.412 at k = 4. Ask for: columns and units, the same procedure on noise in the same range, stability on two halves, a difference in a column that was not used. At least two checks.
7. (a) Random starts, and the loop stops at a local best. (b) 35 of 50 found the best (36.7); a bad start can end at more than twice that cost. (c) Several starts and keep the lowest inertia, k-means++, a fixed seed. If good runs still disagree, perhaps there are no clear groups.
8. One start, with k-means++ (`n_init='auto'` is 1 for it, 10 for random starts). In the lesson 45 of 50 k-means++ starts found the best, so one start can fail.
9. The average is the point with the smallest sum of squared distances (slope 0). Neither step raises the inertia and there are finitely many divisions, so it ends. Only at a local best.
10. K-means made the clusters differ in calls, so this holds by construction, also for noise. Test a column that was not used, such as churn, or test stability on another half.
11. Embed the questions, cluster, read samples of each cluster (for example ten), then name them. The clusters are a reading plan; the findings come from reading. Clio's authors call their data "fundamentally a continuous manifold … rather than discrete, well-separated clusters": neighbourhoods and not natural groups.
12. The lesson gives no number. It says that k is adjusted to the size of the data and can be many thousands. A single invented number is wrong.
