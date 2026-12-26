# Claims sheet: 11-evals/public-benchmarks

Checked 2026-12-26. Pages and files were opened on that day.

## Our work

- No model was run and no recording was made. The learner writes the replies. The replies in `SAME_18` and in the cells are typed by us.
- The SWE-bench item is `astropy__astropy-12907`. We rebuilt its two fail-to-pass tests and 11 of its 13 pass-to-pass tests in plain Python lists, with a stand-in class for astropy's models. Left out: `test_arith_oper` and `test_custom_model_separable`. In astropy's test file neither one calls `_cstack`. **The official container harness was not run.**
- With the original line (1) exactly the two fail-to-pass tests fail. With the upstream repair all pass. With a diagonal all 13 pass and `sh1 & (rot & scl1)` is wrong. The diagonal patch was tried only against our rebuilt tests.
- Task results of GPT 5.2 (high) come from the data embedded in www.swebench.com. The order is by task id inside each project. Counts 359 and 364, 33 won, 28 lost. Two-sided coin test 0.609.
- `fit` on METR's runs gives 202.9 and 38.3 minutes. METR's file `benchmark_results_1_1.yaml` has p50 203.01 (112.6 to 405.6) and p80 38.31 (19.2 to 70.1).
- The mix sympy 50%, scikit-learn 30%, pytest 20% is invented, and chosen because it turns the order round. The lesson says that the gaps are within the noise.
- The widget was compared with the Python on 2,110 cases (4 patches on 13 tests, 506 replies, 400 random nested models with 4 patches each): no difference. Every step of the flow was drawn for 75 inputs, wide and narrow, with a stand-in for the drawing functions.
- Harder exercise 3, answer: without the 82 tasks of up to 4 minutes the fit gives 208 and 45 minutes.

## Outside claims

| Claim | Quote or value | Source |
|---|---|---|
| GSM8K size, licence | 1,319 lines in the test file; MIT | github.com/openai/grade-school-math |
| Strict and flexible rule, five examples | `#### (\-?[0-9\.\,]+)`, `(-?[$0-9.,]{2,})|(-?[0-9]+)` with the last match, `num_fewshot: 5` | EleutherAI lm-evaluation-harness, gsm8k.yaml |
| MMLU-Pro size, options | 12,032 test rows; of the first 100, 98 have ten options | huggingface.co/datasets/TIGER-Lab/MMLU-Pro |
| MMLU-Pro marking | `answer is \(?([A-J])\)?`, then two looser patterns, else a random choice | compute_accuracy.py of the project |
| Corrected key | "[2025.04.06] We corrected 15 answers in medical domain" | dataset card |
| SWE-bench Verified | 500 human-filtered tasks; Python projects | www.swebench.com, item data |
| Resolved needs both lists | FULL only when all fail-to-pass and all pass-to-pass pass | swebench/harness/grading.py |
| Two releases | "Results of release 1.x and 2.x are not necessarily comparable to each other" | www.swebench.com |
| Leaderboard rows | 79.2, 76.8, 75.8, 72.8; newest entry 2026-02-26 | www.swebench.com |
| Not autonomy | "It's a measure of the difficulty of a task, rather than the time an AI spends to complete the task." | metr.org/time-horizons |
| Above 16 hours | "Measurements above 16 hrs are unreliable with our current task suite" | same |
| No longer updated | "This page is no longer actively updated." LAST UPDATED September 8, 2026 | same |
| Low context | "closer to what a low-context person (such as a new hire or a remote internet contractor) can accomplish" | same |
| Data licence | "The data and plots on this page are licensed under CC BY 4.0" | same |
| Seven months | doubling time "approximately seven months" | arXiv 2503.14499, March 2025 |
| Astropy licence | 3-clause BSD | github.com/astropy/astropy |

## Could not confirm

- How much of the 61 changed tasks is due to the new harness and how much to the model's own variation. The lesson says that nobody can tell from this data.
- Whether the provider changed the model between December 2025 and February 2026.
- That item 4's other options are wrong. The page calls our doubt an opinion.
- METR's FAQ still gives "around 2 hours and 17 minutes" for GPT-5. We take it for the older task suite and use the 1.1 file. The lesson does not mention it.

## Not printed on purpose

- GPQA questions. Its authors keep them behind a password so that they stay out of training data.

## Browser list

- `<bench-exam>` at 390 px: options of items 3 and 4 in one or two columns, the code line scrolls inside its box, both themes, keyboard through text boxes and radio buttons.
- Mark, then change a reply: its verdict and the totals disappear.
- Flow `one-item` for a number, a letter and a patch, and its message when no reply is written.
- Item texts with several dollar amounts must not turn into maths, in the lesson and in the reveal texts.
- Three hand notes, the summary note, the table in "right now".
