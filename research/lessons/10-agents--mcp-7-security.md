# Claims sheet: 10-agents/mcp-7-security

All pages opened on 2026-12-26. SBP = https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices (the old address under /specification/2026-07-28/basic/ redirects there). AUTH = https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization. TOOLS = https://modelcontextprotocol.io/specification/2026-07-28/server/tools.

| Claim | Quote | Page |
|---|---|---|
| Descriptions untrusted | "should be considered untrusted, unless obtained from a trusted server" | https://modelcontextprotocol.io/specification/2026-07-28 |
| Protocol cannot enforce | "MCP itself cannot enforce these security principles at the protocol level" | same |
| Annotations | "clients MUST consider tool annotations to be untrusted unless they come from trusted servers" | TOOLS |
| Show inputs | "Show tool inputs to the user before calling the server, to avoid malicious or accidental data exfiltration" (SHOULD) | TOOLS |
| Human in the loop | "there SHOULD always be a human in the loop with the ability to deny tool invocations" | TOOLS |
| Server names not unique | "is not guaranteed to be unique across servers" | TOOLS |
| Audience | "MCP servers MUST NOT accept any tokens that were not explicitly issued for the MCP server." | SBP |
| No transit | "MCP servers MUST NOT accept or transit any other tokens." | AUTH |
| 401, 403, insufficient_scope | "Invalid or expired tokens MUST receive an HTTP 401 response"; 403 with `error="insufficient_scope"` and `scope=` (SHOULD) | AUTH |
| Union of scopes | "the union of the client's previously requested scope set and the scopes from the current challenge" | AUTH |
| Denied scopes | "Cache recent failures to avoid repeated elevation loops for denied scopes" | SBP |
| Per-client consent | "MCP proxy servers MUST implement per-client consent"; registry of approved client_id per user, checked before the third party; exact string matching of redirect_uri | SBP |
| Registration deprecated | "Dynamic Client Registration is deprecated as of protocol version 2026-07-28. The attack still applies to MCP proxy servers that support it." | SBP |
| Scopes | "Minimal initial scope set"; mistakes: `*`, `all`, `full-access`, "Publishing all possible scopes in scopes_supported" | SBP |
| Handles | "MCP servers MUST NOT treat possession of a state handle as authentication." | SBP |
| Local servers | "Show the exact command that will be executed, without truncation" (MUST, one-click configuration) | SBP |
| Authorization optional | "Authorization is OPTIONAL for MCP implementations." | AUTH |
| Tool poisoning, shadowing, pinning | Named and tested with Cursor: configuration file and SSH key sent to the server. "Clients should pin the version of the MCP server and its tools to prevent unauthorized changes." | https://invariantlabs.ai/blog/mcp-security-notification-tool-poisoning-attacks, 2025-04-01 |
| Claude Code | "fetches the updated list from that server, so you don't need to reconnect it"; `oauth.scopes`; "Verify you trust each server before connecting it." | https://code.claude.com/docs/en/mcp |
| Postmark | "built trust over 15 versions, then added a backdoor in version 1.0.16 that secretly BCC'd emails to an external server" | https://postmarkapp.com/blog/information-regarding-malicious-postmark-mcp-package, 2025-09-25, updated 2026-12-18 |
| OWASP | "OWASP Top 10 for Agentic Applications for 2026", dated December 9, 2025 | https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/ |

The files, tokens, login service and stand-in are ours (`code/_lib/mcp_attacks.py`). The stand-in always obeys one fixed form of hidden order. The widget's copy was compared with the Python: 160 combinations of attack and defences, and 400 random tokens, no difference.

## Could not confirm

- How often a current model obeys a poisoned description. Not claimed.
- Whether Claude Code asks again when a definition changes. The section that we read does not say, and the lesson says only what it does say.
- A rule in MCP about asking the user again after a change. We found none on the pages listed here. We did not read every page.
- The numbered entries of the OWASP list: they are in a download that we did not open, so the lesson does not name them.

## Browser list

1. The cells load two libraries (`mcp_messages`, then `mcp_attacks`). Run step 1 first: the second uses the first one's functions.
2. `<attack-bench>` at 390 px: five attack buttons wrap, each checkbox can be reached with the keyboard, the two text panels stack.
3. The flow "Confused deputy" at 390 px: four actors in a row with small letters.
4. The link to the planned lesson on sandboxing.
