# Claims sheet: 10-agents/agent-to-agent-protocols

Written 2026-12-26. All pages opened that day.

## Version read

A2A release **1.0.1**, published on GitHub on 2026-05-28 (its changelog heading says 2026-05-26). It is the newest release in the repository. The files were read at the tag v1.0.1: `docs/specification.md`, `specification/a2a.proto`, `docs/topics/a2a-and-mcp.md`. The header of the specification file still says "Latest Released Version 1.0.0". The third number does not affect compatibility (3.6).

## Where the numbers come from

`code/_lib/a2a_desk.py` holds both agents. They are rules, written by us, in one program. `code/10-agents/agent-to-agent-protocols.py` asserts every number. Not run: the SDK, a network, a second machine, a model. The page says so. The port in the widget was compared with the Python on 900 exchanges, request by request: no difference.

## Claims

| Claim | Quote or value | Where |
|---|---|---|
| Opaque agents | "without needing access to each other's internal state, memory, or tools." | spec 1 |
| Results are artifacts | "Messages SHOULD NOT be used to deliver task outputs. Results SHOULD BE returned using Artifacts associated with a Task." | spec 3.7 |
| Task or message | "The agent MAY create a new `Task` ... or MAY return a direct `Message` response" | spec 3.1.1 |
| Blocking is the default | "Operations are blocking by default" | spec 3.2.2 |
| Eight states, four final | SUBMITTED, WORKING, COMPLETED, FAILED, CANCELED, INPUT_REQUIRED, REJECTED, AUTH_REQUIRED | a2a.proto, TaskState |
| Repeated messages | "Send Message operations MAY be idempotent. Agents may utilize the messageId to detect duplicate messages." | spec 3.3.1 |
| No version header | "Agents MUST interpret empty value as 0.3 version." | spec 3.6.2 |
| Names in 0.3 | Method `message/send`, later `SendMessage` | spec at tag v0.3.0, 7.1 |
| No third number | "Patch version numbers SHOULD NOT be used in requests, responses and Agent Cards" | spec 3.6 |
| Card address | `/.well-known/agent-card.json` | spec 8.2 |
| First supported interface | "select the first supported transport", "Prefer earlier entries" | spec 8.3.2 |
| Error codes | TaskNotFound -32001, NotCancelable -32002, UnsupportedOperation -32004, VersionNotSupported -32009 | spec 5.4 |
| Do not reveal | "Servers MUST NOT reveal the existence of resources the client is not authorized to access" | spec 3.3.2 |
| Eleven operations | The method table has eleven rows | spec 5.3 |
| Webhooks | Receiver: validate, match the task id, process idempotently. Sender: reject private ranges | spec 4.3.3, 13.2 |
| Signatures | "verify that an Agent Card has not been tampered with and originates from the claimed provider" | spec 8.4 |
| Credentials | "MUST arrange to receive credentials via an out-of-band means, unless ..." | spec 7.6.1 |
| Complementary to MCP | "they address distinct but highly complementary needs" | a2a-and-mcp.md |
| Breaking change | The changelog of 1.0.0 lists breaking changes. 1.0.0: 2026-03-12, 0.3.0: 2025-07-30 | CHANGELOG, releases |
| Linux Foundation | "an open protocol created by Google", announced 2025-06-23 | linuxfoundation.org |
| SDK | a2a-sdk 1.4.1, 2026-12-08, "implements the A2A Protocol Specification 1.0, with compatibility mode for 0.3". 1.5.0-rc.0 of 2026-12-22 is a pre-release and is not mentioned | GitHub, PyPI |
| MCP Tasks | Official extension, `tasks/get`, states working, input_required, completed, failed, cancelled | modelcontextprotocol.io/extensions/tasks/overview |

## Could not confirm

- How many servers in use check the `messageId`, or how many still speak 0.3. The page gives no number.
- No company's own account of A2A in production was looked for beyond the sources above. So there is no wild card.
- "Usually not" for A2A inside one backend is our judgement.
- The code -32000 for a missing login is our choice, and the code comment says so.

## Browser list

- `<task-desk>` at 390 px: long state names and the JSON must wrap.
- The flow for all six examples, wide and narrow: arrow labels against the boxes, and "ask the customer" in the box.
- The question in the flow comes at the first WORKING. For Sunday, a stranger's order and the hours there is none.
- Three hand notes, one in the margin.
- The answer "2, 1, 2" in Break it accepts several spellings.
