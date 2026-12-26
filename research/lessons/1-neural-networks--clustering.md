# Claims sheet: 1-neural-networks/clustering

Written 2026-12-26. Every page below was opened on that date and read as plain text, unless the last section says otherwise.

## Where the numbers come from

The 160 accounts are made up in `code/_lib/four_kinds.py`, with four planted kinds. Every number is asserted in `code/1-neural-networks/clustering.py`. No library and no language model was run.

## Claims and sources

| Claim in the lesson | Quote | Source |
|---|---|---|
| Inertia, its limits | "It responds poorly to elongated clusters, or manifolds with irregular shapes. Inertia is not a normalized metric: we just know that lower values are better and zero is optimal." | https://scikit-learn.org/stable/modules/clustering.html |
| Silhouette | "a: The mean distance between a sample and all other points in the same class. b: The mean distance between a sample and all other points in the next nearest cluster." | same |
| Its range | "The best value is 1 and the worst value is -1. Values near 0 indicate overlapping clusters."; "only defined if number of labels is 2 <= n_labels <= n_samples - 1" | https://scikit-learn.org/stable/modules/generated/sklearn.metrics.silhouette_score.html |
| One start by default | "init='k-means++', n_init='auto'"; "10 if using init='random' or init is a callable; 1 if using init='k-means++'" | https://scikit-learn.org/stable/modules/generated/sklearn.cluster.KMeans.html |
| k-means++ bound | "E[φ] ≤ 8(ln k + 2)φOPT"; k-means "generates arbitrarily bad clusterings" | Arthur and Vassilvitskii 2007, https://theory.stanford.edu/~sergei/papers/kMeansPP-soda.pdf |
| Cost never rises | "the total error φ is monotonically decreasing, which ensures that no clustering is repeated" | same |
| Clio's pipeline | "groups these facets into similar clusters (using text embeddings and k-means)"; "all-mpnet-base-v2 … 768-dimensional embeddings"; "Each cluster is given a descriptive title and summary using a model, which examines sample conversations" | https://arxiv.org/abs/2412.13678 |
| No natural borders | "k-means works surprisingly well for identifying neighborhoods in what is fundamentally a continuous manifold of conversation types, rather than discrete, well-separated clusters" | same |
| k is a setting | "The number of clusters k is a key parameter that we adjust based on the size of the dataset. In practice, k can be quite large, including many thousands of clusters."; "we unfortunately cannot provide our precise values for k" | same |

## Could not confirm

- The PDF of The Elements of Statistical Learning did not download today, so nothing is quoted from it. It is listed as a resource only.
- The gap statistic paper: title, authors and year come from Crossref. The PDF on an author's page gave no readable text. The lesson says that we looked up only title and authors.
- The table of other methods (DBSCAN, hierarchical, Gaussian mixture) follows scikit-learn's overview. None of them was run, and the page says so.

## Browser list

1. `<cluster-bench>`: all four selects, k = 1 (no silhouette) and k = 8, raw units, both widths and themes. The centre numbers must be readable on the accent colour.
2. The flow `rounds-of-k-means` for start 1 (3 rounds), start 2 (9 rounds) and k = 1; the centres should move; the question at round 1.
3. Seconds in Pyodide for step 4, Harder 1 and Harder 2 (each 0.5 to 1.5 seconds in terminal Python).
4. The table made of spaces in the summary note: do the columns line up in the handwriting font?
