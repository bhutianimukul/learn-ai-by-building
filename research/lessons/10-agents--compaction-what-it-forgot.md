# Claims: 10-agents/compaction-what-it-forgot

All pages opened 2026-12-26.

| Claim | Quote | Source |
|---|---|---|
| Four kinds of questions | Recall "What was the original error message?"; artifact "Which files have we modified? Describe what changed in each."; continuation "What should we do next?"; decision "We discussed options for the Redis issue. What did we decide?" | https://factory.com/news/evaluating-compression (2025-12-16; factory.ai redirects there) |
| Size and judge | 36,611 messages from production sessions; judge GPT-5.2; 0 to 5 points | same |
| Scores: overall / accuracy / files | Factory 3.70 / 4.04 / 2.45, Anthropic 3.44 / 3.74 / 2.33, OpenAI 3.35 / 3.43 / 2.19 | same |
| Files are weak everywhere | "an unsolved problem" | same |
| What to optimise | "The right optimization target is not tokens per request. It is tokens per task." | same |
| `instructions` | "replaces that prompt entirely"; "say what the summary must retain" (the lesson quotes "what the summary must retain") | https://platform.claude.com/docs/en/build-with-claude/compaction-on-demand |
| Privacy of a summary | "A summary can still include confidential values, so don't show it to end users" | same |
| Recall first | "Start by maximizing recall to ensure your compaction prompt captures every relevant piece of information from the trace." | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents (2025-09-29) |
| Pairs of continuations | Judges single compactions by paired continuations; repeated compression can lead to blocked actions, repeated exploration and unstable results; early evidence (paraphrased, abstract only) | https://arxiv.org/abs/2608.06503 (2026-08-06, v2 2026-10-14) |
| Prices in the optional cell | taken from the lesson 0-start/tokens-and-cost (read 2026-12-25), not opened again | that lesson |

Our own numbers: `code/_lib/forget_quiz.py`, asserted by `code/10-agents/compaction-what-it-forgot.py`. Conversation scripted, summaries a rule or written by hand, quiz taker a stand-in. Token counts by js-tiktoken 1.0.21, `o200k_base`. The widget's copy agreed with the Python in 300 summary cases.

## Could not confirm

- How many facts a real model's summary keeps: not measured. The optional cell was not run with a key, and the page says so.
- Details of arXiv 2608.06503 beyond the abstract.
- Whether the products in Factory's table behave the same today.

## Browser list

- `<forget-lab>` at 390 px, both themes, keyboard: the three texts, the box for the user's words, typing a summary.
- The flow `one-question` follows the question chosen in the lab.
- The optional cell `m1-real` with a key. Without a key it must print that nothing was sent.
