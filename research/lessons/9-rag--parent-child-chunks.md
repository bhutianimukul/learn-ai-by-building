# Claims sheet: 9-rag/parent-child-chunks

Written 2026-12-26. The pages were downloaded on that day and the quotes were read in the page text.

## Our own numbers

All computed by `code/9-rag/parent-child-chunks.py`, which asserts them. Documents, 14 questions and labels are those of the chunking lesson. Search is BM25. No embedding model and no language model was run. "Answered" means that the texts sent hold the marked evidence. 14 questions are few, and the lesson says so.

## Outside claims

| Claim in the lesson | Quote | Source |
|---|---|---|
| Three levels: 2048, 512, 128 | "By default, the hierarchy is: 1st level: chunk size 2048 2nd level: chunk size 512 3rd level: chunk size 128" | https://developers.llamaindex.ai/python/examples/retrievers/auto_merging_retriever/ |
| Only leaves in the vector store | "The leaf nodes are indexed and retrieved via a vector store ... The other nodes will be retrieved from a docstore." | same |
| Roughly the same, 4.27 and 4.21 | table: correctness 4.266667 and 4.208333, relevancy 0.916667 both, faithfulness 0.95 both; "The results are roughly the same." | same |
| Default 0.5, strictly greater | `simple_ratio_thresh: float = 0.5`; `if ratio > self._simple_ratio_thresh` | https://github.com/run-llama/llama_index/blob/main/llama-index-core/llama_index/core/retrievers/auto_merging_retriever.py |
| Loop, gap filling, average score | `while is_changed`, `_fill_in_nodes`, `avg_score = sum(...) / len(parent_cur_children)` | same |
| Window: clear winner, then 4.37 and 4.22 | "is the clear winner here"; table: correctness 4.366667 and 4.216667 | https://developers.llamaindex.ai/python/examples/node_postprocessor/metadatareplacementdemo/ |
| Two conflicting wishes; raw document as default parent | "so that their embeddings can most accurately reflect their meaning"; "long enough documents that the context of each chunk is retained"; "If none, then the parent documents will be the raw documents passed in." | https://reference.langchain.com/python/langchain-classic/retrievers/parent_document_retriever/ParentDocumentRetriever |

## Could not confirm, or our own judgement

- The scale of the grade ("of 5") is not on the example pages. It is in the prompt of the evaluator: "Your score has to be between 1 and 5", in `llama_index/core/evaluation/correctness.py` of the same repository.
- That an embedding of a long, mixed text is an average of its subjects: a simplification, not measured here.
- Permission on the parent, update as one unit, rerank children before fetching parents: our judgement.

## Browser list

1. `<family-lab>` opens on "120 lockers are offline": not answered, 3 children sent, 148 words. "Always the parent" gives 285 words and "Everything a reader needs was sent."
2. "More than half" with that question: still not answered (2 of 4).
3. 390 px: sliders stack, no sideways scroll. In the flow two columns of boxes fit, names are cut with an ellipsis.
4. The flow follows the box after each change, also with k = 1 and k = 6.
