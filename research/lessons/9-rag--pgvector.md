# Claims sheet: 9-rag/pgvector

Written 2026-12-26. Every page below was opened that day. No Postgres and no Docker was started.

## Outside claims

README means https://github.com/pgvector/pgvector/blob/v1.0.0/README.md (tag v1.0.0).

| Claim | Quote | Source |
|---|---|---|
| Version and date | "## 1.0.0 (2026-12-08)" | https://github.com/pgvector/pgvector/blob/master/CHANGELOG.md |
| Postgres 15 and later | "supports Postgres 15+" | README |
| One index per distance | "Add an index for each distance function you want to use." | README, HNSW |
| Conditions for an index | "The query needs to have an `ORDER BY` and `LIMIT`, and the `ORDER BY` must be the result of a distance operator (not an expression) in ascending order." | README, Troubleshooting |
| Why times −1 | "`<#>` returns the negative inner product since Postgres only supports `ASC` order index scans on operators" | README |
| Inner product | "If vectors are normalized to length 1 ... use inner product for best performance." | README, Exact search |
| Limits per type | vector 2,000, halfvec 4,000, bit 64,000 | README, HNSW |
| Iterative scan by default, 20,000 tuples | "Enabled iterative index scans by default for HNSW"; "Specify the max number of tuples to visit (20,000 by default)" | changelog; README |
| Probes | "Changed default probes to `sqrt(lists)` for IVFFlat" | changelog |
| Distance filter regression | "this can cause a performance regression for queries with a distance filter" | README, Upgrade notes |
| Load first | "it’s faster to create an index after loading your initial data" | README |
| NULL | "`NULL` vectors are not indexed (as well as zero vectors for cosine distance)" | README |
| TOAST and the planner | "The planner doesn’t consider out-of-line storage in cost estimates, which can make a serial scan look cheaper" | README |
| TOAST threshold | "wider than TOAST_TUPLE_THRESHOLD bytes (normally 2 kB)" | https://www.postgresql.org/docs/19/storage-toast.html |
| Vector column stored as external | `STORAGE = external` | https://github.com/pgvector/pgvector/blob/v1.0.0/sql/vector.sql |
| AND in the word query | "the & (AND) tsquery operator is inserted between surviving words" | https://www.postgresql.org/docs/19/textsearch-controls.html |
| Generated tsvector column | example with GENERATED ALWAYS AS ... STORED | https://www.postgresql.org/docs/19/textsearch-tables.html |
| RRF example with FULL OUTER JOIN and COALESCE | read in the file | https://github.com/pgvector/pgvector-python/blob/master/examples/hybrid_search/rrf.py |
| Page layout | HNSW_ELEMENT_TUPLE_SIZE, HNSW_NEIGHBOR_TUPLE_SIZE, HNSW_MAX_SIZE; "Keep element and neighbors on the same page if possible" | src/hnsw.h and src/hnswbuild.c at v1.0.0 |
| English stop words | 127 lines | https://github.com/postgres/postgres/blob/REL_19_STABLE/src/backend/snowball/stopwords/english.stop |
| Instacart | "While pgvector was marginally slower than FAISS for larger retailers, it had better recall performance."; "We saw a 6% drop in the number of searches with zero results" | https://company.instacart.com/tech-innovation/how-instacart-built-a-modern-search-infrastructure-on-postgres |

## Where our own numbers come from

- All rows and boards: `python3 code/9-rag/pgvector.py`, SQLite 3.51.3 with `code/_lib/pg_shelf.py`.
- Index sizes: arithmetic from the source, m = 16, upper layers left out. Header of an element 72 bytes (4 + 10 × 6 + 6 + 2), neighbours 4 + 6 × 2 × 16 = 196, rounded to 200. Page 8,192 − 24 − 8 = 8,160.

## Tested, and how

- All 8 cells with `tools/check_lessons.py`.
- The widget's port against the Python: 2,040 generated SQL statements run in the stand-in, same rows each time.

## Could not confirm

- That each statement runs unchanged on Postgres 19 with pgvector 1.0.0. They were checked by reading only.
- What real Postgres stemming gives: the count of 8 of 30 may differ.
- The notebook `notebooks/9-rag/pgvector.ipynb`. It was never run.
- Real index sizes and any speed.

## Browser list

1. All cells pass in Pyodide. `IS DISTINCT FROM` needs SQLite 3.39 or later there.
2. The radio groups of `<sql-desk>` at 390 px, and the SQL box scrolls sideways inside itself.
3. The flow in all three modes, and with the similarity order.