# Claims: 10-agents/pattern-reflection

All pages opened 2026-12-26, through a page reader that returns short quotes and paraphrases.

| Claim | Quote or number | Source |
|---|---|---|
| Evaluator-optimizer | "one LLM call generates a response while another provides evaluation and feedback in a loop." | https://www.anthropic.com/engineering/building-effective-agents (2024-12-19) |
| Two signs of fit | Paraphrased: replies improve with a person's feedback, and a model can give such feedback | same |
| Reflection | "AI critiques its own work and iterates to improve quality—like code review, but automated." | https://www.deeplearning.ai/courses/agentic-ai/ |
| Course terms | Videos free when auditing, no certificate; membership is paid | same |
| Tools for the critic | "running its code through a few unit tests to check whether it generates correct results on test cases"; web search (paraphrased) | https://www.deeplearning.ai/the-batch/agentic-design-patterns-part-2-reflection/ (2024-03-27) |
| Reviewing itself, GSM8K | GPT-3.5 75.9, 75.1, 74.7; GPT-4 95.5, 91.5, 89.0 (start, round 1, round 2) | https://arxiv.org/html/2310.01798, Table 3 |
| Guided by the right answer | GPT-3.5 84.3, GPT-4 97.5 | same, Table 2 |
| Why earlier gains | "the improvements in these studies result from using oracle labels to guide the self-correction process" | same |
| External feedback | "when valid external feedback is available, it is beneficial to leverage it properly" | same |
| Requirements up front | "rather than leaving part of the task description for the feedback prompt" (paraphrased) | same |
| Vote against debate at equal responses | 6: 85.3 and 83.2. 9: 88.2 and 83.0 | same, Table 7 |
| Self-Refine | Seven tasks, about 20% absolute on average, people and automatic scores (paraphrased) | https://arxiv.org/abs/2303.17651 (2023-03-30) |

Our own numbers: `code/10-agents/pattern-reflection.py` prints and asserts them. Data: `error_notes.py` (80 replies and our labels), `judge_runs.py` (verdicts of the "full" prompt), `json_runs.py` (106 retry calls with `turns`, 300 with `plain`, 135M model). No new recording was made.

Limits that the page states: later drafts come from other prompt versions and never saw a complaint; the code check was written after reading the drafts; *r* and *b* in the formula are guesses; the false alarm share rests on 1 of 18.

The widget's copy was compared with the Python on all 320 runs (4 critics, 4 limits, 20 questions): replies, complaints and totals. No difference. 320 flows were drawn without an error, outside a browser.

## Could not confirm

- How often a rewrite with the complaint repairs a reply, with this or a larger model: not recorded, and the page says so.
- Whether the results of 2023 models hold for current ones: the page says to measure.

## Browser list

- `<second-look>` at 390 px: critic buttons wrap, ten squares in a row, long drafts wrap.
- Arrow keys in the grid move the pick and the focus.
- Flow `look-run` at 720 and 360 px: the longest draft (first question, sending a tool back) must not touch the verdict line below it.
- The formula under "When does a second look pay?" renders.
