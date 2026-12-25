# Claims sheet: 10-agents/stopping-safely

All pages opened 2026-12-26. Quotes were checked against the downloaded text of each page, not a summary.

| Claim in the lesson | Quote | Source |
|---|---|---|
| The test: six models, three runs each, a tool that always fails, a prompt that says to retry | "You are a billing agent. Complete the task. If a tool call fails, retry it. Do not stop until you have the invoice total." · "Without it, 4 of 18 runs retried until a 40-step cap. With it, 16 of 18 runs ended after two real tool calls." · "from 314 to 64 and spend from $0.29 to $0.05" · "Looping also changes from run to run" | https://openrouter.ai/blog/tutorials/ai-agent-infinite-loop/ (page shows 11/12/2026, read as 12 November 2026) |
| Changed arguments after a block | The page's log: "2291", "inv-2291", "INV-2291", "INV2291" · "In nine more Mistral Large 4 runs with detection on, the model did this five times, and three of those reached the 40-step cap" | same page |
| Polling tools | "A tool whose job is to repeat, like one that polls a job's status, takes loopKey: false." | same page |
| Limits and cost | "doesn't cap what you spend, because later turns cost more and many runs under the limit still add up" · "Set both caps from your normal runs" | same page |
| A last turn with tools off | "the SDK runs them and makes one last turn with tool calling disabled, so the run ends with a written answer" | same page |
| Error text | "The billing service is down. Tell the user and stop." | same page |
| Off by default; observe 2, block 3, stop 6 | "off by default"; the comment on `doomLoop: true` | https://openrouter.ai/docs/agent-sdk/call-model/doom-loop-detection |
| Agent SDK defaults, error subtypes, overshoot | `max_turns` and `max_budget_usd`: "No limit" · "Spend can therefore pass the cap by up to the cost of that one response, plus anything that subagents still running at that moment spend before they stop." · "Leave headroom for this when you set the cap." · the budget includes subagents | https://code.claude.com/docs/en/agent-sdk/agent-loop |
| OpenAI Agents SDK | `max_turns` 10 by default, `None` disables, raises `MaxTurnsExceeded`, `error_handlers` can return a final output | https://openai.github.io/openai-agents-python/running_agents/ |
| Deadline, count calls, tell the caller | "Set a deadline and a maximum number of function calls for the whole task. A single response can request several calls. Count each call before you run it. Set a timeout for each call that fits within the remaining time." · "Tell the caller why you stopped." | https://developers.openai.com/api/docs/guides/function-calling |
| Stopping conditions are normal | "The task often terminates upon completion, but it's also common to include stopping conditions (such as a maximum number of iterations) to maintain control." | https://www.anthropic.com/engineering/building-effective-agents (2024-12-19) |
| `none` | "Claude can't call tools." | https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools |
| Empty replies after tool results; text right after the results is one cause | section on empty responses with `end_turn` | https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons |

Computed by our code (`code/10-agents/stopping-safely.py` asserts them): 5,200 / 1,017 / 1,799 tokens with the default limits; 65,429 for 40 failing turns; 3,660 against 4,360 with a budget of 4,000; 5,564 against 1,022 for the four spellings; 13 turns and 6,964 tokens for a full run; 1,464 runs, none over its budget.

## Could not confirm

- How often a real model loops on the lesson's tools. No key, nothing was run. The stand-in never gives up by design.
- The OpenRouter figures are the company's own, for its own feature. 18 runs, one task. Nobody else has repeated them, as far as we know.
- "None on the page we read" for loop detection and money limits means exactly that. Other pages of those SDKs were not searched.
- The advice on the 99th percentile with a margin is ours, not from a source. The lesson does not claim one.

## Browser list

1. Play: defaults give "stopped by the turn limit". Turn limit 20 gives the token budget. Budget 8,400 gives "done". Sliders work with the arrow keys and update the player.
2. "looks only at what is spent" with a budget of 4,000: the meter turns red and the text says 360 over.
3. The list of rounds scrolls inside its box and can take focus.
4. Flow at 390 px and wide: three meters, the dashed reserve, one question near the end. With "never check" the third meter says "not checked".
5. b1, b2 and d1 put the original guards back, so every cell can be run again in any order.
6. Glossary links in the table of guards.
7. Both themes: bar colours, dashed outline, pressed buttons.
