# Claims sheet: 10-agents/project-assistant-gets-an-agent

Pages opened 2026-12-26 through a fetch tool that returns extracts, not the raw page. Check a quote against the page before you reuse it elsewhere.

| Claim in the lesson | Quote | Source |
|---|---|---|
| Authorization belongs in code | "Implement authorization in logic rather than relying on an LLM to decide if an action is allowed or not." | https://genai.owasp.org/llm2026/llm032026-excessive-agency/ |
| A person before high impact | "Use human-in-the-loop control to require a human to approve high-impact actions before they are taken." | same page |
| Three causes | excessive functionality, excessive permissions, excessive autonomy | same page |
| Span name of an agent run | `{gen_ai.operation.name} {gen_ai.agent.name}`, operation `invoke_agent`, status Development | https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/registry/spans/gen_ai.invoke_agent.internal.md |
| Span name of a tool run; arguments are opt-in | `{gen_ai.operation.name} {gen_ai.tool.name}`, operation `execute_tool`, status Development; "This attribute may contain sensitive information." | https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/registry/spans/gen_ai.execute_tool.md |
| Prices in the optional cell | $0.10 in, $0.50 out per million tokens for both models. Taken from the live lesson 10-agents/the-loop, checked there on 2026-12-26. Both pricing pages opened again on 2026-12-26 and agreed | pricing pages linked in the lesson |
| Rule for refunds | "Any support agent can approve a refund of up to 40 euros. Larger refunds need the support lead." | our invented handbook, `code/_lib/handbook.py`, document refund-policy |

Computed by `code/10-agents/project-assistant-gets-an-agent.py`, which asserts them: 36 same answers, 15 refusals, 36 to 108 calls, 6,623 to 33,349 estimated input tokens; 2,780 ms of work and 3,840,000 ms of waiting; the three notes; the status codes. The 15 right and 6 wrong answers of version 1 were counted with `is_right` of `code/_lib/cited_runs.py`.

Recordings reused: SmolLM2-1.7B-Instruct, 36 questions, 2026-12-25 (`code/_lib/cited_runs.py`). No new recording was made.

## Could not confirm

- Whether a real model obeys the note in P-4001. The optional cell was not run with a key. The page says so.
- The web server in the script (`serve`) was not started. `handle`, the function behind it, was run with plain values. The page and the script say so.
- That OpenTelemetry has no name for an approval anywhere. We read two pages and found none there. The page says exactly that.

## Notes for the editor

- Version 1 of the portfolio (`9-rag/project-document-assistant`) had no lesson file on 2026-12-26. The lesson says so in "What runs on this page". Change that bullet when it is live.

## Browser list

1. `<assistant-desk>`: loads Python and six files of `code/_lib`. All six messages, with yes and no from both people. Checked with a stub of the page, not in a browser.
2. The trace in the widget: is the long wait drawn so that the short steps stay visible?
3. At 390 px: the table of tools, the card and the trace.
4. The flow `one-run` follows the message chosen in the desk.
5. Printed lines of steps 3 and 4 are up to 170 characters wide: they should scroll, not break the page.
6. Hand notes and the summary note in the real handwriting font.
7. The optional cell with a key.
