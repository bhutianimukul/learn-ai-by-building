# Claims sheet: 9-rag/ivf

Written 2026-12-26. Every page below was opened that day.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| FAISS opens one cell by default | "default nprobe is 1" | https://github.com/facebookresearch/faiss/wiki/Faster-search |
| All cells open is exact and slower | "Setting nprobe = nlist gives the same result as the brute-force search (but slower)" | same |
| Number of cells below a million | K between 4*sqrt(N) and 16*sqrt(N), training on 30*K to 256*K vectors | https://github.com/facebookresearch/faiss/wiki/Guidelines-to-choose-an-index |
| A larger training set is sampled | read there: above 256 points per centroid, a sample is taken | https://github.com/facebookresearch/faiss/wiki/FAQ |
| Unequal lists | "usually under-estimated because the inverted lists have not equal lengths" | https://github.com/facebookresearch/faiss/wiki/Faiss-indexes |
| Memory per vector | `4*d + 8` | same |
| Create after loading | "Create the index *after* the table has some data" | https://github.com/pgvector/pgvector#ivfflat |
| Number of lists | "`rows / 1000` for up to 1M rows and `sqrt(rows)` for over 1M rows" | same |
| Too few results | "The index was likely created with too little data for the number of lists" | same |
| Against HNSW | "has faster build times and uses less memory than HNSW, but has lower query performance (in terms of speed-recall tradeoff)" | same |
| New default for probes | "Changed default probes to `sqrt(lists)` for IVFFlat", version 1.0.0, 2026-12-08 | https://github.com/pgvector/pgvector/blob/master/CHANGELOG.md |

## Where our own numbers come from

- All recall and distance numbers are printed by the cells or by `python3 code/9-rag/ivf.py`. They are seeded and count distances. No time was measured.
- The table on recorded embeddings uses the 384 vectors of an existing recording in `code/_lib` (96 passages in four versions, all-MiniLM-L6-v2). Nothing new was recorded.
- The million-row paragraph is arithmetic with equal lists, and says so.

## Tested, and how

- All 9 cells ran in plain Python with `tools/check_lessons.py`: they pass. Planted wrong answers are caught.
- The JavaScript index of the widget gave the same results as the Python one on 720 searches.

## Could not confirm

- What FAISS or pgvector reach on this data. Neither was run.
- What recall pgvector's defaults give at a million rows. The lesson says that nobody can compute it.
- The rows about HNSW in the comparison table rest on the neighbouring lessons, which were being written at the same time. Compare them when both are ready.

## Browser list

1. All 9 cells pass in Pyodide, and k-means does not freeze the page on a phone.
2. `<cell-map>`: click moves the question, slider and choice of cells work, by keyboard too. Yellow and red marks can be told apart in light and dark.
3. Flow `open-cells`: the input comes from the map, walls stay inside the frame, texts fit.
4. The two formulas render.
5. The note and the hand drawings: no text outside the frame. In the note, look at the line "What each cell buys", which has two texts side by side.
6. Links to the two HNSW lessons and to `9-rag/product-quantization` once these are published.
