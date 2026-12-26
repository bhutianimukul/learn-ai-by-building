# Claims: 10-agents/pattern-chaining-and-routing

All pages opened 2026-12-26, through a page reader that returns short quotes.

| Claim | Quote | Source |
|---|---|---|
| Prompt chaining, definition | "Prompt chaining decomposes a task into a sequence of steps, where each LLM call processes the output of the previous one." | https://www.anthropic.com/engineering/building-effective-agents (2024-12-19) |
| Gates | "You can add programmatic checks (see "gate" in the diagram below) on any intermediate steps" | same |
| Chaining, the trade | "trade off latency for higher accuracy, by making each LLM call an easier task." | same |
| Chaining, examples | Marketing copy then translation; outline, check, document (paraphrased) | same |
| Routing, definition | "Routing classifies an input and directs it to a specialized followup task." | same |
| Routing, why | "Without this workflow, optimizing for one kind of input can hurt performance on other inputs." | same |
| Routing, by what | "either by an LLM or a more traditional classification model/algorithm" | same |
| LangChain uses the same names | "Prompt chaining is when each LLM call processes the output of the previous call."; "It's often used for performing well-defined tasks that can be broken down into smaller, verifiable steps."; "Routing workflows process inputs and then directs them to context-specific tasks." | https://docs.langchain.com/oss/python/langgraph/workflows-agents |

Our own numbers: `code/_lib/prompt_chain.py`, printed and asserted by `code/10-agents/pattern-chaining-and-routing.py`. The widget's copy was compared with the Python on 600 runs (300 sets of notes, gates on and off: texts, stops, tokens, seconds): no difference.

## Could not confirm

- Whether a chain gives better text than one prompt with a current model, and how often a router names an unknown desk: no key. The page says so.
- The Anthropic guide carries a note that much of the tooling it describes has changed since December 2024. Only the patterns are used here.

## Browser list

- `<chain-desk>` at 390 px: the notes field, the checkbox row, the list of calls in one column.
- Editing the notes sets the box back to "Not run yet." and the flow to its quiet line.
- Flow `chain-run` at 720 and 360 px, for `search` (retry with a question) and `unknown` (stops). Long reply and gate lines must not overlap.
- Links to `12-production/routing-cheap-and-strong` until it is written.
