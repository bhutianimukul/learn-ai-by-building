# Claims: 10-agents/pattern-orchestrator

All pages opened 2026-12-26, through a page reader that returns short quotes.

| Claim | Quote | Source |
|---|---|---|
| Definition | A central LLM "dynamically breaks down tasks, delegates them to worker LLMs, and synthesizes their results" | https://www.anthropic.com/engineering/building-effective-agents (2024-12-19) |
| Difference from parallelization | "Whereas it's topographically similar, the key difference from parallelization is its flexibility"; subtasks are determined by the orchestrator (paraphrased) | same |
| Example | Coding products that change several files (paraphrased) | same |
| Same name at LangChain | "Breaks down tasks into subtasks"; "Delegates subtasks to workers"; "Synthesizes worker outputs into a final result"; "often used when subtasks cannot be predefined the way they can with parallelization" | https://docs.langchain.com/oss/python/langgraph/workflows-agents |
| Research system | "a lead agent coordinates the process while delegating to specialized subagents" | https://www.anthropic.com/engineering/multi-agent-research-system (2025-06-13) |
| Result, with models | "multi-agent system with Claude Opus 4 as the lead agent and Claude Sonnet 4 subagents"; "outperformed single-agent Claude Opus 4 by 90.2% on our internal research eval" | same |
| Tokens | "about 4× more tokens than chat interactions"; "multi-agent systems use about 15× more tokens than chats" | same |
| Speed | "the lead agent spins up 3-5 subagents in parallel rather than serially"; "cut research time by up to 90% for complex queries" | same |
| Early errors | "spawning 50 subagents for simple queries"; "one subagent explored the 2021 automotive chip crisis" while two others duplicated work on current supply chains | same |
| Bad fit | "some domains that require all agents to share the same context or involve many dependencies between agents"; "most coding tasks involve fewer truly parallelizable tasks than research" | same |
| Waiting for the group | "execute subagents synchronously, waiting for each set of subagents to complete before proceeding" | same |
| gather, default | "the first raised exception is immediately propagated to the task that awaits on gather(). Other awaitables in the aws sequence won't be cancelled and will continue to run." | https://docs.python.org/3/library/asyncio-task.html (3.15.3) |
| gather, order and errors | "The order of result values corresponds to the order of awaitables in aws."; with return_exceptions "exceptions are treated the same as successful results, and aggregated in the result list" | same |
| wait_for | "If a timeout occurs, it cancels aw and raises TimeoutError." | same |
| TaskGroup | "if a task … raises an exception, TaskGroup will, while gather will not, cancel the remaining scheduled tasks" | same |

"Finding which files matter is easy to split, changing them is not" is our inference and is tagged so.

Our own numbers: `code/_lib/lead_workers.py`, printed and asserted by `code/10-agents/pattern-orchestrator.py`. The widget's copy was compared with the Python on 2,304 runs (every choice of topics, page state, speed, width and merge rule): no difference.

## Could not confirm

- How often a real lead makes duplicate or impossible tasks: no key, and Anthropic's post gives no rate. The page says so.
- Whether the quality gain in Anthropic's internal eval holds elsewhere. It is quoted as the company's own number.

## Browser list

- The cells with `asyncio.wait_for`, `gather` and a hanging worker in Pyodide (steps 2 to 4, Experiments 1 and 2, the second round). They pass in terminal Python. Finishing order depends on sleeps that differ by 10 ms or more.
- `<crew-board>` at 390 px: four selects in two columns, bars with names and seconds.
- "never answers": the long bar of 20 seconds makes the others short but visible.
- Flow `lead-and-workers` at 360 px: six tasks in three rows, nine lines in the last step.
