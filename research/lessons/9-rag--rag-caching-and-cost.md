# Claims sheet: 9-rag/rag-caching-and-cost

Written 2026-12-26. Pages opened that day. No model was called and no money was spent.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Claude Sonnet 5.6 | $2 / MTok input, $10 / MTok output | https://platform.claude.com/docs/en/about-claude/pricing |
| Claude Haiku 5.5 | "(for prompts up to 100,000 tokens)": $0.10 input, $0.50 output | same |
| Embedding prices | text-embedding-3-small $0.02, text-embedding-3-large $0.13 per million tokens | https://developers.openai.com/api/docs/pricing |
| Reranker price | `rerank-3`: $0.05 per million tokens | https://docs.voyageai.com/docs/pricing |
| How a reranker is billed | "(the number of query tokens × the number of documents) + sum of the number of tokens in all documents" | same |
| Embedding cache in LangChain | "the text is hashed and the hash is used as the key in the cache"; `namespace` "(optional, defaults to `""`)"; "Always set the `namespace` parameter to avoid collisions when using different embedding models"; "does not cache query embeddings by default" | https://docs.langchain.com/oss/python/integrations/embeddings |
| Minimum for the prompt cache | 512 tokens for a list of models that includes Sonnet 5.6; "processes a prompt below the minimum without caching it, even if you mark it for caching, and returns no error" | https://platform.claude.com/docs/en/build-with-claude/prompt-caching |

## Our own numbers

`python3 code/9-rag/rag-caching-and-cost.py` prints and asserts them in under a second. The traffic (`code/_lib/rag_bill.py`) and the token counts are invented and called so on the page. The search is BM25 over `handbook.py`.

The widget is a port: the three weeks are identical to the Python's, and 96 settings gave the same paid steps, hits, stale answers and dollars. The flow was drawn in a stub for the same settings, wide and narrow, with estimated text widths.

## Could not confirm

- How often questions repeat in real systems. No source was looked for. The lesson says that its share is invented and that the reader's own logs decide.
- Any latency. The page says that skipping the search saves time, without a number.
- Voyage's first 200 million tokens are free. The lesson leaves this out of the bill.
- The sections "Fifty at once", "Never store a failure" and "Common bugs" are engineering advice without a source.

## Browser list

- `<rag-bill>`: four ticks and three radio groups at 390 px, the lifetime group disabled until "before the search" is ticked, bars in both themes, dollars beside the bar.
- `rag-cache-path`: with "before the search" ticked it has four rows. The question before the third step accepts 1 or 2, depending on the ticks.
- Step 4 and the first deeper exercise: time them (0.03 seconds in terminal Python).
