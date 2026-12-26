# Claims sheet: 10-agents/mcp-4-inspect-and-connect

All pages opened on 2026-12-26 and read as raw text.

| Claim in the lesson | Quote | Page |
|---|---|---|
| Relative path | "`server.py` where `/absolute/path/to/server.py` is needed is the single most common failure" | py.sdk.modelcontextprotocol.io/get-started/real-host/ |
| Another folder, few variables | "a host launches your server from *its* working directory with a near-empty environment, not from your shell" | same |
| Start command, and `claude mcp add … -- uv run …` | copied from the page (server name changed) | same |
| A healthy server is silent | "Nothing prints, and it doesn't return. That silence is correct" | same |
| Three clients, commands | "three clients behind one binary" | modelcontextprotocol.io/docs/2026-07-28/tools/inspector |
| Node.js versions | "requires Node.js 22.23.4+, 24.22.1+, or 26.12.1+" | same |
| Exit codes 0, 1, 3, 4, 5, 14 | table "Exit codes and error envelopes" | …/tools/inspector/cli |
| Types of `--tool-arg` | "A property declared "type": "string" gets the text as typed" · "A value that doesn't parse to that type is a usage error (exit 1) naming the key" | same |
| CI recipe | copied | same |
| `legacy` is the default | "`legacy` The default. Plain initialize, no probing at all." · "A debugging tool must not auto-probe." | …/tools/inspector/protocol-eras |
| Inspector 2.20.0, 2026-12-18 | dist-tags.latest and time | registry.npmjs.org/@modelcontextprotocol/inspector |
| Scopes and order | "The entire server entry from that source is used; fields are not merged across scopes." | code.claude.com/docs/en/mcp |
| `${VAR}` not set | "uses the unexpanded `${VAR}` text as-is" | same |
| `Added …` | "which means the configuration was written" | same |
| Approval, and `claude -p` | "it loads project-scoped servers without asking" | same |
| 30 seconds, 28 hours, 30 minutes idle on stdio | "If a server needs more than 30 seconds to start" · "the limit is about 28 hours" · "fails after 30 minutes on stdio servers" | same |
| 4,096 and 16,384 characters | "Server instructions, and the description of a tool that loads upfront: 4,096 characters" · "through tool search: 16,384" | same |
| `url` without `type` is skipped | "is a configuration error" | same |
| Tool search | "Only tool names and server instructions load at session start" | same |
| Codex files, `env_vars`, limits | "`startup_timeout_sec` … Default: `10`" · "`tool_timeout_sec` … Default: `60`" · "trusted projects only" · "`env_vars` (optional): Environment variables to allow and forward." | learn.chatgpt.com/docs/extend/mcp?surface=cli |
| 512 characters | "Keep the first 512 characters self-contained" | same |

Checked by running: all outputs of the cells, by `code/10-agents/mcp-4-inspect-and-connect.py` and `tools/check_lessons.py`. The widget's `climb` was compared with the Python on 324 inputs, with no difference.

## Could not confirm
- **The Inspector, Claude Code and Codex were not run.** Installing and changing settings was not allowed. The commands are copied or combined from the documentation, and the page says so.
- Which variables Claude Code passes to a stdio server by itself: its page does not say. The toy's rule ("PATH only") is ours, and the page says so.
- The exit code for a server that prints noise first: the documentation names none, so the lesson gives none.
- "A two-minute tool works in Claude Code and is stopped by Codex" follows from the documented defaults. It was not tried.

## Browser list
- `<mcp-bench>` at 390 px: five fields in one column, the ladder readable, long error text wraps.
- Flow `mcp-ladder`: the dot climbs, the question appears before the last step, long texts are cut inside the box, both widths and themes.
- `tomllib` imports in Pyodide (cell s2-config).
- The `${…}` text in prose and option labels is shown as written.
