# Claims sheet: 11-evals/error-analysis-name-and-count

Checked 2026-12-26. Every quote below was found in the page's text on that day.

## Our data

- The 48 replies and 22 notes of the previous lesson (see its claims sheet), plus a second batch: 32 replies to 8 other honest questions under the same four versions, from `HELD_RUNS` in `code/_lib/attack_runs.py`, a later run of the same workflow on 2026-12-25. The two batches are never added together.
- The six names, their definitions and every label are the author's: one reader, one pass. No second reader, so no agreement was measured.
- The fresh batch: 13 notes, 6 fit no name. All of them contradict a fact, by our reading.
- The attack counts (7, 9, 4 and 0 of 10) are computed from the first recording with that lesson's own `leaked()`.
- The lesson script asserts every number in the lesson.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Axial coding matters most | "Axial coding is the most important step. At the end, count the number of failures in each category." | hamel.dev/blog/posts/evals-faq/, 2026-09-18, modified 2026-11-28 |
| When to stop | "new reviews stop revealing failure modes or changing existing ones" | same |
| Model drafts the groups | "After you've open coded 30–50 traces yourself, use an LLM to organize your raw failure notes into proposed groupings"; "always review and refine the clusters yourself" | same |
| Cycles | "at least 100+ fresh traces each review cycle", "2-4 weeks" | same |
| First failure first | "focus on noting the first failure observed in a trace" | same |
| Ready-made metrics | "While convenient, it often misses domain-specific issues." | hamel.dev/blog/posts/field-guide/, 2025-03-24 |
| Spreadsheet | "Excel Pivot Tables are a simple tool, but they work!" | same |
| Uneven counts | "just three issues accounted for over 60% of all problems" (Nurture Boss) | same. A consultant's account, not the company's page, so no wild card |
| Outcomes | "Choose which to fix in the prompt, which need evaluators, which to monitor" | langfuse.com/guides/cookbook/error-analysis-llm-applications, opened 2026-12-26, no date on the page |
| Never final | "the first taxonomy is never the final one" | langfuse.com/academy/monitoring/error-analysis, opened 2026-12-26, no date on the page |
| MAST | "150 traces"; "14 unique modes, clustered into 3 categories"; "kappa = 0.88" | arxiv.org/abs/2503.13657, 2025-03-17, revised 2025-10-26, abstract only |

## Ours, not sourced

- "Four to eight names", the four tests of a good name, the table of outcomes for the help desk, and the two-part order (unacceptable first, then count).
- The prompt that asks a model to draft groups. It was not run.

## Could not confirm

- How many conversations are behind Nurture Boss's 60%.
- That two people would sort these 22 notes the same way.
- Any company's own page about this practice good enough for a wild card. None added.

## Browser list

1. Sorter at 390 px and wide, both themes: bars, names, "once is too many" and Remove fit; no sideways scroll. The list of notes scrolls inside its own box.
2. Keyboard: type a name, Enter adds it; choose it in a note's menu; tick "once is too many" and the focus stays on the box after the row moves.
3. Rename a failure to the name of another: the two join. Remove a failure: its notes are free again.
4. "Use our names" asks before it replaces your names. "Your notes" is off until the last lesson's reader has a note on a reply you would not send. Reload keeps everything.
5. The flow uses the reader's names as soon as one note has a name, and ours before that. The counts in step 4 equal the bars. Reduced motion: bars and squares jump.
6. Longest cases at 360 units: a 40-character name; all 22 notes under one name.
7. Three hand notes and the summary note: no clipped line.
