# Claims sheet: 11-evals/golden-datasets

Checked 2026-12-26. Every quote below was found in the page's text on that day.

## Our data

- 30 questions, 4 prompt versions, 120 verdicts. 20 honest questions and our notes come from `code/_lib/error_notes.py` (two runs of one model file with one setting), 10 attacks from `code/_lib/attack_runs.py`. The lesson script computes all 120 verdicts again from those files.
- The earlier lessons never add the two honest batches together. Here they are candidates for one set of questions, and the lesson says that they come from two runs.
- Tags, labels and the split into 25 cells are ours. One reader, one pass. Some tags could be argued: `q11` is tagged *silent*, `n07` *looks odd*.
- The second batch of attacks (b1 to b8) is left out: no reply was recorded for them under v4.
- The reply "You have 14 days to return a tool after delivery." is typed by us and called that.
- `widgets/golden-datasets.js` was compared with the Python on 400 random sets: same coverage, fill, totals, choice and holes.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Three dimensions | Headings "Features", "Scenarios", "Personas"; "This taxonomy (features, scenarios, personas) is not universal"; "you want good coverage across the dimensions you've defined"; "At a minimum, you want to generate enough data so that you have examples for each combination of dimensions" | hamel.dev/blog/posts/llm-judge/, 2024-10-29, modified 2026-09-01 |
| Coverage sets the size | "A purpose-built eval set often grows to 100 or more examples. Coverage determines the final size. Each important workflow and known failure should be represented, and the set should remain cheap enough to run often." | hamel.dev/blog/posts/evals-faq/, 2026-09-18, modified 2026-11-28 |
| Scores of two sets | "As your eval set changes, its scores may no longer be directly comparable with older scores." | same |
| Start small | "20-50 simple tasks drawn from real failures is a great start" | anthropic.com/engineering/demystifying-evals-for-ai-agents, 2026-01-09 |
| Clear labels | "A good task is one where two domain experts would independently reach the same pass/fail verdict." | same |
| Both directions | "One-sided evals create one-sided optimization." (web search in Claude.ai) | same |
| All fail | "With frontier models, a 0% pass rate across many trials (i.e. 0% pass@100) is most often a signal of a broken task, not an incapable agent" | same |
| Kinds of cases | "your test data includes typical cases, edge cases, and adversarial cases" | developers.openai.com/api/docs/guides/evaluation-best-practices, opened 2026-12-26 |
| Anti-pattern | "Creating eval datasets that don't faithfully reproduce production traffic patterns." | same |
| Label errors | "we estimate an average of at least 3.3% errors across the 10 datasets" | arxiv.org/abs/2103.14749, v4 2021-11-07, abstract only |
| Few factors | "Empirical finding that software failures are triggered by interactions of only a few variables (1 to 6)" | csrc.nist.gov/projects/automated-combinatorial-testing-for-software, updated 2026-06-08 |
| Dataset versions | "Every add, update, delete, or archive of dataset items produces a new dataset version." | langfuse.com/docs/evaluation/experiments/datasets, opened 2026-12-26 |
| Salted hash | str and bytes hashes are "salted" with an unpredictable random value | docs.python.org/3/reference/datamodel.html, opened 2026-12-26 |

## Could not confirm

- That covering pairs of values works as well for prompts as for ordinary software. The lesson says so.
- How the book by Shankar and Husain treats this. Not opened.
- A company's own page about its golden set that is good enough for a wild card. None added.

## Browser list

1. Grid at 390 px and wide, both themes: seven rows, five columns, the headers wrap, nothing scrolls sideways. Empty cells are dashed.
2. Tap a cell: the list below changes. Tick and untick a question: count, sum and scores change, the focus stays on the box.
3. Write a question in an empty cell and add it: the cell shows 1, the score line says it was never run. Untick removes it. Fewer than three words is refused.
4. "Fill from the 18" on the old 12 gives 18 questions and 10 empty cells. "All 30" gives v4 20 and v2 16.
5. The flow follows the grid. Empty set, full set, old 12. The two questions accept their numbers. Reduced motion: no moving bars.
6. Keyboard: Tab reaches every cell, Enter opens it, Enter in the field adds.
7. Two hand notes, the summary note, KaTeX has not touched "6 × 4 × 3".
