# Claims sheet: 9-rag/product-quantization

Written 2026-12-26. Pages opened that day. FAISS and Qdrant were not run.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| The original paper | Title "Product Quantization for Nearest Neighbor Search", Jégou, Douze, Schmid, IEEE TPAMI 33(1), pages 117–128, January 2011 (Crossref record) | https://doi.org/10.1109/TPAMI.2010.57 |
| The query stays exact | "Most Faiss indexes perform ADC as it is more accurate: no accuracy is lost on the query vectors" | https://arxiv.org/abs/2401.08281, v4, 2025-10-23 |
| OPQ | "makes PQ more accurate in the case where the variance of the data is concentrated on a few components" | same |
| Number of pieces | "M is typically <= 64, for larger codes SQ is usually as accurate and faster" | https://github.com/facebookresearch/faiss/wiki/Guidelines-to-choose-an-index |
| Bits per piece | "vectors are split into sub-vectors that are each quantized to a few bits (usually 8)" | https://github.com/facebookresearch/faiss/wiki/Faiss-indexes |
| IVF with PQ | "is probably the most useful indexing structure for large-scale search" | same |
| 4-bit codes | "Since the 4-bit PQ has a relatively low accuracy (PQ32x4 is significantly less accurate than PQ16x8 although they use the same amount of memory), it is useful to perform a re-ranking stage with exact distance computations" | https://github.com/facebookresearch/faiss/wiki/Fast-accumulation-of-PQ-and-AQ-codes-(FastScan) |
| Finding the guilty half | Setting nprobe to the number of centroids: the loss "is due to just the PQ compression"; IVFFlat for the other half | https://github.com/facebookresearch/faiss/wiki/FAQ |
| 39 points per centroid | `int min_points_per_centroid = 39;` with the comment that it "writes a warning". 39 × 256 = 9,984 is our arithmetic | https://github.com/facebookresearch/faiss/blob/main/faiss/Clustering.h |
| Qdrant, centroids | "For now, Qdrant uses only 256 centroids" | https://qdrant.tech/documentation/guides/quantization/ |
| Qdrant, speed | "Product quantization distance calculations are not SIMD-friendly, so it is slower than scalar quantization" | same |
| Qdrant, when | "Up to 64 Use Product Quantization if the memory footprint is the top priority and accuracy and speed are not critical" (a table row) | same |
| Qdrant, rescoring | "Number of candidates to rescore = oversampling × limit" | same |

## Our own numbers

`python3 code/9-rag/product-quantization.py` prints and asserts them, in about 6 seconds. The 500 vectors come from `code/_lib/small_codes.py` with a fixed seed. The real embeddings are the 384 texts and 60 questions of `recordings/context-embeddings.out.json` (all-MiniLM-L6-v2).

The widget is a port, with Python's random numbers. All 500 vectors, 20 queries, 3,000 codes, 60,000 estimated distances and 24 recall values agree with the Python. The flow was drawn in a stub for 120 inputs, wide and narrow (estimated text widths, not a real font).

## Could not confirm

- The text of the 2011 paper: the publisher's page is paid and the authors' open copies did not load. The lesson cites it only for title, authors and date.
- How long the cells take in the browser. The longest, step 4, trains three indexes in about 0.3 to 0.4 seconds in terminal Python; 1 to 2 seconds in the browser is an estimate.
- That links of an HNSW graph can outweigh short codes: reasoning from the size of a link list, not measured here.
- Common bugs and "what we expect to last" are engineering advice without a source.

## Browser list

- Step 4, Experiments 1 and 2 and the first deeper exercise: time them. If one is over about 2 seconds, remove a row from its loop.
- Play: pieces 1 to 32 and the four settings of "read originals again" by keyboard; two rows of bars at 390 px and in both themes; the code line wraps at 32 pieces.
- `pq-lookup` with 1, 2, 8 and 32 pieces at 390 px: the grid of 16 boxes, and the marked boxes in the third step. The flow follows the box.
- The question in the third step accepts the number of pieces.
- Maths in "Where the memory goes".
