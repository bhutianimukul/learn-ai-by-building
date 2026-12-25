# Claims: 10-agents/compaction-build-it

All pages opened 2026-12-26 unless noted.

| Claim | Quote | Source |
|---|---|---|
| Compact before the window is full | "The conversation must still fit the model's context window, so compact before you outgrow it." | https://platform.claude.com/docs/en/build-with-claude/compaction-on-demand |
| Results first | "If the last `assistant` turn ends in a tool call, send that turn's tool results first. Otherwise, the API rejects the request." | same |
| Same system prompt and tools | "Use the same system prompt and tools as in the rest of the conversation."; "On a model with preserved thinking, a mismatch invalidates the thinking in any turns that you keep." | same |
| Room for the summary | "Claude Opus 5.6 writes long summaries, so set the limit to at least 16,000 on that model."; code comment: "max_tokens caps the whole call, including any thinking" | same |
| No summary | "In every case you can continue without a summary and compact later."; causes in the table: `max_tokens`, `model_context_window_exceeded` ("There was no room for the summarization prompt."), `tool_use`, `refusal`, `end_turn`; "When no summary comes back, the loop keeps its history and asks again after the next turn." | same |
| The old summary is summarised again | "The new block summarizes the old summary and everything after it." | same |
| In the background | "The request runs while work continues, and you swap the block in when it arrives." | https://platform.claude.com/docs/en/build-with-claude/compaction |
| Own prompt | custom `instructions` replace the default prompt | compaction-on-demand |
| Claude Code, what survives | table "What survives compaction": system prompt "Both still apply"; project-root CLAUDE.md, auto memory and the plan "Reloaded from disk"; "On v2.1.345 or later, Claude gets the paths of up to five of the most recently modified files, so it can read them again" | https://code.claude.com/docs/en/context-window |
| Claude Code, summary | "replaces the conversation with a structured summary"; example 22,225 → 10,195 tokens, summary 1,725; "The counts are illustrative" | same |
| Claude Code, what is lost | "The summary keeps your requests and key code snippets, but detailed instructions from early in the conversation may be lost." | https://code.claude.com/docs/en/how-claude-code-works |
| Claude Code, thrashing | "If a single file or tool output is so large that context refills immediately after each summary, Claude Code stops auto-compacting after a few attempts and shows an error instead of looping." | same |
| Claude Code, when | "On `auto` at 400K, compaction runs at about 367K tokens."; "Your later requests are smaller when compaction runs sooner, so long sessions use fewer tokens." | https://code.claude.com/docs/en/model-config |
| Five files in 2025 | "The agent can then continue with this compressed context plus the five most recently accessed files." | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents (2025-09-29) |
| Codex keeps user messages | `COMPACT_USER_MESSAGE_MAX_TOKENS: usize = 20_000`; newest first; earlier summaries are not counted as user messages | https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/core/src/compact.rs |
| Codex summary prompt | "Create a handoff summary for another LLM that will resume the task."; current progress and key decisions; constraints or user preferences; clear next steps; critical data | https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/prompts/templates/compact/prompt.md |
| Codex summary prefix | "Another language model started to solve this problem and produced a summary of its thinking process" | `summary_prefix.md` in the same folder and commit |
| Codex, trigger and endpoint | `/responses/compact` when `auto_compact_limit` is exceeded, with an opaque `encrypted_content` item | https://openai.com/index/unrolling-the-codex-agent-loop/ (2026-01-23) |
| Thinking blocks after a cut | taken from the finished lesson 0-start/context-window-and-limits, not reopened | that lesson |

Our own measurements: `code/_lib/compaction.py`, counted 2026-12-26 with js-tiktoken 1.0.21, `o200k_base`, in Node. The agent and the summary are rules. The widget was compared with the Python on 988 runs: sizes, bill, logs read, report and error are equal.

## Could not confirm

- What a model's summary keeps on this task: no key, and not claimed. Compaction 2 is the lesson for it.
- That text from a tool result can plant an "approval" in a summary. The page marks it as inferred and says it is not tested.
- Which of its two paths Codex uses by default today. The page says that both exist.

## Browser list

- `<compaction-lab>` loads `code/_lib/compaction.py` with fetch: check it on the published site, under the sub-path.
- 390 px: the chart with 30 requests (vague summary), the request picker and the message list.
- Keyboard: four controls, picker, Reset. The status text is read out after a change.
- Compact at 2,400: the refused request is shown as an error, in words and not only in colour.
- Cut anywhere, keep 300: the pairing error appears. With 400 it does not.
- Flow `compact-once` at 720 and 360, with a setting under which no compaction happens.
- The comparison table under "In real models" scrolls inside its box at 390 px.
