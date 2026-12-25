# Claim and link check: 8-building/tool-calling

Stage 4, 2026-12-25. Pages read in the preview browser (Anthropic docs as `.md` text, OpenAI's function calling guide and model page, both Anthropic posts, Block's post), plus web fetch for OpenAI's pricing page and API reference. No other file was changed.

## Must fix

1. **The lesson says Block's rule is absolute. The post allows the exception.**
   - Text (lesson, "A gate for tools that change things"): "a tool that only reads, or a tool that only changes, and never one that does both."
   - Evidence, https://engineering.block.xyz/blog/blocks-playbook-for-designing-mcp-servers : "If your workflow truly needs both read and write in one tool, that's okay, just document it clearly and validate inputs." and "Don't: If possible, don't mix read and write operations in the same tool."
   - Suggested: "a tool that only reads, or a tool that only changes. Block asks authors to avoid mixing the two where they can, and to document it clearly when they cannot."

2. **The Block card states a history and a motive that the post does not.**
   - Text (`content/wild.json`, `block-one-risk-level-per-tool`, `surprise`): "The permission model shaped the tool list. The split that survived two redesigns was not by feature. It was reading against changing, because that is the line a person approving a request can judge."
   - Evidence, same URL: the read/write split of the Linear server appears only in the latest version (it did not survive two redesigns: v1 mirrored the API, v2 consolidated read-only tools by feature). The post explains the Linear redesigns by workflow: "Bottom-up design: Tools simply mirrored API endpoints" and "Painful for LLM workflows: Asking questions like 'what issues is bob@example.com working on' still had the same problems". The risk-level rule is in a separate section on permissions, and the post does not say it shaped Linear's two tools.
   - Suggested: "The last version splits by reading against changing, not by feature. That matches a rule the same post gives for permissions: 'each tool should stick to a single risk level'. The post does not say the rule is why Linear ended there; its Linear section talks about cutting the number of calls. They add: …"
   - The same motive is in the exam rubric, 11(b) ("The reason is permission"). Suggested: "The post's permission rule gives the reason to split reading from changing".

3. **The forced tool use statement is mislabelled as our inference, and it drops a condition that returns an error.**
   - Text (Right now box): "That older models and Claude Haiku 5.5 accept forcing is our reading of the same page. <claim-tag kind="inferred">"
   - Evidence, https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools : "Other models accept forced tool use. It works with adaptive thinking but returns an error with manual extended thinking (`thinking: {type: "enabled"}`)."
   - So the page states it (it does not name Haiku 5.5; "other models" covers it), and a reader on an older model with manual extended thinking still gets an error.
   - Suggested: "The same page says other models, which include Claude Haiku 5.5, accept forcing, except with manual extended thinking (`thinking: {"type": "enabled"}`), which returns an error." Tag: documented.
   - The What's new entry needs the same condition (item 4).

4. **What's new candidate (claims sheet).**
   - Text: "Older models and Claude Haiku 5.5 still accept it." with `"date": "2026-12-25"`.
   - Missing the extended thinking condition (item 3).
   - The change is not new on 25 December. https://platform.claude.com/docs/en/release-notes/overview.md lists it under September 1, 2026 (Fable 5.1 and Mythos 5.1), September 22 (Opus 5.5) and September 28 (Sonnet 5.5).
   - Suggested `what`: "Since September 2026, starting with Claude Fable 5.1, Anthropic's newer Fable, Mythos, Opus and Sonnet models return a 400 error for tool_choice of type any or tool: Fable 5.1 and 5.2, Mythos 5.1 and 5.2, Opus 5.5 and 5.6, Sonnet 5.5 and 5.6. Anthropic's docs, read on 25 December 2026, say other models accept it, though not together with manual extended thinking. …" Use the date the orchestrator's rule intends (date of change, or say plainly that 25 December is the date read).

## Should fix

1. **"The next request is rejected" is not sourced for OpenAI.**
   - Text (duty table): "The next call to the API is rejected". Interview answer: "Both vendors require it: the next request is rejected when a request has no result." Same in exam rubric 2(c), and in the claims sheet's widget reveal.
   - Evidence: Anthropic gives the error text "tool_use ids were found without tool_result blocks immediately after" (handle-tool-calls). OpenAI's guide says only "If you continue the conversation, return a result for each call." and names no error. Community reports of "No tool output found for function call" exist, but no official page was found.
   - Suggested: "Both vendors' docs ask for it, and Anthropic documents the error you get otherwise." Table: "Anthropic rejects the next call".

2. **Strict mode: a silent failure on the current Claude models is left out.**
   - Text (Go deeper): "It adds that 'in rare cases' a reply stops with `schema_enforcement_failed`".
   - Evidence, https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use : "A strict tool call might not match its schema or might name a client tool that isn't in the request. On models later than Claude 5.5, the response can then hold fewer tool calls than you expect, with no error. In rare cases, it stops with `schema_enforcement_failed`."
   - Suggested addition: "It also says that on models later than Claude 5.5 such a reply can simply hold fewer requests than you expect, with no error."
   - Interview answer "vendors document rare cases where it fails": only Anthropic's page is cited. Say "Anthropic documents".

3. **OpenAI strict mode has requirements this lesson's own schemas do not meet.**
   - Text (step 2): "Both vendors can hold the model to your schema while it writes, with `strict: true` on the definition."
   - Evidence, https://developers.openai.com/api/docs/guides/function-calling : "`additionalProperties` must be set to `false` for each object … All fields in `properties` must be marked as `required`." and "If you send `strict: true` and your schema does not meet the requirements above, the request will be rejected".
   - Both `get_weather` (optional `unit`, no `additionalProperties`) and `send_email` (no `additionalProperties`) would be rejected.
   - Suggested addition (here or in the table row): "OpenAI's strict mode also needs `additionalProperties: false` and every field listed as required, so the schemas on this page would need that change first."

4. **The lesson does not say early enough that "OpenAI" means the Responses API.**
   - Text (step 1 and "The idea"): "OpenAI: the request is a function_call item with a call_id". Only the Right now table names the Responses API. Chat Completions uses different field names, and the guide says it shows "the Responses API and Chat Completions integrations".
   - Suggested, in "What runs on this page": "The OpenAI example is in the format of its Responses API. Its older Chat Completions API spells the same things differently."

5. **"Newest Claude models" is wider than the list.**
   - Text: "Forcing a tool is refused by the newest Claude models." and "On Anthropic's newest models this is refused". Claude Haiku 5.5 is a current 5.5 model and is not on the list.
   - Suggested: "by most of the newest Claude models" or "by the newest Fable, Mythos, Opus and Sonnet models".

6. **Anthropic company card stretches two details** (`content/wild.json`, `anthropic-tool-testing-agent`).
   - `built`: "They report it tested each tool 'dozens of times'". Post: "By testing the tool dozens of times" (about the one flawed tool in the example). Suggested: "They report that by testing the tool 'dozens of times' it 'found key nuances and bugs'."
   - `surprise`: "Nothing in the tools' code changed." The post does not say this. It says the agent "rewrites the tool description to avoid failures". Suggested: "What the post reports changing is the description, not the code."
   - URL: https://www.anthropic.com/engineering/multi-agent-research-system

7. **Absolute sentence.** "The text that describes your tool is the only thing the client ever reads about it". The model also gets the name, the schema, any system prompt, and the results and errors (the lesson itself says error text is prompt text). Suggested: "Before its first call, all the model knows about your tool is what you wrote: the name, the description, the schema and anything in the system prompt."

8. **Claims with no source.**
   - "Many payment and messaging APIs accept such a key from the caller". Suggested: "Payment APIs often accept such a key from the caller".
   - "a mismatched reply on a queue usually fails to parse". No source, and doubtful when both replies have the same shape. Suggested: "on a queue a mismatched reply often fails to parse when the message types differ".

9. **Guessing a missing argument.** "Anthropic's docs describe a real model doing something close to it: … Claude 'might guess values you didn't supply'". The page says "Claude (particularly Claude Sonnet) might guess values you didn't supply" and that Claude Opus "is much more likely to recognize that a parameter is missing and ask for it". Suggested: "Anthropic's docs warn of something close to it: … Claude (particularly Claude Sonnet) 'might guess values you didn't supply'".

10. **`broken_rules` attribution.** "It tests what both vendors document: a result for every request, none for an id nobody asked for, and no id answered twice." The pages document one result per request. The other two rules follow from that but are not stated. Suggested: "It tests what follows from 'one result for each request', which both vendors document: …".

11. **A resource blurb that points at another lesson** (`content/resources.json`, `anthropic-writing-tools-for-agents`, shown in this lesson's list): "What to do after Experiment 2: how to name, describe and test tools…". Here Experiment 2 is "the same reply twice". Suggested: "How to name, describe and test tools so that a model chooses them correctly. Module 10 builds on it." (Its `lessons` list also does not name this lesson; the same is true of `anthropic-handle-tool-calls` and `openai-function-calling-guide`.)

12. **Small.** The writing-tools post is now titled "Writing effective tools for AI agents — with agents"; the front matter and resource say "Writing effective tools for agents". Date 2025-09-11 is correct.

13. **Optional upgrade.** "no flag. The text says it <inferred>" can be marked documented: OpenAI's API reference (https://developers.openai.com/api/reference/resources/responses/methods/create) lists `function_call_output` with `output`, `type`, `id`, `call_id`, `caller`, `name`, `namespace` and `status`, and no error field. (Read through the fetch tool's extract of the first part of the page.)

## Could not open or check

- Every link, front-matter source, resource and case-study source opened.
- No real API call was made, so what either API does with a missing or mispaired result was not tested.
- The widget (`widgets/`) and in-browser cell checks are not part of this stage. No tests were run.

## Checked and correct

- **Anthropic example JSON**: matches field by field (`msg_01Aq9w938a90dw8q`, `claude-opus-5-6`, `stop_reason`, `role`, both content blocks, `toolu_01A09q90qw90lq917835lq9`, input).
- **OpenAI three-call sample**: all ids, names and argument strings match, `Bogotá` included.
- **Weather "simple" definition, good and poor `get_stock_price` definitions**: match.
- **Result order and grouping**: immediately after, results first, one user message, separate messages "Wrong", "teaches" quote.
- **Errors**: `is_error`, the ConnectionError text, not-run calls, dependent calls, the system prompt sentence.
- **Parallel switches**: `disable_parallel_tool_use` inside `tool_choice`; `parallel_tool_calls: false` as a request field ("zero or one").
- **Tool choice spellings** for both, in Responses shape (not mixed with Chat Completions), `allowed_tools`, cache sentences.
- **Refusing models list**: matches, "regardless of thinking settings".
- **Token cost**: 286 (Haiku 5.5) and 285 (Opus 5.6) for auto/none; 100 and 200 per input example; 188, 47, 155 reproduce from the library; 474; $47.40.
- **Prices**: Haiku 5.5 $0.10/$0.50 (prompts up to 100,000 tokens), GPT-6 Luna $0.10/$0.50; Luna is the cheapest on OpenAI's pricing page. $0.0035 arithmetic holds on the stated assumptions.
- **All other quotations** from both vendors' docs, the 25,000-token sentence, the 40% and the Block numbers ("more than 60", "30+ tools", "4-6 tool calls", two tool names, three permission levels).
