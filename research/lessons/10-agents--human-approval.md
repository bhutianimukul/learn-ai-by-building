# Claims sheet: 10-agents/human-approval

All pages opened 2026-12-26. Quotes were read in the downloaded text of each page.

| Claim in the lesson | Quote | Source |
|---|---|---|
| When the callback runs | "it fires when Claude wants to use a tool that nothing earlier in the permission flow has approved" | https://code.claude.com/docs/en/agent-sdk/user-input |
| It waits; for longer waits, defer | "A tool call that needs approval or an answer waits until your callback returns." · "register a `PreToolUse` hook that returns the `defer` decision instead. Once the turn ends with the `tool_deferred` stop reason, the process can exit and resume later from the persisted session." | same page |
| Bash input holds a command and a description; the example prints both | table "Bash: `command`, `description`, `timeout`" and the first code example | same page |
| Deny message; changed input | "Claude sees this message and may adjust its approach." · "the tool runs with the input Claude requested unless you return a modified input" | same page |
| OpenAI: gate, pause, resume | "Set `needs_approval` to True to always require approval or provide an async function that decides per call." · "execution pauses, and `RunResult.interruptions` … contains `ToolApprovalItem` entries with details such as `agent.name`, `tool_name`, and `arguments`" | https://openai.github.io/openai-agents-python/human_in_the_loop/ |
| Scope of an approval | "Per-call approvals are scoped to the specific call ID; pass `always_approve=True` …" | same page |
| Fails closed | "Callable approval rules fail closed when the SDK cannot safely inspect the arguments. … the callable is not invoked and the call requires manual approval." | same page |
| Server duties | "Possession of a run ID or decision ID is not authorization." · "do not accept replacement tool calls, arguments, approval records, or serialized state from the client" · "Treat tool names and arguments as untrusted display content and escape them when rendering HTML." | same page |
| Not exactly once | "Approval permits a tool call to execute; it does not guarantee exactly-once execution." | same page |
| Version marker | "store a version marker for your agent definitions or SDK alongside the serialized state" | same page |
| Wild card | "users accept 93% of them anyway" · "approval fatigue, where people stop paying close attention to what they're approving" · full pipeline 0.4% false positives (n = 10,000 real traffic), 17% false negatives on real overeager actions (n = 52) · "It is not a drop-in replacement for careful human review on high-stakes infrastructure." | https://www.anthropic.com/engineering/claude-code-auto-mode (2026-03-25) |
| Wild card: what skips the classifier | "A fixed allowlist includes tools that can’t modify state" · "File writes and edits inside the project directory are allowed without a classifier call." | same page |

## Could not confirm

- How often a model's sentence and its request disagree. Not claimed.
- How many prompts a person reads with care. The number 10 in experiment 2 is our assumption and is called that.
- What a real model does with a rejection's reason. Not tested.
- Whether OpenAI's SDK lets a reviewer edit the arguments. Not claimed.

## Browser list

1. `<approval-desk>`: the three option groups wrap at 390 px. The card's text wraps. Approve and Reject can be reached with Tab.
2. After the last decision the reason field and both buttons disappear. Check where the focus goes.
3. The flow follows the desk: with no decision it ends at "The card is with the person".
4. Wild card in ask mode, and the wide table under "In real models" on a phone.
5. The three hand notes: does the text stay inside the drawing in the real handwriting font?
