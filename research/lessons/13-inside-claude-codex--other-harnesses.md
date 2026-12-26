# Claims: 13-inside-claude-codex/other-harnesses

All pages opened 2026-12-26. Source files read raw at these commits. None of the products was run.

- `G`: https://github.com/google-gemini/gemini-cli/blob/65067659da4db7a7f354379b7aa118b3cf2b749a/ (2026-12-24)
- `O`: https://github.com/anomalyco/opencode/blob/d31628b0d7cfbd9cb68dad2ad7cdec9c70736371/ (2026-12-26)
- `M`: https://github.com/SWE-agent/mini-swe-agent/blob/eea7bc9f9c5eed05a176203c4eb8734c95d26e1e/ (2026-12-18)
- `A`: https://github.com/Aider-AI/aider/blob/5dc9490bb35f9729ef2c95d00a19ccd30c26339c/ (2026-05-22)

| Claim | Quote or code | Source |
|---|---|---|
| Gemini CLI shortens at half the window, keeps about 30% | `DEFAULT_COMPRESSION_TOKEN_THRESHOLD = 0.5`, `COMPRESSION_PRESERVE_THRESHOLD = 0.3` | G packages/core/src/context/chatCompressionService.ts |
| Old tool output is masked | `50000` protected, `30000` minimum | G packages/core/src/context/toolOutputMaskingService.ts |
| Loop check: 5 repeats, cycles of 1 to 5 | `TOOL_CALL_LOOP_THRESHOLD = 5` | G packages/core/src/services/loopDetectionService.ts |
| No limit on session turns by default | the check runs only when `getMaxSessionTurns() >= 0`; default is -1 | G packages/cli/src/nonInteractiveCli.ts |
| Edits and commands: ask; without a person, deny | policy rules `ask_user` and `deny` | G packages/core/src/policy/policies/ |
| Who can use Gemini CLI | "Organizations with **Gemini Code Assist Standard / Enterprise** or **Code Assist for GitHub** on Google Cloud *(plus legacy paid API / Vertex keys)*" | G README.md |
| The move | "moved to Antigravity CLI on June 18, 2026" | G README.md; https://developers.googleblog.com/an-important-update-transitioning-gemini-cli-to-antigravity-cli/ (2026-05-19) |
| Not for benchmarks | "Don't use Gemini CLI to benchmark Gemini models—its harness isn't tuned for Gemini 4+ and produces unrepresentative scores." | G README.md |
| Antigravity CLI: README, changelog, examples, no agent source | full recursive file tree at commit `d7c413c43d8e5c2f995c7e4181aa473fb46fc652`, checked again 2026-12-26 | https://github.com/google-antigravity/antigravity-cli |
| `-p` is headless: no person to ask | "Use -p/--prompt for non-interactive (headless) mode"; folder trust is off by default | G packages/cli/src/config/config.ts, docs/cli/trusted-folders.md |
| OpenCode keeps 15% free, at least 16,000; keeps 15,000 | `RESERVE_SHARE = 0.15`, `RESERVE_MIN = 16_000`, `keep: 15_000, background: true` | O packages/core/src/session/compaction.ts |
| OpenCode picks the edit tool by name | `includes("gpt-")`, not `gpt-4`, not `oss` | O packages/core/src/tool/model-policy.ts |
| mini-SWE-agent: README against default | "Has a completely linear history"; `config.pop("context_class", "compact")` | M README.md, src/minisweagent/context/ |
| mini-SWE-agent: stop word on the first output line, exit code 0 | `_check_finished` | M src/minisweagent/environments/local.py |
| mini-SWE-agent: 3 dollars, 3 format errors, 196 lines | `cost_limit` 3.0, `step_limit` 0 | M src/minisweagent/agents/default.py |
| Aider: three reflections | "Only {self.max_reflections} reflections allowed, stopping."; `max_reflections = 3` | A aider/coders/base_coder.py |
| Aider: finished chat | `min(max(max_input_tokens / 16, 1024), 8192)` | A aider/models.py |
| Aider: repository map | one eighth, 1,024 to 4,096 | A aider/models.py; https://aider.chat/docs/repomap.html |
| Aider: first match | `perfect_replace` returns at the first equal slice | A aider/coders/editblock_coder.py |

Our own numbers (5 and 2 requests, 4 replies, the limits at 64,000 and 200,000) come from `code/_lib/harness_parts.py` with replies that we scripted.

## Could not confirm

- That the printed commands work as written. They were not run.
- Why OpenCode gives most GPT models `patch`: our reason is inferred.
- Anything about how Antigravity CLI's loop works.
- OpenCode's 16,000 minimum applies from a window of 32,000. The lesson's cell leaves this out; the port in `code/_lib` has it.
- Aider's other edit formats and its architect mode are not in the lesson.

## Browser list

- `<harness-lab>` at 390 px: four bars, both sliders by keyboard, the upright line in both themes.
- The flow `harness-turns` for all four harnesses, both widths. Longest label: `run_shell_command`.
