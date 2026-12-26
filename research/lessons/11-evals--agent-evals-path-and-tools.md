# Claims sheet: 11-evals/agent-evals-path-and-tools

Checked 2026-12-26. Every quote below was found in the page's text on that day.

## Our data

- 10 + 3 + 1 runs in `code/_lib/shop_paths.py`, scripted stand-ins written by us. "Fine" and "wrong" are our verdicts, with a reason beside each. The rules were written after the runs, so 10 of 10 is no score, and the lesson says so. Experiment 1 tests them on three new runs: 0 of 3 pass.
- The tool-choice exercise reads `code/_lib/tool_choice.py` of the lesson on names and descriptions. Its word matcher is a stand-in and is called that.
- Tokens are JSON text divided by 4. The fixed 600 is our round number.
- `widgets/agent-evals-path-and-tools.js` was compared with the Python on random and shuffled paths: end state, exact, in order, any order, broken rules and wasted steps. No difference.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Too rigid | "There is a common instinct to check that agents followed very specific steps like a sequence of tool calls in the right order. We've found this approach too rigid and results in overly brittle tests, as agents regularly find valid approaches that eval designers didn't anticipate."; "it's often better to grade what the agent produced, not the path it took" | anthropic.com/engineering/demystifying-evals-for-ai-agents, 2026-01-09 |
| Tool calls as one grader | example with `verify_identity`, `process_refund` (amount "<=100"), `send_confirmation`; "with additional graders and metrics added only as needed" (said of the coding example) | same |
| Both directions | "if you only test whether the agent searches when it should, you might end up with an agent that searches for almost everything" | same |
| Not sufficient | "the agent might issue the return without explicit user confirmation" | arxiv.org/abs/2406.12045, HTML version |
| Wrong arguments | "usually makes the right type of tool call(s) but fills in one or more arguments incorrectly" (gpt-4o, retail) | same |
| τ-bench ACTION | "Use this only when you are confident `actions` enumerates the only acceptable trajectory."; "not used at all in airline / retail / telecom"; the code looks for each wanted action anywhere in the calls | github.com/sierra-research/tau2-bench, docs/evaluation.md and src/tau2/evaluator/evaluator_action.py, opened 2026-12-26 |
| ADK match types | EXACT, IN_ORDER, ANY_ORDER as in our table; "By default, tool_trajectory_avg_score uses EXACT match type"; "consider any deviation … as a failure" | adk.dev/evaluate/criteria/ (google.github.io/adk-docs redirects there), opened 2026-12-26 |
| LangChain modes | strict, unordered, subset, superset; "By default, only tool calls with the same arguments to the same tool are considered equal." | docs.langchain.com/langsmith/trajectory-evals, opened 2026-12-26 |
| OpenAI's data agent | existing wild card, not changed apart from the list of lessons | openai.com/index/inside-our-in-house-data-agent/, 2026-01-29, taken from the card and not opened again |

## Could not confirm

- How often current models take a wrong path to a right result. No number on the page.
- Whether any of the three tools offers rules like "A only after B". The lesson says only that they are not in the lists we read.

## Browser list

1. Table at 390 px: seven columns fit, headings wrap, no sideways scroll. The dashed mark differs from the plain one without colour.
2. Opens on p2. Agreement of 10: end state 7, exact path 4, in order 7, any order 6, rules 10.
3. p1, refund to the top: rules, exact and in order fail, any order and end state pass. Policy to the top: only exact and in order fail.
4. Moving and removing steps by keyboard keeps the focus; at the end of the list focus goes to "Put the run back". Removing all steps shows "No requests left."
5. Reload keeps run and order. A changed run shows "yours" and is not counted.
6. Flow for p2, p6, p8 (seven steps), p9 (a failed step), p10, wide and narrow. The question takes yes or no.
7. Hand notes and summary note: no clipped line.
