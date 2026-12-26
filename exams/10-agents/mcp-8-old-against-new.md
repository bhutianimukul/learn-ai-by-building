# Exam: MCP 8: old against new

Lessons the learner may read: `lessons/10-agents/mcp-8-old-against-new.md` and the catch-up cards `content/catchups/tool-calling-basics.md` and `content/catchups/stateless-api.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 9.

## Questions

1. **The silent failure.** After an update of a chat app, your server from 2025 answers its first request with "Not initialized". Nobody changed the server. What happened, and what are two ways out, one on each side?
2. **Order of work.** You must move a server that keeps shopping baskets per connection. Your users all have old clients today. Name the steps in an order in which each can go live alone, and say why the first one needs no new protocol.
3. **The faster plan.** A colleague changes the version string to 2026-07-28 and wants to release. What does a new client get? What is still broken after somebody says hello for it? What would you tell the colleague about the meaning of a version?
4. **The router.** This line chooses the door: `if "_meta" in params: use the new door`. Some old clients now get errors, but only for calls that report progress. Explain, and repair the line.
5. **Two copies.** A tutorial uses `MCPServer` and has `carts = {}` at the top of the file. Two copies run behind one address. Name the two different faults that users can see, say why the same code did no harm in an old local server, and repair the design.
6. **What is missing?** A server answers `tools/list` for a new client with `{"tools": [...]}` and nothing more. Which fields are missing, and which of them would a `tools/call` result need as well?
7. **Written twice.** After the move, each confirmed deletion appears twice in the log of started jobs. The tool writes a job row, then asks the user, then deletes. Why twice, and what do you change?
8. **Who are you?** Your client sends `server/discover` to three servers. One answers with error -32601, one with error -32022 and a list of versions, one says nothing. What is each, and what does your client do next? Why should you not write `if code == -32601` for the fallback?
9. **The trap.** What share of all MCP tutorials on the web is outdated, according to the lesson's checker? Give the number, or say precisely what was checked and what the result was.
10. **No sign.** The checker says "no sign" for a page. A teammate marks it as "current". Use the lesson's own result to explain why this is wrong, and name two things to look at.
11. **When to close.** Your internal server speaks both. How do you find out when the old door may close, whom do you ask, and what should an old client read afterwards?
12. **Cumulative trace.** A client that speaks both meets a server that speaks only the old way, and wants the list of tools. Then the server is moved with all steps of this lesson, and the client starts again. Write both conversations message by message, and say where the version travels in each.

## Rubric

1. The app now has a new client that sends no hello. The server waits for `initialize`. Ways out: the server gets a second door (or an SDK that serves both), or the client speaks both and falls back to the hello. Needs the missing hello and one repair on each side.
2. (1) Baskets into a shared store, with an id that travels in the arguments. (2) A second door for requests with the version in `_meta`, same tools behind it. (3) Close the old door when nobody says hello any more. The first is only a change of tools and arguments, which the old protocol can carry. Wrong if the second door comes first and the state stays in the connection.
3. "Not initialized". After a hello: `resultType` is missing (and the cache fields). A version is a promise about behaviour, not a name. The server now also claims a version that has no hello.
4. Old requests can carry a `_meta` too, for example with a progress token. They go to the new door, where the version is missing. Ask for the protocol version inside `_meta` (`VERSION_KEY in meta`), for each message.
5. Lost or split carts: each copy has its own dictionary. Mixed users: in one process everybody shares it, so one user can see another's cart. An old local server ran as one process per client. Repair: a shared store, an id in the arguments, and a check on each call that this user may use this id. Needs both faults.
6. `resultType: "complete"`, `ttlMs` and `cacheScope`. A finished `tools/call` result needs `resultType`, not the cache fields. May add that `_meta` should name the server.
7. A call that asks ends with `input_required`, and the client sends the same call again. The function runs twice from the top, so the row is written twice. Ask first and write after the answer. May add a key that makes the write safe to repeat.
8. -32601: old, say hello. -32022: new, choose a version from its list and ask again, no hello. Silence: old, say hello after a time limit. Old servers answer an unknown first message in many ways, so test for the errors that only new servers know. The specification forbids to key the fallback to one specific code.
9. No such share was measured. The checker ran on twelve pages of the specification: of four old pages two "old" and two without a sign, of eight new ones three "new", four "both" and one without a sign. Nothing about tutorials on the web. Wrong with any share.
10. Two of the four pages from 2025-06-18 showed no sign. No sign means only that these words are absent. Look at the date and the revision in the links, at where the state is kept, at whether the server asks in the middle of a call, or at the SDK version. Any two.
11. Log every `initialize` with `clientInfo`, which names the program and its version. Ask the owners of those programs. Close when the count has been zero for some weeks, for a public server after an announced date. The error to an `initialize` should name the versions that the server speaks.
12. Before: client `server/discover` (version in `_meta`); server error, not one that only new servers know; client `initialize` with the version in `params`; server its version; client `notifications/initialized`, no answer; client `tools/list` without a version, because it was agreed; server the tools. After: client `server/discover`; server the versions it supports; client `tools/list` with the version in `_meta`; server the tools with `resultType`, `ttlMs`, `cacheScope`. Needs the fallback and the place of the version in both.
