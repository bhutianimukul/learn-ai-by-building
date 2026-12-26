# Claims sheet: 9-rag/metadata-filtering

All pages opened 2026-12-26. Every number about the 600 notes, and about the 1,000 vectors with 32 numbers, comes from `code/9-rag/metadata-filtering.py`, which asserts it.

## Outside claims

**Qdrant**, https://qdrant.tech/documentation/manage-data/indexing/
- "the HNSW graph starts to fall apart when using filters that are too strict."
- "Qdrant solves this problem by extending the HNSW graph with additional edges based on indexed payload values."
- "Extra edges for the HNSW graph can only be generated after payload index creation."
- "These extra edges are added for each payload index separately, but not for every possible combination of payload indices."
- The payload index "is also used to accurately estimate the filter cardinality, which helps the query planning choose a search strategy."

**Qdrant**, https://qdrant.tech/documentation/search-design/vector-search-filtering/
- "Few points match: if the vectors of the estimated matches take up less than full_scan_threshold, Qdrant scores each match directly and returns exact results. The default is 10,000 KB, about 10,000 vectors of 256 dimensions or 2,500 vectors of 1024 dimensions."
- "ACORN is off by default."
- Our arithmetic: 384 numbers of 4 bytes are 1.5 KB, so 10,000 KB hold about 6,700.

**Qdrant**, https://qdrant.tech/documentation/search/search/
- "Since ACORN is significantly slower (approximately 2-10x in typical scenarios) but improves recall for restrictive filters ..."
- "The strategy selection process relies heavily on heuristics and can vary from release to release."

**pgvector**, https://github.com/pgvector/pgvector (README and CHANGELOG on master)
- "A good place to start is creating an index on the filter column. This can provide fast, exact nearest neighbor search in many cases."
- "pgvector 1.0 enables iterative index scans by default for HNSW." Changelog: 1.0.0 (2026-12-08).
- "Specify the max number of tuples to visit (20,000 by default)"
- 0.8.7 README: "filtering is applied *after* the index is scanned"; iterative scans "will automatically scan more of the index until enough results are found (or it reaches `hnsw.max_scan_tuples` or `ivfflat.max_probes`)".

**Weaviate**, https://docs.weaviate.io/weaviate/concepts/filtering
- "Starting in v1.34, Weaviate uses the ACORN filter strategy as the default."
- "The index will move along any node's edges normally, but will only add ids to the result set that are present on the allow list."
- "Weaviate offers an option to automatically switch to a flat (brute-force) vector search when a filter becomes too restrictive."

**ACORN**, https://arxiv.org/abs/2403.04871, submitted 7 March 2024. The abstract calls the idea "predicate subgraph traversal". The two-hop description in the lesson is from Qdrant's page.

## Could not confirm

- Whether pgvector's iterative scan repeats any work between rounds. The lesson says "should waste less", as our reading of the README.
- Weaviate's default cutoff for the flat search. The page shows a chart with about 15%, not a default, so the lesson gives no number.
- That upgrades to pgvector 1.0 lead to more slow queries with strict filters. The README names a slowdown for *distance* filters only. The lesson calls the wider case our expectation.
- No speed was measured. The lesson counts comparisons and says so.

## Browser list

- `<filter-map>`: a click and a tap set the cross where the finger is, at 390 px too. Arrow keys move it when the map has focus, and the page does not scroll.
- Dots made of very short lines with round ends are visible in Safari and Firefox.
- The labels of the map do not cover each other at 390 px.
- "The lock is frozen" + Product is app + Filter afterwards says "1 of 5 came back". "I cannot sign in" says 5.
- The flow follows a change of question, filter and `ef`. Its answer field accepts 2 at the start. At `ef` 60 the three rows of squares fit.
- Narrow flow: the text under the map is not cut off. Reduced motion: "Show all steps" is readable.
- Light print colours: green shade and grey dots can be told apart.
- Time of the 32-number cell in the browser (about a second in terminal Python).
