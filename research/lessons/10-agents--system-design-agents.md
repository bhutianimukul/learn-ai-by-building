# Claims sheet: 10-agents/system-design-agents

Written 2026-12-26. All pages opened that day.

## Where the numbers come from

Fernway is invented. The traffic, the mix, the rates and the limits are guesses of ours in `code/_lib/coach_desk.py`. `code/10-agents/system-design-agents.py` asserts every computed number. No model runs. The page says so. The port in the widget was compared with the Python on 192 designs: no difference.

## Claims

| Claim | Quote or value | Source |
|---|---|---|
| Support as one of two promising uses | "Actions such as issuing refunds or updating tickets can be handled programmatically", "Success can be clearly measured through user-defined resolutions." (Appendix 1) | anthropic.com/engineering/building-effective-agents, 2024-12-19 |
| Compounding errors | "The autonomous nature of agents means higher costs, and the potential for compounding errors." | same |
| τ-bench | "succeed on <50% of the tasks, and are quite inconsistent (pass^8 <25% in retail)" | arxiv.org/abs/2406.12045, abstract, 2024-06-17 |
| Nubank, three triggers | "encounters situations outside its defined routines, fails to retrieve the necessary data, or detects low confidence" | arxiv.org/html/2606.08867v2, 4.5.2 |
| Nubank, trade-off | "there is usually a trade-off between SSR and tNPS, as you can typically improve overall tNPS by sacrificing SSR" | same |
| Nubank, tools added | "The baseline variant (V0) was limited to a knowledge-base retrieval tool and a human-transfer tool, unable to perform domain actions." | same, 6.3 |
| $2/$10 and $0.10/$0.50 | Claude Sonnet 5.6 and GPT-6.2 Sol. Claude Haiku 5.5 (to 100,000 tokens) and GPT-6 Luna, short context | Both price pages opened 2026-12-26 |

## Could not confirm

- "The industry calls it containment" is common usage. No source is cited for the word.
- That most teams write hostile tests only after an incident is our experience-style judgement, not a measured fact.
- The rule that a person who approves needs 1 minute is a guess.

## Browser list

- `<tool-desk>` at 390 px: the four buttons per tool wrap, and the "allowed" text goes under the value.
- The flow in all four refund modes, wide and narrow. The question at the last step has two choices.
- `<design-canvas id="fernway">` is in Predict and its `<scoring-guide for="fernway">` in In real models: the guide must open after something was written far above.
- The new wild card with `ask`.
