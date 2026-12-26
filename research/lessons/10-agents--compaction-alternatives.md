# Claims: 10-agents/compaction-alternatives

All pages opened 2026-12-26.

| Claim | Quote | Source |
|---|---|---|
| Compaction first | "For most use cases, server-side compaction is the primary strategy for managing context in long-running conversations. The strategies on this page are useful for specific scenarios where you need more fine-grained control over what content is cleared." | https://platform.claude.com/docs/en/build-with-claude/context-editing |
| Defaults | trigger 100,000 input tokens; keep 3 tool uses; beta | same |
| With the memory tool | "when a long workflow would exceed the context window and Claude still needs details from old tool results. Claude can write those details to memory files, then look them up after the results are cleared" | same |
| The warning | "On Claude Opus 5.6 and Claude Sonnet 5.6, the API doesn't send this warning, so test whether Claude saves what it needs in time." | same |
| `exclude_tools` | "never cleared, but they keep taking up context" | same |
| Your copy | "Your application keeps the full, unmodified conversation history, and you don't need to sync it with the edited version." | same |
| Memory and compaction | "memory preserves the information that must survive summarization" | https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool |
| The added instruction | "ASSUME INTERRUPTION: Your context window might be reset at any moment" | same |
| Helpers | "returns only a condensed, distilled summary of its work"; often 1,000 to 2,000 tokens | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents (2025-09-29) |
| Which for what | compaction "maintains conversational flow for tasks requiring extensive back-and-forth"; notes "excels for iterative development with clear milestones"; several agents "where parallel exploration pays dividends" | same |
| 29%, 39%, 84% | context editing alone 29%, with the memory tool 39%, internal agentic search set; 84% fewer tokens in a web search test of 100 turns; no model and no number of tasks given | https://claude.com/blog/context-management (2025-09-29) |

Our own numbers: `code/_lib/four_ways.py`, asserted by `code/10-agents/compaction-alternatives.py`. Token counts by js-tiktoken 1.0.21, `o200k_base`. The widget's copy agreed with the Python in 40 runs (cached cost within 1, rounding).

The summary way sends 16,313 tokens here and 13,015 in Compaction 1. Here the summary call sends the whole conversation, and there is one more question at the end.

## Could not confirm

- Which way is best with a real model on this task: not run. The page says that "right" means right for the stand-in.
- The number of jobs each way carries is an estimate from averages. Only ten jobs were run.
- "What each way does to trust" is our reasoning, and is marked as inferred.

## Browser list

- `<ways-lab>` at 390 px, both themes, keyboard: the table may need to scroll sideways, three boxes, the refused way, the chart.
- The flow `make-room` follows the way chosen in the table, and has a sensible text for helpers and for sending everything.
