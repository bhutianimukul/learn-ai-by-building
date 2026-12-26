# Claims sheet: 10-agents/mcp-6-a-useful-one

All pages opened on 2026-12-26 and read as raw text.

| Claim in the lesson | Quote | Page |
|---|---|---|
| The mistake of wrapping endpoints | "A common error we've observed is tools that merely wrap existing software functionality or API endpoints—whether or not the tools are appropriate for agents." | anthropic.com/engineering/writing-tools-for-agents (2025-09-11) |
| Address book example | "you might choose to implement a search_contacts or message_contact tool instead of a list_contacts tool" | same |
| A few tools | "We recommend building a few thoughtful tools targeting specific high-impact workflows" | same |
| Small results | "some combination of pagination, range selection, filtering, and/or truncation with sensible default parameter values" | same |
| No session | "MCP has no protocol-level session, so a server cannot rely on implicit per-connection state to relate one tool call to the next." | modelcontextprotocol.io/specification/2026-07-28/server/tools |
| A handle, carried by the model | "returning an explicit handle from a creation tool and accepting that handle as an argument" · "The model is responsible for carrying `basket_id` forward" (non-normative guidance) | same |
| API failures are tool errors | "Tool Execution Errors … API failures · Input validation errors · Business logic errors" | same |
| What the protocol pages | "`resources/list` · `resources/templates/list` · `prompts/list` · `tools/list`" | …/2026-07-28/server/utilities/pagination |
| Empty string is a cursor | "(e.g. an empty string is a valid cursor and thus **MUST NOT** be treated as the end of results)" | same |
| Bad cursor | "Invalid cursors **SHOULD** result in an error with code -32602 (Invalid params)." | same |
| Most servers need no list paging | "Most servers never need this. `MCPServer` answers every `list_*` request with everything it has, in one page" | py.sdk.modelcontextprotocol.io/advanced/pagination/ |
| Text twice | "A tool that returns a plain `str` produces the result twice" · `@mcp.tool(structured_output=False)` | py.sdk…/servers/structured-output/ |
| Instructions are advice | "Instructions are advice. A host can leave them out, a model can ignore them" | py.sdk…/servers/tools/ |
| `ToolAnnotations(read_only_hint=True, open_world_hint=False)`, `Annotated[..., Field(description=...)]`, `instructions=` | code on the page | py.sdk…/servers/tools/ |
| `ToolError` import | `from mcp.server.mcpserver.exceptions import ToolError` | py.sdk…/servers/handling-errors/ |
| `mcp` 2.4.1 is current | version field of the package data | pypi.org/pypi/mcp/json |
| Claude Code limits | "exceeds a fixed 10,000 tokens" · "the default maximum is 25,000 tokens" · "saves it to a file and replaces it in the conversation with a message that names the file path" · "longer than 50,000 characters" · "Error text longer than about 11,000 characters keeps only its first 5,000 and last 5,000 characters" | code.claude.com/docs/en/mcp, "MCP output limits and warnings" |

Checked by running: every number in the lesson, by `code/10-agents/mcp-6-a-useful-one.py` (three pages come from three separate processes) and the cells. The page's JavaScript copy was compared with the Python on 915 calls: no difference.

## Could not confirm
- **No SDK code was run.** "The same server, for the SDK" is ours, compared with the pages above, and says so.
- Whether a wrapper with `functools.wraps` behaves the same in the SDK: not tried. The lesson makes the claim for MiniServer only.
- No model ran. Which calls a real model would choose is unknown, and the lesson says so.
- The table "A public API behind the server" is our advice, apart from the sentence about the specification.

## Browser list
1. `<notes-server id="desk">` at 390 px: the form becomes one column, long results wrap, the result box scrolls inside.
2. `depot`, Next page twice (3 calls, 536 tokens). Then `refund` with the old cursor kept in its field: an error in red.
3. Changing the question or the server clears the count and the cursor.
4. Flow before the first call ("Call a tool above first."). With a cursor it stops once for a question. The 42 squares stay in place on a phone.
5. `____` inside a tool in step 4: the first line that runs calls the tool directly, so the friendly message for a gap appears.
6. The note and the three hand notes in light and dark.
