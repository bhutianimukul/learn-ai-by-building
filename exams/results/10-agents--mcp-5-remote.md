# Exam result: 10-agents/mcp-5-remote

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

Score: 10 right, 2 partly, 0 wrong. Pass (mark: 10 of 12, none wrong on 2, 5 and 9).

1. It worked as a local server: right
2. Which status?: right
3. Write the headers: partly (the value of MCP-Protocol-Version was missing; the lesson did not print it next to the header)
4. The missing header: right
5. Friday: right (the answer used the lesson's tool names in place of the question's; the mechanism is correct)
6. The first visit: right
7. It works when I try again: right
8. Old and new clients: right
9. The trap: right
10. A local server and a web page: right
11. A broken stream: right
12. Cumulative trace: partly (the lesson named neither the restart scope nor the status of the answer that carries the question)

## Changed

- Lesson: step 1 gives the value of MCP-Protocol-Version.
- Lesson: "Play" names the permission that each request needs.
- Lesson: experiment 2 says that the question comes back with status 200.
- Lesson: "The idea" says that the order of the checks is our own choice.
- Summary note: "in this order" became "in our order".

## Outside claims checked at the source

Checked: the header comparison, the 400 and -32020, the gateway's version check and the Origin 403; no sessions, no resuming, 405 and the closed stream as cancellation; the SDK's keys and server name, session table and Host allowlist; the SDK's token and scope settings and the RFC 9728 matching rule; the client commands for Claude Code and Codex. All held.
