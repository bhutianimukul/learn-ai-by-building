# Claims sheet: 9-rag/project-document-assistant

Written 2026-12-26. Pages opened that day. Quotes came through a fetch tool that summarises with a model, so compare them once more before publishing.

## Where the numbers come from

All numbers are computed by `code/9-rag/project-document-assistant.py`, which asserts them. It uses existing recordings only: `handbook_vectors.py` (34 questions, 25 pages, MiniLM) and `cited_runs.py` (36 questions, SmolLM2 1.7B, the best 2 pages by BM25). No recording was made for this lesson.

The 34 have vectors and no replies. The 36 have replies and no vectors. So no answer was ever written from pages that the joined search chose. The page says it.

The script asserts that `answer` gives the same as `assistant_agent.version_1` for all 36, so versions 2 to 4 stay correct. The port in the widget agrees with the Python on 140 inputs (70 questions, service answering and down).

"Right" is decided by the patterns of the older lessons. Nobody graded the replies by hand.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Build beside, then switch | "in the background"; "Since all changes of aliases happen atomically, no concurrent requests will be affected during the switch." | qdrant.tech/documentation/concepts/collections |
| Dropbox's search | "a traditional information retrieval (IR) approach combined with on-the-fly chunking and reranking" | dropbox.tech, building-dash-rag-multi-step-ai-agents-business-users, 2025-04-24 |
| Dropbox's freshness | "both periodic data syncs and the implementation of webhooks whenever appropriate" | same |

## Could not confirm

- That a stronger model needs the check less often is an expectation. No other model was run.
- `serve` was not run. Only the application behind it, through a function call.
- "A demo that refuses a broken index is rare" is an opinion.

## Browser list

- `<doc-assistant>`: the select with three groups and long questions at 390 px, three lists beside each other and stacked, both themes, keyboard.
- `question-to-citation`: five boxes with a small second line, wide and narrow; a question without a recording (3 steps), one that passes (5 steps), one that fails.
- Cells in Pyodide: `b2-cell` and `d2-gone` build 25 indexes each.
