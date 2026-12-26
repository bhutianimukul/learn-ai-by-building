# Claims sheet: 9-rag/a-dedicated-vector-database

Written 2026-12-26. Pages opened that day (the Markdown version of Qdrant's documentation). **Qdrant was not run.** Every result on the page comes from the stand-in `code/_lib/tiny_qdrant.py`.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Version | v1.21.0, published 2026-12-21 | https://api.github.com/repos/qdrant/qdrant/releases/latest |
| Point ids | "Qdrant supports using both `64-bit unsigned integers` and `UUID` as identifiers for points" | https://qdrant.tech/documentation/manage-data/points/ |
| Retry | "points with the same id will be overwritten when re-uploaded" | same |
| Random ids | "If `ids` are not provided, Qdrant Client will generate them automatically as random UUIDs" | same |
| Replacing | "When uploading a point with an existing ID, the existing point is deleted first" | same |
| Acknowledged | "This response does not mean that the data is available for retrieval yet"; "it is possible that such request eventually fails" | same, Awaiting Result |
| Filter clauses | `must`: "every condition"; `should`: "at least one"; `must_not`: "none of the conditions" | https://qdrant.tech/documentation/search/filtering/ |
| Set and overwrite payload | `POST …/points/payload` "Set only the given payload values"; `PUT` "Fully replace any existing payload with the given one" | https://qdrant.tech/documentation/manage-data/payload/ |
| Strict mode | "Setting `unindexed_filtering_retrieve` to false prevents retrieving points by filtering on a non indexed payload key"; "Qdrant will then return an error" | https://qdrant.tech/documentation/ops-configuration/administration/ and https://qdrant.tech/documentation/manage-data/indexing/ |
| Indexes first | "Payload indexes should be created before ingesting data." | https://qdrant.tech/documentation/manage-data/indexing/ |
| TurboQuant | table "How to choose"; "The default encoding is `bits4`"; 8× | https://qdrant.tech/documentation/manage-data/quantization/ |
| Binary | "binary quantization is only efficient for high-dimensional vectors" | same |
| Rescoring | on by default for binary, `bits1`, `bits1_5`, `bits2`; "Number of candidates to rescore = oversampling × limit" | same |
| Per shard | "By default, Qdrant rescores per shard for collections created on version 1.21 or later" | https://qdrant.tech/documentation/manage-data/quantization/ |
| Copy's tier | "By default, the quantized copy's tier depends on the original vectors' tier": `cold` if the originals are `cold` | https://qdrant.tech/documentation/capacity-planning/ |
| Memory formulas | 4 bytes a number; `base * m * 2 * 4 bytes * 1.2`, m 16; `base * 52 bytes`; 20% headroom; example 7.33 GB | https://qdrant.tech/documentation/capacity-planning/ |
| Tiers | `pinned` "never evicted", `cached`, `cold`; payloads default to `cold` | same |
| Defaults for copies | `replication_factor` "is set to `1`"; `write_consistency_factor` "is set to 1 by default" | https://qdrant.tech/documentation/scaling/distributed_deployment/ and https://qdrant.tech/documentation/scaling/consistency-guarantees/ |
| Failed writes | "it'll return an error and may be partially applied" | consistency guarantees |
| No consensus for points | "Point operations don't go through the consensus infrastructure. Qdrant trades strong transaction guarantees for low overhead on point operations" | https://qdrant.tech/documentation/scaling/horizontal-scaling/ |
| Three servers | "the gold standard for production"; collection operations "require >50% of nodes" | same |
| Tenants | "In most cases, you should only use a single collection with payload-based partitioning" | https://qdrant.tech/documentation/manage-data/collections/ |
| Security | "By default, all self-deployed Qdrant instances are not secure. They are open to all network interfaces" | https://qdrant.tech/documentation/security/ |
| Local mode | `QdrantClient(":memory:")`, "useful for development, prototyping and testing" | https://github.com/qdrant/qdrant-client |

## Our own numbers

`python3 code/9-rag/a-dedicated-vector-database.py` prints and asserts them in under a second. Data: `handbook.py` and its recorded embeddings. The widget is a port: 1,800 inputs (30 questions, 5 teams, 2 filters, 6 compression settings) gave the same documents and the same number of originals read as the Python. The flow was drawn in a stub for the same inputs, wide and narrow, with estimated text widths.

## Could not confirm

- Any behaviour of a running Qdrant. The missing-field result follows from the documented meaning of the clauses. The page does not quote a sentence that says it outright.
- The commands printed by `--curl` and the `docker run` line with `127.0.0.1` were not run. The quickstart's line has no address; adding one is a Docker feature.
- That our 1-bit scores order points as Qdrant's do. The stand-in counts equal signs and does not reproduce its implementation.
- "Common bugs" and "what we expect to last" are engineering advice without a source.

## Browser list

- `<qdrant-box>`: both panels at 390 px, the long select, disabled "read originals again" while compression is off, both themes, keyboard.
- `qdrant-request` with and without filter, team people (2 points), 1 bit with 4×: boxes with a second line inside 46 px of height, and "and n more".
- The question in the flow accepts the number of originals.
- Maths in "How much memory to rent".
- The links to `pgvector` and `when-postgres-is-enough` once those lessons are live.
