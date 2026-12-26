# Claims sheet: 13-inside-claude-codex/one-prompt-end-to-end

Every page opened on 2026-12-26. `REPO` is https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs (commit of 2026-12-25, not a release; newest release that day 0.180.0).

## What the trace is

A stand-in (`code/_lib/prompt_trace.py`). Neither `codex` nor `claude` was run, and no log, configuration or session file was read. Order and shapes of the opening: OpenAI's post. Size of the instructions: 7,589 bytes, the size of `core/gpt-5.2-codex_prompt.md` at the commit. All other texts are ours. Tokens: characters / 4.

## Claims

| Claim | Evidence | Source, date | Label |
|---|---|---|---|
| Order of the prompt; roles by weight | "(in decreasing order of priority): system, developer, user, assistant"; "the order of the first three items in the prompt is determined by the server, not the client" | https://openai.com/index/unrolling-the-codex-agent-loop/ , 2026-01-23 | documented |
| Exact prefix | "the old prompt is an exact prefix of the new prompt. This is intentional" | same | documented |
| MCP tools bug | "we failed to enumerate the tools in a consistent order, causing cache misses" | same | documented |
| January: no previous_response_id | "Codex does not use" it "today, primarily to keep requests fully stateless and to support Zero Data Retention (ZDR)" | same | documented |
| December: WebSocket, only new items | `get_incremental_items`; "so the next request can reuse the same connection and `previous_response_id`"; `store: false` | REPO/core/src/client.rs | documented (source) |
| Instructions as first developer message; tools inside `input` for most listed models | BaseInstructionsFragment; `use_responses_lite` true for 14 of 15 bundled models | REPO/core/src/client.rs, REPO/models-manager/models.json | documented (source) |
| Usage, OpenAI | example 12,000 input, 4,000 cached, 7,000 written | https://developers.openai.com/api/docs/guides/prompt-caching | documented |
| Usage, Anthropic | "total_input_tokens = cache_read_input_tokens + cache_creation_input_tokens + input_tokens"; example 100,000 / 0 / 50 | https://platform.claude.com/docs/en/build-with-claude/prompt-caching | documented |
| Multiples 0.1 (0.05 on some) and 1.25 | both guides | same two pages | documented |
| Claude Code sends everything again; order of its layers | "Claude Code re-sends the full context: the system prompt, your project context, every prior message and tool result, and your new message" | https://code.claude.com/docs/en/prompt-caching | documented |
| Sample of `codex exec --json` | copied without change | https://learn.chatgpt.com/docs/non-interactive-mode | documented |
| `codex debug prompt-input` | "Render the exact model-visible prompt input list as JSON." | https://learn.chatgpt.com/docs/developer-commands?surface=cli | documented |
| `OTEL_LOG_RAW_API_BODIES=file:<dir>`, `query_source` | full bodies as files; values such as "compact" | https://code.claude.com/docs/en/monitoring-usage | documented |
| Trace files of Codex may change | formats "are temporary implementation details" | REPO/rollout-trace/README.md | documented |
| Earlier input stays billed with previous_response_id | quoted in 0-start/messages | that lesson | documented |

## Could not confirm

- The text of OpenAI's server-side system message: not public.
- Claude Code's system prompt on its docs pages: not found. The docs describe how to log your own. We did not do it.
- How December's Codex continues a list on the server with `store: false`: no page found that explains it.
- The four commands under "Make your own trace" were not run by us.
- Real token counts of either product for such a task.

## Browser list

- `<prompt-trace>` at 390 px: summary rows in two or three lines, no sideways scroll. Focus stays on a request button after a click.
- The flow in both layouts, with each of the four combinations of switches; the bar moves from the cached to the new part.
- The marks for new items in dark and print colours.
- The three hand notes and the summary note.
