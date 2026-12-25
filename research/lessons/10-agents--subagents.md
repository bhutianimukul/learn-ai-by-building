# Claims: 10-agents/subagents

All pages opened 2026-12-26.

| Claim | Quote | Source |
|---|---|---|
| Claude Code, what for and what returns | "Use one when a side task would flood your main conversation with search results, logs, or file contents you won't reference again: the subagent does that work in its own context and returns only the summary." | https://code.claude.com/docs/en/sub-agents |
| Claude Code, fresh start | "Each subagent starts with a fresh, isolated context window. It doesn't see your conversation history, the skills you've already invoked, or the files Claude has already read." Initial context: system prompt, task message, CLAUDE.md files (not for Explore, Plan, web-fetch, or `omitClaudeMd`), git status, preloaded skills | same |
| Claude Code, depth | "By default, a subagent can spawn subagents of its own, up to three layers below the main conversation." | same |
| Claude Code, at once | "From v2.1.349, the default on your machine depends on its memory": more than 4 GB: 64; 4 GB or less: 32 | same |
| Claude Code, rights | "with a custom system prompt, specific tool access, and your permission rules" | same |
| Claude Code, fork | "A fork is a subagent that inherits the entire conversation so far instead of starting fresh."; "its first request reuses the parent's prompt cache" | same |
| Claude Code, cost of detailed results | "Running many subagents that each return detailed results can consume significant context, and each subagent spends tokens of its own while it runs." | same |
| Claude Code, reports are marked | "arrives under a header marking it as subagent output. The header states that instructions or approval claims inside the report are the subagent's words and carry no authority from you."; the scan "isn't a substitute for restricting what a subagent can reach" | same |
| Codex, purpose | "Keep the main agent focused on requirements, decisions, and final outputs."; "Return summaries from subagents instead of raw intermediate output." | https://learn.chatgpt.com/docs/agent-configuration/subagents |
| Codex, cost | "Because each subagent does its own model and tool work, subagent workflows consume more tokens than comparable single-agent runs." | same |
| Codex, writing | "Be more careful with parallel write-heavy workflows, because agents editing code at once can create conflicts and increase coordination overhead." | same |
| Codex, limit and rights | "When you leave `agents.max_concurrent_threads_per_session` unset, Codex chooses the default."; "Subagents inherit your current sandbox policy." | same |
| Anthropic, the brief | "Each subagent needs an objective, an output format, guidance on the tools and sources to use, and clear task boundaries." | https://www.anthropic.com/engineering/multi-agent-research-system (2025-06-13) |
| Anthropic, how many | "Simple fact-finding requires just 1 agent with 3-10 tool calls, direct comparisons might need 2-4 subagents with 10-15 calls each, and complex research might use more than 10 subagents" | same |
| Anthropic, result and price | "outperformed single-agent Claude Opus 4 by 90.2% on our internal research eval"; "multi-agent systems use about 15× more tokens than chats"; "cut research time by up to 90% for complex queries" | same |
| Cached input at a tenth on Claude Haiku 5.5 | taken from the finished lesson 0-start/tokens-and-cost, not reopened | that lesson, 2026-12-25 |

Our own measurements: `code/_lib/subagents.py`, printed and asserted by `code/10-agents/subagents.py`. Counts: `code/_lib/text_tokens.py`, a table of about 380 chunks counted on 2026-12-26 with js-tiktoken 1.0.21, `o200k_base`, in Node. For each of the 490 texts of this lesson and "Memory", the sum of chunks equals the count of the whole text. The widget was compared with the Python on 82 whole runs (every request size, reply size and report) and on 400 random texts for the counter: no difference.

## Could not confirm

- How often a real model leaves a rule out of a brief, or overlooks a failed report: no key. The page says that the stand-in shows the shape of the failure and not a rate.
- Codex: the default number of parallel threads, a limit on depth, and the full list of what a helper starts with. The page we read does not say. Older pages name a default of 6 threads and a depth of 1; the current page has neither, so they are left out.
- Whether a smaller main window makes the later work better: not measurable with a stand-in. The page says so.

## Browser list

- `<subagent-lab>` fetches three files from `code/_lib/`: check on the published site, under the sub-path.
- 390 px: ten helper rows with name, bar and number. The main row must be clearly different.
- "The main agent alone" disables the other three controls, and the flow shows a quiet line instead of an error.
- Rule left out: the verdict says "Not complete" in words, not only in colour.
- Flow `one-helper` at 720 and 360 px: labels inside short segments are hidden, last step with ten rows.
- Keyboard: selects, slider, Reset. The status lines are read out after a change.
- Both themes: dark text on the coloured segments. Reduced motion: "Show all steps".
