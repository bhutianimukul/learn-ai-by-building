# Exam result: Tools 2, inputs, outputs and error messages

Run on 2026-12-26. Zero-knowledge learner, lesson only.

**Score: 10 right, 2 partly, 0 wrong. Pass** (mark: 10 of 12, none wrong on 1, 5 and 9).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | The cause, why an empty list is worse than an error, the enum and the named filters. |
| 2 | Partly | (a), (b), (c) and (e) right. (d) was not taught: the lesson did not say that an unknown argument is refused. |
| 3 | Right | Both texts, a suggestion only for "b", and why. |
| 4 | Right | Starts 0, 20 and 40; 20, 20 and 7 rows; 27, 7 and None. |
| 5 | Right | "delayed" to "delivered", 25 orders, and the rule. |
| 6 | Right | False for (a), true for the rest, with the right texts. |
| 7 | Right | 1,358 and 254, the total and how to continue, and 10 reported for 22. |
| 8 | Right | Both vendors, the change for Anthropic, and three reasons for an own check. |
| 9 | Right | Gave no share, and said what "3 of 7" counts. |
| 10 | Right | The offset cause, the cursor, and a weakness. |
| 11 | Right | The model could write another id; pass it in code; permission, not filter. |
| 12 | Partly | Trace and total correct. Which error comes first was a guess, as the lesson did not say. Missed that "my orders" needs the customer's id from code, which the lesson does cover. |

## What was changed

- Lesson, step 1: says that the check reads arguments in the order sent, stops at the first wrong one, and refuses an argument the schema does not list. Closes questions 2(d) and 12.
- Exam, question 7: the heading said "Forty times"; the lesson's figures give about 25. The heading no longer names a number.
- Lesson, strict mode: Anthropic does not guarantee the capitals of an enum value on Claude 5.5 and earlier models. Added to the table, the text, the sources and the claims sheet.

## What the learner reported

| Report | Verdict |
|---|---|
| Unknown key `state` not taught | Fair. Fixed. |
| `book_room` is not in the lesson | Intended. It tests the rule on a new tool. |
| `safe_fix` lowercases, so it would miss "b" against an uppercase enum | True of the code, which is written for this tool's lowercase words. The rule is unaffected. Not changed. |
| About 25 times, not 40 | Fair. Fixed. |
| "3 of 7" measures the copier | Intended. It is the trap. |
| Which error comes first is not taught | Fair. Fixed. |

## Outside claims checked against their sources

Anthropic's strict-mode rules, OpenAI's supported keywords and required fields, the 72% to 90% figure, the 206 and 72 token example, and Block's 400kB rule all matched. The one gap was the enum capitals on older Claude models, fixed above.
