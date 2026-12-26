# Exam result: One prompt, end to end

Run on 2026-12-26. Zero-knowledge learner, lesson only.

**Score: 11 right, 1 partly, 0 wrong, of 12. Pass** (mark: 10 of 12, none wrong on 3, 6 and 9).

| Q | Grade | Note |
|---|---|---|
| 1 | Partly | 7 requests and one turn. Part (c) answered "not taught": the lesson said that counting tool calls no longer works, and gave no way to count. Lesson fixed. |
| 2 | Right | The project wrote it, the test is on how the text starts, and the environment message is the other one. |
| 3 | Right | 30,000 at 80%, 42,000 at 95%, B larger. |
| 4 | Right | 22,300, 16,200, 6,100 and 9,245. |
| 5 | Right | Order of tools, why everything misses, and the comparison of two neighbouring requests. |
| 6 | Right | Not done: no test after the last edit. A hook. |
| 7 | Right | The model's calls, and why it must see them. |
| 8 | Right | Both dates, the new items over the WebSocket, and the cases for the whole list. It called the HTTP path for December unclear. Table made explicit. |
| 9 | Right | Billed as before. The gain is on the network. |
| 10 | Right | Neither text is public, and no guess. |
| 11 | Right | No request count and no typical share. The learner called it unclear: that is the point of the question. |
| 12 | Right | 2,205 and 2,263, model and tool, 0 and 2,320, 2,438 and 4,701. |

## What was changed

In the lesson:

1. "What our trace leaves out", several calls in one reply: added how to count requests.
2. The December table: "Otherwise, and over HTTP, the whole list".

No change to the exam.

## Claims checked against their sources on 2026-12-26

| Claim | Result |
|---|---|
| December source: only new items over the WebSocket, the whole list otherwise and over HTTP, `store: false` | Holds |
| Instructions as a `developer` message in `input`; tools inside `input` for 14 of 15 bundled models | Holds |
| Cache multiples for reading and writing at both vendors | Holds |
| Claude Code sends the full context again, in the stated order | Holds |
| Raw body files hold the system prompt; body events carry `query_source` | Holds |

The page says that the `codex` and `claude` commands were not run, and marks the two unpublished texts as not public.
