# Claims: 10-agents/context-engineering-trimming

All pages opened 2026-12-26.

| Claim | Quote | Source |
|---|---|---|
| Clearing, how | "the API automatically clears the oldest tool results in chronological order. The API replaces each cleared result with placeholder text"; tool calls stay unless `clear_tool_inputs` is true | https://platform.claude.com/docs/en/build-with-claude/context-editing |
| Defaults | `trigger` 100,000 input tokens; `keep` 3 tool uses; `clear_at_least` none; `exclude_tools` "should never be cleared"; "Context editing is in beta" | same |
| Clearing and the cache | "Invalidates cached prompt prefixes when content is cleared. To account for this, clear enough tokens to make the cache invalidation worthwhile." | same |
| Compaction first | "server-side compaction is the primary strategy for managing context in long-running conversations" | same |
| Clearing is light | "One of the safest lightest touch forms of compaction is tool result clearing" | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents (2025-09-29) |
| Tool search | "Keep your 3–5 most frequently used tools non-deferred"; use it with "10 or more tools" or "more than 10k tokens"; "Claude's ability to pick the right tool degrades once you exceed 30–50 available tools" | https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool |
| Tool search, internal test | Opus 4 from 49% to 74% on MCP evaluations | https://www.anthropic.com/engineering/advanced-tool-use (2025-11-24) |
| Prices, Claude Sonnet 5.6 | "$2 / MTok", 5-minute write "$2.50 / MTok", hit "$0.10 / MTok" | https://platform.claude.com/docs/en/build-with-claude/prompt-caching |
| Coding agents | SWE-bench Verified, 500 instances, SWE-agent, M = 10. Raw / masking / summary: Qwen3-Coder 480B 53.4% $1.29, 54.8% $0.61, 53.8% $0.64; Gemini 2.5 Flash 32.8% $0.41, 35.6% $0.18, 36.0% $0.24; with thinking 40.4% $0.56, 36.4% $0.24, 31.4% $0.25; Qwen3-32B 17.0% $1.12, 15.0% $0.55, 16.0% $0.50; with thinking 23.0% $0.51, 24.6% $0.46, 24.8% $0.51 | https://arxiv.org/html/2508.21433 (2025-08-29, v3 2025-10-27) |
| Results' share, limits | observations about 84% of an average SWE-agent turn; best window depends on the scaffold; software tasks only (paraphrased) | same |

Our own numbers: `code/_lib/trim_run.py` on the run of `context_run.py`, asserted by `code/10-agents/context-engineering-trimming.py`. The two new texts, the placeholder (17 tokens) and the `find_tools` definition (83), were counted with js-tiktoken 1.0.21, `o200k_base`. The recorded replies are those of `code/_lib/long_runs.py`. No new recording was needed. The widget's copy agrees with the Python in all 48 settings (tokens, missing facts, both costs).

## Could not confirm

- What a model would do in the scripted run after a cut: not tested. The page says so.
- The cached cost ignores minimum cacheable lengths, block positions and expiry. The page calls it the best case.

## Found in another lesson's file

In `context_run.py` the scripted `edit_file` call replaces two lines as one text, but in the scripted `export/config.py` a comment line stands between them. The edit as written would not match. This lesson therefore tests for the first of the two lines only.

## Browser list

- `<trim-bench>` at 390 px, both themes, keyboard. Long "Not in the window" lines wrap.
- The flow `trim-run` starts once the two Python files are loaded, and changes with the four lists.
- The cell `m1-recorded` loads `long_runs.py`.
