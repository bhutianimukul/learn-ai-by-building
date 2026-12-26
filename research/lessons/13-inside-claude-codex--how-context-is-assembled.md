# Claims sheet: 13-inside-claude-codex/how-context-is-assembled

Every page opened on 2026-12-26. `REPO` is https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs (commit of 2026-12-25, not a release). `MEM` is https://code.claude.com/docs/en/memory .

Neither program was run. The folder and its texts are ours.

## Claims

| Claim | Evidence | Source | Label |
|---|---|---|---|
| CLAUDE.md is a user message | "CLAUDE.md content is delivered as a user message after the system prompt, not as part of the system prompt itself. Claude reads it and tries to follow it, but there's no guarantee of strict compliance" | MEM | documented |
| One file for each folder, override first, root to start folder | "Codex includes at most one file per directory"; the walk in the source | https://learn.chatgpt.com/docs/agent-configuration/agents-md , REPO/core/src/agents_md.rs | documented |
| Closest file last | "Files closer to your current directory override earlier guidance because they appear later in the combined prompt." | the same docs page | documented |
| 32 KiB for the project files together, the rest cut, with warnings; home file not counted | `project_doc_max_bytes`; "Skipped project instructions …" | REPO/core/src/agents_md.rs | documented (source) |
| Four messages of the opening; rules and environment in one user message | `prepare_initial_context` | REPO/core/src/session/mod.rs | documented (source) |
| Separator `--- project-doc ---` | constant | REPO/core/src/agents_md.rs | documented (source) |
| Untrusted project: no project files | `active_project.is_untrusted()` | REPO/core/src/agents_md.rs | documented (source) |
| Empty override: project folder against home | first existing file; home takes the first non-empty | REPO/core/src/agents_md.rs, REPO/codex-home/src/instructions/mod.rs | documented (source), not tried |
| Replacement notice | "These AGENTS.md instructions replace all previously provided AGENTS.md instructions." | REPO/core/src/context/world_state/agents_md.rs | documented (source) |
| Claude Code: both CLAUDE files, local after shared, highest folder first | "All discovered files are concatenated into context rather than overriding each other" | MEM | documented |
| AGENTS.md only without CLAUDE files; the local file counts | "adding one to keep your own uncommitted instructions … stops Claude from reading `AGENTS.md` for you" | MEM (needs v2.1.277 or later) | documented |
| Not read: AGENTS.override.md | list "Not read" | MEM | documented |
| Imports four hops, comments removed, under 200 lines, MEMORY.md 200 lines or 25 KB, root file read again after compaction, `/context all` | the page's text | MEM | documented |
| Hooks for rules that must hold | "To block an action regardless of what Claude decides, use a PreToolUse hook" | MEM | documented |
| Edit in the middle of a session has no effect until /clear, /compact, restart | the page's text | https://code.claude.com/docs/en/prompt-caching | documented |
| Example sizes 4,200 / 680 / 280 / 120 / 450 / 320 / 1,800, prompt 45 | the page's example, sum 7,850 | https://code.claude.com/docs/en/context-window | documented, illustrative |
| No code compares the roles | nothing in the client does; the server is not visible | our reading | inferred |

## Could not confirm

- The text of Claude Code's system prompt, and the vendors' reasons for a user message.
- The exact order of environment details and project rules inside Claude Code's first messages. The widget draws the order of the layers in the docs.
- How often a model follows the closer rule. Nothing here measures it.
- The commands under "See your own context" were not run by us.

## Browser list

- `<context-builder>` at 390 px: long file names wrap, the texts scroll inside their boxes.
- Checkboxes and buttons with the keyboard; the flow follows after a change.
- The flow for: Codex with each root size, Claude Code with and without `CLAUDE.local.md`, start in the root.
- The three hand notes and the summary note.
