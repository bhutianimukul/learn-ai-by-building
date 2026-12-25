# Claims sheet: 10-agents/mcp-1-why

All pages opened on 2026-12-26, read as raw text.

| Claim in the lesson | Quote | Page |
|---|---|---|
| Three roles | "**Hosts**: LLM applications that initiate connections · **Clients**: Connectors within the host application · **Servers**: Services that provide context and capabilities" | https://modelcontextprotocol.io/specification/2026-07-28 |
| One client per server | "communicates with exactly one server" | …/2026-07-28/architecture |
| Host's duties | "Enforces security policies and consent requirements" | …/architecture |
| Servers see little | "Servers should not be able to read the whole conversation, nor "see into" other servers" · "Full conversation history stays with the host" | …/architecture |
| Names unique per server | "Tool name uniqueness is scoped to a single server." "**SHOULD** implement a disambiguation strategy such as prefixing tool names with a server identifier." | …/server/tools |
| Server's own name is not a label | "is not guaranteed to be unique across servers and **SHOULD NOT** be relied upon for disambiguation" | …/server/tools |
| Stable order | "Servers **SHOULD** return tools in a deterministic order" | …/server/tools |
| Handshake removed | "Make MCP stateless: remove the `initialize`/`notifications/initialized` handshake." | …/changelog |
| Who controls what | table: Prompts "User-controlled", Resources "Application-controlled", Tools "Model-controlled" | …/server |
| Untrusted descriptions | "descriptions of tool behavior such as annotations should be considered untrusted, unless obtained from a trusted server" | …/2026-07-28 |
| Security not enforced by the protocol | "While MCP itself cannot enforce these security principles at the protocol level" | …/2026-07-28 |
| LSP inspiration | "MCP takes some inspiration from the Language Server Protocol" | …/2026-07-28 |
| LSP's reason | "Traditionally this work must be repeated for each development tool" | https://microsoft.github.io/language-server-protocol/overviews/lsp/overview/ |
| USB-C | "Think of MCP like a USB-C port for AI applications." | https://modelcontextprotocol.io/docs/getting-started/intro |
| Apps that support it | Claude, ChatGPT, Visual Studio Code, Cursor, MCPJam, "and many others" | same |
| Why it was made | "Every new data source requires its own custom implementation, making truly connected systems difficult to scale." "replacing fragmented integrations with a single protocol" | https://www.anthropic.com/news/model-context-protocol (2024-11-25) |

Computed: 6 against 5, 3 against 4, 100 against 20 and the rule (t−1)(a−1) > 1 are asserted in `code/10-agents/mcp-1-why.py`, the rule for all t and a from 1 to 29.

The widget's port gave the same requests, results and replies as the Python for 396 calls.

## Could not confirm
- Nothing measured with a model. The lesson says so.
- That the listed apps support revision 2026-07-28. The lesson says only that the documentation lists them.
- Vendors' limits on tool names: not opened, so the lesson sends the reader to the vendor's page.

## Browser list
1. `<mcp-wiring>` at 390 px: drawing readable, steppers and tool buttons wrap, the hop list goes to one column.
2. Both themes: pressed buttons use `color-mix`, red marks readable.
3. Keyboard: + and − keep focus at their limits. The service field keeps focus while typing (the list below redraws).
4. Flow with 6 tools and 4 apps, wide and narrow: box labels fit ("phone app", "runbooks"), the packet does not cover a tool.
5. Flow after choosing `open_tickets` with 1 or 2 tools: the two call steps are left out.
6. The two `$$` formulas render.
