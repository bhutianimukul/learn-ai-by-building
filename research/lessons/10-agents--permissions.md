# Claims sheet: 10-agents/permissions

All pages opened 2026-12-26. Quotes were read in the downloaded text of each page.

| Claim in the lesson | Quote | Source |
|---|---|---|
| Order in Claude Code | "Rules are evaluated in order: deny, then ask, then allow. The first match in that order determines the outcome, and rule specificity doesn't change the order." · "An allow rule can't carve an exception out of a deny rule." | https://code.claude.com/docs/en/permissions |
| Rules are enforced by code | "Permission rules are enforced by Claude Code, not by the model." | same page |
| Compound commands | "Every subcommand must be allowed for a compound command to run without a prompt" · "Deny and ask rules apply when any subcommand matches them" | same page |
| A line it cannot read | "when Claude Code can't fully parse a command, it asks for approval instead of treating the command as read-only" | same page |
| Not a boundary; `/bin/rm`, `bash -c` | "isn't a security boundary around the program" and the table below it | same page |
| `--output`, `git -c` | the wildcard table: "`git log --output=<file> main`"; "That includes `-c`, which makes git run a program you name." | same page |
| Links | "Allow rules: apply only when both the requested path and the file it resolves to match." · "Deny rules: apply when either the requested path or the file it resolves to matches." | same page |
| Second check at the open | "it confirms that the path still resolves to the location the permission check approved" | same page |
| Any level | "If a tool is denied at any level, no other level can allow it." | same page |
| Project allow rules wait for trust | "grant capability, so Claude Code applies them only after you accept the workspace trust dialog" · "`deny` and `ask` rules aren't affected, since they only restrict" | same page |
| Codex | "Codex applies the most restrictive decision when more than one rule matches (`forbidden` > `prompt` > `allow`)" · "the most restrictive result wins" · splits only plain words joined by `&&`, `\|\|`, `;`, `\|` · "Rules are experimental and may change." · `match` and `not_match`: "Examples that Codex validates when it loads your rules" | https://learn.chatgpt.com/docs/agent-configuration/rules |
| OpenCode | "OpenCode combines rules in order and uses the last match." · "If no rule matches, OpenCode uses `ask`." · "Any deny denies the operation; otherwise any ask asks; otherwise the operation is allowed." · "If any shell deny rule applies, such a command fails with a scanner error" | https://opencode.ai/docs/permissions/ |
| Wild card: prefix matching | "Due to a path validation flaw using prefix matching instead of canonical path comparison, it was possible to bypass directory restrictions and access files outside the CWD." · affected < v0.2.111 · published Aug 1, 2025 · severity High 7.7 | https://github.com/anthropics/claude-code/security/advisories/GHSA-pmw4-pwvc-3hx2 |
| Second advisory (resource) | "Due to an error in command parsing, it was possible to bypass the Claude Code confirmation prompt to trigger execution of an untrusted command." · affected < v1.0.20 | https://github.com/anthropics/claude-code/security/advisories/GHSA-x56v-x2h6-7j34 |
| `.gitignore` takes the last match | "the last matching pattern decides the outcome" | https://git-scm.com/docs/gitignore |
| `.ENV` passes our own check on a Mac | run here on macOS with Python 3.14: `decide_path` said allow, and the file opened | our own run |

## Could not confirm

- What Codex does when no rule matches a command. The table says "not stated on the page we read".
- How often real models use path tricks. Not claimed.
- How much the wording of a refusal changes a model's next request. The lesson says it was not measured.

## Browser list

1. **Real links in Pyodide.** Every cell calls `os.symlink` in a temporary folder when it loads the library. Run steps 2 and 4 and the race exercise in the page first. They were run in terminal Python only.
2. The lesson says that the page's file system tells capital letters apart. Check: `print(inside(".ENV", ".env"))` should give False.
3. `<rule-bench>` at 390 px: each rule takes two lines, the ↑ button stays reachable, and focus stays in the list after a move.
4. The flow with `src/notes/keys.txt`, by meaning, and with the curl line: long texts are cut, not overlapping.
5. The four hand notes in the real handwriting font.
