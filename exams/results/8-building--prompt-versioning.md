# Exam result: Prompts are code: versioning

Run on 2026-12-25. Learner: a small-model agent that read only the lesson, two catch-up cards and the lesson's two case studies. Grader: a separate agent, against the exam's rubric.

**Score: 12 of 12 right. Pass** (mark: 10 of 12, none wrong on 1, 5 and 9).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | Model, settings, tools, framework text, serving stack and alias; 0 of 6 on the smaller model; template, model and settings in the id. |
| 2 | Right | All four, each with its reason. |
| 3 | Right | New id, "not evaluated", blocked, and why. It did not accept 5 of 6 for B. |
| 4 | Right | Moves, blocked naming `currency`, blocked with no result, moves. "Blocks regressions, not improvements" follows from the rule, but the passage cited does not say it. |
| 5 | Right | Disagreed: registering and releasing are separate acts. |
| 6 | Right | Stamp and stored 5 of 6, served 4 of 6, `verify`, and the caution about one run. |
| 7 | Right | Stamp, lookup, earlier versions, the loss without the stamp, and the first case study. The date overlap is its own reading of the card's dates, and it said so. It said the move list holds "who" and "when": see below. |
| 8 | Right | No build or call, what a rollback does not undo, stamp each turn. The "logs, conversations and caches" line is in the comparison-with-code table, not the table it cited. |
| 9 | Right | No number and no yes or no; new version, then the optional cell. It did not add that without a key the stand-in's 0 of 6 says nothing. |
| 10 | Right | Both vendors, the shutdown and what is lost, all four properties. |
| 11 | Right | The three changes, the circumvented review, the three measures, and the difference. |
| 12 | Right | Label, template, gate, log and cold cache. Thin on registration, the six inputs and old turns in open conversations. |

No answer relied on knowledge from outside the material, apart from the word "when" in question 7. The rubric asks for nothing that the lesson does not teach.

## Gaps in the lesson

Neither one cost a mark. Both are optional fixes.

**Question 7: the move list records no person.** The registry built in the lesson stores a label, the old id, the new id and a reason. It stores no person and no time, but one sentence says the list shows who. The rubric for question 11 (c) repeats that sentence, so it should change with it.

- Current (Two incidents, two different gaps): "and the label has a list of who moved it and why."
- Suggested: "and the label has a list of its moves, each with a reason. In production, record who made each move too."

**Question 7: a change in your own code.** The first case study has a bug in code that cleared old reasoning. The learner saw that an id made from template, model and settings would not show such a change, and found nothing in the lesson about it.

- Current (What is inside the id): "- tool definitions and examples, if the request carries them"
- Suggested: add this paragraph after that list: "Your own code can also change what is sent, for example code that trims a stored conversation. None of these parts shows that, so log the service's build with the id."
