# Claims sheet: 10-agents/langsmith-tracing

Written 2026-12-26. The docs pages were downloaded on that day and the quotes read in the page text. LangSmith was not used: no account, no key, nothing sent.

## Our own numbers

Computed and asserted by `code/10-agents/langsmith-tracing.py`. The calls are real, on `small_graph.py` and `graph_shop.py`. The clock is simulated and every duration is chosen by us (listed at the top of `code/_lib/run_tree.py`). The widget is a port, compared with the Python on several hundred settings: the same runs, parents, times, tokens, errors and own times.

## Outside claims

| Claim in the lesson | Quote | Source |
|---|---|---|
| A run is a span | "If you are familiar with OpenTelemetry, you can think of a run as a span." | https://docs.langchain.com/langsmith/observability-concepts |
| Trace, thread, agent, environments | "a collection of runs for a single operation"; "a sequence of traces representing a single multi-turn session"; "Production, Staging, Development, and Local"; "a backing tracing project" | same |
| Run types, dotted order | `chain`, `llm`, `tool`, `retriever` ...; "a sortable key that fully specifies its location within the tracing hierarchy"; format `<run_start_time>Z<run_uuid>` | https://docs.langchain.com/langsmith/run-data-format |
| Settings, wrapping other SDKs in a node | the four environment variables; "you will need to wrap or decorate them appropriately" | https://docs.langchain.com/langsmith/trace-with-langgraph |
| `traceable`, `wrap_openai`, nesting | "LangSmith handles context propagation across nested calls automatically" | https://docs.langchain.com/langsmith/annotate-code |
| Threads break nesting | "Python's stdlib `ThreadPoolExecutor` by default breaks tracing."; `ContextThreadPoolExecutor`; asyncio before 3.11 | https://docs.langchain.com/langsmith/nest-traces |
| New threads and context | "If false, they will start with an empty context" (`thread_inherit_context`) | https://docs.python.org/3/library/threading.html |
| `thread_id` on all runs | "you must set the thread metadata ... on **all runs**, including child runs within a trace" | https://docs.langchain.com/langsmith/threads |
| Hiding and masking | `LANGSMITH_HIDE_INPUTS`, `LANGSMITH_HIDE_OUTPUTS`; "LangSmith processes runs in a background thread" | https://docs.langchain.com/langsmith/mask-inputs-outputs |
| Batches, flush | "batch operations ... sending a new batch every few milliseconds" (JavaScript page) | https://docs.langchain.com/langsmith/serverless-environments |
| Sampling | "between 0 (no traces) and 1 (all traces)" | https://docs.langchain.com/langsmith/sample-traces |
| OpenTelemetry input | OTLP endpoint `/otel` | https://docs.langchain.com/langsmith/trace-with-opentelemetry |
| Prices and retention | "$0 / seat per month", "Up to 5k base traces / mo", 1 seat; "$39 / seat per month", "Up to 10k"; "14 days", "180 days"; self-hosting under Enterprise | https://www.langchain.com/pricing |
| SDK version | 0.18.3, uploaded 2026-12-23 | https://pypi.org/project/langsmith/ |

## Could not confirm, or our own judgement

- How LangSmith's page shows this trace, and what tracing costs in time: not seen, not measured.
- Whether metadata given in `config` reaches every child run: not tested. The lesson quotes the docs' warning.
- Whether hiding inputs and outputs also covers the error text: not stated on the page. The lesson says "check".
- The comparison table of three ways, and the bug table: our judgement.
- No wild card: none was looked for.

## Browser list

1. `<run-tree>` opens with `refund_order` chosen: length 2,270 ms, own time 1,500 ms. Sorting by own time puts it first.
2. "pay is not decorated": 12 runs, no failed runs, own time 2,150 ms. "new thread": 2 traces.
3. 390 px: name and time on one line, the bar below, no sideways scroll. Rows can be reached and chosen with the keyboard.
4. The flow "open-runs" follows the version. At 390 px the word "current" stands to the right of the box and inside the picture.
