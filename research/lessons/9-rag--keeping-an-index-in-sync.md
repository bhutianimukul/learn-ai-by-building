# Claims sheet: 9-rag/keeping-an-index-in-sync

Written 2026-12-26. All pages were downloaded on that day and the quotes were read in the page text.

## Our own numbers

All computed by `code/9-rag/keeping-an-index-in-sync.py`, which asserts them, over 92 one-sentence chunks of the 25 handbook pages. `embed` is a stand-in that counts words into 64 buckets. Its search results (12, 8, 2, 6, 7 of 30) say nothing about real models, and the lesson says so. "stand-in-3" was chosen because it does as well as "stand-in-1" (12), so that the exercise has one model that passes the comparison and one that does not.

## Outside claims

| Claim in the lesson | Quote | Source |
|---|---|---|
| LlamaIndex compares hashes by document id | "Storing a map of doc_id -> document_hash"; "If a duplicate doc_id is detected and the hash is unchanged, the node is skipped" | https://developers.llamaindex.ai/python/framework/module_guides/loading/ingestion_pipeline/ |
| `upserts_and_delete` also removes | "Like the upsert strategy but it will also delete non-existing documents from the doc store" | https://developers.llamaindex.ai/python/framework-api-reference/ingestion/ |
| Without a vector store it falls back | "requires a vector store to apply upsert/delete semantics; falling back to 'duplicates_only' for this run" | same, source shown on the page |
| Order of writes in LlamaIndex | `run`: `self.vector_store.add(...)`, then `self._update_docstore(...)`. Vanished pages in `_handle_upserts`: `self.docstore.delete_document(ref_doc_id)`, then `self.vector_store.delete(ref_doc_id)` | same, source shown on the page. The consequence of a crash is our inference and tagged so. The page does not state a version, so the lesson names none. |
| Azure: deletions are not detected | "Although change detection is a given, deletion detection isn't." | https://learn.microsoft.com/en-us/azure/search/search-how-to-index-azure-blob-changed-deleted |
| Azure: policy from the first run | "any documents that were deleted before the policy was implemented remain in your index" | same |
| Notion: two hashes | "we kept track of two hashes per span: one on the span text, and the other on all of the metadata fields" | https://www.notion.com/blog/two-years-of-vector-search-at-notion (19 February 2026) |
| Notion: result | "we achieved a 70% reduction in data volume which saved money on both embeddings API costs and on vector DB write costs" | same |
| Notion: two paths | "Offline path: Batch jobs running on Apache Spark"; "Online path: Real-time updates via Kafka consumers that process individual page edits as they happen" | same |
| Qdrant: aliases for a new model | "when upgrading to a new version of the neural network"; "Since all changes of aliases happen atomically, no concurrent requests will be affected during the switch." | https://qdrant.tech/documentation/concepts/collections/ |
| Elastic: swap in one request | "During this swap, the logs alias has no downtime and never points to both streams at the same time." | https://www.elastic.co/docs/manage-data/data-store/aliases |

## Could not confirm, or our own judgement

- We did not run LlamaIndex. That a crash between its two deletions leaves orphans was not tested.
- The brake at 10% of the chunks, the table of ways to hear about changes, and "ask again for some minutes that you already have" are our judgement.
- Notion's post does not say how deletions are found, or in which order the hashes and the rows are written. The card says so.
- No price is given anywhere.

## Browser list

1. `<sync-box>`: the three tasks of Play. Task 1 ends with 0 missing, 0 stale, 3 orphans. Task 2 with 1 embedding and a clean audit. Task 3 with 1 stale and "no later run will notice".
2. After Edit, Change team or Delete the keyboard focus stays on the same page's buttons.
3. 390 px: each page stacks (wiki, then search), selects are full width, no sideways scroll.
4. The flow before the first run shows the quiet line. After a run with a crash the unwritten box is dashed. Narrow: three boxes one above the other, captions do not cover them.
5. The cells s3-run (14 loads) and d2-mixed (3 builds, 150 searches) finish within some seconds in Pyodide.
