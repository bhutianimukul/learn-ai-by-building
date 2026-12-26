# Claims sheet: 10-agents/langgraph-state-nodes-edges

Checked 2026-12-26. The quotes below were found in the pages' text on that day.

## Our data

- `code/_lib/small_graph.py` is a stand-in for LangGraph that we wrote, and `code/_lib/graph_shop.py` has a rule-based stand-in for the model and a small shop. The page says so. LangGraph was not installed and not run.
- The docs' own example (START, a, b, END with the keys `foo` and `bar`) gives the same checkpoints in the stand-in as in the docs: same number, values, next node and step.
- `widgets/small-graph.js` was compared with the Python on 496 runs with 6,438 checkpoints: both endings, with and without the reducer, three kinds of key, four messages, and up to five trips back. No difference.

## Why the real library does not run in the page

| Claim | Evidence | Source |
|---|---|---|
| `ormsgpack` is missing | The site's Pyodide version, 314.0.8, does not list it, nor langgraph or langchain-core | the `pyodide-lock.json` of that version, opened 2026-12-26 |
| It is required | langgraph-checkpoint 4.4.2 requires `ormsgpack>=1.12.0` | pypi.org/project/langgraph-checkpoint, opened 2026-12-26 |
| No WebAssembly build | ormsgpack 1.13.1 has wheels for Linux, macOS and Windows, and a source archive | pypi.org/project/ormsgpack, opened 2026-12-26 |

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Version | langgraph 1.3.6, 2026-12-22 | pypi.org/project/langgraph, opened 2026-12-26 |
| No reducer | "With no reducer, updates overwrite the previous value." | docs.langchain.com/oss/python/langgraph/graph-api, opened 2026-12-26 |
| What compile checks | "It does not flag a node that no edge reaches, because a node can also be invoked at runtime with Send" | same page |
| One kind of edge | "For each node, use either static edges or dynamic routing … not both. Mixing them can run both paths." | same page |
| Default limit | "Starting in version 1.1.4, the default is 10,007 super-steps." | same page |
| Two writers | "Can receive only one value per step. Use an Annotated key to handle multiple values." | source of 1.3.6, channels/last_value.py |
| Order | "updates from a parallel superstep may not be ordered consistently" | docs.langchain.com/oss/python/langgraph, graph API control flow, opened 2026-12-26 |
| Waiting for a list, `defer=True` | The list form waits for all; a listed node that never runs leaves the waiting node unrun, without an error | same page |
| Clearing a key | "the reducer is bypassed and the channel is set directly to that value" (`Overwrite`) | docs.langchain.com/oss/python/langgraph, graph API state, opened 2026-12-26 |
| LangChain is optional | "LangGraph does not require LangChain"; "Use LangGraph when you need explicit control over state and control flow." | docs.langchain.com/oss/python/langgraph/overview, opened 2026-12-26 |
| Unknown keys are dropped | read in the code, no sentence in the docs found | source of 1.3.6, graph/state.py |

## Could not confirm

- The LangGraph code on the page was checked against the docs and not run.
- Installing `langgraph` also installs langchain-core (its package data requires it). "Does not require LangChain" is about the `langchain` package and your own code.
- The exact super-step at which the limit raises. The page names no such edge.
- "About 5,000 model calls" is our arithmetic, 10,007 divided by 2.

## Browser list

1. `<graph-lab>`: two groups of buttons, rows by keyboard, focus stays on the pressed row. One column at 390 px.
2. Flow `graph-run` for all four settings, wide and narrow. The question before the refund step takes a click on a choice. For "replace" the question stands before the failing step.
3. Three hand notes (merge, graph, two edges against one list) and the summary note: no clipped line.
4. Red text is always also said in words ("The run breaks").
