# Claims sheet: 10-agents/mcp-5-remote

All pages opened on 2026-12-26 and read as raw text. "http" is modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http, "auth" is …/basic/authorization, "deploy" and "sdk-auth" are py.sdk.modelcontextprotocol.io/run/deploy/ and /run/authorization/.

| Claim in the lesson | Quote | Page |
|---|---|---|
| One POST per message | "Every JSON-RPC message sent from the client MUST be a new HTTP POST request" | http |
| Accept lists both | "MUST include an Accept header listing both" | http |
| The three headers | table "Standard Request Headers" | http |
| Mismatch: 400, -32020; missing counts | "MUST reject requests where the values specified in the headers do not match" · "or required headers are missing/malformed" | http |
| The reason | "a load balancer routing on the header value while the MCP server executes based on the body value" | http |
| Gateways check the version | "SHOULD verify that the MCP-Protocol-Version header indicates a version that requires header–body validation" | http |
| Origin: 403; bind to localhost | "If the Origin header is present and invalid, servers MUST respond with HTTP 403" · "SHOULD bind only to localhost" | http |
| No sessions, no GET stream, 405, no Last-Event-ID | "Removal of the GET stream endpoint. Removal of protocol-level sessions." · section "Earlier Streamable HTTP Revisions" | http |
| Unknown method: 404 | "MUST respond with 404 Not Found and a JSON-RPC error with code -32601" | http |
| Closing the stream cancels | "MUST be treated by the server as cancellation of that request" | http |
| Header encoding and the five examples | table "Encoding examples" | http |
| `X-Accel-Buffering: no` | "servers SHOULD include" | http |
| Roles; token in the header, not in the address | "Access tokens MUST NOT be included in the URI query string" | auth |
| 401 and 403 | tables and examples under "Error Handling" | auth |
| Token for one server | "MUST identify the MCP server that the client intends to use the token with" | auth |
| Client ID Metadata Documents preferred, Dynamic Client Registration deprecated | "is deprecated and retained for backwards compatibility" | auth |
| `iss` | "SHOULD include the iss parameter in authorization responses" | auth |
| The page's resource must match | "the resource value returned MUST be identical to the URL that the client used" · "the data contained in the response MUST NOT be used" | RFC 9728, section 3.3 |
| 421 and the allowlist | "A freshly deployed server that refuses every connection is a Host allowlist until proven otherwise." | deploy |
| Sessions and load balancer | table "Client's protocol version" | deploy |
| Own keys per worker; same keys and same name; 32 bytes | "four different keys, never written anywhere" · "*same keys, same name*" | deploy |
| `validate_token_resource` | "Leaving it unset while resource_server_url is set warns … and behaves as False" | sdk-auth |
| `required_scopes` for every request | "every token must carry all of them" · "`add_note` checks for `notes:write` itself" | sdk-auth |
| 4 MiB, 413 | "Defaults to 4 MiB; larger requests receive HTTP 413" | run/ |
| Client commands | `claude mcp add --transport http <name> <url>`, `claude mcp login`, `codex mcp add example --url`, `codex mcp login` | code.claude.com/docs/en/mcp, learn.chatgpt.com/docs/extend/mcp |

Checked by running: all outputs of the cells, by `code/10-agents/mcp-5-remote.py` and `tools/check_lessons.py`. The widget's `frontDoor` was compared with the Python on 216 requests, with no difference.

## Could not confirm
- **Nothing was deployed and no SDK code was run.** The SDK block is combined by us from two pages, and the page says so.
- The order of the checks (Origin, token, header, scope) is ours. The specification does not fix one. The SDK checks host and Origin before everything else.
- The explanation of DNS rebinding is general web knowledge. The specification names the attack and does not explain it in detail.
- "4 of 16" counts pairs. "One in four" in production assumes requests spread at random.

## Browser list
- `<mcp-gate>` at 390 px: long header values wrap, request above answer.
- Flow `mcp-front-door`: five boxes fit at 720, the request box moves, the reply box does not cover a check, phone layout from top to bottom.
- The `=?base64?…?=` text and `世界` are shown correctly in the cell.
- The sample stream in cell `d2-read` starts with a comment line.
