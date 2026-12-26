# Claims sheet: 9-rag/updates-and-deletes

Written 2026-12-26. All pages were opened on that day and the quotes were read in the page text.

## Our own numbers

All computed by `code/9-rag/updates-and-deletes.py`, which asserts them (about 20 seconds). 400 invented notes with two numbers, eight round groups, a graph with ONE layer (at most 6 links for a new note, at most 12 in all, list of 10 for a search and 30 for linking). Every number is a count, so it is the same on every machine. No time was measured.

- The page uses seed 7. "Four other sets of random notes" are seeds 1, 2, 3 and 4. Cut out, recall after ten nights: 0.175, 0.505, 0.735, 0.795. With 16 numbers, lowest night: repair 0.46, 0.47, 0.58, 0.405; rebuild above 20% 0.82, 0.895, 0.93, 0.925.
- Seed 7 was not chosen for its result, but it was the first one tried and its 0.43 for "cut out" is on the low side. The lesson gives the range for that reason.
- The first version of the graph linked only to the nearest notes and had poor recall before any deletion. Links in different directions (the heuristic of the HNSW paper, simplified) fixed that. It was changed before the comparisons in the lesson were run.

## Outside claims

| Claim in the lesson | Quote | Source |
|---|---|---|
| Qdrant marks first | "When you delete a point, Qdrant doesn't remove it right away but marks it as deleted, to avoid slow disk operations during queries." | https://qdrant.tech/documentation/concepts/optimizer/ |
| Qdrant's thresholds | `deleted_threshold: 0.2` and `vacuum_min_vector_number: 1000` in the example configuration | same |
| The old segment stays readable | "The segments being optimized remain readable while the rebuild is in progress." | same |
| An existing id is deleted first | "When uploading a point with an existing ID, the existing point is deleted first" | https://qdrant.tech/documentation/concepts/points/ |
| pgvector: vacuum is slow, reindex first | "Vacuuming can take a while for HNSW indexes. Speed it up by reindexing first." | https://github.com/pgvector/pgvector (README) |
| pgvector's passes | comments "Remove heap TIDs", "Repair graph", "Mark as deleted" (also "Repair deleting" and "Confirm repaired") | https://github.com/pgvector/pgvector/blob/master/src/hnswvacuum.c |
| Postgres keeps deleted rows | "tuples that are deleted or obsoleted by an update are not physically removed from their table; they remain present until a VACUUM is done" | https://www.postgresql.org/docs/current/sql-vacuum.html |
| hnswlib marks | `mark_deleted(label)`: "marks the element as deleted, so it will be omitted from search results" | https://github.com/nmslib/hnswlib (README) |
| hnswlib reuses | `replace_deleted`: "replaces deleted elements. Note it allows to save memory." | same |
| FAISS cannot remove from HNSW | "HNSW does not support removing vectors from the index. This would destroy the graph structure." | https://github.com/facebookresearch/faiss/wiki/Faiss-indexes |
| Unreachable points | "unreachable points phenomenon" | https://arxiv.org/abs/2407.07871 (10 July 2024) |
| Rebuilding was the practice in 2021 | "the current industry practice" … "is to periodically re-build these indices, which can be prohibitively expensive" | https://arxiv.org/abs/2105.09613 (20 May 2021) |
| FreshDiskANN keeps recall | ">95% 5-recall@5" | same, abstract. The authors' own measurement |

## Could not confirm, or our own judgement

- No database and no real HNSW was run. How much recall Qdrant, pgvector or hnswlib lose after churn was not measured, and the page says to measure it.
- "Your step 4 is Qdrant's vacuum optimizer in small" and "your step 3 is the middle of pgvector's vacuum" are our comparisons.
- "A few long links hold them together" is our explanation of the result with 16 numbers. We did not test it by itself; harder exercise 1 does.
- "Two versions for an instant is usually the better error", 100 questions and "every week" are our judgement.
- The section "Deleted is not gone" gives no legal advice and quotes no law.

## Browser list

1. `<churn-map>`: Play tasks. Only mark, ten nights: 1,200 stored, 0 unreachable, about 106 compared. Cut out: 234 red notes, recall 0.430. Repair and Rebuild: no red.
2. Switching the way keeps the night and the question. The first press of Ten nights computes for well under a second.
3. Arrow keys move the cross when the map has the focus, and the page does not scroll.
4. The map with 1,200 notes stays readable in both themes: dead crosses fainter than living dots, red clearly visible.
5. 390 px: the map on top, buttons wrap, the table fits, no sideways scroll.
6. The flow follows the map. Wide and narrow: note numbers inside the picture, text lines not cut off, the caption with the number of links is hidden until the question is answered.
7. Cells s4-rebuild (five times ten nights), b1 and d4-more finish within some seconds in Pyodide. In terminal Python s4 needs about 3 seconds and d4 about 3.
8. Hand notes: "the limit is your dial" and "copy, catch up, switch" have no overlapping words.
