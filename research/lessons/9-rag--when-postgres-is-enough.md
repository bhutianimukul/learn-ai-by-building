# Claims sheet: 9-rag/when-postgres-is-enough

Written 2026-12-26. Every page below was opened that day. No Postgres was run.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Yelp: articles, vector length, size | "approximately 370 Support Center articles"; "a 1536-dimension unit vector. The entire vectorstore is highly compact, measuring around 8 megabytes." | https://engineeringblog.yelp.com/2026/05/beyond-menu-tree.html (2026-05-27) |
| Notion started on a dedicated vector database | "Our vector database ran on dedicated “pod” clusters that coupled storage and compute"; "a sharding strategy similar to our Postgres setup, utilizing workspace ID as a partitioning key" | https://www.notion.com/blog/two-years-of-vector-search-at-notion (2026-02-19) |
| Notion: near capacity | "Just one month after launch, our original indexes were close to capacity." | same |
| Notion: billing | "charged for database uptime, making over-provisioning prohibitively expensive" | same |
| Notion: first move | "In May 2024, we migrated our entire embeddings workload ... to a new serverless architecture"; "A 50 percent cost reduction from peak usage" | same |
| Notion: still expensive | "our annual run rate was still millions per year for vector database costs alone" | same |
| Notion: second move | "our entire multi billion object workload to turbopuffer in late 2024"; "60 percent cost reduction on search engine spend"; "p50 production query latency improved from 70-100ms to 50-70ms" | same |
| Memory | "No, but like other index types, you’ll likely see better performance if they do." | https://github.com/pgvector/pgvector/blob/v1.0.0/README.md |
| 32 TB | "A non-partitioned table has a limit of 32 TB by default in Postgres." | same |
| Tenants | "vectors from one tenant can affect recall (and speed) for other tenants"; "use list partitioning or separate tables" | same |
| Scaling | vertical first, then replicas, or Citus, PgDog or another approach for sharding | same |
| 20,000 | "Specify the max number of tuples to visit (20,000 by default)"; "This is approximate" | same |
| Exact search setting | `SET LOCAL enable_indexscan = off; -- use exact search` | same |
| JavaScript loop, 44.6 ms for 100,000 rows of 384 | measured for our own lesson | lessons/9-rag/brute-force-search.md |

## Where our own numbers come from

- `python3 code/9-rag/when-postgres-is-enough.py`. All times rest on RATE = 1,000,000, an assumption. The limits (0.1 s, half of the cores, half of the memory) are our rules of thumb, and the page says so for the memory.
- Index sizes: the page arithmetic of the pgvector lesson.
- Yelp's 1,300 vectors: 8,000,000 ÷ 6,144, our arithmetic.

## Tested, and how

- All 8 cells with `tools/check_lessons.py`.
- Widget against Python: 1,505 cases, same verdict and same four numbers.

## Could not confirm

- The scan rate of Postgres with pgvector on any machine. This is the number to measure.
- The speed or recall of any index named here.
- That Notion ever tried its vectors in Postgres. The post does not say so, and the lesson says that.

## Browser list

1. `<size-desk>` at 390 px: two columns of inputs, no overflow with 2,000,000,000 in a field.
2. The flow for a case that stops at the first gate and for one that passes all three.
3. All cells pass in Pyodide.
