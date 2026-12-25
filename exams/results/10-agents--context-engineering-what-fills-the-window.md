# Exam result: 10-agents/context-engineering-what-fills-the-window

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

Score: 11 right, 1 partly, 0 wrong. Pass (mark: 10 of 12, none wrong on 2, 4 and 6).

1. Sort them: right
2. Two prices: right
3. Wrong place to look: right
4. The guard: right
5. Who said that?: right
6. A free tool: right
7. The clock: right
8. Two readings: right. The reasoning was inferred from the code of step 4; the lesson only said what agreement shows.
9. Attach or fetch: right
10. The estimate: right
11. From the card: right, on a second answer given after the learner was told to read the case card.
12. Trace and limits: partly. (a) and (b) right, and (c) was called not known. A rough Claude figure was then added by applying "30 percent more than earlier Claude models" to the o200k_base count, which the lesson's figure does not support.

## Changed

- Lesson: step 4 now says what it means when the two sums differ and where to look.
- Lesson: "In step 4 the settings file mentioned it" read like Code along step 4 and named the wrong step of the run. It now says "Later".
- Lesson: in the Codex input order, the text of `AGENTS.md` files is part of the user's instructions, not a separate item after them.
- Exam: no change.

## Outside claims checked at the source

Opened: Anthropic's token counting page (about 30 percent more tokens, estimate, free within rate limits); Anthropic's prompt caching page (order and invalidation); Claude Code's context window page (example token counts, "illustrative", `/context`); OpenAI's Codex agent loop post (input order, 32 KiB, exact prefix); Vanta's post behind the case card (280 tools, 75k tokens, 48% cost, 5% completion, 8% latency, 3% of conversations, date). The 286 tool-use tokens on Claude Haiku 5.5 were also confirmed in Anthropic's docs. All held except the Codex order, corrected above.
