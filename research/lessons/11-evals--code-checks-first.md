# Claims sheet: 11-evals/code-checks-first

Checked 2026-12-26. Every quote below was found in the page's text on that day.

## Our data

- The 48 and 32 recorded replies and our notes of `code/_lib/error_notes.py`. The two batches are never added together.
- The ten checks and both lists of right words were written after the author had read all 80 replies. So 22 of 22 and 13 of 13 are not scores, and the lesson says so. The number that carries the argument is 6 of 13: the same checks on questions without a written answer.
- The older check of the earlier lessons wanted "Ireland" or "United Kingdom" for the question about France and failed three good replies. Here the list also accepts "not deliver to france", so *missing fact* has 9 caught and no false alarm.
- The seven right answers in Experiment 2 are typed by us and called that. 4 of 7 is a demonstration and not a rate.
- The guard uses a stand-in that hands out three recorded replies to one question in an order we chose.
- Time: about 0.7 ms for ten checks over 48 replies on the author's laptop. The script prints it for the reader's machine.
- `widgets/code-checks-first.js` was compared with the Python on 600 replies, recorded and scrambled: same reasons, word for word.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Assertions first | "these assertions should run fast and cheaply as you develop your application so that you can run them every time your code changes" | hamel.dev/blog/posts/evals/, 2024-03-29 |
| Many of them | "Rechat has hundreds of these unit tests. We continuously update them based on new failures we observe in the data" | same. A consultant's account, not the company's page, so no wild card |
| Retries | "automatic retries (using the assertion error to course-correct)" | same |
| Not 100% | "Your pass rate is a product decision, depending on the failures you are willing to tolerate." | same |
| Cost of a judge | "100+ labeled examples, ongoing weekly maintenance, and coordination between developers, PMs, and domain experts" | hamel.dev/blog/posts/evals-faq/, 2026-09-18, modified 2026-11-28 |
| Both directions | "include examples that should Pass and Fail for every condition" | same |
| Check the effect | "query the database to check that exactly one matching record exists with the requested details" | same |
| Guards | "Fast and deterministic"; "clear-cut, high-impact failures"; "false positives are treated as production bugs" | same |
| Deterministic first | "We recommend choosing deterministic graders where possible, LLM graders where necessary or for additional flexibility" | anthropic.com/engineering/demystifying-evals-for-ai-agents, 2026-01-09 |
| Brittle | "Brittle to valid variations that don't match expected patterns exactly" | same |
| Rigid grading | Opus 4.5 on CORE-Bench: 42%, then 95% after fixing bugs and "using a less constrained scaffold"; one cause was grading that penalised 96.12 when expecting 96.124991… | same |
| Promptfoo's list | contains, icontains, contains-any, regex, is-json, contains-json, contains-sql, javascript, python; "Every test type can be negated by prepending not-" | promptfoo.dev/docs/configuration/expected-outputs/, opened 2026-12-26 |
| SPADE | "analyzes histories of prompt versions over time to create candidate assertion functions" | arxiv.org/abs/2401.03038, v2 2024-03-31, abstract only |

## Could not confirm

- How often checks like these fire falsely on a large hosted model. Not measured, and the lesson says so.
- Whether a model uses the feedback of a guard on a second try. Not measured.

## Browser list

1. Bench at 390 px and wide, both themes: ten checks in one or two columns, 48 squares wrap, no sideways scroll. Red and green squares also differ in place (two groups) and in their labels.
2. Opens with one check on and `v1-01` chosen: caught 9 of 22, no reason for `v1-01`. "All ten": 22 of 22, 0 false alarms.
3. Own check `as an ai`: 1 caught, 1 false alarm. `delivery`: several false alarms. Untick removes it. Five are the limit.
4. Focus stays on the tick box and on the chosen square after a redraw. Reload keeps the state.
5. The flow follows the bench: one check, all ten, none, one of your own. The question accepts the number. Longest reply at 360 units: `v1-09`.
6. The regular expression with a lookbehind needs a browser from 2023 or later (Safari 16.4).
7. Two hand notes and the summary note: no clipped line.
