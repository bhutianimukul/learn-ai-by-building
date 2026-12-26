# Exam result: 10-agents/context-engineering-trimming

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

Score: 11 right, 1 partly, 0 wrong. Pass (mark: 10 of 12, none wrong on 2, 4 and 6).

1. At the source: right
2. Nothing left to answer: right
3. Its own words: right
4. The dashboard: right
5. Will it pay?: right
6. The quiet failure: right
7. Choose keep: right
8. Two halves: right
9. The recorded models: right. The prose did not say which figure of each pair belonged to which case, and the 5-notes figures were only in the code output.
10. Tools: right
11. The paper: right
12. Trace and limits: partly. The mechanism and (b) were right. The tokens read and written per request were only in the code output.

## Changed

- Lesson: the recorded-models paragraph now names the case for each figure and gives the 5-notes results (35% and 100%).
- Lesson: experiment 2 now gives the tokens read and written for requests 4 to 7 in the text.
- Lesson: "about 840 tokens at most" corrected to about 860 (the largest recorded prompt has 856).
- Exam: nothing.

## Outside claims checked at the source

- Context editing: clearing order and placeholder, the default trigger and keep, `exclude_tools`, `clear_at_least`, beta status, the cache sentence and compaction as the primary strategy.
- Tool search: `defer_loading`, the thresholds of 10 tools or 10,000 tokens, 3 to 5 tools left in, and degradation past 30 to 50 tools.
- Anthropic's test: Opus 4 from 49% to 74%.
- Claude Sonnet 5.6 prices: $2 input, $2.50 five-minute cache write, $0.10 cache read.
- The coding-agents paper: the results table, the 10-turn window, the 84% share and the stated limits.

All held.
