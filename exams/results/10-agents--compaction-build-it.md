# Exam result: Compaction 1: build it

Run on 2026-12-26. Zero-knowledge learner, lesson only (plus three or four catch-up cards and the case-study card, as the exam lists). Grader: a separate agent, against the exam's rubric.

The learner answered question 10 a second time, after being told to read the case-study card.

**Score: 11 right, 1 partly, 0 wrong of 12. Pass** (mark: 10 of 12, none wrong on 1, 3 and 5).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | Only the list is known, the error text is gone; keep the full list so the log can be looked up. |
| 2 | Right | 158,000 and 83,000. It noted that the lesson did not say whether the agent's own text belongs to a step. |
| 3 | Right | State missing from the summary, repeated tool requests, state first, a limit on requests. |
| 4 | Partly | The orphaned result and the model-message rule were right. "Sometimes" was explained by the size of a log, which is the cut by tokens, not by a count. The lesson did not cover a cut by a count. |
| 5 | Right | The earlier summary, and the test with two compactions. |
| 6 | Right | Not kept; Codex copies the user's messages within 20,000 tokens; a rule like this is checked in code. |
| 7 | Right | Carry on with the old list, which works while the trigger left room. |
| 8 | Right | A model's summary loses more each time; the cache; the wait. |
| 9 | Right | The log was summarised before a finding about it was written. |
| 10 | Right | The history file, the lossy summary, no figure for how often it is searched. Second answer, after reading the card. |
| 11 | Right | Both products, not swapped. |
| 12 | Right | Not supported by one run with a rule-based summary; compare real long runs. |

## Changes

- The lesson now says what a step is: the model's reply and every tool result it asks for.
- Experiment 2 now covers a cut by a count of messages, why it fails only sometimes, and how to test it.
- "When the summary does not come": the list of ways from Anthropic's page now includes no room for the summary request. The claims sheet was updated to match.
- Case-study card: "this lesson's two automatic choices" is now "the two automatic choices", since two lessons show the card.

## Sources checked

The lesson had been checked only by its author. Five groups of risky outside claims were opened at the source on 2026-12-26: Claude Code on what survives a compaction and when it runs; its note on lost instructions and on stopping after repeated refills; Codex's `compact.rs`, its two prompt files and OpenAI's post on the compaction endpoint; Anthropic's page on compaction on demand; and Cursor's post behind the case-study card, including the rename to Grok Build. All held, apart from the one missing cause above. Anthropic's post of September 2025 was not reopened.
