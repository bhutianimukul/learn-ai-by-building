# Claims sheet: 10-agents/langgraph-human-approval

Checked 2026-12-26. The quotes below were found in the pages' text on that day.

## Our data

- `code/_lib/graph_pause.py` adds a pause to `small_graph.py`. It is a stand-in and not LangGraph. The model is the rule-based stand-in of `graph_shop.py`. The page says both. LangGraph was not installed and not run.
- No person approved anything for the lesson. In the cells and the script the answers are written in the code. In Play the reader decides.
- `code/10-agents/langgraph-human-approval.py` asserts the page's numbers: 2 mails and 1 mail, 60 euros paid past the broad `except`, [60, 35] and [60] for the late click, 6 and 9 calls of `interrupt`, 4 and 2 node starts, 5 and 7 checkpoints, three nodes in one super-step with the third run once.
- `widgets/langgraph-human-approval.js` was compared with the Python on all 756 states it can reach (both places for the mail, 0 to 5 starts without an answer, then nothing, yes, no, or an amount from 1 to 60). No difference.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Version | langgraph 1.3.6, uploaded 2026-12-22 | pypi.org, opened 2026-12-26 |
| The node starts again | "the runtime restarts the entire node from the beginning—it does not resume from the exact line" | docs.langchain.com/oss/python/langgraph/interrupts, opened 2026-12-26 |
| It is an exception | "suspends execution by raising an exception"; `class GraphBubbleUp(Exception)`, `class GraphInterrupt(GraphBubbleUp)` | same page; source of 1.3.6, errors.py |
| No try | "Do not wrap `interrupt` calls in try/except" | same page |
| Effects before it | "Side effects called before `interrupt` must be idempotent" | same page |
| Order | "Matching is **strictly index-based**" | same page |
| Ask again | "call `interrupt()` **once per node invocation**", with an edge back; avoid `while True` | same page |
| Schemas | "Interrupt response schemas require `langgraph>=1.2.12`." Invalid input raises, "you can retry" | same page |
| Static | "Static interrupts are **not** recommended for human-in-the-loop workflows." | same page |
| Approval elsewhere | "treat the resume value as acknowledgement that the operator returned, not as the approval decision itself" | same page |
| World moved | "After a long interrupt, re-read external state (price, inventory, policy) before the mutating side effect." | same page |
| v1 and v2 results | Without `version="v2"` under `result["__interrupt__"]`, with it in `result.interrupts` | same page |
| Several questions | "When there are multiple pending interrupts, you must specify the interrupt id when resuming." | source of 1.3.6, pregel/_loop.py |
| New input gives up the pause | "discard any unfinished tasks from previous checkpoint" (a comment) | same file |
| A replay asks again | "LLM calls, API requests, and interrupts fire again" | docs.langchain.com/oss/python/langgraph/use-time-travel, opened 2026-12-26 |
| Middleware | approve, edit, reject, respond; "its message is treated as a successful tool result"; "the tool runs and the reviewer's answer is ignored, even a `reject`" | docs.langchain.com/oss/python/langchain/human-in-the-loop, opened 2026-12-26 |

## Could not confirm

- The LangGraph code on the page was checked against the docs and the source and was not run.
- What real LangGraph does with an id that is no longer open. The source has a strict mode that raises an error, and it is off by default. So the lesson checks the id itself and makes no claim about the library.
- The ids of our questions (`q-005-tools-0`) are ours. LangGraph's are hashes.

## Browser list

1. `<pause-lab>`: all buttons by keyboard. After an answer the focus goes to Start over, and from there back to Approve. The amount field refuses 0, 61 and 2.5 with a sentence.
2. At 390 px the "saved as" text goes under its line, and the amount field stays beside its button.
3. Flow `pause-and-again` with both places for the mail and with yes, no and an amount. Three boxes side by side on wide, one under the other on phones. The code sits beside or above the drawing.
4. The question in the flow stands before the second start runs.
5. The cell of Step 3 writes `waiting.sqlite` in Pyodide's temporary folder.
6. Three hand notes (two starts, the broad except, the late click) and the summary note: no clipped line.
