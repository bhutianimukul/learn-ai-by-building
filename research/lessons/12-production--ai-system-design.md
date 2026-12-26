# Claims sheet: 12-production/ai-system-design

Written 2026-12-26. All pages opened that day and read in the page's own text, unless a row says otherwise.

## Where the numbers come from

Larkfield Homes is invented. The needs, the four designs, their miss rates, minutes and weeks are guesses of ours in `code/_lib/design_desk.py`. `code/12-production/ai-system-design.py` asserts every computed number. No model runs. The page says so. The seven steps are our own method, not a published one.

## Claims

| Claim | Quote or value | Source |
|---|---|---|
| Rules first | "Often a rule or heuristic-based solution will work just as well, if not better, than an AI version." | pair.withgoogle.com/chapter/user-needs |
| Mistakes do not weigh the same | "It is tempting to weigh both equally by default. However, that's not likely to match the consequences in real life for users." (about false positives and false negatives) | same |
| Rule 1 | "Don't be afraid to launch a product without machine learning." | developers.google.com/machine-learning/guides/rules-of-ml, last updated 2025-08-25 |
| Rule 13 | "Choose a simple, observable and attributable metric for your first objective." | same |
| Simplest first | "finding the simplest solution possible, and only increasing complexity when needed" | anthropic.com/engineering/building-effective-agents, 2024-12-19 |
| $2 in, $10 out | Claude Sonnet 5.6 and GPT-6.2 Sol (short context) | Taken from this course's lesson on estimating cost, whose author read both price pages on 2026-12-26. Not opened again |
| 299, 99, 59 examples | smallest n with (1 − rate)ⁿ ≤ 0.05 | arithmetic, asserted in the script |
| Honeycomb | the existing card `honeycomb-query-assistant-measured` | not opened again. This lesson was added to the card's list |

## Could not confirm

- The plan names Chip Huyen, AI Engineering, chapter 10, as the source. The book was not opened, so nothing is taken from it and it is not cited.
- That staff stop reading after many correct drafts is worded as a possibility. The course's lesson on human approval has a source for a related case.
- The Google guidebook page shows no date of publication.

## Browser list

- `<design-desk>`: the four rows at 390 px and in both themes. The ✗ lines are red and also carry "allowed …", so colour is not the only signal.
- The flow with each of the four designs (messages 40, 300; 5 minutes with urgent 1; the agent never wins, so its flow cannot be reached), and with "no design fits".
- `<design-canvas id="lifts">` with sketch, and the scoring guide that opens after it.
- The wild card with `ask`: the existing card has no `turn` text. Check what the card shows.
