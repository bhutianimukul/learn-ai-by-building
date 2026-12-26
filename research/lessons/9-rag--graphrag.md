# Claims sheet: 9-rag/graphrag

Written 2026-12-26. Every page below was opened that day. No model was run.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Name matching | "our analysis uses exact string matching for entity matching"; "GraphRAG is generally resilient to duplicate entities since duplicates are typically clustered together for summarization in subsequent steps" | https://arxiv.org/html/2404.16130v2 (v2, 2025-02-19), section 3.1.3 |
| Chunk size | "GPT-4 extracted almost twice as many entity references when the chunk size was 600 tokens than when it was 2400" | same, section 3.1.2 |
| Missed names | the extracted entities are given back to the model, which is asked for missed ones | same |
| 281 minutes | "Graph indexing with a 600 token window ... took 281 minutes for the Podcast dataset" (gpt-4-turbo) | same |
| Collections | about 1 million tokens in 1,669 chunks; about 1.7 million in 3,197 chunks | same |
| Win rates | comprehensiveness 72-83% (Podcast) and 72-80% (News) against vector RAG; "vector RAG produces the most direct responses across all comparisons" | same, section 5.1 |
| Judge | "we adopt the head-to-head comparison approach using an LLM evaluator" | same, section 3.3 |
| 97% | "for root-level community summaries (C0), it required over 97% fewer tokens" (against summarising the source text) | same |
| LinkedIn | "deployed within LinkedIn's customer service team for approximately six months and has reduced the median per-issue resolution time by 28.6%"; "77.6% in MRR"; "translated into a graph database language, such as Cypher"; "a fallback mechanism reverts to a baseline text-based retrieval method"; rule-based extraction for predefined fields, a model for the rest; explicit links from the tickets, implicit ones from similar titles | https://arxiv.org/html/2404.17723v2 (2024-05-06) |
| Independent comparison | "RAG performs better on single-hop and detail-oriented factual queries, whereas GraphRAG is more effective on multi-hop, reasoning-intensive questions"; "only about 65.8% of answer entities appear in the constructed KG for HotPotQA" | https://arxiv.org/html/2502.11371 (latest version 2026-11-07) |
| State of the repository | "This project is largely in maintenance mode, and won't be accepting new PRs or implementing new features"; "not an officially supported Microsoft offering"; "GraphRAG indexing can be an expensive operation" | https://github.com/microsoft/graphrag README |
| v3.3.0, 2026-10-08 | `tag_name`, `published_at` | GitHub releases API |
| Four query modes | Global, Local, DRIFT, Basic | https://microsoft.github.io/graphrag/ |
| LazyGraphRAG | "data indexing costs are identical to vector RAG and 0.1% of the costs of full GraphRAG" | Microsoft Research blog, 2024-11-25 |
| Leiden | "yields communities that are guaranteed to be connected" | https://arxiv.org/abs/1810.08473 |
| Prices | Claude Sonnet 5.6 $2 in, $10 out; text-embedding-3-small $0.02 | read the same day for 9-rag/long-context-and-caching and 9-rag/rag-caching-and-cost, not opened again |

## Where our own numbers come from

- `python3 code/9-rag/graphrag.py`. The 20 facts are labels written with the notes, not extracted. BM25 only: no search by meaning was run on these notes.
- 2,000 tokens of instructions, 600 written tokens per chunk and the 0.9 per fact are assumptions, marked on the page.

## Tested, and how

- All 9 cells with `tools/check_lessons.py`.
- Widget against Python: 245 walks, all equal. Flow boxes and labels stay inside 360 and 720.

## Could not confirm

- How well any current model extracts facts from such notes.
- The cost of a full GraphRAG run at today's prices.

## Browser list

1. `<note-graph>` at 390 px: labels fit in their boxes, lines are visible in both themes.
2. The flow with 5 steps, with and without merged spellings.
3. The exercise "score a division" in Pyodide.
