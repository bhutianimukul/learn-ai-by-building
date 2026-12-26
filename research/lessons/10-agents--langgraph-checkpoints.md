# Claims sheet: 10-agents/langgraph-checkpoints

Checked 2026-12-26. The quotes below were found in the pages' text on that day.

## Our data

- The same stand-ins as in `10-agents/langgraph-state-nodes-edges`: `code/_lib/small_graph.py` (not LangGraph) and `code/_lib/graph_shop.py` (rules in place of a model). The checkpoints are rows in a real SQLite file. The page says so. LangGraph was not installed and not run.
- `code/10-agents/langgraph-checkpoints.py` asserts every count on the page: 7, 10 and 11 checkpoints, refunds of 60 + 60 and 60 + 30, 3 and 4 model calls, the table of three keys, 21 stored messages.
- `widgets/small-graph.js` was compared with the Python on 496 runs with 6,438 checkpoints, 400 of them with up to five random trips (replay, fork, new message). No difference.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Versions | langgraph 1.3.6 (2026-12-22), langgraph-checkpoint-sqlite 3.2.0 (2026-12-10) | pypi.org, opened 2026-12-26 |
| Number of checkpoints | "there will be exactly 4 checkpoints" for START, two nodes, END | docs.langchain.com/oss/python/langgraph/checkpointers, opened 2026-12-26 |
| Three ways to call | The table "new input", "continue after an error", "replay" with `invoke(input, config)`, `invoke(None, config)`, `invoke(None, snapshot.config)` | same page |
| Old threads | "New input does not clear the thread." | same page |
| Pending writes | "When you resume graph execution from that super-step you don't re-run the successful nodes." | same page |
| Savers | "for experimentation"; "Ideal for experimentation and local workflows"; "Ideal for using in production" (Postgres and MongoDB) | same page |
| Size | "this can produce significant storage growth over time"; "`DeltaChannel` requires `langgraph>=1.2` and is currently in beta." | same page |
| Replay runs nodes | "Replay re-executes nodes—it doesn't just read from cache. LLM calls, API requests, and interrupts fire again and may return different results." | docs.langchain.com/oss/python/langgraph/use-time-travel, opened 2026-12-26 |
| A fork keeps the past | "`update_state` does **not** roll back a thread. It creates a new checkpoint that branches from the specified point." | same page |
| The key | "The key is reproducible from durable state."; example `f"charge:{state['order_id']}"` | docs.langchain.com/oss/python/langgraph/fault-tolerance, opened 2026-12-26 |
| Code changes | "Interrupted threads: you can change edges and add nodes. Do not rename or remove a node" about to be entered; "Tightening a State field, such as making an Optional field required" | graph-api and backward-compatibility pages, opened 2026-12-26 |
| Keys can break old threads too | "Renaming or removing a State key" is listed as risky when old checkpoints still hold it | docs.langchain.com/oss/python/langgraph/backward-compatibility, opened 2026-12-26 |
| A replay saves a copy first | source `fork` in the metadata, and the next `invoke` with only the thread goes on from the newest checkpoint | source of 1.3.6, pregel/_loop.py; the docs do not spell this out |
| A replay re-runs finished nodes too | "Finished tasks rerun only on time travel, or on a resume at a checkpoint the thread has moved past." (a comment in the code) | source of 1.3.6, pregel/_loop.py |

## Could not confirm

- The LangGraph code on the page was checked against the docs and not run.
- The stand-in's numbering `cp-001` is ours. LangGraph's ids are long and also sort by time.
- How long a write takes, or what a saver costs. No number on the page.

## Browser list

1. `<time-lab>`: rows by keyboard, focus stays on the chosen row after redraw. "Change the rule" is disabled on checkpoint 1, both buttons after six trips.
2. At 390 px the last message and "pays 60" go under the first line of a row.
3. Flow `time-travel` with no trip (it says that it is an example), a replay, a fork, a trip from a trip, and a trip from a finished checkpoint. Seven boxes in a line fit at 390 px.
4. The question in the flow stands before the first node of the branch runs.
5. The cells of Step 2 write `threads.sqlite` in Pyodide's temporary folder.
6. Three hand notes (branch, threads, keys) and the summary note: no clipped line.
