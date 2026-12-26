# Claims sheet: 9-rag/stale-documents

Written 2026-12-26. All pages were downloaded on that day and the quotes were read in the page text.

## Our own numbers

All computed by `code/9-rag/stale-documents.py`, which asserts them: 25 handbook pages, one invented notice, 30 questions, BM25, a fixed "today" of 2026-06-01. The notes on replaced and checked pages (`code/_lib/freshness.py`) were written before the ranking was run. The 30 questions are older than this lesson.

The cosine 0.99 between the two refund policies is from the live lesson 9-rag/semantic-search. The "2 of 30 replies used the old version" is the recording in the live lesson 9-rag/rag-from-scratch.

## Outside claims

| Claim in the lesson | Quote | Source |
|---|---|---|
| Elastic: three decay functions | "The DECAY_FUNCTION should be one of linear, exp, or gauss." | https://www.elastic.co/docs/reference/query-languages/query-dsl/query-dsl-function-score-query |
| Origin defaults to now | "For date fields the default is now." | same |
| Scale is where the score reaches `decay` | "If no decay is defined, documents at the distance scale will be scored 0.5." | same. The three formulas are on the same page. |
| Azure: freshness function, `P365D` | "You use it to set an expiration period after which boosting stops for a particular document." | https://learn.microsoft.com/en-us/azure/search/index-add-scoring-profiles |
| Azure AI Search and Foundry IQ | "Foundry IQ (Azure AI Search)" | https://learn.microsoft.com/en-us/azure/search/search-how-to-index-azure-blob-changed-deleted |
| Qdrant: exp, gauss and linear decay; the example adds | "score = score + exp_decay(current_time - point_time)" | https://qdrant.tech/documentation/concepts/search-relevance/ |
| Notion: fast path for edits | "keeping live workspaces up-to-date with sub-minute latency" | https://www.notion.com/blog/two-years-of-vector-search-at-notion (19 February 2026). It describes the pipeline at the launch in November 2023. |

## Could not confirm, or our own judgement

- PLAN.md names "Notion (2026)" as the source. That post is about keeping an index in step and about cost. It says nothing about ranking by age or expiry, so the lesson uses it for one sentence only.
- The advice on half-lives per kind of document, on floors, on the brake at 20% and on reviews is our judgement.
- No claim is made about how often stale pages cause wrong answers in real companies.

## Browser list

1. `<fresh-box>`: loads both files. On-call question, slider off: the 2025 page leads with 3.75. One year: the 2026 page leads with 3.20. BX-200 question at one year: the BX-210 page leads.
2. The count under the box: 18 (off), 21, 20, 18, 14, 8 along the slider; 20 with the box ticked and the slider off.
3. 390 px: rows stack, example buttons are full width, no sideways scroll. In the flow the page names stay inside their boxes and the numbers beside them are not cut off.
4. The flow with the slider off uses one year and says so. Its choice question and its number question accept the right answers for all four examples.
5. A question that matches nothing ("zzz") shows the quiet line, and the flow recovers.
