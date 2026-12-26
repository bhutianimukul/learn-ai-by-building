# Claims sheet: 10-agents/mcp-8-old-against-new

All pages opened on 2026-12-26 and read as raw text.

N = modelcontextprotocol.io/specification/2026-07-28 · M = …/2025-11-25 · L = …/2025-06-18 · S = py.sdk.modelcontextprotocol.io

| Claim in the lesson | Quote | Page |
|---|---|---|
| Old: hello first | "The initialization phase MUST be the first interaction between client and server." | L/basic/lifecycle |
| Legacy, modern, dual-era | "Legacy: protocol versions that establish a session with an `initialize` handshake (`2025-11-25` and earlier)." | N/basic/versioning |
| The pairs that fail | table: "Modern · Legacy · Fails." and "Legacy · Modern · Fails." The seven others "Works" | same |
| How a server chooses | "A request carrying modern per-request `_meta` is served statelessly according to this revision. An `initialize` request selects legacy semantics" · "A dual-era server MAY serve both eras concurrently on the same endpoint or process." | same |
| Error to an old hello | "SHOULD name the protocol versions it supports in any error it returns to an `initialize` request" | same |
| Handles | "Servers that need cross-call state use explicit, server-minted handles passed as ordinary tool arguments" | N/changelog, major 1 |
| `resultType`, cache fields, `ping`, subscriptions | major 2 to 5 and 8, minor 5 | N/changelog |
| `-32002` to `-32602` | "Change resource not found error code from `-32002` to `-32602` (Invalid Params)" | N/changelog, minor 6 |
| Questions in a call | "The previous pattern of server-initiated requests is no longer supported. This is a breaking change." | N/basic/patterns/mrtr |
| Validation errors to the model | "input validation errors should be returned as Tool Execution Errors rather than Protocol Errors to enable model self-correction" | M/changelog, minor 5 |
| Deprecated until | "First revision released on or after 2027-07-28" for Roots, Sampling and Logging | N/deprecated |
| Probe | "The fallback MUST NOT be keyed to one specific error code" · "commonly `-32601` or `-32602`" · "does not respond within a reasonable timeout: the server is legacy" | N/basic/transports/stdio |
| SDK: both eras | "One `streamable_http_app()` serves both protocol eras. The SDK routes each request by its `MCP-Protocol-Version` header" | S/run/legacy-clients |
| SDK: `ctx.elicit` and `Resolve` | "That era-portability is why Resolve is the API to build on. Its older sibling ctx.elicit() … only ever works on a legacy connection. On a 2026-07-28 one the call fails." | same |
| SDK: `stateless_http` | "It costs both server-to-client channels on that leg." "Notifications don't even get an error; they are silently dropped." | same |
| SDK: names | "The FastMCP class has been renamed to MCPServer" · "Importing mcp.server.fastmcp … raises ModuleNotFoundError" | S/migration |

Checked by running: every number in the lesson, by `code/10-agents/mcp-8-old-against-new.py` (the server with two doors also runs there as its own process) and the cells. The page's copy of the signs and pairs was compared with the Python on 515 inputs: no difference.

The twelve pages for the signs, as raw Markdown: L/basic/lifecycle (old), L/basic/transports (old), L/server/tools (none), L/client/elicitation (none), N/server/tools (new), N/basic/patterns/mrtr (new), N/server/utilities/logging (new), N/basic/versioning (both), N/changelog (both), N/basic/transports/streamable-http (both), N/basic/transports/stdio (both), N/deprecated (none). The pages are not in the repository. `python mcp-8-old-against-new.py page.md` repeats the check.

## Could not confirm
- **No SDK code was run**, and no real client met our servers. The page says so.
- The code `-32600` and the text "Not initialized" are our old server's own choice. Real old servers answer differently or not at all.
- The signs are our selection. How many tutorials are old, or how often the checker is wrong on them, was not measured.
- "Some weeks" before closing the old door, the trade-offs, the bugs without a source and the production advice are our judgment.
- HTTP was left out of the code: headers, status codes and sessions over HTTP are in MCP 5.

## Browser list
1. `<era-desk>`: radio buttons with the arrow keys. Nine pairs, exactly two in red.
2. Typing in the text box must not restart the flow. Changing a radio button must.
3. 390 px: client and server side by side or one below the other, sample buttons wrap, the text box fills the width.
4. Flow "both" client with "old" server: 9 steps, the longest. `notifications/initialized` fits on the arrow at 390 px.
5. The sample "The list of changes": "Both: read it", with three signs listed.
6. Tables in "In real models" and "Common bugs" scroll inside their box on a phone.
7. The note and the three hand notes in both themes.
