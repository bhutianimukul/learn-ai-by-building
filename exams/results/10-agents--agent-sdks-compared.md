# Exam result: 10-agents/agent-sdks-compared

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

Score: 12 right, 0 partly, 0 wrong. Pass (mark: 10 of 12, none wrong on 2, 4 and 9).

The answers were graded against the lesson as the learner read it. The source check below then found one wrong claim, which question 4 depends on.

1. What is it?: right
2. The leak: right
3. The number: right
4. The swap: right for the lesson as read
5. Two fields: right
6. The silent rename: right
7. No limit set: right
8. Retry budget: right
9. The trap: right (it cannot be answered; the learner labelled it "not taught")
10. An order desk on a server: right
11. Upgrades: right (from the naming, changelog and version-promise facts)
12. Cumulative trace: right

## Changed

- Lesson: the Claude Agent SDK's one-off `query()` yields the result at a bad ending and then raises `ResultError`. The lesson said nothing was raised. Fixed in the run notes, the table, experiment 1, the code comments, the real-code section, an interview answer and a recall card. The stand-in is now described as a helper that keeps the result and catches the error.
- Summary note, player caption, stand-in comment and claims sheet: same correction.
- Model names: both are real. `gpt-5.6-luna` is the SDK's default in 0.30.0; `gpt-6-luna` is the newer model that the code names. The lesson now says so, and lists OpenAI's models page.
- Lesson: added "keep the package version fixed". No install syntax was added.
- Exam: questions 4, 11 and 12 and rubric 4 reworded.
- The page already says that no SDK was run.

## Outside claims checked at the source

- OpenAI: 10 turns, the fixed error sentence, the default model, the `tool` decorator import. Held.
- Claude: raw error message to the model, no default turn limit, `tools=[]`, the result subtypes. Held.
- Claude: nothing raised at a limit. Did not hold for `query()`; corrected.
- Pydantic AI: 50 requests, errors leave the run, 1 retry by default, `ToolRetriesExceeded`. Held.
- Latest package versions and dates on PyPI. Held.
