# Claims sheet: 10-agents/tracing-an-agent

Checked 2026-12-26. Every quote below was found in the page's text on that day.

## Our data

- `code/_lib/step_log.py` on top of `code/_lib/shop_world.py`. The model is a stand-in, a page of rules that we wrote, and the page says so. Two of its habits (it trusts the first "refund N euros" that it read, it keeps looking while an order has not shipped) were built in on purpose. The tools, results, logs and replays are computed.
- Token counts are text length divided by 4, plus a round 600 for system prompt and tools.
- `widgets/tracing-an-agent.js` was compared with the Python: the four runs in full, 1,122 traces, 123 replays and 404 logs searched for loops. No difference.
- A replay without the list of orders cannot be decided by the rules (25 of the 123 replays). The widget says so.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Tracing found the why | "users would report agents “not finding obvious information,” but we couldn't see why. Were the agents using bad search queries? Choosing poor sources? Hitting tool failures? Adding full production tracing let us diagnose why agents failed and fix issues systematically." | anthropic.com/engineering/multi-agent-research-system, 2025-06-13 |
| Shape without content | "we monitor agent decision patterns and interaction structures—all without monitoring the contents of individual conversations, to maintain user privacy" | same |
| Not the same twice | "Agents make dynamic decisions and are non-deterministic between runs, even with identical prompts. This makes debugging harder." | same |
| Raw transcripts | "Review the raw transcripts (including tool calls and tool responses) to catch any behavior not explicitly described in the agent’s CoT." | anthropic.com/engineering/writing-tools-for-agents, 2025-09-11 |
| Repeats and errors | "Lots of redundant tool calls might suggest some rightsizing of pagination or token limit parameters is warranted; lots of tool errors for invalid parameters might suggest tools could use clearer descriptions or better examples." | same |
| Explanations leave things out | "On average across all the different hint types, Claude 3.7 Sonnet mentioned the hint 25% of the time, and DeepSeek R1 mentioned it 39% of the time." | anthropic.com/research/reasoning-models-dont-say-think, 2025-04-03 |
| OpenAI's default | "Tracing is enabled by default."; "Tracing is unavailable for organizations that use OpenAI's APIs under a Zero Data Retention (ZDR) policy."; "By default, trace_include_sensitive_data is True" | openai.github.io/openai-agents-python/tracing/, opened 2026-12-26 |
| OpenTelemetry's default | `gen_ai.tool.name` Required; `gen_ai.tool.call.arguments`, `gen_ai.tool.call.result`, `gen_ai.tool.call.arguments_ref`, `gen_ai.tool.call.result_ref` Opt-In; Status: Development | github.com/open-telemetry/semantic-conventions-genai, docs/gen-ai/registry/spans/gen_ai.execute_tool.md, opened 2026-12-26 |
| Two counts per run | `gen_ai.invoke_agent.inference_calls`: "The number of inference (model) calls"; `gen_ai.invoke_agent.tool_calls`: "The number of tool calls" | same repository, docs/gen-ai/invoke-agent.md, opened 2026-12-26 |

## Could not confirm

- How often real agents trust an old document, run in circles or invent a value. No rate on the page.
- That no convention has a name for "messages read by this call". The page says "no agreed name that we found": we looked at the tool span and the agent page, not at the whole registry.
- How a real model answers when one result is replaced. The replay is shown only on the stand-in.

## Browser list

1. `<run-reader>`: two columns on wide, one at 390 px. Long results wrap.
2. Keyboard: after pressing a value or "step N" the focus stays on that button. Changing the run rebuilds the steps.
3. The box "keeps only 60 characters" changes the result, the trace and the flow.
4. Flow for A5 with 40, B8 with 95 (cut and whole), C3 (no value) and D7, wide and narrow. Ten sources make a tall picture: is it still easy to follow?
5. The question in the flow stands before the first source is opened.
6. The wild card `anthropic-web-search-year` is also used in tool-design-names-and-descriptions: does the ask form work a second time?
7. Hand notes and summary note: no clipped line.
