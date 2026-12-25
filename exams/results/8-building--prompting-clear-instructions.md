# Exam result: Prompting 1: say exactly what you want

Run on 2026-12-25. Learner: a small-model agent that read only the lesson, three catch-up cards and the lesson's two case studies. Grader: a separate agent, against the exam's rubric.

**Score: 12 of 12 right. Pass** (mark: 10 of 12, none wrong on 1, 4 and 9).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | All five parts named, the no-fit reply, the email marked, `<` escaped, checks in code. The word limit was left as `[N]`. |
| 2 | Right | Labels, length, the invented template, right but incomplete, gaps get filled. One passage from "The idea" was cited as "Play". |
| 3 | Right | All four verdicts and failing checks. It could not confirm `on_topic` in (a) to (c): see below. |
| 4 | Right | Full set and `compare`; `NOT A BUG` for all six, 1 of 6. |
| 5 | Right | `compare`, its `fixed` and `broke` lists, v3 and v4 both empty. |
| 6 | Right | All 6, the fall from 5 to 4, the fix in code and the rule. |
| 7 | Right | Held-out 3 of 6 against 5, size, sampling, choosing after scores, shape is not truth. |
| 8 | Right | Re-run the set, remove lines one at a time, vendor statements. |
| 9 | Right | Gave no number and no yes or no; said how to find out. One passage from "The idea" was cited as "Play". |
| 10 | Right | Marks but does not protect, evidence both ways, limits in code. |
| 11 | Right | Both stories, and specific is not the same as prescriptive. |
| 12 | Right | The request, the guessing, the reply, the checks, where the lesson stops. It also ran `fits` and `on_topic` on live replies, which cannot work: see below. |

No answer relied on knowledge from outside the material.

## Gaps in the lesson

Neither one cost a mark. Both are optional fixes.

**Question 3: what `on_topic` does with a text that is not a bug.** The check passes any such text, and the rubric says so, but the lesson does not.

- Current (Play): "`on_topic`: it uses a word from the report, and none about cats."
- Suggested: "`on_topic`: for a bug report, it uses a word from the report, and none about cats. Any other text passes."

**Question 12: which checks can run in production.** `fits` and `on_topic` need answers written down for each test input. The lesson names `short` and `one_line` as production checks but never says the other two cannot be.

- Current (In production): "`short` and `one_line` cost nothing per reply."
- Suggested: "`short` and `one_line` cost nothing per reply. `fits` and `on_topic` cannot run there: they need what you wrote down about each test input."
