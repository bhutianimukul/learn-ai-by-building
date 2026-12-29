# Claims sheet: 5-training/test-set-leakage

Written 2026-12-26. Pages were downloaded and read as text on that date.

## Where the data comes from

The rows are the made-up rows of `code/_lib/hundred_rows.py`, the copies are made by `code/_lib/copy_pool.py` with a fixed seed. The splits and the two small models (a nearest-row look-up and naive Bayes) are in `code/_lib/split_audit.py`. All numbers are asserted in `code/5-training/test-set-leakage.py`. The JavaScript port rebuilds the same pool and splits; 3,571 values were compared with the Python (the pool, and nine splits with their answers and flags): no difference.

## Claims and sources

| Claim in the lesson | Quote | Source |
|---|---|---|
| 60 to 70% of answers, 30% of questions | "60-70% of test-time answers are also present somewhere in the training sets"; "30% of test-set questions have a near-duplicate paraphrase in their corresponding training sets" | https://arxiv.org/abs/2008.02637, abstract. The body gives 58-71% and 28-34% |
| BART 26.5, 67.6, 0.8 on Natural Questions | Table 4, row BART, Open Natural Questions: 26.5 total, 67.6 question overlap, 10.2 answer overlap only, 0.8 no overlap | same, read at https://ar5iv.labs.arxiv.org/html/2008.02637 |
| Look-up 26.7 and 0.0 | Table 4, row Nearest Neighbor, Dense: 26.7, 69.4, 7.0, 0.0 | same |
| 17 fields, 329 papers | "17 fields where errors have been found, collectively affecting 329 papers" | https://arxiv.org/abs/2207.07048, abstract |
| Civil war prediction | "all papers claiming the superior performance of complex ML models compared to LR models fail to reproduce due to data leakage" | same |
| GroupKFold | "a variation of K-fold which ensures that the same group is not represented in both testing and training sets" | https://scikit-learn.org/stable/modules/cross_validation.html |
| Split first | "Always split the data into train and test subsets first, particularly before any preprocessing steps." | https://scikit-learn.org/stable/common_pitfalls.html |
| Overlap in other language tasks (resource only) | "We identify leakage of training data into test data on several publicly available datasets" | https://arxiv.org/abs/2102.01818, abstract |

## Could not confirm

- Chapter 8 of Chip Huyen's book, named in the plan, was not read, so the lesson does not cite it.
- The bug table and the list of doors (prompts, synthetic rows, bug reports) are general engineering knowledge.
- One planned scratch exploration (more settings of the look-up) was not run. Nothing in the lesson rests on it.

## Browser list

1. `<split-audit>` at 390 px: up to about 100 marks wrap, long texts, "Draw another split" several times, the three ways to split.
2. The flow `test-row-meets-its-copy` for a row with and one without a copy; the choice question at step 3.
3. Time in Pyodide: b2-cell (0.4 s here), s2-apart (0.24 s here), s4-worth (0.22 s here plus the cells it needs).
4. `int.bit_count` is used in split_audit.py: needs Python 3.10 or newer in Pyodide.
5. All cells are plain Python and ran here. None uses NumPy.
6. Hand notes and the summary note stay inside their pictures.
