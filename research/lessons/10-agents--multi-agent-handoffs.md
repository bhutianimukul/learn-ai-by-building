# Claims sheet: 10-agents/multi-agent-handoffs

All pages opened 2026-12-26. Quotes were read in the downloaded text of the page.

| Claim in the lesson | Quote | Source |
|---|---|---|
| A handoff is a tool | "Handoffs are represented as tools to the LLM. So if there's a handoff to an agent named Refund Agent, the tool would be named transfer_to_refund_agent." | https://openai.github.io/openai-agents-python/handoffs/ |
| The default is everything | "it's as though the new agent takes over the conversation, and gets to see the entire previous conversation history. If you want to change this, you can set an input_filter." | same page |
| Fields of a transfer | "input_type describes the arguments for the handoff tool call itself." | same page |
| The ready filter and its limit | "remove_all_tools removes structured tool items. It does not redact tool arguments or results already copied into ordinary messages or nested-history summaries." | same page |
| Permission | "perform the check at the start of on_handoff, before any application side effects" | same page |
| Input checks of later agents | "The starting agent's input guardrails check the initial request." · "Set RunConfig(run_handoff_input_guardrails=True) to check each destination agent's input" | same page |
| No automatic return; test the target | "A handoff does not automatically return control to the previous agent." · "which agent received each handoff" | https://openai.github.io/openai-agents-python/multi_agent/ |
| A state variable; one agent is simpler | "tools update a state variable (e.g., current_step or active_agent)" · "Use single agent with middleware for most handoffs use cases—it's simpler." | https://docs.langchain.com/oss/python/langchain/multi-agent/handoffs |
| A tool call needs its result | "without it, the conversation history becomes malformed" | same page |
| 1,642 runs, seven frameworks | "our analysis of 1642 MAS execution traces" · "collected across 7 popular MAS frameworks" | https://arxiv.org/abs/2503.13657 (HTML version, figure 1 and abstract) |
| 6.8%, 2.2%, 0.85% | "unexpected conversation resets (FM-2.1, 2.20%), proceeding with wrong assumptions instead of seeking clarification (FM-2.2, 6.80%) … withholding crucial information (FM-2.4, 0.85%)" | same paper |
| Withholding in failed runs | "appear almost exclusively in failed runs" (analysis on ChatDev and MetaGPT, appendix J) | same paper |
| The voice against | "Share context, and share full agent traces, not just individual messages" | https://cognition.com/blog/dont-build-multi-agents (2025-06-12) |
| The course covers communication patterns | Module 5 lists "Communication patterns for multi-agent systems" | https://www.deeplearning.ai/courses/agentic-ai |
| 8, 0, 0; 244, 1,364, 422; 0, 18, 0; 7 and 3 handovers; 900; 0.6, 0.9, 1.5, 1 | our run of `code/10-agents/multi-agent-handoffs.py` | our own run |

## Could not confirm

- How well any real model chooses a desk or fills a note. No model was run, and the page says so. No recording was asked for: every number on the page is about what the messages contain.
- The SDKs were read, not run.
- The Agentic AI course was not taken. Only its public page was read.

## Browser list

1. `<desk-line>` fetches `code/_lib/handoff_desk.py`. Check that it loads and that the flow draws after it.
2. Type in the text box: the conversation, the packet and the flow follow, and the cursor stays where it was.
3. 390 px: the flow puts the desks in two columns, and the line from the customer reaches the active desk.
4. "two desks" with "may get it again": the red line "No answer after 8 model calls."
5. `str.removeprefix` and the `setup` part of the last exercise in Pyodide.
