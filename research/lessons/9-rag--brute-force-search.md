# Claims sheet: 9-rag/brute-force-search

Written 2026-12-26. Every page below was opened that day.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Only the flat index is exact, and it is the baseline | "The only index that can guarantee exact results is the IndexFlatL2 or IndexFlatIP. It provides the baseline for results for the other indexes." | https://github.com/facebookresearch/faiss/wiki/Guidelines-to-choose-an-index |
| Few searches do not pay for an index | "If you plan to perform only a few searches (say 1000-10000), the index building time will not be amortized by the search time." | same |
| 32-bit input | "The data type `dtype` must be `float32`." | https://github.com/facebookresearch/faiss/wiki/Getting-started |
| Removal renumbers a flat index | "shrinks the index and changes the numbering" | https://github.com/facebookresearch/faiss/wiki/Faiss-indexes |
| Batches are faster | "Matrix-matrix multiplications are often much faster than the corresponding amount of matrix-vector multiplications." | https://github.com/facebookresearch/faiss/wiki/FAQ |
| pgvector is exact by default | "By default, pgvector performs exact nearest neighbor search, which provides perfect recall." | https://github.com/pgvector/pgvector |
| Narrow filters | "Exact indexes work well for conditions that match a low percentage of rows" | same |
| Bytes per vector | "4 * dimensions + 8" | same |
| By hand up to about a million | "For small corpora (up to about 1 million entries), we can perform semantic search with a manual implementation" | https://sbert.net/examples/sentence_transformer/applications/semantic-search/README.html |
| Order inside the partition | "The order of all elements in the partitions is undefined" | https://numpy.org/doc/2.4/reference/generated/numpy.argpartition.html |

## Where our own numbers come from

- **Timings:** the scan loop of `widgets/brute-force-search.js`, run in Node 23.11.0 (not in a browser) on an Apple M2, one thread, 384 numbers per row, other programs open, middle of five. 1,000 rows 0.44 ms, 10,000 rows 5.0 ms, 100,000 rows 44.6 ms. Two later runs at 100,000 gave 50 and 66. Pure Python, 1,000 rows: 15.9 ms.
- **A million rows (about 450 ms) is computed** from the 100,000 rows. It was never built or timed. PLAN.md says "timed at 1M", so this differs from the plan. To time it, on a machine with memory to spare: `python3 code/9-rag/brute-force-search.py --sizes 1000 100000 1000000`.
- **Shares found with several servers, list changes, row 354:** printed by the cells, seeded.
- **3.4 GB per second, 4 and 38 cores:** arithmetic from the 44.6 ms.

## Tested, and how

- NumPy is not installed on the author's machine. The cells and the script were run with a small imitation of the NumPy calls they use, kept outside the project, and with smaller arrays. Solutions pass, starters fail, planted wrong answers are caught. Real NumPy has to confirm all of it in CI.
- The JavaScript scan gave the same rows as Python on 300 scans.

## Could not confirm

- How much slower a 64-bit question is, and how many MB NumPy really adds. The 61.44 MB is the size of the 64-bit copy, computed. The cell prints the reader's own time.
- The speed of FAISS or pgvector. Neither was run.
- That batches are faster in NumPy on the reader's machine. Only quoted.

## Browser list

1. All 8 cells pass in Pyodide with their real sizes. Step 3 builds up to 30,000 rows of 384 numbers: watch the memory and the time on a phone.
2. `<scan-timer>`: the button, the three measured rows, the row marked computed, the slider. The page should stay responsive during a run.
3. Flow `scan-rows`: eight rows, input taken from the box, texts fit.
4. The note and the three hand drawings: no text outside the frame, in light and dark.
5. Links to `9-rag/hnsw-1-the-graph` and `9-rag/ivf` once these are published.
