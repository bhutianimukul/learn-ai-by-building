# Claims sheet: 10-agents/the-loop

All pages opened 2026-12-26. Quotes were checked against the downloaded text of each page, not a summary.

| Claim in the lesson | Quote | Source |
|---|---|---|
| Loop keyed on the stop reason | "The canonical shape is a `while` loop keyed on `stop_reason`" · "The loop exits on any other stop reason … At that point, Claude has either produced a final answer or stopped for another reason that your application should handle." | https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works |
| Append the reply unchanged; one result per request, failed ones too | "add the response's `content` unchanged as an `assistant` message" · "one `tool_result` block for each `tool_use` block in that content, even if the tool failed" | https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls |
| Results at once, first, nothing between | "Tool result blocks must immediately follow their corresponding tool use blocks in the message history." · "the `tool_result` blocks must come FIRST in the content array" | same page |
| Error text of the 400 | "tool_use ids were found without tool_result blocks immediately after" | same page |
| Errors should instruct | "include what went wrong and what Claude should try next" | same page |
| Stop reason table; pause_turn: send back with no new user message; empty end_turn after tool results | quick reference table; "Send the assistant content back to continue."; "This typically occurs when Claude determines that the assistant turn is complete, particularly after tool results." | https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons |
| Ground truth from tools | "it's crucial for the agents to gain "ground truth" from the environment at each step (such as tool call results or code execution) to assess its progress" | https://www.anthropic.com/engineering/building-effective-agents (2024-12-19) |
| Agent SDK loop and its turn | "Claude continues calling tools and processing results until it produces a response with no tool calls." · "A turn is one pass through the loop" | https://code.claude.com/docs/en/agent-sdk/agent-loop |
| Codex: prefix, no stored list, its turn | "the old prompt is an exact prefix of the new prompt. This is intentional" · "Codex does not use it today, primarily to keep requests fully stateless and to support Zero Data Retention (ZDR) configurations" · "The journey from user input to agent response … is referred to as one turn of a conversation" · "Cache hits are only possible for exact prefix matches within a prompt." | https://openai.com/index/unrolling-the-codex-agent-loop/ (2026-01-23) |
| Reasoning items go back | "any reasoning items returned in model responses with tool calls must also be passed back with tool call outputs" | https://developers.openai.com/api/docs/guides/function-calling |
| Stored list is still billed | "Even when using `previous_response_id`, all previous input tokens for responses in the chain are billed as input tokens in the API." | https://developers.openai.com/api/docs/guides/conversation-state |
| Prices in the optional cell | Claude Haiku 5.5 up to 100,000 tokens: $0.10 in, $0.50 out per MTok. gpt-6-luna: $0.1 in, $0.5 out per 1M | https://platform.claude.com/docs/en/about-claude/pricing · https://developers.openai.com/api/docs/models/gpt-6-luna |

Computed by our code (code/10-agents/the-loop.py asserts them): calls send 1, 3, 5, 7 messages; 4 tool runs; 190, 374, 488, 596 tokens in (4 characters to a token), sum 1,648; 3 calls with "Error: failed"; swapped ids give "search is worse" with no rule broken.

## Could not confirm

- What a real model does with these tools. No key. The optional cell was not run.
- Whether Codex still avoids `previous_response_id` in December 2026. The lesson dates the statement.
- "Can the provider keep the list" at Anthropic: written as "not on the pages we read".

## Browser list

1. Play: Ask, then "When did it start?", then Start a new list. Focus goes to the box. Switches change the list at once.
2. A list refused by the API ("only the text"): the Ask button is disabled and the message says why.
3. Flow at 390 px and wide: 15 steps for the checkout question, two questions asked, red packet for the failed tool. A session of three questions draws only the newest 8 messages.
4. Message rows open with Enter and Space. JSON scrolls sideways inside its box.
5. b1 and b2 cells put the original function back, so running them twice gives the same output.
6. Optional cell without a key prints one line and makes no request.
7. Both themes: pressed buttons and red outlines are readable.
