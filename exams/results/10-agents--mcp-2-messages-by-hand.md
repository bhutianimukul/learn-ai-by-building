# Exam result: 10-agents/mcp-2-messages-by-hand

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

Score: 10 right, 2 partly, 0 wrong. Pass (mark: 10 of 12, none wrong on 2, 4 and 9).

1. Write it: right
2. Result or error: right
3. A refused version: right
4. The empty object: right
5. It works in my terminal: right
6. The old client: right
7. Crash: partly. Could not say where cart data is stored, because the lesson did not say.
8. Asking the user: right
9. The trap: right
10. Date the tutorial: right
11. Read the log: right
12. Cumulative trace: partly. Left out the JSON and "is it a request" checks, and could not list the known services.

## Changed

- Lesson: step 3 names the three services of the made-up record.
- Lesson: the question to the user is shown as `elicitation/create` inside `inputRequests`, no longer sent on its own.
- Lesson: the probe paragraph says a modern error such as `-32022` also means a modern server.
- Exam: question 7 and its rubric no longer ask where cart data is stored, which the lesson does not teach.
- Exam: rubric 3 asks for "gives up with an error", as the lesson does, instead of "tells the user".

## Outside claims checked at the source

Handshake and session removed; required `_meta` and `-32602`; version retry and the answer to `initialize`; multi round-trip requests (`requestState`, new id); HTTP headers and `HeaderMismatch`. All five held.
