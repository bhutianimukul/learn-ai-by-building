# Claims sheet: 11-evals/multi-turn-evals

Checked 2026-12-26. Every quote below was found in the page's text on that day.

## Our data

- `code/_lib/conversations.py`: four agents and one customer with four cards, all rules written by us, called stand-ins on the page. The shop is `code/_lib/shop_world.py`; its tools really run.
- `one_turn_ok` is our own simple grader for a single reply. That `forgetful` gets 24 of 24 follows from the rule and the bug sharing one blind spot. It is a demonstration, not a measurement of judges.
- `widgets/multi-turn-evals.js` was compared with the Python on all 32 sessions (4 agents, 4 customers, 2 kinds of customer): the same messages, reasons, endings, repeats and single-reply marks.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Rules of the user | "Do not give away all the instruction at once. Only provide the information that is necessary for the current step."; "do not make up an order id, just say you do not remember or have it"; "If the instruction goal is satisified, generate '###STOP###'" | github.com/sierra-research/tau-bench, tau_bench/envs/user.py, opened 2026-12-26 |
| The card is hidden | "an instruction for the user simulation (hidden from agents)" | arxiv.org/abs/2406.12045, section 3 (read as ar5iv HTML) |
| One outcome | "guarantees only one possible outcome under the domain policy" | same |
| Verdict | "whether the final database is identical to the unique ground truth outcome database"; "whether the agent's responses to the user contain all necessary information" | same |
| Limit | "We limit each task to at most 30 agent actions (either tool calls or user responses)." | same |
| Cost | "the agent / user simulation costs are $0.38 / $0.23 per task respectively" (gpt-4o agent, gpt-4 user, retail) | same |
| Ambiguous cards | "out of which 40 tasks have failed … 4 of them are caused by user instruction typo or ambiguity"; tasks run with more than 40 trials, "check all tasks with zero or low success rates" | same |
| User errors | Table 3: airline 100 conversations, 13 critical, 47 in all; retail 50, 6, 20; telecom 50, 3, 8. "Each conversation was reviewed by two separate annotators" | arxiv.org/html/2506.07982 |
| Why telecom is lower | "This substantial improvement in reliability can be attributed to domain design" | same |
| Stopping early | "Premature termination (3/20) — the simulator halts the conversation immediately after the user's confirmation (###STOP###), preventing the agent from completing the transaction." | same, appendix F |
| Session first, then simplest case, N-1 | "Check if the whole conversation met the user's goal with a pass/fail judgment."; "simplify it to a single turn"; "The N-1 approach often works better since it uses actual conversation prefixes rather than fully synthetic interactions, but is less flexible." | hamel.dev/blog/posts/evals-faq/, modified 2026-11-28 |
| Layers | "is the ticket resolved (state check), did it finish in <10 turns (transcript constraint), and was the tone appropriate (LLM rubric)?" | anthropic.com/engineering/demystifying-evals-for-ai-agents, 2026-01-09 |

The caption of table 3 in τ²-bench says that no critical errors were reported for telecom, while the table and the text give 3 of 50 (6%). The lesson uses the table.

## Could not confirm

- The error rate of any current model as a simulated user. The published numbers are for gpt-4.1 and the authors' prompts.
- A company's own page about simulated users that is good enough for a wild card. None added.

## Browser list

1. `session-desk` at 390 px and wide, both themes: four by four cells, nothing scrolls sideways; below 640 px the shop sits under the talk.
2. Tap a cell: talk, shop and verdict change. Switch the customer: only careful · slip changes. The focus stays on the button.
3. The flow follows the desk. Try the longest session (form · no number, 6 exchanges) and hasty · vague. The question accepts "fail". On a phone the shop stands under the exchange.
4. `###STOP###` and "&lt;10 turns" show as text, not as a heading or a tag.
5. Keyboard: Tab reaches all 16 cells and both customer buttons. Reduced motion: still frames.
6. Three hand notes: the margin note, the crossed-out line, the summary note with its table.
