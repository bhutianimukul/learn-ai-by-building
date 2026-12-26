# Claims sheet: 10-agents/mcp-3-a-real-server

All pages opened on 2026-12-26 and read as raw text. SDK pages are under https://py.sdk.modelcontextprotocol.io/ (documentation of version 2.4.1).

| Claim in the lesson | Quote | Page |
|---|---|---|
| Current revision 2026-07-28 | "The current protocol version is 2026-07-28" | modelcontextprotocol.io/specification/versioning |
| `mcp` 2.4.1, 21 December 2026, Python 3.11 or newer | release v2.4.1; `Requires-Python` in the package data | github.com/modelcontextprotocol/python-sdk/releases, pypi.org/project/mcp |
| Who decides | "What separates them is **who decides to use them**" | get-started/first-steps/ |
| "Demo" server | copied from `docs_src/first_steps/tutorial001.py` (MIT licence) | get-started/first-steps/ |
| Schema of `search_books` | printed schema, equal to our step 1 | servers/tools/ |
| `Field(ge=1, le=50)` | "numeric bounds. They land in the schema as `"minimum": 1, "maximum": 50`" | servers/tools/ |
| A plain `def` runs in a thread | "A plain `def` tool works too: the SDK runs it in a thread so it never blocks the server." | servers/tools/ |
| Never return an error | "Never `return` an error message from a tool. A returned string has `is_error=False`" | servers/handling-errors/ |
| Which exception | "could a smarter model have avoided this?" (there: ToolError or MCPError) | servers/handling-errors/ |
| A crash stays on the server | "may describe your server's internals, so it never leaves the server" | servers/handling-errors/ |
| Unknown tool is a result in the SDK | "`Error executing tool ...` and `Unknown tool: ...` are results: check `result.is_error`" | troubleshooting/ |
| Resource function runs only on read | "Your function is **not** called during `resources/list`, only during `resources/read`" | servers/resources/ |
| Mismatch at the start | "ValueError: Mismatch between URI parameters {'user_id'} and function parameters {'user'}" | servers/resources/ |
| `..` refused by default; `safe_join` | "Before your handler runs, the SDK rejects any parameter that: would escape its starting directory via .. components" · "These checks are a heuristic pre-filter; for filesystem access, safe_join remains the containment boundary" | servers/uri-templates/ |
| All three capabilities | "MCPServer serves all three primitives, so all three are always declared" | servers pages |
| stdio, silence | "Nothing prints, and it doesn't return. It is waiting on stdin for a host to speak first." | run/ |
| print and logging | "Don't `print()` in a stdio server" | handlers/logging/ |
| In-memory client | "No subprocess. No port. Nothing on a wire. It's the same idea as FastAPI's `TestClient`." | get-started/testing/ |
| FastMCP renamed | "`No module named 'mcp.server.fastmcp'` means v1 code is running on v2. Use `MCPServer`, or install `mcp<2`." | troubleshooting/ |
| `port` on the constructor | "TypeError: MCPServer.__init__() got an unexpected keyword argument 'port'" | troubleshooting/ |
| Environment in Claude Desktop | "Claude Desktop starts your server in its own process. Your shell's environment is not there." | run/ |
| Resources and prompts | "application-driven" · "user-controlled" · "the protocol itself does not mandate any specific user interaction model" | specification 2026-07-28, server/resources and server/prompts |
| Missing resource is `-32602` | -32602; older versions used -32002 | specification 2026-07-28, server/resources |
| A third path: `MCPError` | "Raise `MCPError` -> the call itself fails with a JSON-RPC error. The model sees nothing" | servers/handling-errors/ |
| `safe_join` import | `from mcp.shared.path_security import safe_join` · "verify it stays inside your base directory" | servers/uri-templates/ |
| Prompt text becomes a user message | "the str you return becomes one user message" | servers/prompts/ |

Checked by running: every number under Code along, Break it and Go deeper, by `code/10-agents/mcp-3-a-real-server.py` (MiniServer as a second process) and the cells. Nine results and three errors of MiniServer were checked against the published `schema.json` of 2026-07-28, and a deliberately broken one was refused.

## Could not confirm
- **No SDK code was run.** Installing packages was not allowed. The "whole server, for the SDK" is ours, written from the documentation, and says so on the page.
- MiniServer was not tried with the official client or the MCP Inspector.
- Which apps support resources and prompts today: not checked, so the lesson names none.
- "A read-only tool is the usual way out when an app ignores resources" is our inference and is tagged so.

## Browser list
1. `<mcp-desk id="desk">` at 390 px: the three doors wrap, the request box does not push the page sideways.
2. Each door, then `last_deploy` with `nope`, `recent_errors` with `search`, limit `ten`, `runbook://search`, prompt with no symptom.
3. Flow before the first Send ("Press Send above first."), and after each door. It stops once for a question.
4. Step 2: the starter has `____` where a decorator goes. The error must be the friendly one for a gap.
5. Braces: `{service}` and `runbook://{service}` survive Markdown in text, tables and hints. In `d1-match` the regex survives too.
6. Three hand notes and the summary note in light and dark.
