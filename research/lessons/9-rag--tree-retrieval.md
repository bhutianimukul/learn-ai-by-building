# Claims sheet: 9-rag/tree-retrieval

Written 2026-12-26. Every page below was opened that day. No model was run.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Collapsed tree | "The collapsed tree approach consistently performs better."; "it retrieves information that is at the correct level of granularity for a given question"; "We tested both approaches on 20 stories from the QASPER dataset" | https://arxiv.org/html/2401.18059v1 (2024-01-31) |
| Budget | "Collapsed tree with 2000 tokens produces the best results" | same |
| Soft groups | "nodes can belong to multiple clusters without requiring a fixed number of clusters" | same |
| 0.28 | "The average ratio of the summary length to the sum of child node lengths across all datasets is 0.28" | same, appendix C |
| Use of parents | "between 18.5% to 57% of the retrieved nodes come from non-leaf nodes" | same |
| Mistakes in summaries | "about 4% of the summaries contained minor hallucinations. These did not propagate to parent nodes and had no discernible impact on question-answering tasks" | same |
| PageIndex: idea | "similarity ≠ relevance"; "relevance requires reasoning" (bold marks left out) | https://github.com/VectifyAI/PageIndex README |
| Index without a model | "The tree structure itself is extracted from the document layout without an LLM; the index model only summarizes and refines it"; "use the best model you can afford" | same |
| Cost | "about $0.001 per page" (with gpt-5.6-luna) | same |
| Local version | "Text-based PDFs"; scans in the cloud version | same, table Local / Cloud |
| 98.7% | "a state-of-the-art 98.7% accuracy on FinanceBench ... vastly outperforming vector-based RAG" | same. A vendor's claim |
| Release 0.8.13, 2026-12-15 | `tag_name`, `published_at` | GitHub releases API |
| Two tools | "titles, page ranges, summaries; no text"; `get_page_content(doc_id, "5-7")` | README, step 2 |
| Shared pages | example with end_index 22 and the next start_index 22 | README, tree example |
| Later benchmark | "each answering the same 100 questions about 40 annual reports"; "Claude Haiku 5.5 from 68.3% to 88.7%" | https://github.com/VectifyAI/pageindex-benchmarks/tree/main/financial-qa README |

## Where our own numbers come from

- `python3 code/9-rag/tree-retrieval.py`. Documents, questions and evidence are those of 9-rag/chunking. The 17 summaries were written before any search was run on them and not changed after.
- The chooser is BM25 over the entries, a stand-in. Tokens are characters / 4.
- 0.95 per choice and 30 tokens per entry are assumptions, marked on the page.

## Tested, and how

- All 8 cells with `tools/check_lessons.py`.
- Widget against Python: 909 walks, all equal. Flow boxes and labels stay inside 360 and 720 by an estimate of text width.

## Could not confirm

- How well any model walks this tree. A recording would be needed.
- PageIndex's claims about accuracy and cost, and how its vector baseline was set up.

## Browser list

1. `<page-tree>` at 390 px: the select shortens long questions, the tree does not overflow.
2. The flow for "holiday" (nothing opened), for the adopting parent, and with 2 per level.
3. All cells pass in Pyodide.
