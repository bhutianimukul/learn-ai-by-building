# Claims sheet: 10-agents/mcp-2-messages-by-hand

All pages opened on 2026-12-26, read as raw text. Base address: https://modelcontextprotocol.io/specification/2026-07-28/

| Claim in the lesson | Quote | Page |
|---|---|---|
| No handshake | "There is no negotiation handshake. Every request carries its protocol version, and the server accepts or rejects each request independently" | basic/versioning |
| Complete requests | "all the information needed to process a request is contained in the request itself" | basic |
| No memory of earlier requests | "Servers **MUST NOT** rely on prior requests over the same connection to establish context" | basic |
| Required `_meta` | table: protocolVersion Yes, clientInfo No, clientCapabilities Yes. "A request missing any required field is malformed; the server **MUST** reject it with JSON-RPC error code `-32602`" | basic |
| Ids | "**MUST** include a string or integer ID" · "the ID **MUST NOT** be `null`" | basic |
| resultType | "The `result` **MUST** include a `resultType` field" · absent is treated as "complete" | basic |
| Error codes | `-32020` HeaderMismatch, `-32021` MissingRequiredClientCapability, `-32022` UnsupportedProtocolVersion. Own codes outside `-32768` to `-32000` | basic |
| Self-reported names | "are self-reported by the sender and are not verified by the protocol" | basic |
| Version error and retry | "it **MUST** respond with an UnsupportedProtocolVersionError" · "**SHOULD** select a mutually supported version from the `supported` list and retry the request" | basic/versioning |
| Error to an old client | "**SHOULD** name the protocol versions it supports in any error it returns to an `initialize` request" | basic/versioning |
| Old and new do not mix | compatibility matrix: Modern/Legacy "Fails", Legacy/Modern "Fails" | basic/versioning |
| One line, stdout, stderr | "**MUST NOT** contain embedded newlines" · "**MUST NOT** write anything to its `stdout` that is not a valid MCP message" · "**MAY** write UTF-8 strings to `stderr` for any logging purposes" | basic/transports/stdio |
| Probe and fallback | "The fallback **MUST NOT** be keyed to one specific error code" | basic/transports/stdio |
| Unknown tool, failed tool | example `-32602` "Unknown tool: invalid_tool_name" · "Input validation errors (e.g., date in wrong format, value out of range)" are tool execution errors · "Clients **SHOULD** provide tool execution errors to language models to enable self-correction" | server/tools |
| Handles | `create_basket`, "a handle is a name, not a capability" | server/tools |
| discover | "Servers **MUST** implement it" · "Calling `server/discover` is optional for clients" | server/discover |
| Cache fields | "Servers MUST include caching hints on results with `resultType: "complete"`" · fresh while `now < t_received + ttlMs` | server/utilities/caching |
| Questions to the user | `input_required`, `inputRequests`, `requestState`, new id · "servers **MUST** treat `requestState` as an attacker-controlled input" | basic/patterns/mrtr |
| Capability to ask | `"elicitation": {"form": {}}`; an empty object means form mode | client/elicitation |
| HTTP headers | `MCP-Protocol-Version`, `Mcp-Method`, `Mcp-Name`; mismatch: 400 and `HeaderMismatch` | basic/transports/streamable-http |
| Old against new table | removals, additions and deprecations | changelog |
| JSON-RPC null id | "If there was an error in detecting the id … it MUST be Null" | https://www.jsonrpc.org/specification |

Checked by running:
- The server's and client's messages were validated against the published `schema.json` of 2026-07-28 with a small validator of ours: 33 validations, none failed, and a request with a missing field was caught.
- The script runs the server as a real second process over stdin and stdout.
- The widget's port gave the same answer and the same checklist as the Python for 924 lines, about 900 of them random changes.
- 326 and 201 bytes are printed by the script.

## Could not confirm
- Not tested against the official SDK or MCP Inspector (no installs). The lesson says so for the SDK.
- No claim about how any real client reacts to a bad line on stdout.
- `SECRET` in `code/_lib/mcp_messages.py` is a demo value, not a credential, and its comment says so.

## Browser list
1. `<mcp-wire>` at 390 px: one column, long `_meta` keys wrap, the text area is usable.
2. Every preset fills the box, sends, and shows an answer or "No answer". Editing clears the old answer. Broken JSON can be sent.
3. Keyboard: Tab leaves the text area. The four scroll regions have focus outlines.
4. Flow before anything is sent: the quiet line "Press Send above first."
5. Flow for each preset, wide and narrow: the packet does not cover a check, red "no" on the failing check, long service names cut.
6. The rule links open the specification. Page `schema` exists.
7. Two consoles: no errors in the page, `asyncio` not needed.
