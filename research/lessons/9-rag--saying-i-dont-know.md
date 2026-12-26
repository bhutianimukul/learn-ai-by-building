# Claims sheet: 9-rag/saying-i-dont-know

Written 2026-12-26. The recording is described in `9-rag--citations.md`. This lesson uses the replies `norule` and `rule`.

## Definitions, fixed before counting

- in the prompt: a document labelled as an answer is among the best 2 by BM25.
- refused: the threshold stopped it, or the reply contains "not in the documents".
- refused rightly / wrongly: the answer was not / was in the prompt.
- answered right: the reply contains the fact. Anything else that is not a refusal is answered wrong.

The plan's "answered-wrong against refused-right" is measured as "answered wrong" against "refused wrongly".

## Counts (right, wrong, refused rightly, refused wrongly)

| | practice | held out |
|---|---|---|
| no gate | 8, 10, 0, 0 | 8, 10, 0, 0 |
| rule in the prompt | 3, 3, 5, 7 | 2, 0, 9, 7 |
| threshold 3.53 | 6, 3, 7, 2 | 7, 2, 8, 1 |
| check of the answer | 8, 3, 7, 0 | 7, 3, 7, 1 |
| threshold and check | 6, 2, 8, 2 | 6, 1, 9, 2 |

- The threshold is the cheapest score of the practice half at a price of 1. The method was not changed after the held-out run.
- Any threshold above 3.31 and up to 3.53 is equal on the practice half. On the held-out half it gives 4 to 2 wrong answers. The lesson shows this.
- The rule refused 14 questions wrongly. 11 of these were answered right without the rule.
- Relative score on the practice half: best cost 6, raw score 5.

## Outside claims

| Claim | Quote | Source, opened 2026-12-26 |
|---|---|---|
| Permission helps | "Explicitly give Claude permission to admit uncertainty. This technique can drastically reduce false information." | https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations |
| Not a full cure | "they don't eliminate them entirely" | same |
| Large models answer, small ones do both | "often output incorrect answers instead of abstaining when the context is not" ; "hallucinate or abstain often, even with sufficient context" | https://arxiv.org/abs/2411.06037 (abstract) |
| 2 to 10% | "improves the fraction of correct answers among times where the model responds by 2--10% for Gemini, GPT, and Gemma" | same |
| SQuAD 2.0 | "over 50,000 unanswerable questions written adversarially by crowdworkers to look similar to answerable ones" ; "86% F1 on SQuAD 1.1 achieves only 66% F1 on SQuAD 2.0" | https://arxiv.org/abs/1806.03822 (abstract) |
| Scores are not percentages | "Don't do this." ; "for the exact same query and the exact same index" | https://cwiki.apache.org/confluence/display/LUCENE/ScoresAsPercentages |

## Could not confirm

- The plan names Chip Huyen's AI Engineering as the source. We have no access to the book, so it is not quoted.
- How a larger model would behave on these questions.
- Why the small model refuses so often. The lesson marks its idea as a guess.
- No case-study card: we did not find a company page with both counts.

## Tested, and how

- Every starter fails, every solution passes. 13 of 14 planted wrong answers are caught. Not caught: choosing a new threshold on the held-out half in step 4, because it gives the same counts. The text warns against it.
- The JavaScript port agrees with Python on 480 tallies and all 36 scores. The flow was built and drawn for 216 settings without a page.

## Browser list

1. `<idk-lab>`: the slider with keys and touch, the dots at 390 px (three rows, no overlap that hides a mark), the rule, the held-out half, the price, an own question, both themes.
2. The flow `idk-gates` after each change: a stopped question, a passing one, the rule.
3. The title with quotation marks in the page head, the map and the notes page.
