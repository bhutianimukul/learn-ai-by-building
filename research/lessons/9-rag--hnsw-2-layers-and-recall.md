# Claims sheet: 9-rag/hnsw-2-layers-and-recall

Written 2026-12-26. All pages were opened on that day and the quotes were read in the page, PDF or source text.

## Our own numbers

All computed by `code/9-rag/hnsw-2-layers-and-recall.py`, which asserts them (about 30 seconds). Invented notes in eight groups, with 2 or 16 numbers, M = 8 and a list of 40 while building unless the lesson says otherwise. Costs are counts of compared notes, the same on every machine.

- **Time**: one run on an Apple M2 with Python 3.14.3: 0.27 ms per question with the index, 1.11 ms with every note. A second run gave 0.18 and 1.06. The lesson names machine and version, and says "one run".
- The page uses seed 7. Other sets are seeds 1, 2, 3, 4 (experiment 2) and 1, 2 (one layer with 16 numbers).
- Experiment 2, cheap build at ef 160: 0.725 for seed 7, then 0.935, 1.0, 0.965, 0.825. Seed 7 is the worst of the five, and the lesson gives the range for that reason.
- Distances computed: 17,825 for the build with a list of 4, 73,799 with 40 (M = 4).

## Outside claims

| Claim in the lesson | Quote | Source |
|---|---|---|
| Insert, search and link rule | Algorithms 1, 2, 4, 5 | https://arxiv.org/abs/1603.09320 |
| 1/ln(M), and the skip list | "A simple choice for the optimal mL is 1/ln(M), this corresponds to the skip list parameter p=1/M" | same, section 4.1 |
| 2 * M at the bottom | "Simulations also suggest that 2∙M is a good choice for Mmax0" | same |
| Bounded steps per layer, log growth | "the expected number of steps in a layer is bounded by a sum of geometric progression"; "the overall complexity scaling is O(log(N))" | same, section 4.2.1 |
| The limits of the proof | "Further analitical evidence is required to confirm whether the resilience of Delaunay graph aproximations generalizes to higher dimensional spaces." | same |
| Flat graphs do as well | "a flat navigable small world graph graph retains all of the benefits of HNSW on high-dimensional datasets, with latency and recall performance essentially identical to the original algorithm but with less memory overhead" | https://arxiv.org/abs/2412.01940 (abstract) |
| Hubs as the explanation | "hypothesizing that navigable small world graphs contain a well-connected, frequently traversed "highway" of hub nodes" | same |
| pgvector's defaults | "the max number of connections per layer (16 by default)", "(64 by default)", "Specify the size of the dynamic candidate list for search (40 by default)" | https://github.com/pgvector/pgvector (README) |
| pgvector 0.8.7: results limited | "Results are limited by the size of the dynamic candidate list (`hnsw.ef_search`), which is 40 by default." | https://github.com/pgvector/pgvector/blob/v0.8.7/README.md |
| pgvector 1.0 | "pgvector 1.0 enables iterative index scans by default for HNSW." | README on master |
| What a scan that goes on does, and filters | "enable iterative index scans, which will automatically scan more of the index until enough results are found (or it reaches `hnsw.max_scan_tuples` or `ivfflat.max_probes`)"; "There may be even less results due to dead tuples or filtering conditions in the query." | https://github.com/pgvector/pgvector/blob/v0.8.7/README.md |
| IVF builds faster, needs less memory | "It has faster build times and uses less memory than HNSW, but has lower query performance" (of IVFFlat) | same |
| Qdrant's defaults | `m: 16`; "100 for `medium` (the default)"; ef "is configured during the search and by default is equal to ef_construct" | https://qdrant.tech/documentation/concepts/indexing/ |
| hnswlib's defaults | `init_index(max_elements, M = 16, ef_construction = 200, …)`; in the source `ef_ = 10` | https://github.com/nmslib/hnswlib (README, hnswlib/hnswalg.h) |
| hnswlib: ef and k, ranges, test | "`ef` cannot be set lower than the number of queried nearest neighbors `k`"; "The range M=12-48 is ok for the most of the use cases"; "if the recall is lower than 0.9, than there is room for improvement" | https://github.com/nmslib/hnswlib/blob/master/ALGO_PARAMS.md |
| FAISS's defaults | `int efConstruction = 40;` `int efSearch = 16;` | https://github.com/facebookresearch/faiss/blob/main/faiss/impl/HNSW.h |
| FAISS's memory formula | "The memory usage is (d * 4 + M * 2 * 4) bytes per vector." | https://github.com/facebookresearch/faiss/wiki/Guidelines-to-choose-an-index |

## Could not confirm, or our own judgement

- No library and no database was run. The page says so.
- PLAN.md asks for recall against query time. The lesson draws recall against compared notes, and shows a time only for the reader's own machine.
- Why one layer did worse with 16 numbers at 3,200 notes was not examined. The lesson does not give a cause.
- "In the test fast, in production slow: the index does not fit in memory" and "100 real questions" are our judgement.

## Browser list

1. `<recall-lab>`: default 0.995 for 68. M 4 with ef_build 4 and ef 80: 0.725 for 119. The curve stays inside the chart for every setting (the largest cost is 215).
2. Old lines stay as thin lines until "Clear old lines". The yellow point is always on the strong line.
3. A press on M 16 with ef_build 100 answers without a visible pause (about 50 ms in Node).
4. The flow follows the settings and "Another question for the walk below". M 3 gives six layers, so eight steps. Wide and narrow: note numbers inside the picture.
5. 390 px: chart on top, axis labels readable, buttons wrap, no sideways scroll. The table of step 4 may scroll inside its own box.
6. Cells in Pyodide: s4-dial, b1-cell, b2-cell, d2-tune and d4-steep need 0.4 to 0.6 seconds in terminal Python including the start, so they should stay near two seconds. Check d4-steep first.
7. Hand notes: "4 notes, list of 1" beside the layers is not cut off at the right edge.
