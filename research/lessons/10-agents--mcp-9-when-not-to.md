# Claims sheet: 10-agents/mcp-9-when-not-to

All pages opened on 2026-12-26 and read as raw text.

| Claim in the lesson | Quote | Page |
|---|---|---|
| Reach and know-how | "MCP connects Claude to external services. Skills extend what Claude knows, including how to use those services effectively." | code.claude.com/docs/en/features-overview |
| What loads at the start | "Skills · Session start + when used · Descriptions at start, full content when used · Low (descriptions every request)" · "MCP servers · Session start · Tool names; full schemas on demand · Low until a tool is used" | same, table of context costs. The first has a footnote |
| Tool search is on by default | "Tool search is enabled by default: MCP tools are deferred and discovered on demand." | code.claude.com/docs/en/mcp |
| It can be switched off per server or tool | "If a server's tools should always be visible to Claude without a search step, set `alwaysLoad` to `true` in that server's configuration" · "set `"anthropic/alwaysLoad"` in that tool's `_meta` object" | same |
| A command where one exists | "If that system has a CLI, that's usually the easiest way in." | code.claude.com/docs/en/best-practices |
| Skills do not travel between apps | "Custom Skills do not sync across surfaces" | platform.claude.com/docs/en/agents-and-tools/agent-skills/overview |
| Skills on the API | "Skills on the API run in a sandboxed container with no network access and no runtime package installation." | same |
| A script in a skill | "the script's code never loads into the context window. Only its output … consumes tokens" | same |
| 150,000 to 2,000 | "This reduces the token usage from 150,000 tokens to 2,000 tokens—a time and cost saving of 98.7%." | anthropic.com/engineering/code-execution-with-mcp (2025-11-04) |
| Its price | "Running agent-generated code requires a secure execution environment with appropriate sandboxing, resource limits, and monitoring." | same |
| Wild card: Playwright | "Modern **coding agents** increasingly favor CLI–based workflows exposed as SKILLs over MCP because CLI invocations are more token-efficient" · "MCP remains relevant for specialized agentic loops that benefit from persistent state, rich introspection, and iterative reasoning over page structure" | github.com/microsoft/playwright-cli and github.com/microsoft/playwright-mcp, README |
| SDK: `MCPServer`, `@mcp.tool(structured_output=False)`, `ToolError` import, `mcp.run()` | code on the pages | py.sdk.modelcontextprotocol.io/servers/tools/, /structured-output/, /handling-errors/ |

Checked by running: every number in the lesson, by `code/10-agents/mcp-9-when-not-to.py` (the command and the server run as separate processes there) and the cells. The page's JavaScript copy was compared with the Python on 2,007 values: no difference.

## Could not confirm
- **No SDK code was run.** The server in "Go deeper" is ours, written from the pages above, and says so.
- **No model ran.** Which door a model uses best, or what it does when a skill names a missing command, is unknown. The lesson says so.
- The number of pieces is our own count. The table "Trade-offs that no table shows", the bugs and the advice for production are our judgment, apart from the quoted sentences.
- The four hosts are types, not products. Real chat apps may load skills too.
- The 150,000 and 2,000 tokens are one example of the authors, not a measurement that others can repeat from the article.
- Neither Playwright README gives numbers for "more token-efficient".

## Browser list
1. `<four-ways id="ways">` at 390 px: the form becomes one column, each way shows its bar under the name. Sliders with the arrow keys.
2. One capability: command 990, function "not here" for the coding agent. 4 capabilities: skill 5,474 below server 5,580. 20 and the tick: server 3,801.
3. Flow: a way that does not work here stops after two steps with the reason in red. The skill's way has six boxes in one row: check that "instructions" and "words to call" fit at 720 wide.
4. The flow keeps its place when a slider moves, and changes when the way or the host changes.
5. The table in "Trade-offs" is wide: it should scroll inside its box on a phone.
6. Step 2 prints to stderr as well: both kinds of output should be visible in the cell.
7. The note and the three hand notes in light and dark.
