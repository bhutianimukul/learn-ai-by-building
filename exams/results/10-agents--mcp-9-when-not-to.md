# Exam result: MCP 9: when not to use MCP

Date: 2026-12-26

zero-knowledge learner, lesson only

**Score: 11 right, 1 partly, 0 wrong, 0 not taught, of 12. Pass** (mark: 10 of 12, none wrong on 1, 5 and 9).

| Q | Topic | Result |
|---|---|---|
| 1 | A server between your own app and function | Right |
| 2 | The bought app | Right |
| 3 | The nightly script | Right |
| 4 | Reach or know-how | Right: skill, then MCP server, with a condition that the question left open |
| 5 | "Skills are cheaper than MCP" | Right |
| 6 | The bill by hand | Right: 550, then 1,030 |
| 7 | Exit code 0 with an error | Right |
| 8 | The closed shell | Right |
| 9 | How often a model picks right | Right: said it was not measured |
| 10 | Definitions on demand | Right |
| 11 | The hidden shell | Right |
| 12 | Cumulative trace | Partly: put the first failure before the skill's page, and was unsure whether the page is loaded in your own app |

## What was changed

- Lesson, Step 2: says that the skill's one line does not name the command, so the page is loaded before `oncall` runs. The order was only visible in the flow player.
- Exam, question 4(b): "a chat app you bought", because the answer depends on who owns the app.
- Exam, question 12: "your own support bot", which the lesson describes as loading no skills.
- Exam, rubric 4: removed an extra credit that asked for something the lesson does not teach.
- Wild card: "exploratory testing" is now "exploratory automation", as the README says.

The other points the learner called unclear (what a model does when a command is missing, no result on model choice, no measure of delay) are things the lesson does not claim to know or did not measure.

## Check of outside claims

Opened and confirmed: the Claude Code quotes on MCP and skills, the context cost table, tool search and `alwaysLoad`, the CLI advice, the two Playwright READMEs, the three Agent Skills statements, the 150,000 to 2,000 example and its price, and the SDK names used in the server code (version 2.4.1 exists). The SDK code was not run.
