# Exam result: 10-agents/tracing-an-agent

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

Score: 12 right, 0 partly, 0 wrong. Pass (mark: 10 of 12, none wrong on 2, 4 and 9).

1. Three places: right
2. Nine messages: right
3. The good explanation: right
4. Suspect or cause: right. The lesson says to test the suspect with a replay before changing anything, which covers the deletion.
5. Two answers: right
6. From nowhere: right
7. The tidy log: right
8. The silent guard: right. The question did not say where the run ended.
9. The trap: right. The lesson gives no rates on purpose.
10. What did it cost?: right
11. After the summary: right
12. Cumulative trace: right

## Changed

- Exam: question 8 now says that the run covers steps 3 to 8 and ends there.
- Lesson, shortened in Go deeper to 6,486 words:
  - The two exercises (first difference, cost of each result) are now runnable examples without gaps or checks.
  - Cut repeated interview questions, one harder exercise, one common-bugs row and the quote on monitoring.
  - Tightened two passages.
- The changed cells were not run again.

## Outside claims checked at the source

- Anthropic on production tracing in its research system, and on reading raw transcripts and redundant tool calls.
- The web search tool that added the year to queries, fixed through its description.
- The hint test: 25% for Claude 3.7 Sonnet, 39% for DeepSeek R1.
- OpenAI Agents SDK: tracing on by default, sensitive data included by default, not available under zero data retention.
- OpenTelemetry: tool arguments, results and their references are opt-in, status Development, and the two per-run call counts.

All held.
