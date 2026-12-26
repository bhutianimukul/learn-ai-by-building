# Claims: 10-agents/pattern-parallel-and-voting

All pages opened 2026-12-26, through a page reader that returns short quotes and paraphrases.

| Claim | Quote or number | Source |
|---|---|---|
| Two forms, sectioning and voting | Paraphrased: independent subtasks in parallel; the same task several times | https://www.anthropic.com/engineering/building-effective-agents (2024-12-19) |
| When it helps | "Parallelization is effective when the divided subtasks can be parallelized for speed", or several attempts for confidence | same |
| Examples used | One instance answers while another screens; several prompts review code for vulnerabilities; vote thresholds against false positives and negatives (paraphrased) | same |
| Sampled solutions and a vote | GSM8K +17.9%, "to replace the naive greedy decoding" | https://arxiv.org/abs/2203.11171 (2022-03-21) |
| Models share errors | "agree 60% of the time when both models err", over 350 models; larger, more accurate models highly correlated | https://arxiv.org/abs/2506.07962 (2025-06-09, ICML 2025) |
| Vote against debate, 9 responses | Self-consistency 88.2, multi-agent debate (round 2) 83.0, one response 76.7, GSM8K | https://arxiv.org/html/2310.01798, Table 7 |

Our own numbers: `code/10-agents/pattern-parallel-and-voting.py` prints and asserts them. Labels come from `code/_lib/example_runs.py` (recorded for 8-building/prompting-examples). The seconds are a rule in `code/_lib/votes.py`, not measurements.

How the trio was chosen: `fix_last`, `chore_last` and `policy_k8` are the three best prompts on DEV. DEV and HELD were both looked at before the page was written, and the lesson says so. "100 of 100 replies the same on a second run" is `AGAIN` against `ask` for the `turns` prompt in `code/_lib/json_runs.py`, SmolLM2-135M on one machine.

The widget's copy was compared with the Python: all 448 pairs of voter set and votes needed, every second and every label. No difference. 6,272 flows were drawn without an error, outside a browser.

## Could not confirm

- What a vote is worth with a current hosted model: no key. The page gives no number for it.
- Whether a provider bills the tokens of a cancelled call: left to the reader's provider.

## Browser list

- `<vote-bench>` at 390 px: ten squares in a row, prompt names with their descriptions, seven "votes needed" buttons.
- Arrow keys in the grid move the pick and the focus. Untick all prompts: a quiet line, and the flow waits.
- Flow `vote-run` at 720 and 360 px with 1, 3 and 7 voters: names, bars and labels must not overlap.
