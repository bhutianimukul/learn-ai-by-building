# Claims sheet: 10-agents/code-as-action

All pages opened 2026-12-26. Quotes were read in the downloaded text of the page.

| Claim in the lesson | Quote | Source |
|---|---|---|
| CodeAct: 12 of 17 models | "CodeAct generally has a higher task success rate (12 out of 17 evaluated LLMs)" | https://arxiv.org/html/2402.01030, section 2.3 |
| 82 tasks | "consisting of 82 human-curated tasks that typically require multiple calls to multiple tools" | same page |
| 74.4%, 20.7 points | "the best model gpt-4-1106-preview achieves a 20.7% absolute improvement compared to the next best action format (text)" · "gpt-4-1106-preview 74.4%" | same page |
| 37%, two accuracy tests | "Average usage dropped from 43,588 to 27,297 tokens, a 37% reduction on complex research tasks." · "Internal knowledge retrieval improved from 25.6% to 28.5%; GIA benchmarks from 46.5% to 51.2%." | https://www.anthropic.com/engineering/advanced-tool-use (2025-11-24) |
| 38% and 8% | "On a 75-tool project-management agent benchmark, enabling programmatic tool calling reduced billed input tokens by roughly 38 percent with no change in task accuracy." · τ²-bench, "where each turn makes one or two sequential tool calls, programmatic tool calling left scores unchanged and cost roughly 8 percent more" | https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling |
| Results are not counted | "Tool results from programmatic calls do not count toward your input/output token usage." | same page |
| Not a boundary; weak fits | "Do not rely on `allowed_callers` as a security boundary." · list under "Weak fit" | same page |
| OpenAI: runtime, writes | "OpenAI runs each generated program in a fresh, isolated V8 runtime." · "Use direct tool calling by default to preserve a clear authorization boundary." | https://developers.openai.com/api/docs/guides/tools-programmatic-tool-calling |
| Privacy | "intermediate results stay in the execution environment by default" | https://www.anthropic.com/engineering/code-execution-with-mcp (2025-11-04) |
| smolagents | "no local python sandbox can ever be completely secure" | https://huggingface.co/docs/smolagents/tutorials/secure_code_execution |
| Cloudflare card | "With just two tools, search() and execute() … while consuming only around 1,000 tokens" · "1.17 million tokens" · "over 2,500 endpoints" · "took four tool calls" | https://blog.cloudflare.com/code-mode-mcp/ (2026-02-20) |
| Output five times input | $2 and $10 for one model | our lesson 0-start/tokens-and-cost |
| 23,585, 2,183, 1,019, 35,482, 3,371, 548, 2,043, 34 runs, 5 tickets, 3 and 4 tries | our run of `code/10-agents/code-as-action.py` | our own run |

## Could not confirm

- Success rate of a real model on our own task. No model was run, and the page says so. The comparison of success rests on published tests only. A recording with the small model that this project may use would mostly show that it is too small for both ways, so no job was written.
- Real token counts of our conversations. They are estimates, and called so.
- The vendors' formats were read, not called.

## Browser list

1. `<three-ways>` fetches `code/_lib/code_action.py`. Check that it loads and that the flow draws after it.
2. Drag the slider: the program box changes from one program to two at 7 services (`invoices` is the seventh).
3. At 390 px: the buttons of the three ways wrap, and lines of code in the flow are cut, not overflowing.
4. `exec` with its own built-ins in Pyodide: step 2, step 3, Experiment 2 and the exercise with `ast`.
5. `import os` in step 2 gives an error text in Pyodide too.
