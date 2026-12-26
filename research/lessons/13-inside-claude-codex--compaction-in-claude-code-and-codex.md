# Claims: 13-inside-claude-codex/compaction-in-claude-code-and-codex

All pages opened 2026-12-26. Codex source at commit `f8cc658d4616a071489aa0d2d67a04b57cb20412` (2026-12-25T01:37:59Z). `CX` stands for `https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/`. Neither product was run.

| Claim | Quote or code | Source |
|---|---|---|
| Codex compacts at min(configured, 90% of the window) | `auto_compact_token_limit`; unit test: 272,000 with 250,000 gives 244,800 | CX protocol/src/openai_models.rs |
| Windows of 272,000 and 500,000 exist | `gpt-6.3-astra` 272,000, `gpt-6.2-sol` 500,000 | CX models-manager/models.json |
| Text path keeps up to 20,000 tokens of user messages, newest first, cutting the one that does not fit | `COMPACT_USER_MESSAGE_MAX_TOKENS`, `build_compacted_history_with_limit`: `.rev()`, `if remaining == 0 { break; }` | CX core/src/compact.rs |
| Path through OpenAI's API keeps up to 64,000 | `RETAINED_MESSAGE_TOKEN_BUDGET: usize = 64_000` | CX core/src/compact_remote_v2.rs |
| The provider decides the path | capability of the provider; config: "`unsupported` uses local compaction; `v2` sends compaction triggers through Responses." | CX model-provider/src/capabilities.rs; https://learn.chatgpt.com/docs/config-file/config-reference |
| Skill text is not a user message in Codex | `is_skill_prompt_fragment` in the list of contextual fragments, which `parse_user_message` skips | CX core/src/context/contextual_user_message.rs, core/src/event_mapping.rs |
| Cut in the middle, 4 bytes a token, marker rounded up | `APPROX_BYTES_PER_TOKEN: usize = 4`, `…{removed_tokens} tokens truncated…` | CX utils/string/src/truncate.rs |
| Overflow of the request | "Trim from the beginning to preserve cache (prefix-based) and keep recent messages intact." | CX core/src/compact.rs |
| Prompt of the text path | "Create a handoff summary for another LLM that will resume the task." | CX prompts/templates/compact/prompt.md |
| AGENTS.md chain | "Codex builds an instruction chain when it starts"; root down to the current directory | https://learn.chatgpt.com/docs/agent-configuration/agents-md |
| Claude Code: root CLAUDE.md after compaction | "Reloaded from disk" | https://code.claude.com/docs/en/context-window |
| Claude Code: sub-folder CLAUDE.md | "Claude Code reloads them on demand" | same |
| Claude Code: when a sub-folder file loads | "Claude Code loads each one once Claude reads, writes, or edits another file in that subdirectory"; on-demand files "load into the conversation history on demand, so compaction can summarize them away" | https://code.claude.com/docs/en/memory, context-window |
| Codex: compaction on a model change | `maybe_run_previous_model_inline_compact`: smaller window and the session over the new limit (also runs when the model's compaction hash changes) | CX core/src/session/turn.rs |
| Claude Code: files | "Claude gets the paths of up to five of the most recently modified files, so it can read them again" (v2.1.345 or later) | same |
| Claude Code: skills | "keeping the first 5,000 tokens of each. Re-attached skills share a combined budget of 25,000 tokens. Claude Code fills this budget starting from the most recently invoked skill" | https://code.claude.com/docs/en/skills |
| Claude Code: requests are in the summary | "The summary keeps your requests and key code snippets, but detailed instructions from early in the conversation may be lost. Put persistent rules in CLAUDE.md." | https://code.claude.com/docs/en/how-claude-code-works |
| Claude Code: when | "On `auto` at 400K, compaction runs at about 367K tokens."; with 1M "about 967K tokens" | https://code.claude.com/docs/en/model-config |
| Idle compaction | default on, 200,000 tokens, about an hour | https://code.claude.com/docs/en/settings-reference#idlecompaction |
| The summary request reads the cache | the request repeats system prompt, tools and history | https://code.claude.com/docs/en/prompt-caching |

Our own numbers (3, 4, 6, 1, 7,640, 63,800 gives 140, 5 and 1 rounds) come from `code/_lib/two_compactors.py` and an invented session.

## Could not confirm

- Whether Claude Code keeps any user message word for word. The docs put requests in the summary. Its prompt is not public.
- Whether the last skill is cut to fit the 25,000 or left out. We leave it out and say so.
- The full order of Claude Code's rebuilt list.
- What Codex's encrypted item contains.
- That nothing in Codex re-adds changed file paths or skill text: inferred, because the compaction code drops them and we found nothing that adds them.
- Nothing was tried in either product.

## Browser list

- `<two-compactors>` at 390 px: sliders, list in two columns, long fact lines.
- The flow in both widths, for all three products and with 0 and 6 later skills.
- The hand notes and the summary note: text inside the picture.
- Both themes, keyboard on the sliders, reduced motion.
