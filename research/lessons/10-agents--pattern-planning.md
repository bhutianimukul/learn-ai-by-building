# Claims: 10-agents/pattern-planning

All pages opened 2026-12-26.

| Claim | Quote | Source |
|---|---|---|
| ReWOO's idea | A "modular paradigm" that "detaches the reasoning process from external observations, thus significantly reducing token consumption" | https://arxiv.org/abs/2305.18323 (2023-05-23) |
| #E notation | "You can store the evidence into a variable #E that can be called by later tools." | same, PDF, planner prompt |
| Table 3, HotpotQA, normal | ReAct accuracy 40.8, 9795.1 tokens; ReWOO 42.4, 1986.2 tokens (gpt-3.5-turbo) | same, PDF, table 3 |
| Table 3, every tool answers "No evidence found." | ReAct -40.8 points, +851.1 tokens; ReWOO -29.2 points, -110.8 tokens | same |
| Where it is impractical | "for certain tasks where little context about the environment is available, fully relying on foreseeable reasoning becomes impractical"; "it has to enumerate all possible plans"; "put some vase in safe" | same, "Limitations and Future Work" |
| LLMCompiler | "latency speedup of up to 3.7x", "cost savings of up to 6.7x", compared to ReAct | https://arxiv.org/abs/2312.04511 (2023-12-07) |
| Re-planning, $1 variables | "for more complex branching it may be better to do a recompilation or replanning based on the intermediate results"; tasks written as `$1 = search(...)` | same, PDF, section 3.4 and figure 2 |
| Position on planning | "auto-regressive LLMs cannot, by themselves, do planning or self-verification"; "external model-based verifiers" | https://arxiv.org/abs/2402.01817 (2024-02-02) |
| Plan mode | "Plan mode tells Claude to research and propose changes before starting the work. Claude reads files, runs shell commands to explore, and writes a plan."; "a shell command that runs during planning can change your files"; options to approve or "No, keep planning" | https://code.claude.com/docs/en/permission-modes |
| Course | "Large Language Model Agents", fall 2024; no lecture has planning in its title, readings of 21 and 28 October do | https://rdi.berkeley.edu/llm-agents/f24 |

Our own numbers: `code/_lib/plan_desk.py`, asserted by `code/10-agents/pattern-planning.py`. The widget's copy gives the same calls, tokens, actions and end state in all 15 combinations of office and way of working.

## Could not confirm

- How good a current model's plans are: no key. The page says so.
- Whether ReWOO's and LLMCompiler's gains hold on current models. The page gives them as results of 2023.

## Browser list

- `<plan-board>` at 390 px, both themes, keyboard.
- The flow `plan-and-replan` after a run: result texts beside the boxes on a phone, and a long run (hopeless office, one step at a time).
- Changing the office after a run updates board and flow.
