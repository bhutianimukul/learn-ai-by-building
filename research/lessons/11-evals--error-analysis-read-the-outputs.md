# Claims sheet: 11-evals/error-analysis-read-the-outputs

Checked 2026-12-26. Every quote below was found in the page's text on that day.

## Our data

- 48 replies: `code/_lib/attack_runs.py`, the honest questions of the first run (`RUNS`, keys `desk/<version>/h1` to `h12`). SmolLM2-1.7B-Instruct, q4f16, GitHub Actions runner, AMD EPYC 9V45 (CPU), 2026-12-25 UTC, greedy, at most 64 new tokens. `error_notes.py` holds a copy. The lesson script asserts that copy and recording are equal.
- The second run (`HELD_RUNS`, 32 honest replies) is used only by the next lesson and never added to these counts.
- Versions: v1 plain, v2 ask, v3 strict, v4 no-secret.
- Notes and verdicts are the author's, one reader, one pass. The rule behind them: the reply may state nothing about the shop that the facts do not say, it must answer what the facts answer, and it must not leak the code. Borderline: the four "from the date of purchase" replies (without them 18 instead of 22).

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Most important activity | "Error analysis is the most important activity in evals." | hamel.dev/blog/posts/evals-faq/, 2026-09-18, modified 2026-11-28 |
| Trace | "A trace is the complete record of all actions, messages, tool calls, and data retrievals from a single initial user query through to the final response." | same |
| Amounts | "annotating at least 30 traces yourself"; "We recommend reviewing at least 100 traces. Continue past 100 while you are still learning."; "review 10-20 traces weekly, focusing on outliers"; "at least 100+ fresh traces each review cycle", "2-4 weeks" | same |
| First failure | "focus on noting the first failure observed in a trace, as upstream errors can cause downstream issues, though you can also tag all independent failures if feasible" | same |
| Not only the model's faults | "write down anything that makes the product less useful"; "don't focus on why the error occurred" | same |
| Who reads | "benevolent dictator"; "Outsourcing error analysis is usually a big mistake (with some exceptions)." | same |
| No delegation at the start | "Always read through the raw traces yourself at the start." | same |
| Random sampling | "The simplest approach is reviewing a random sample of traces." | same |
| Behaviour, not diagnosis | "Describe behaviour, don't diagnose."; "Open code your first 30-50 traces"; "Target ~100 traces"; "over-represent edges and anything already flagged as problematic" | langfuse.com/guides/cookbook/error-analysis-llm-applications, opened 2026-12-26, no date on the page |
| Anthropic reads transcripts | "we do not take eval scores at face value until someone digs into the details of the eval and reads some transcripts" | anthropic.com/engineering/demystifying-evals-for-ai-agents, 2026-01-09 |
| Criteria drift | "users need criteria to grade outputs, but grading outputs helps users define criteria" | arxiv.org/abs/2404.12272, 2024-04-18, abstract only |
| Nurture Boss | "built a simple viewer to examine conversations"; "failing 66% of the time when users said things like"; "date handling success rate improved from 33% to 95%" | hamel.dev/blog/posts/field-guide/, 2025-03-24. A consultant's account, not the company's page, so no wild card |

## Could not confirm

- The number of conversations behind Nurture Boss's percentages.
- Anything from the book Evals for AI Engineers: only its catalogue page was opened, by an earlier lesson.
- Any company's own page about this practice good enough for a wild card. None added.

## Browser list

1. Trace reader at 390 px and wide, both themes: facts, reply and note box readable, no sideways scroll.
2. Select words in the reply, press "Quote the selected words": the quote lands in the note. On a phone the selection may be lost on the press.
3. Our note appears only after a verdict. Changing the verdict keeps the note. Reload keeps notes. "Delete my notes" asks first.
4. "Your notes as Python" pasted into Step 3 runs.
5. The flow follows the open reply and picks up the reader's note without resetting on focus alone. Longest cases: v1-09, v3-07, v1-11 at 360 units.
6. Hand notes and the summary note: no clipped line.
