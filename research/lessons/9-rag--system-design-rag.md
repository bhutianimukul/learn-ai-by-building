# Claims sheet: 9-rag/system-design-rag

Written 2026-12-26. Pages opened that day. The Dropbox quotes, the Qdrant formula, the Microsoft quote and the OpenAI and Anthropic prices were compared again with the raw page text on 2026-12-26.

## Where the numbers come from

Merrowdale is invented. All sizes, rates, times and limits are guesses of ours in `code/_lib/search_plan.py`. `code/9-rag/system-design-rag.py` asserts the computed numbers. No model and no search ran, and the page says so. The port in the widget agrees with the Python on all 432 designs. Exactly one of them keeps all five limits; the limits were chosen so.

Simplifications: the three rates are multiplied as if independent; the reranker keeps the same share from 20 candidates as from 100; slow cases of the parts are added.

## Claims

| Claim | Quote or value | Source |
|---|---|---|
| Size of vectors | "dense_size = base * dimensions * bytes_per_dim", float32 = 4 bytes | qdrant.tech/documentation/guides/capacity-planning |
| Permissions are late in a product | "Permission refresh doesn't provide immediate revocation or a corpus-wide freshness SLA."; "indexed snapshots: ACL-only changes use default-enabled, roughly daily automatic refresh" (files in its data lake) | learn.microsoft.com, search-document-level-access-overview, 2026-12-17 |
| Dropbox, all of the card | "Information is often scattered across multiple applications and formats."; "a traditional information retrieval (IR) approach combined with on-the-fly chunking and reranking"; "Documents are chunked at query time to ensure we're pulling only the relevant sections."; "avoiding the pitfalls of purely semantic or purely lexical retrieval"; "both periodic data syncs and the implementation of webhooks whenever appropriate"; "we stayed under 1–2 seconds for over 95% of our queries" | dropbox.tech, building-dash-rag-multi-step-ai-agents-business-users, 2025-04-24 |
| Embedding prices | text-embedding-3-small $0.02, -3-large $0.13 per million tokens | developers.openai.com/api/docs/pricing |
| Model prices | Claude Sonnet 5.6 $2 / $10, Claude Haiku 5.5 $0.10 / $0.50 for prompts up to 100,000 tokens | platform.claude.com pricing |

## Could not confirm

- "In many systems a new permission is not an edit": general experience, plus the Microsoft quote for one product. No wiki was tested.
- A reranker for 150,000 questions at $150 a month, 600 ms for 100 candidates, a permission check in 100 ms: guesses.
- The rollout by weeks is a judgement of ours.
- What "under 1–2 seconds" at Dropbox covers exactly (search only, or the whole answer).

## Browser list

- `<search-planner>` at 390 px: six groups of buttons, then five rows with the limit under the value. Keyboard, both themes.
- `one-closed-page` with night, poll and events, with and without the question to the source, wide and narrow.
- `<design-canvas id="merrowdale">` with its `<scoring-guide>` far below.
- The wild card with `ask`. The title in the front matter is quoted because it has a colon.
