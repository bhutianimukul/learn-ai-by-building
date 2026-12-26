# Exam: MCP 5: a remote server

Lessons the learner may read: `lessons/10-agents/mcp-5-remote.md` and the catch-up cards `content/catchups/json-schema.md` and `content/catchups/tool-calling-basics.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 9.

## Questions

1. **It worked as a local server.** A colleague moves a payroll server from stdio to a public address, with unchanged functions and green tests, and wants to release today. What did the local version have for free that is missing now? Name two checks that must be added before a tool runs.
2. **Which status?** Your server is `https://pay.example/mcp`. Give the status code for each request and what the client should do next: (a) no token, (b) a token issued for `https://mail.example/mcp`, still in date, (c) a good token with `pay:read` that calls a tool which needs `pay:send`, (d) a good token with the right scope, `Mcp-Name: list_payments` in the header and `send_payment` in the body.
3. **Write the headers.** Write the five headers besides `Content-Type` for a `resources/read` of `runbook://billing` with the token `t9`. Which of them would be missing for `tools/list`?
4. **The missing header.** A server compares `Mcp-Name` with the body only when the header is present. Why is that no protection?
5. **Friday.** A gateway refuses requests with `Mcp-Name: send_payment` during maintenance. Describe the request that gets around it, say what the server behind it must do, and what the gateway itself should check before it trusts such headers.
6. **The first visit.** An agent has never heard of your login service. List every address it visits from its first call to the first good answer, and what it learns at each. Which comparison must it make on the way, and what could happen without it?
7. **It works when I try again.** A tool asks "Send 400 euros?" and finishes after the yes. On the laptop it always works. In production, with five copies and requests spread at random, users complain. What is happening, what share of confirmations works, and what are the two things that all copies must have in common?
8. **Old and new clients.** Your logs show clients with revision 2026-07-28 and clients with 2025-11-25. Does the load balancer need sticky sessions? Explain for each group, and name the setting that avoids them and its price.
9. **The trap.** The author deployed the deploy desk with four workers. How many requests per second did it answer? Give the number, or say precisely what the lesson ran.
10. **A local server and a web page.** Your server listens on `localhost` without a login. How can a web page that you open reach it, which header reveals this, which status goes back, and why is a missing header acceptable?
11. **A broken stream.** A client calls `restart_service`, gets two progress messages, and the connection breaks. Is the service restarted? Can the client continue the stream? What may it do for a tool that only reads, and what does a tool that acts need?
12. **Cumulative trace.** A person writes "Restart checkout" to an agent connected to the finished server: login, scope for each tool, a confirmation, and three copies with one shared key. The token has only `deploys:read` at first. Trace the requests until the restart, with the status of each and what each one carries. Say where the state between the question and the yes is kept.

## Rubric

1. Only the person (the program) that started it could call it. Now anybody who can reach the address can. Two of: a check of the token (who is it, was it issued for this server, is it in date), the scope for the tool, `Origin`, header against body, the allowed host.
2. (a) 401: log in, following the address in `WWW-Authenticate`. (b) 401: get a token for this server. A good date does not help. (c) 403 with `insufficient_scope`: ask for `pay:send` in addition. (d) 400 with `-32020`: repair the request. Wrong if (b) is accepted or if (c) is 401.
3. `Accept: application/json, text/event-stream`, `MCP-Protocol-Version: 2026-07-28`, `Mcp-Method: resources/read`, `Mcp-Name: runbook://billing`, `Authorization: Bearer t9`. For `tools/list`, `Mcp-Name` is missing.
4. An attacker leaves the header out and avoids the check. A missing header counts as a mismatch: 400.
5. `send_payment` in the body and another name, such as `list_payments`, in the header. The gateway decides on the header, and the server acts on the body. The server must compare and refuse with 400 and `-32020`. The gateway should check that the version header names a revision that makes servers compare, and else refuse.
6. The server itself: 401 with the address of the metadata page and the scope. The metadata page: the resource it describes and the authorization server. The authorization server: a token for this resource and scope (its own metadata page may be named too). The server again, with the token: 200. The page's `resource` must equal the address that was called. Otherwise a bad server could make the agent fetch a token meant for another service.
7. Each copy signs `requestState` with its own random key, so only the copy that asked can finish. One in five works (5 of 25 pairs). All copies need the same key and the same server name.
8. 2026-07-28: no, any copy answers any request. 2025-11-25: yes, the session is in the memory of one copy, and another one answers 404 `Session not found`. `stateless_http=True` avoids it. The price: the server can no longer ask the client something in the middle of a call (and streams cannot be continued).
9. The premise is false. Nothing was deployed: the lesson ran a toy in Python where requests are dictionaries, and the SDK code was shown and not run. No speed was measured. Wrong if a number is given.
10. DNS rebinding: the owner of the page's site changes the address of their name to `127.0.0.1` after loading, and the browser takes your server for the same site. `Origin` names the site. 403. Programs such as `curl` normally send no `Origin`. The check is against web pages and is no login.
11. Unknown: the client cannot tell. The stream cannot be continued in this revision. A reading request may be sent again. A tool that acts needs a key in its arguments so that the server recognises the second attempt.
12. `tools/call` without a token: 401. Metadata page, login, token with `deploys:read`. `tools/call restart_service` again: 403 with `insufficient_scope` and `deploys:restart`. New token with both scopes. `tools/call`: 200 with the question and `requestState`. The person says yes. `tools/call` again with the answer and `requestState`, to any copy: 200, restarted. Each request carries the version, the method, the name and the token. The state is in the signed text that the client holds, and every copy can check it because of the shared key. A `tools/list` at the start is allowed and not required.
