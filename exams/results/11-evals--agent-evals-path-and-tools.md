# Exam result: 11-evals/agent-evals-path-and-tools

## First round: failed

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

Score: 9 right, 3 partly, 0 wrong. Fail (mark: 10 of 12, none wrong on 2, 5 and 9).

1. The snapshot test: right
2. Right by luck: right
3. Run the matchers: right
4. Write the rule: right
5. All red on Monday: partly. Suspected the check and gave the repair, but did not say to read the failing paths or to make sure that known bad paths are still caught. The lesson says both.
6. Trace `only_after`: right
7. A gate on steps: right
8. Two kinds of wrong: right
9. The trap: partly. Gave no number, but the reason was only that the lesson has none, not that the runs are stand-ins and no model ran.
10. Pay for every look: partly. Both sums right. The reason given, a growing context, explains why the total would be more than twice, not less.
11. When exact is right: right
12. Build it: right

The changes below were made after grading this round.

### Changed

- Lesson, "What runs on this page": says that nothing on the page tells how often a real model takes a wrong path or wastes a step.
- Lesson, interview answer on twice as many steps: "the cost grows faster than the steps" does not always hold with a fixed part. It now says that each added step costs more than the one before.
- Lesson, "In real models": the words "only as needed" were said of the guide's coding example, not of the refund example. Removed.
- Exam, question 3: now states that all steps worked and that C-7 is asking.
- Exam, rubric 10: the reason why the total is less than double is spelled out. The requirement is unchanged.

### Outside claims checked at the source

- OpenAI's data agent (lesson's wild card): 3.5k users, 70k datasets, the quotes on prescriptive prompting, GPT-5, the question-answer pairs, the date, no improvement figure. Held.
- Anthropic's guide: the "too rigid" quote, the three tool calls of the refund example with the amount limit, the "searches when it should" quote. Held, with the correction above.
- τ-bench paper: the missing-confirmation and wrong-argument quotes (gpt-4o, retail). Held.
- τ-bench repository: the ACTION warning and the domains that do not use it. Held.
- ADK: the three match types, EXACT as default, "consider any deviation". LangChain: the four modes and the default on arguments. Held.

## Second round: passed

Date: 2026-12-26
Reader: a new zero-knowledge learner, lesson only, after the changes above

Score: 10 right, 2 partly, 0 wrong. Pass (mark: 10 of 12, none wrong on 2, 5 and 9).

1. The snapshot test: right
2. Right by luck: right
3. Run the matchers: right
4. Write the rule: right
5. All red on Monday: partly. Suspected the check, read the failures and gave the repair, but did not say to make sure that known bad paths are still caught.
6. Trace `only_after`: right
7. A gate on steps: right
8. Two kinds of wrong: right
9. The trap: right
10. Pay for every look: partly. Both sums right. The reason given, a growing context, again explains why the total would be more than twice, not less.
11. When exact is right: right
12. Build it: right

The changes below were made after grading this round. The exam was not sat again after them.

### Changed

- Lesson, Experiment 1: after the repair, check that the known bad paths are still caught. Before, the text only reported that they were.
- Lesson, "What a wasted step really costs": says that tokens do not grow in proportion to steps, and why the total can be above or below double.
- Exam, question 8: "77% right" is now named as one figure for all tools.
