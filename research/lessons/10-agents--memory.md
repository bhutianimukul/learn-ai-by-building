# Claims: 10-agents/memory

All pages opened 2026-12-26.

| Claim | Quote | Source |
|---|---|---|
| Memory tool, who runs it | "The memory tool operates client-side: Claude requests file operations, and your application runs them." | https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool |
| Memory tool, looks first | instruction added by the API: "ALWAYS VIEW YOUR MEMORY DIRECTORY BEFORE DOING ANYTHING ELSE."; "ASSUME INTERRUPTION: Your context window might be reset at any moment, so you risk losing any progress that is not recorded in your memory directory." | same |
| Memory tool, paths | "A malicious path such as `/memories/../../secrets.env` can reach files outside the `/memories` directory. Your implementation must validate every path in every command to prevent directory traversal attacks." | same |
| Memory tool, secrets | "Claude usually refuses to write sensitive information to memory files. For stronger guarantees, add validation that strips sensitive data before your handler writes the file." | same |
| Memory tool, expiry and order | "Periodically delete memory files that haven't been accessed in a long time."; "always try to keep its content up-to-date, coherent and organized" | same |
| Claude Code, index | "the first 200 lines or 25KB of `MEMORY.md`, whichever comes first, load at session start"; over the limit "the write still succeeds, but Claude Code returns an error telling Claude to rewrite the index, because everything past the limit is dropped on the next load" | https://code.claude.com/docs/en/memory |
| Claude Code, what is skipped | "Claude skips anything it can derive from the codebase, such as architecture, file paths, or debugging fixes." | same |
| Claude Code, default, date, lifetime | "Auto memory is on by default in local sessions."; `modified` time stamp in the note's frontmatter; "`MEMORY.md` and topic files stay until you or Claude edits or deletes them." | same |
| Claude Code, not enforced | "Claude treats CLAUDE.md files and auto memory as context. They aren't enforced configuration." | same |
| Codex, how it writes | "updates memories in the background instead of immediately at the end of every chat"; "Local Codex memories are off by default." | https://learn.chatgpt.com/docs/customization/memories |
| Codex, secrets | "redacts secrets from generated memory fields"; "Don't store secrets in memories." | same |
| Codex, outside text | "`memories.disable_on_external_context`: when `true`, keeps chats that used external context such as MCP tool calls, web search, or tool search out of memory generation." | same |
| Codex, rules | "Treat memories as a helpful recall layer, not as the only source for rules that must always apply." | same |
| Attempts in the wild | "Over 60 days ... we identified 50 distinct examples of prompt-based attempts directly aimed to influence AI assistant memory for promotional purposes. These attempts originated from 31 different companies"; "the effectiveness and persistence of these prompts varied" | https://www.microsoft.com/en-us/security/blog/2026/02/10/ai-recommendation-poisoning/ (2026-02-10) |
| Measured attack | "poisoned memories were added up to 99.8% on GPT-5.5 and 95% on Kimi-K2.6. Crucially, among successful retrievals, poisoned memories cause attacker-intended agentic actions in 60-89% of evaluations across models." | https://arxiv.org/abs/2605.15338 (v2, 2026-05-18; abstract, and Table 2 of the full text: the 60-89% is for agent tasks close to the planted goal; for distant ones the paper reports 0-6% on its other task set) |

Our own measurements: `code/_lib/file_memory.py`, printed and asserted by `code/10-agents/memory.py`. Counts: `code/_lib/text_tokens.py`; every entry of its table was compared with js-tiktoken 1.0.21, `o200k_base`, and so were all texts of the week, on 2026-12-26. The widget was compared with the Python on 480 weeks (60 orders of sessions and days, 8 settings): every message, answer, size and file list is equal.

## Could not confirm

- How often a current Claude or GPT model saves a planted note in this setup: no key. The page says that the stand-in obeys by design, and cites the paper for real models.
- The paper beyond its abstract and Table 2. The page calls it a preprint.
- Whether Claude Code or Codex have protections that their memory pages do not mention. The table says "Not on the page we read".
- Whether a real model follows a line such as "Check export/config.py before you use it". The page says that it may not.

## Browser list

- `<memory-lab>` fetches two files from `code/_lib/`: check on the published site, under the sub-path.
- 390 px: six session buttons in two rows of three, "right" and "wrong" readable, long index lines wrap.
- Keyboard: session buttons with visible focus and pressed state, four selects, Reset. The status lines are read out.
- Memory off: the two protections are disabled, and the folder section says that memory is off.
- Flow `one-note` at 720 and 360 px, for all three notes, with memory off and with a held note. The yellow note must not cover the frame titles.
- Cells write real files in Pyodide's temporary folder: run Step 1 to 4 twice in a row, and Step 4 after a page reload.
- The three-product table scrolls inside its box at 390 px.
- Both themes, and reduced motion.
