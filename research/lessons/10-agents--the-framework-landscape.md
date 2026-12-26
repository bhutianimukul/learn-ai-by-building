# Claims sheet: 10-agents/the-framework-landscape

All pages opened 2026-12-26. Quotes were read in the downloaded text of the page or source file.

| Claim in the lesson | Quote | Source |
|---|---|---|
| smolagents: 598 and 1,380 words | Counted: the value of `system_prompt` in `toolcalling_agent.yaml` (YAML key and indent left out) is 3,778 characters and 598 words, in `code_agent.yaml` 1,380 words, as shipped, before the tools are filled in | https://github.com/huggingface/smolagents/tree/v1.26.2/src/smolagents/prompts |
| smolagents: one more call at the limit | `if not returned_final_answer and self.step_number == max_steps + 1: final_answer = self._handle_max_steps_reached(task)`, which calls `provide_final_answer` and so the model | https://github.com/huggingface/smolagents/blob/v1.26.2/src/smolagents/agents.py |
| smolagents: the instruction | "An agent tried to answer a user query but it got stuck and failed to do so. You are tasked with providing an answer instead." | prompts/toolcalling_agent.yaml |
| smolagents: plain output by default | "return_full_result (`bool`, default `False`)" · `state = "max_steps_error"` · "max_steps (`int`, default `20`)" | agents.py |
| smolagents: retry advice | "Now let's retry: take care not to repeat previous errors! If you have retried several times, try a completely different approach." · "Please try again or use another tool" | memory.py, agents.py at v1.26.2 |
| smolagents: description of arguments | "A description, that includes an 'Args:' part where each argument is described" | https://huggingface.co/docs/smolagents/guided_tour |
| Strands: no default limit | "No limit applies unless you pass one, so the agent keeps going until the model stops requesting tools" | https://strandsagents.com/docs/user-guide/sdk/agents/agent-loop/ |
| Strands: at the limit | "the loop stops at the next turn boundary with a corresponding `stop_reason` (e.g. `"limit_turns"`); no exception is raised" | agent.py at python/v1.71.0 |
| Strands: tool errors | `"content": [{"text": f"Error: {error_type} - {error_msg}"}]` | decorator.py at python/v1.71.0 |
| Strands: no system prompt of its own | "system_prompt: … If None, the model will behave according to its default settings." | agent.py at python/v1.71.0 |
| Strands: default model | "Amazon Bedrock is the default provider" | https://strandsagents.com/docs/user-guide/sdk/quickstart/python/ |
| AutoGen | "Project archived and no longer maintained" · "not providing bug fixes, security fixes, new features, or support" | https://github.com/microsoft/autogen |
| Semantic Kernel | "Semantic Kernel is now Microsoft Agent Framework!" (a link in the original) | https://github.com/microsoft/semantic-kernel |
| LlamaIndex | "our primary focus has shifted towards LlamaParse, along with liteparse and our benchmarking efforts" · "our enterprise platform for agentic OCR, parsing, extraction, indexing and more" | https://github.com/run-llama/llama_index |
| Telemetry | Agno: "Agno sends a telemetry event per agent". CrewAI: "CrewAI uses anonymous telemetry", "NO data is collected concerning prompts" with an exception for `share_crew` | the two READMEs |
| The other descriptions | From the README of each project, linked under the table | |
| Versions, dates, release counts, majors | JSON of pypi.org and registry.npmjs.org, read 2026-12-26. Stable versions only, not yanked, 28 September to 26 December 2026. "Latest" is the version the registry names | 17 packages, listed in code/_lib/framework_trial.py |

## Simplified in the stand-ins

- The smolagents system prompt is cut to its first sentence. Roles, call ids, "New task:" and "Observation:" labels are left out.
- The Strands stand-in returns an empty text at the limit. We did not check what the text of the real result is.

## Could not confirm

- The two real programs were not run. Imports, names and options were compared with the docs and source only.
- Time travel, durability and quality of any framework in the table. No claim is made.
- The five time slots of "the hour" are our suggestion, and the page says so. Nobody timed them.

## Browser list

1. `<framework-trial>`: at 390 px the author label sits above the text. The long error text of smolagents wraps.
2. The flow `framework-requests`: six rows for smolagents. The labels are cut with "…" and stay in their boxes, wide and narrow.
3. The accent colour of the added text in the light theme.
4. The big table scrolls inside its box at 390 px.
5. `ast` and `copy.deepcopy` in the browser's Python.
