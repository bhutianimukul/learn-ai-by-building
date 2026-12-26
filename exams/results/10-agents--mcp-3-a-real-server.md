# Exam result: 10-agents/mcp-3-a-real-server

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

Score: 11 right, 1 partly, 0 wrong. Pass (mark: 10 of 12, none wrong on 1, 4 and 9).

1. Sort them: right
2. Write the definition: right. The `bool` entry came from a catch-up card, because the lesson did not list the types.
3. The missing resource: right
4. Three ways to fail: right
5. The clean-up: partly. Knew which requests fail, not how each one fails, which only the cell output showed.
6. Half a rename: right. The question could be read two ways.
7. Old tutorial: right
8. Two servers, one unknown tool: right
9. The trap: right
10. Files: right. `safe_join` was named and not explained.
11. Test plan: right
12. Cumulative trace: right. The lesson has no written trace of the incident. The learner built it from the stated rules.

## Changed

- Lesson: step 1 lists the four entries of `TYPES`.
- Lesson: step 2 says that a prompt's text becomes a message with the role `user`.
- Lesson: the rename experiment says how the tool request and the prompt request fail.
- Lesson: `safe_join` has its import path and what it checks.
- Lesson: the SDK has a third error path, `MCPError`. Step 3, the paragraph after it and one interview answer no longer say that every other exception is a crash, or that the documentation's question leads from "no" to a crash.
- Lesson: the SDK test says which server it tests.
- Summary note: "any other exception" is now "a crash".
- Claims sheet: three rows added for the statements above.
- Exam: question 6 says that the old name stays inside the braces.

No written trace was added: question 12 was answered right without one.

## Outside claims checked at the source

1. SDK names, imports and calls in all three SDK blocks, against the SDK documentation: all held. None of this code was run, and the page says so.
2. Error paths: the `ToolError` and crash behaviour held. The description of the choice between paths did not, and was corrected.
3. Unknown tool: a result with the error flag in the SDK, `-32602` on the specification's tools page. Held.
4. Path values with `..` refused by default, and `safe_join`: held.
5. Version 2.4.1, its release date, Python 3.11, the rename from `FastMCP` and `mcp<2`: held.
