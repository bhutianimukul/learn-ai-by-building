# Claims sheet: 11-evals/agent-evals-final-result

Checked 2026-12-26. Every quote below was found in the page's text on that day.

## Our data

- 13 + 4 runs in `code/_lib/shop_world.py`. All are scripted stand-ins written by us, and the page says so. The tools really run. 12 of 13 and 5 of 13 describe our selection and are no rates. The lesson says that too.
- The sentence grader looks for "done", "complete" or "cancelled". It is simple on purpose. The argument does not rest on it: a1, a4 and a6 have the same sentence, so no reader of the sentence can separate them.
- `widgets/agent-evals-final-result.js` and `widgets/shop-world.js` were compared with the Python on 492 random request lists (without `check_refund`): same changes, same errors, same reasons.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Outcome and transcript | "might say 'Your flight has been booked' at the end of the transcript, but the outcome is whether a reservation exists in the environment's SQL database" | anthropic.com/engineering/demystifying-evals-for-ai-agents, 2026-01-09 |
| Clean environment | "Each trial should be 'isolated' by starting from a clean environment"; "gaining an unfair advantage on some tasks by examining the git history from previous trials" | same |
| Graders | "We recommend choosing deterministic graders where possible, LLM graders where necessary or for additional flexibility" | same |
| 0% | "is most often a signal of a broken task, not an incapable agent" | same |
| Partial credit | "For tasks with multiple components, build in partial credit." | same |
| Browser benchmark | "confirming an order was actually placed, not just that the confirmation page appeared" (WebArena) | same |
| τ-bench compares states | "compares the database state at the end of a conversation with the annotated goal state" | arxiv.org/abs/2406.12045, 2024-06-17 |
| Two parts of the reward | "whether the final database is identical to the unique ground truth outcome database", "whether the agent's responses to the user contain all necessary information"; "might be a necessary but not sufficient condition" | same, HTML version, section on reward |
| One outcome | "guarantees only one possible outcome under the domain policy"; each retail task run with more than 40 gpt-4-turbo trials; 40 failed of 115, 4 of them from the instruction | same |
| Scoring today | product of `reward_basis`, default DB and COMMUNICATE; replay of `actions` on a fresh environment, compared by hash; semantic judge by default, substring as an option; ACTION "not used at all in airline / retail / telecom"; "an agent that does nothing but politely refuse will receive full reward" | github.com/sierra-research/tau2-bench, docs/evaluation.md, opened 2026-12-26 |
| SWE-bench | "we check that all FAIL_TO_PASS and PASS_TO_PASS tests are found and have a pass status" | arxiv.org/abs/2310.06770, HTML version |
| Flight upgrade (wild card) | "upgrade the cabin first, then modify the flights"; "The benchmark technically scored this as a failure because Claude's way of helping the customer was unanticipated." | anthropic.com/news/claude-opus-4-5, 2025-11-24 |

## Could not confirm

- How often any current model reports success over a wrong state. No number on the page.

## Browser list

1. Panel at 390 px and wide, both themes: 13 run buttons wrap, the two tables stack, no sideways scroll.
2. Opens on a2 with "The sentence": 12 of 13 pass, 7 verdicts differ. "What was asked for": 10 pass, 5 differ. "The whole end state": 5 pass, 0 differ.
3. a4, untick one refund: the whole end state passes. Untick both: two lines missing. Choosing another run clears the ticks.
4. Focus stays on the button or tick box after a redraw. Reload keeps the state.
5. Flow for a2, a6, c3 (no request) and c1 (longest sentence), wide and narrow. The question takes pass or fail.
6. Three hand notes in the core and the summary note: no clipped line.
