# Claims sheet: 10-agents/skills

All pages opened 2026-12-26. Quotes marked (raw) were read in the downloaded text of the page.

| Claim in the lesson | Quote | Source |
|---|---|---|
| Three levels, sizes | "Metadata (~100 tokens): The `name` and `description` fields are loaded at startup for all skills" · "Instructions (< 5000 tokens recommended)" · "Keep your main `SKILL.md` under 500 lines." (raw) | https://agentskills.io/specification |
| Name and description limits | "Must be 1-64 characters" · "Must match the parent directory name" · "Must be 1-1024 characters" (raw) | same page |
| Sizes in Anthropic's table; scripts | "~100 tokens per Skill" · "Under 5k tokens" · "Scripts run through bash, and only their output enters context." | https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview |
| Trust | "Use Skills only from trusted sources" · "Treat like installing software" | same page |
| Writing advice | "Prefer scripts for deterministic operations" · "Keep references one level deep from `SKILL.md`" · "Claude might partially read files when they're referenced from other referenced files." · "Run Claude on representative tasks without a Skill." | https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices |
| Claude Code: places, table of invocation | "Description in context, full skill loads when invoked" · "truncated at 1,536 characters in the skill listing" (raw) | https://code.claude.com/docs/en/skills |
| Claude Code: budget | "The listing always contains every skill name" · "The budget scales at 1% of the model's context window." · "drops descriptions starting with the skills you invoke least" (raw) | same page |
| After loading | "Claude Code does not re-read the skill file on later turns" · "keeping the first 5,000 tokens of each. Re-attached skills share a combined budget of 25,000 tokens." (raw) | same page |
| `allowed-tools` in a project skill | "Claude Code applies a project skill's `allowed-tools` even in a `-p` run in a folder you've never trusted. A skill can grant itself broad tool access" (raw) | same page |
| Codex: names only by default | "Starting in 0.176.0, the default list includes only names and locations. The goal is to keep the initial prompt short and prevent unrelated descriptions from triggering a skill." · "give it a name that describes the task" (raw) | https://learn.chatgpt.com/docs/build-skills |
| Codex: budget | "up to 2% of the model's context window" · "Codex shortens any descriptions first. If the list still doesn't fit, Codex omits some skills and shows a warning." (raw) | same page |
| Date of Codex 0.176.0 | published_at 2026-12-10T19:52:23Z; "#65812 Omit skill descriptions from model-facing catalogs by default" | https://github.com/openai/codex/releases/tag/rust-v0.176.0 |
| All token counts and scores | our run of `code/10-agents/skills.py` | our own run |

## Could not confirm

- How well real models pick skills from names or descriptions. No model was run; the lesson says so.
- How often a loaded skill is not followed. Not claimed.
- What a loaded skill costs with prompt caching. Only the direction is stated.

## Browser list

1. `<skill-shelf>` fetches `code/_lib/skills.py`. Check that it loads, and that the flow draws after it (the flow waits with "Waiting for the box above").
2. At 390 px: the six rows stack, the text areas are wide enough, and the bar of each call sits below its label.
3. The flow, narrow: the window above, the folder below as two columns, and the reply below the folder. In "all in the system prompt" six boxes stand in the window.
4. The flow asks one question with seven choices. Check that it fits on a phone.
5. The cells write files to a temporary folder in Pyodide. Run step 1 and the script cell (`exec` with `csv`) in the page.
6. Hand notes in the real handwriting font: the crossed-out lines and the right column of the first note.
