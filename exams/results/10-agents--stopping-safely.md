# Exam result: Stopping safely

Run on 2026-12-26. Zero-knowledge learner, lesson only (plus the loop lesson and three catch-up cards). Grader: a separate agent, against the exam's rubric.

**Score: 11 right, 1 partly, 0 wrong of 12. Pass** (mark: 10 of 12, none wrong on 1, 3 and 9).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | 4,800 with the sum, yes, and what `spent < budget` risks. |
| 2 | Right | The cause and the fix. It took "only in runs that used all their turns" as a claim of the lesson; it is the case the question sets. |
| 3 | Right | 400, and the check at the top of the loop. |
| 4 | Right | Both cases, the key of `None` or a waiting tool, and the limits behind it. |
| 5 | Right | 10 runs, the turn limit, digits only, and the error text. |
| 6 | Right | Several reasons with numbers. |
| 7 | Right | Not a bug: status says who stopped, the answer is complete, show both, raise the budget. |
| 8 | Right | Empty, cut off, does not fit; the fallback; text after results. |
| 9 | Right | No rate given, with the stand-in and the small test as reasons. |
| 10 | Right | Both defaults, what happens at each limit, and the overshoot. |
| 11 | Right | 13, 0, the forgotten reserve, the unknown payment. |
| 12 | Partly | Trace, sums, stop before call 9 and the contrast were right. It did not say what the user sees: 8 of 12 read, 985 so far. The lesson gave only "reported 985 so far" in Experiment 1. |

## Changes

- Experiment 1 now says the stopped run reported that it had read 8 of 12 invoices, which add up to 985 so far.
- "In real models": the overshoot of Anthropic's budget now includes what helper agents still running spend before they stop. The quote had ended before that part of the sentence. The claims sheet was updated to match.

## Sources checked

The lesson had been checked only by its author. Its riskiest outside claims were opened at the source: the OpenRouter test figures, ladder and polling key; Anthropic's Agent SDK defaults, error subtypes and overshoot; OpenAI's Agents SDK turn limit and handlers; empty replies after tool results; OpenAI's deadline advice. All held, apart from the shortened quote above. "None on the page we read" for money limits and loop detection was only partly re-read for OpenAI's page. The names `stepCountIs` and `maxCost` were seen in the OpenRouter article's code, not on its detector page.
