# Claims sheet: 10-agents/tool-design-names-and-descriptions

Written 2026-12-26. All pages opened that day. Doc pages were read as raw Markdown (address with `.md`), posts as the page's own text.

## Where the numbers come from

Every score in the lesson, note and exam is computed by `code/_lib/tool_choice.py` with the word matcher, a stand-in we wrote. No model was run and no key was used. The shop, the six tools, the 20 tasks and the 10 fresh tasks are ours. The fresh ten were written in the same sitting as the 20, before any description was rewritten, and neither set nor the rewritten texts were changed after the first score.

11, 15, 18 of 20 (as found, one description, both tools and names) · experiment 1: 13 · experiment 2: 13 first, 18 last · 30 requests: 15 to 25, one risky miss, two broken · fresh: 4, 7, 7 · pasted words: 20 · tokens (JSON ÷ 4): 383, 482, 504, 558 · course stand-in in the live cell: 15 and 19.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Descriptions matter most | "This is by far the most important factor in tool performance." "Aim for at least 3–4 sentences for each tool description, more if the tool is complex." "When it should be used (and when it shouldn’t)" | https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools |
| Names | "Must match the regex `^[a-zA-Z0-9_-]{1,128}$`." "prefix names with the service (for example, `github_list_prs`, `slack_send_message`)" | same |
| Merging | "Consolidate related operations into fewer tools." with `create_pr`, `review_pr`, `merge_pr` and an `action` parameter | same |
| The prompt template | "Here are the functions available in JSONSchema format:" | same |
| Overlap | "When tools overlap in function or have a vague purpose, agents can get confused about which ones to use." | https://www.anthropic.com/engineering/writing-tools-for-agents (2025-09-11) |
| Prefix or suffix | "non-trivial effects on our tool-use evaluations. Effects vary by LLM" | same |
| New hire; insiders' knowledge | "how you would describe your tool to a new hire on your team"; "specialized query formats, definitions of niche terminology, relationships between underlying resources" | same |
| Held-out sets | "We relied on held-out test sets to ensure we did not overfit" | same |
| Several valid paths | "because there might be multiple valid paths to solving tasks correctly, try to avoid overspecifying" | same |
| `schedule_event` in place of three tools | "Instead of implementing a list_users, list_events, and create_event tools, consider implementing a schedule_event tool" | same |
| Web search and 2025 (wild card) | "we identified that Claude was needlessly appending 2025 to the tool’s query parameter, biasing search results and degrading performance (we steered Claude in the right direction by improving the tool description)" | same |
| Similar names fail | "The most common failures are wrong tool selection and incorrect parameters, especially when tools have similar names like notification-send-user vs. notification-send-channel." | https://www.anthropic.com/engineering/advanced-tool-use (2025-11-24) |
| 55k tokens; 30 to 50 tools; what is searched; regex and BM25 | "can consume ~55k tokens in definitions before Claude does any work"; "degrades once you exceed 30–50 available tools"; "searches your tool catalog (including tool names, descriptions, argument names, and argument descriptions)" | https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool |
| OpenAI's advice | "Can an intern/human correctly use the function given nothing but what you gave the model?" · "Use the system prompt to describe when (and when not) to use each function." · "Aim for fewer than 20 functions available at the start of a turn … just a soft suggestion" · "Combine functions that are always called in sequence." · "Include requests that need no function calls." · "Adding examples may hurt performance for reasoning models" · "injected into the system message in a syntax the model has been trained on" · "shortening descriptions where possible" | https://developers.openai.com/api/docs/guides/function-calling |
| Prices | Claude Haiku 5.5, prompts up to 100,000 tokens: $0.10 in, $0.50 out; 286 tokens added for `auto` or `none` | https://platform.claude.com/docs/en/about-claude/pricing |
| Prices | GPT-6 Luna: $0.1 in, $0.5 out per million | https://developers.openai.com/api/docs/models/gpt-6-luna |

"In the order we would try them" (remove, merge, split, rewrite) and "a rename is a breaking change" are our engineering advice, not quoted.

## Could not confirm

- What any Claude or GPT model scores on these 20 requests. Not run.
- Whether a model breaks ties by position in the list. The lesson says it makes no claim.
- OpenAI's allowed characters for names: not on the page read, and the table says so.
- When and in which model the web search problem happened: the post does not say. The card says so.

## Browser list

- `<tool-picker>`: edit the description of `get_data` and see the score change; an invalid name shows the message and keeps the last valid name; pressing a miss selects that request; the six tool buttons work by keyboard.
- 390 px: tool rows become two lines, the long names wrap, the select shows a cut request.
- Flow `tool-choice`: follows edits and the selected request; the question lists seven choices; the last step's 20 cells at 360 wide; both themes; reduced motion.
- The hand note "what the model sees" beside the catch-up card.
- The live cell without a key shows 15 and 19, and with a key it makes 40 calls one after another (watch the 120-second limit per answer, and Stop).
