# Claims sheet: 13-inside-claude-codex/tools-of-a-coding-agent

Written 2026-12-26. All pages and source files were opened on that day. Codex source: `openai/codex` at commit `f8cc658d4616a071489aa0d2d67a04b57cb20412` (committed 2026-12-25). Neither Claude Code nor Codex was run.

Base of the source links: https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/

## Our own numbers

All computed by `code/13-inside-claude-codex/tools-of-a-coding-agent.py`, which asserts them. `code/_lib/two_edits.py` holds the exact replacement (ours) and a port of `apply-patch/src`. The port reproduces the example patch from Codex's own prompt. It was not compared with the Rust program.

- Repeated line: guest 103 and gift 107 without a heading, 102 and 108 with it.
- Missing indentation: guest 105 to 85, member 90 to 80.
- Characters for one edit: patch 106, Edit as JSON 130, whole file as JSON 320.

## Outside claims

| Claim in the lesson | Quote or place | Source |
|---|---|---|
| Edit replaces exact text, once | "The Edit tool performs exact string replacement." "`old_string` must appear exactly once." "A single character of whitespace or indentation difference is enough to miss." | https://code.claude.com/docs/en/tools-reference |
| Read before edit | "Newer models can edit an unread file when reading it wouldn't need a permission prompt and the Read tool is available." | same |
| `Glob` and `Grep` are not there by default | "Absent by default on macOS, Linux, and WSL." | same |
| 58 tool names | our count: 60 rows in the table, two of them marked "Removed" | same |
| To-do tools off on newer models | "On newer models, Claude keeps track of multi-step work without a written checklist, and the tools' definitions and reminders take up context." | same |
| Bash: new process, folder kept, two minutes | section "Bash tool behavior" | same |
| Error texts for no match and several matches | "Error: Found 3 matches for replacement text. Please provide more context to make a unique match." "Error: No match found for replacement. Please check your text and try again." | https://platform.claude.com/docs/en/agents-and-tools/tool-use/text-editor-tool |
| Code Mode in Claude Code | "Code Mode is experimental and off by default." | https://code.claude.com/docs/en/code-mode |
| Codex's search: four looks, first fit | "Matches are attempted with decreasing strictness: exact match, then ignoring trailing whitespace, then ignoring leading and trailing whitespace." and the last pass for Unicode punctuation | `apply-patch/src/seek_sequence.rs` |
| Position moves on, `@@` moves the start, context lines keep the file's text, error texts | function `compute_replacements` | `apply-patch/src/file_update.rs` |
| All files are worked out before the first write | function `verify_apply_patch_args` | `apply-patch/src/invocation.rs` |
| Writing goes file by file | the write loop | `apply-patch/src/lib.rs` |
| Freeform tool with a grammar | "This is a FREEFORM tool, so do not wrap the patch in JSON." | `core/src/tools/handlers/apply_patch_spec.rs`, `core/assets/tools/apply_patch.lark` |
| `exec_command`, `write_stdin`, 10 seconds | parameter descriptions | `core/src/tools/handlers/shell_spec.rs` |
| No tool that reads a text file | no such tool in the plan of tools | `core/src/tools/spec_plan.rs` |
| `update_plan` off unless configured | `resolve_update_plan_enabled` | same |
| Code mode only for all built-in models but `gpt-5.5` | `tool_mode: "code_mode_only"` | `models-manager/models.json` |
| What `exec` is, and `text()` | "Run JavaScript code to orchestrate/compose tool calls"; helpers `text()`, an image helper, `audio()`, `generatedImage()`, `notify()` | `code-mode-protocol/src/description.rs` |
| `update_plan` in January | tool list in the post | https://openai.com/index/unrolling-the-codex-agent-loop/ (2026-01-23) |

## Could not confirm, or our own judgement

- Whether a model list from OpenAI's servers replaces the one in the source. Marked "not public" on the page.
- The wording of the definitions and error texts that Claude Code itself sends. The page says that the error texts come from the API's text editor tool.
- How often models write wrong spaces, or which format gives fewer wrong edits. Not measured, and said on the page.
- "The model knows these programs well" and "a model counts badly" are our explanations, not vendor claims.
- The JavaScript example is ours, written after the tool's description. It was not run in Codex.
- Everything here moves quickly. Review date: 2027-01-25.

## Browser list

- Typing spaces and line breaks in both text boxes. The flow follows after each change.
- Two columns at full width, one at 390 px. Long lines scroll inside their own box.
- The flow at 360 units: 16 file lines in small mono text, line numbers aligned.
- Both themes: the marked line is visible, the words "Refused" and "Changed" also stand there.
