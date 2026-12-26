# Exam result: 10-agents/react

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

Score: 11 right, 1 partly, 0 wrong. Pass (mark: 10 of 12, none wrong on 2, 5 and 9).

1. Who wrote it: right
2. No tool in the logs: right
3. Turn 2: right
4. Apply the parser: right. Applying the pattern to new inputs is what the question asks.
5. The loud and the quiet failure: right. The lesson text did not show the eight spellings.
6. Where did they go: right. The learner had to infer what replaces the stop string, because the table had no row for it.
7. Read the table: right
8. A clever page: right
9. The trap: right. Gave no number and said why.
10. Only a thought: right
11. Old agent: right
12. Cumulative trace: partly. Left out the results of turns 2 to 4, the stop string, and that the native version has no parser. The lesson text did not state those results.

## Changed

- Lesson: the eight spellings are listed before the prediction about them.
- Lesson: the table of old and new conventions has a row for the stop string.
- Lesson: added that the paper's numbers do not compare the text format with native tool calls.
- Lesson: added what the four tool results say.
- Lesson: recall 3 names the stop string among the things that native calls replaced.

## Outside claims checked at the source

Checked: the paper's two tables and interactive task results; the authors' loop (stop string, seven turns, second call, bad calls, "Could not find"); LangChain's parser; the Anthropic and OpenAI quotes about tool calls and thinking; the refusal of prefill. All held.
