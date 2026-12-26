# Exam result: MCP 8: old against new

Run on 2026-12-26. Learner: zero-knowledge learner, lesson only.

**Score: 10 right, 2 partly, 0 wrong. Pass** (mark: 10 of 12, none wrong on 2, 5 and 9).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | The missing hello and one repair on each side. |
| 2 | Right | Three steps in order, and why the first needs no new protocol. |
| 3 | Right | "Not initialized", the missing fields, a version as a promise. |
| 4 | Right | The progress token and the repaired line. |
| 5 | Right | Both faults, one process per client, and the repair. |
| 6 | Right | All three fields, and which one a tool result needs. |
| 7 | Right | The function runs twice. Ask first, write after. |
| 8 | Right | All three servers and why one code must not decide. |
| 9 | Right | No share was measured, and what was checked. |
| 10 | Partly | Two things to look at, but not that two of the four old pages showed no sign. |
| 11 | Right | Count hellos, ask the owners, when to close, the error text. |
| 12 | Partly | Both conversations, but `notifications/initialized` is missing and the place of the version in the old hello is not named. |

## Misses

- Question 10: the learner's slip. The lesson states the result after step 4.
- Question 12: the lesson was silent. Its text did not say what the old hello consists of or where it carries the version.

## Changes

In the lesson only. The exam and the rubric are unchanged.

- "The idea": the old hello is now described message by message, with the version in `params`.
- "What runs on this page": says that no real client was run against the two servers.
- Step 3: names the `_meta` key of the protocol version.
- "A client that finds out": names `-32601` next to `-32602` as a common answer of old servers.

## Outside claims checked

Read on 2026-12-26 on the official pages. All five hold.

1. The revision 2026-07-28 removes `initialize`, `ping` and protocol sessions, and requires `resultType`, plus `ttlMs` and `cacheScope` on lists and `server/discover` (key changes).
2. Legacy means 2025-11-25 and earlier, both mixed pairs fail, and a server that speaks both chooses by how the client opens (versioning).
3. The probe falls back on any error that is not a modern one, or on silence, and must not depend on one code (stdio transport).
4. Roots, Sampling and Logging can be removed in revisions from 2027-07-28 on (deprecated features). Input validation errors as tool results date from 2025-11-25 (its key changes).
5. Python SDK 2, from its documentation: one app serves both eras, `ctx.elicit()` fails on a new connection, `stateless_http` drops the server's channel to old clients, and `FastMCP` is now `MCPServer`.
