# Claims: 10-agents/context-engineering-what-fills-the-window

All pages opened 2026-12-26 unless noted.

| Claim | Quote | Source |
|---|---|---|
| What context engineering is | "Context engineering is the art and science of curating what will go into the limited context window from that constantly evolving universe of possible information." "the curation phase happens each time we decide what to pass to the model" | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents (2025-09-29) |
| Finite resource | "Context, therefore, must be treated as a finite resource with diminishing marginal returns." | same |
| The rule for what belongs | "finding the smallest possible set of high-signal tokens that maximize the likelihood of some desired outcome" | same |
| Attach and fetch in one product | "CLAUDE.md files are naively dropped into context up front, while primitives like glob and grep allow it to navigate its environment and retrieve files just-in-time" | same |
| Claude Code example session | Table "Token counts for each step": System prompt 4,200; MCP tool names 120; Project CLAUDE.md 1,800; Your prompt 45; Read src/api/auth.ts 2,400. "The counts are illustrative" | https://code.claude.com/docs/en/context-window |
| /context | "run `/context` for a live breakdown by category with optimization suggestions" | same |
| Deferred tools | "MCP tool definitions are deferred by default and loaded on demand via tool search" | https://code.claude.com/docs/en/how-claude-code-works |
| What Claude Code adds | "Claude Code adds its own context to the conversation alongside your messages"; "A note that a file Claude edited earlier has since changed on disk" | same |
| Counting endpoint | "accepts the same structured list of inputs for creating a message, including support for system prompts, tools, images, and PDFs"; "The token count is an **estimate**"; "**free to use** but subject to requests per minute rate limits" | https://platform.claude.com/docs/en/build-with-claude/token-counting |
| Newer tokenizer | "The same input text produces approximately 30 percent more tokens than on earlier models." | same |
| Cache order | "Cache prefixes are created in the following order: `tools`, `system`, then `messages`."; "Changes at each level invalidate that level and all subsequent levels." | https://platform.claude.com/docs/en/build-with-claude/prompt-caching |
| Codex input order, prefix match | order of the initial input items; AGENTS.md "Subject to a limit (32 KiB, by default)"; "Cache hits are only possible for exact prefix matches within a prompt." | https://openai.com/index/unrolling-the-codex-agent-loop/ (2026-01-23) |
| 286 hidden tokens on Claude Haiku 5.5 | taken from the finished lesson 8-building/tool-calling, not reopened | that lesson, 2026-12-25 |

Our own measurements: `code/_lib/context_run.py`, counted 2026-12-26 with js-tiktoken 1.0.21, `o200k_base`, run in Node. For every text the sum of its lines equals the count of the whole text. The widget reads the same file; its split was compared with the Python on 616 pieces in 4 settings.

## Could not confirm

- What the same run would be on a Claude tokenizer: no key. The page says so.
- Whether "Do not read it again" stops a model from reading an attached file twice. The page says it is not tested.
- The current order of Codex's input. The page gives it as of January 2026.

## Browser list

- `<context-inspector>` loads `code/_lib/context_run.py` with fetch: check it on the published site, under the sub-path.
- 390 px: seven columns with four-digit numbers do not overlap; piece labels wrap.
- Keyboard: columns, checkboxes, details and the text area. Focus stays on a piece after a switch is changed.
- Tick the tracker: request 7 turns red and says 210 tokens over. The flow redraws.
- Paste text before and after loading the tokenizer. The note says which count is shown.
- Flow at 720 and 360: the segments of small pieces are visible, and the dashed line and its label do not collide.
