# Claims sheet: 9-rag/agentic-search

Written 2026-12-26. All pages opened with the fetch tool on that day.

## Our own numbers

All computed by `code/9-rag/agentic-search.py`, which asserts them, with `code/_lib/agentic_search.py` over 32 documents (25 of `handbook.py`, 7 of ours) and BM25. 14 questions of ours. The queries were written before any search was run on them, except those of the two hop questions, which were added with the 7 extra documents after a first run, because no question needed one document to find another. No model chose or judged anything: the stand-in is given the text that settles each part. The page says so three times. Tokens are characters / 4.

The widget is a port. Compared with the Python on 392 runs (14 questions, k of 1, 2, 3, 5, budgets 1 to 6, and one search): 0 differences in status, missing parts, both token counts and the full text.

## Outside claims

| Claim in the lesson | Quote | Source |
|---|---|---|
| Light references, fetch at run time | "maintain lightweight identifiers (file paths, stored queries, web links, etc.)" | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents (2025-09-29, extract) |
| Slower, dead ends | "runtime exploration is slower than retrieving pre-computed data"; "Without proper guidance, an agent can waste context by misusing tools, chasing dead-ends" | same |
| A mix may be best | "the most effective agents might employ a hybrid strategy, retrieving some data up front for speed" | same |
| Effort rules in the prompt | "Simple fact-finding requires just 1 agent with 3-10 tool calls" | https://www.anthropic.com/engineering/multi-agent-research-system (2025-06-13, extract) |
| Long queries, start wide | "Agents often default to overly long, specific queries that return few results."; "Start wide, then narrow down." | same |
| Agents that do not stop | "scouring the web endlessly for nonexistent sources" | same |
| Web search tool: who decides | "Claude determines when to search based on the prompt." | https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-search-tool (page text) |
| `max_uses` | "limits the number of searches in a single turn. Single-fact queries typically use 1–3 searches; comparative or multientity research can use 10 or more."; "Failed searches count against the limit."; error `max_uses_exceeded` | same |
| Price and tokens | "$10 USD per 1,000 searches"; "Search results count as input tokens, both while Claude keeps searching within a turn and in later conversation turns." | same |
| OpenAI `max_tool_calls` | "To limit tool calls in one response, set `max_tool_calls` alongside `tools` at the top level"; "All built-in tools share the limit."; "If a task spans multiple responses, track the remaining calls in your application." | https://developers.openai.com/api/docs/guides/deep-research (extract) |

"(extract)" means that the page was read as a model-written extract with quotations, not as raw text. Check those quotes against the page before publishing.

## Could not confirm, or our own judgement

- How well any real model writes these queries or knows when to stop. Not measured, and said on the page.
- The JSON tool definition in Go deeper was not run with a model. The page says so.
- The advice list, the trade-off table, the bug table, "3 searches left" and "set the budget a little above": our judgement.
- The example of a company with 300 depots is arithmetic on how ties are listed, not a measurement.

## Browser list

1. `<search-desk>`: loads both files. a11 with the searches `Harbour Street` and `West depot`: two ticks, 156 returned, 286 read, and the row below says 209 and "in part".
2. Holiday question: `holiday` finds nothing, `annual leave` finds it. Wifi question: "Let the stand-in search" makes 4 searches, 644 read, "no".
3. Enter in the text field searches, focus stays there, the button is off when no searches are left. After "Start again" it works again.
4. 390 px: the form stacks, the table fits without sideways scroll, the long question wraps in the select.
5. The flow, wide and narrow, for a11, a07 (3 searches, the first one empty) and a04 (longest question, 3 results each): the list of needs does not overlap the result boxes or the pips. The question in step 1 accepts "No".
6. The flow with k = 5: five result boxes per step. On a phone they end near y = 340, just above the "needed" line. Check for overlap.
7. Changing a field in the desk resets the flow once, not twice. Both themes, reduced motion.
