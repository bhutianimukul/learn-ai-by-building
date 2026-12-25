# Claims sheet: 10-agents/workflow-or-agent

All pages opened on 2026-12-26.

| Claim | Quote | URL, date |
|---|---|---|
| Workflow | "systems where LLMs and tools are orchestrated through predefined code paths" | https://www.anthropic.com/engineering/building-effective-agents, 2024-12-19 |
| Agent | "systems where LLMs dynamically direct their own processes and tool usage" | same |
| Start simple | "we recommend finding the simplest solution possible, and only increasing complexity when needed. This might mean not building agentic systems at all." | same |
| When each | "workflows offer predictability and consistency for well-defined tasks, whereas agents are the better option when flexibility and model-driven decision-making are needed at scale" | same |
| When an agent | "where it's difficult or impossible to predict the required number of steps, and where you can't hardcode a fixed path" | same |
| Price | "means higher costs, and the potential for compounding errors" | same |
| Earn complexity | "only when it demonstrably improves outcomes" | same |
| Feedback | agents gain "ground truth" from the environment "such as tool call results or code execution" | same |
| Tokens | "agents typically use about 4× more tokens than chat interactions, and multi-agent systems use about 15× more tokens than chats" | https://www.anthropic.com/engineering/multi-agent-research-system, 2025-06-13 |
| pass^k | 75% for each try, 3 tries: about 42%. "especially matters for customer-facing agents where users expect reliable behavior every time" | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents, 2026-01-09 |
| τ-bench | "state-of-the-art function calling agents (like gpt-4o) succeed on <50% of the tasks, and are quite inconsistent (pass^8 <25% in retail)" | https://arxiv.org/abs/2406.12045, 2024-06-17 |
| Prices | Claude Haiku 5.5: $0.10 in, $0.50 out per million tokens, prompts up to 100,000 tokens | https://platform.claude.com/docs/en/about-claude/pricing |

Everything else is computed by `code/_lib/two_desks.py`, a dice roll with an error rate that we chose (4%). Token counts per call are our assumptions. 20 runs: workflow 33.45 / 0.55 / 6, agent 34.80 / 5.20 / 0, router 38.00 / 2.00 / 0.

The widget's copy of the logic was compared with the Python: 84 settings, 20 runs of 40 messages each, no difference.

## Could not confirm

- A public measurement of one task done both ways on a current model. We found none and say so. We did not search widely.
- How error rates of narrow and broad questions compare in real models. The lesson says "often easier" and marks it unknown.

## Browser list

1. `<desk-compare>` at 390 px: the dots stay readable, the select with long messages does not widen the page, "Find a run" sits on its own line.
2. Moving a slider redraws 2,400 small runs. Check that dragging feels smooth on a phone.
3. The flow at 390 px: a message with two orders and an agent of 5 to 8 turns wraps to two rows of four.
4. The two labels "→ right" and "→ wrong" do not touch the words "workflow" and "agent".
5. (1 − *e*)ⁿ and the superscripts in the summary note, in the handwriting font.
