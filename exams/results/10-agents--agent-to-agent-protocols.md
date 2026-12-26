# Exam result: Agent-to-agent protocols

Run on 2026-12-26. Zero-knowledge learner, lesson only.

**Score: 11 right, 1 partly, 0 wrong, 0 not taught. Pass** (mark: 10 of 12, none wrong on 2, 4 and 9).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | Tool, A2A agent, function call, each with a reason. |
| 2 | Right | Receipt read as result, "asked", the artifact once COMPLETED. |
| 3 | Right | All six actions. |
| 4 | Right | Both causes, one saved `messageId`, `ListTasks`, the "MAY". |
| 5 | Right | 0.3 first, then 1.0, no input schema. |
| 6 | Right | Matched the lesson. The lesson's wording for (c) was then corrected (change 1). |
| 7 | Right | `taskId` inside the message. |
| 8 | Right | 570, 17, 61 seconds, webhook and two checks. |
| 9 | Right | No SDK run, no time between machines. The page says so. |
| 10 | Right | Leak, -32001 for both, caller from the login. |
| 11 | Partly | Gave WORKING as the first reply, taken from the Predict example. It is INPUT_REQUIRED for this message. The text said it only in code output (change 3). |
| 12 | Right | All three parts. |

## Changes after the exam

1. Lesson, Experiment 2: "a server that supports both accepts the request and reads it by the rules of 0.3" went further than the specification. It reads the request with 0.3 semantics, and 0.3 names the methods differently (`message/send`). The text now says that the version is not refused and that any failure does not point at the header.
2. Exam, question 6 rubric (c): the same correction.
3. Lesson, Play, item 1: says that the Friday message comes back as INPUT_REQUIRED with "Morning or afternoon?".
4. Exam, question 7: says that the agent had answered the courier's questions before there were three tasks.
5. Claims sheet: one row for the method name in 0.3.

## Outside claims checked

- A2A 1.0.1 published 28 May 2026 (its changelog heading says 26 May), 1.0.0 on 12 March 2026 with breaking changes, 0.3.0 on 30 July 2025: hold.
- Wire details against the specification and `a2a.proto` at v1.0.1 (method names, fields, states, error codes, version header, `messageId` "MAY", blocking default, card address and interface order): hold.
- MCP Tasks extension and the MCP specification of 28 July 2026: hold.
- `a2a-sdk` 1.4.1 of 8 December 2026 and its statement on 1.0 and 0.3: hold.
- Linux Foundation, June 2025, protocol created by Google: holds.

No SDK, network or model was run, and the page says so.
