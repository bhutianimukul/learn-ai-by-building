# Claims sheet: 8-building/tool-calling

Stage 1, written 2026-12-25. Every page below was opened on that date.

**How the pages were read.**

- Anthropic's doc pages were fetched as Markdown (the address with `.md` added) and came back as the raw page text. The Anthropic quotations below were copied from that text.
- OpenAI's function calling guide gave only a model-written extract through the fetch tool (it refuses to quote more than about 125 characters). So it was opened in the preview browser at its `.md` address and the text was read from the page itself. The same for OpenAI's GPT-6 Luna page.
- The two Anthropic engineering posts and Block's post were opened in the preview browser and the passages read from the page.
- Nothing in this sheet was seen only as an extract.

## Where every tool request in the lesson comes from

No API key was used and no model was run for this lesson. The lesson says so near the top. There are three sources, and the lesson names the source wherever a request appears.

| Source | What it is | Where it is used |
|---|---|---|
| Anthropic's documented example | The JSON under "Example API response with a `tool_use` content block" on "Handle tool calls": one `tool_use` for `get_weather`, id `toolu_01A09q90qw90lq917835lq9`, input `{"location": "San Francisco, CA", "unit": "celsius"}`, with a text block before it and `stop_reason` `tool_use`. Copied exactly into `code/_lib/tool_calls.py` as `ANTHROPIC_RESPONSE`. | Step 1, step 4, Play |
| OpenAI's documented example | The JSON under "Sample response with multiple function calls" in the function calling guide: three `function_call` items (two `get_weather`, one `send_email`), each with an `id` (`fc_…`) and a `call_id` (`call_…`). Copied exactly as `OPENAI_OUTPUT`. | Predict, Play, steps 1 to 4, both experiments, Go deeper |
| The stand-in | The rule-based stand-in in `code/_lib/llm.py`. Used only in the optional live loop under "In real models". Always called the stand-in. | "Your dispatcher in a live loop" |
| Test inputs written by us | Bad arguments (`{"unit": "celsius"}`, `{"location": 75001}`, a tool named `delete_everything`) are written by us to test the reader's validator and are labelled as ours each time. They are never called a model's output. | Steps 2 and 3, checks |

The pinned local model `large` was **not** recorded. It would add nothing the documented examples do not show, and the lesson does not depend on it. No `model.lock` was taken.

**No runner recording either (decided after the orchestrator offered one).** No model over 200 MB was loaded on the laptop at any point. A recording of an open model with a tool-calling chat template would add one thing: the raw text such a model writes for a request, before any API turns it into JSON. It was not made, for two reasons. `tools/record.mjs` calls `apply_chat_template` with messages only and has no way to pass tool definitions, so the prompt would have to be typed by hand from the model's template, and a mistake there would make the "model's request" partly ours. And the lesson's steps do not need it: every cell runs on the two documented examples. If a later stage wants it, the place is a short Go deeper section, "What the request looks like before the API parses it", and the recorder needs a `tools` field on an item first.

Our own tools: `get_weather` is a dictionary lookup, `send_email` appends to a list. The weather definition is Anthropic's documented "simple tool definition", unchanged. OpenAI's sample calls `send_email` and never defines it, so that definition is ours and the lesson says so. The three temperatures (Paris 15, Bogotá 18, San Francisco 15) are the ones the vendors' own example answers use: OpenAI's "Final response" sample is `"It's about 15°C in Paris, 18°C in Bogotá, and I've sent that email to Bob."` and Anthropic's example result is `"15 degrees"`.

## Claims and sources

### Anthropic, "Handle tool calls"

https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls (undated page; opened 2026-12-25)

| Claim in the lesson | Quote |
|---|---|
| What a request holds | "`id`: A unique identifier for this particular tool use block. This is used to match up the tool results later." / "`name`: The name of the tool being used." / "`input`: An object containing the input being passed to the tool, conforming to the tool’s `input_schema`." |
| One result per request, failures included | "Add a `user` message with one `tool_result` block for each `tool_use` block in that content, even if the tool failed." |
| The assistant content goes back unchanged | "In a new request, keep the earlier messages and add the response’s `content` unchanged as an `assistant` message." |
| The result's fields | "`tool_use_id`: The `id` of the `tool_use` block that this result answers." / "`is_error` (optional): Set to `true` if the tool failed or the call was invalid." |
| Results come first and at once | "Tool result blocks must immediately follow their corresponding tool use blocks in the message history." / "In the user message containing tool results, the `tool_result` blocks must come FIRST in the content array. Any text must come AFTER all tool results." |
| The error you get otherwise | "If you receive an error such as “tool_use ids were found without tool_result blocks immediately after”, check that your tool results are formatted correctly." |
| A failed tool | "When a client tool fails or a call is invalid, send a `tool_result` block with `is_error` set to `true`. Claude might then call the tool again with a new `tool_use` block, so limit how many retries your loop allows." |
| Documented error text used in Play | `"content": "ConnectionError: the weather service API is not available (HTTP 500)"` with `"is_error": true` |
| Instructive errors | "Write instructive error messages. Instead of generic errors such as `"failed"`, include what went wrong and what Claude should try next (for example, `"Rate limit exceeded. Retry after 60 seconds."`)." |
| Invalid call | "If Claude’s attempted use of a tool is invalid (for example, missing required parameters), it usually means that there wasn’t enough information for Claude to use the tool correctly." and the example content `"Error: Missing required 'location' parameter"` |
| Tool results are untrusted | "Tool results often carry content from sources outside your control: webpages, inbound email, user uploads, third-party APIs. Treat that content as untrusted: an attacker who can influence it might embed instructions that try to redirect Claude (indirect prompt injection)." |
| No special role | "Unlike APIs that separate tool use or use special roles like `tool` or `function`, the Claude API integrates tools directly into the `user` and `assistant` message structure." |

### Anthropic, "Parallel tool use"

https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use

| Claim | Quote |
|---|---|
| Several requests by default | "By default, Claude may call multiple tools in a single response." |
| Order of running is yours | "How you run those calls is your decision. The API doesn’t prescribe an execution order: you can run the calls concurrently (`Promise.all`, `asyncio.gather`), sequentially in the order they appear, or in any combination that suits your tools." |
| Reads together, writes with care | "Independent, read-only operations are usually safe to run in parallel for lower latency. Tools with side effects, shared state, or ordering requirements might be better run sequentially." |
| Matching is by id | "Whichever strategy you use, return one `tool_result` for each `tool_use` block, all together in the next user message. Match each result to its call with `tool_use_id`, and put every `tool_result` block before any text content in that message." |
| A call you chose not to run | "If you choose not to run a particular call (for example, because you ran the batch sequentially and an earlier call failed), still return a `tool_result` for it with `is_error: true` and a brief explanation." Example content: `"Not executed: the preceding write_file call failed."` |
| One message, not several | "**Wrong:** a separate user message for each tool result" / "**Correct:** all tool results together in a single user message" and "This “teaches” Claude to avoid parallel calls." |
| Switching it off | "To turn it off, set `disable_parallel_tool_use: true` inside the `tool_choice` object. It is not a top-level request parameter." / with `auto`: "Claude calls at most one tool in each response" / with `any` or `tool`: "Claude calls exactly one tool." |
| Dependent calls in one batch | "If you run in parallel and a call fails because its prerequisite hadn’t completed, return `is_error: true` with the natural error message. Claude will reissue the call on the next turn." and the suggested system prompt line "Only batch tool calls that are independent of each other." |
| Measuring it | The page's own check: average `tool_use` blocks per message with tool calls, "Should be > 1.0 if parallel calls are working". |

**Not on this page:** a JSON example of a response with two `tool_use` blocks. The page shows only placeholders (`[tool_use_1, tool_use_2]`). That is why the lesson's three-call example is OpenAI's.

**Not stated on either vendor's page:** that the results may be listed in any order inside the message. Anthropic says to match by `tool_use_id`; OpenAI says to return an item per call "referencing" its `call_id`. The lesson says results are matched by id and keeps the order of the calls, and labels "order inside the message does not matter" as inferred.

### Anthropic, "Define tools"

https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools

| Claim | Quote |
|---|---|
| Name rule | "Must match the regex `^[a-zA-Z0-9_-]{1,128}$`." |
| Descriptions matter most | "**Provide extremely detailed descriptions.** This is by far the most important factor in tool performance." and "Aim for at least 3–4 sentences for each tool description, more if the tool is complex." The list: "What the tool does", "When it should be used (and when it shouldn’t)", "What each parameter means and how it affects the tool’s behavior", "Any important caveats or limitations". |
| Good and poor examples | The two `get_stock_price` definitions under "Example of a good tool description" and "Example poor tool description", copied exactly into `tool_calls.py` as `GOOD_TOOL` and `POOR_TOOL`. |
| The definitions become prompt text | "When you call the Claude API with the `tools` parameter, the API constructs a special system prompt from the tool definitions, tool configuration, and any user-specified system prompt." The page prints the template, which includes the line "Here are the functions available in JSONSchema format:". |
| Fewer, broader tools | "**Consolidate related operations into fewer tools.**" |
| Small results | "**Design tool responses to return only high-signal information.**" |
| Input examples cost tokens | "Each example adds input tokens: about 100 for an example with a few flat values and about 200 for one with nested objects." |
| Four choices | "**`auto`:** Claude determines whether to call a tool. This is the default when you provide tools." / "**`any`:** Claude must call one of the tools, and it picks which." / "**`tool`:** Claude must call the tool that you name." / "**`none`:** Claude can’t call tools. This is the default when you provide no tools." |
| Forcing is refused on the newest models | "Use an alternative to forced tool use on the following models, which return a 400 error for both types regardless of thinking settings: Claude Fable 5.2 and Claude Fable 5.1 / Claude Mythos 5.2 and Claude Mythos 5.1 / Claude Opus 5.6 and Claude Opus 5.5 / Claude Sonnet 5.6 and Claude Sonnet 5.5" and "Other models accept forced tool use." |
| What forcing does to the reply | "A forced response starts with the `tool_use` block. Claude writes no explanation first, even if you ask for one." and "Claude also skips thinking". |
| The alternative | "Ask for the tool in a `user` message … Claude might still answer without calling it, so check the response for a `tool_use` block." |
| Changing the choice and the cache | "With prompt caching, changing `tool_choice` … between requests invalidates the cached messages. Tool definitions and the system prompt stay cached." |
| Text beside a request | "Your code should treat these responses like any other assistant-generated text, and not rely on specific formatting conventions." |

### Anthropic, "Tool use with Claude" (overview) and "Pricing"

https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview · https://platform.claude.com/docs/en/about-claude/pricing

| Claim | Quote |
|---|---|
| What you pay for | "The additional tokens from tool use come from: The `tools` parameter in API requests (tool names, descriptions, and schemas) / `tool_use` content blocks in API requests and responses / `tool_result` content blocks in API requests" |
| The hidden system prompt | "When you use `tools`, the API also automatically includes a special system prompt for the model that enables tool use." Table rows: Claude Opus 5.6 "285 tokens" (auto, none; the any, tool cell is empty); Claude Haiku 5.5 "286 tokens" (auto, none) and "406 tokens" (any, tool); Claude Opus 4.7 "675 tokens" and "804 tokens". |
| A model may guess a missing argument | "Claude (particularly Claude Sonnet) might guess values you didn’t supply", with the example input `{ "location": "New York, NY", "unit": "fahrenheit" }` for the question "What’s the weather?". "This behavior is not guaranteed, especially for more ambiguous prompts and for less capable models." |
| When the model calls a tool | "It calls a tool when the request maps to that tool’s described capability and the answer isn’t already in context." |
| Prices | Claude Haiku 5.5 "(for prompts up to 100,000 tokens)": "$0.10 / MTok" input, "$0.50 / MTok" output. Claude Opus 5.6: "$4 / MTok" input, "$20 / MTok" output. |

### Anthropic, "How tool use works"

https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works

| Claim | Quote |
|---|---|
| The contract | "The model never runs anything on its own. It emits a structured request, your code (or Anthropic’s servers) runs the operation, and the result flows back into the conversation." |
| Like a typed interface | "Engineers with classical API experience can integrate tool use the same way they would any other typed interface: define the schema, handle the callback, return a result. The difference is that the caller on the other side is a language model choosing which function to call based on the conversation." |
| Your code is never seen | "Claude never receives your implementation; it only receives the schema you provided and the result you returned." |
| The loop's exits | "The loop exits on any other stop reason, such as `"end_turn"`, `"max_tokens"`, `"stop_sequence"`, or `"refusal"`." |
| Round trips cost time | "Every tool call is at least one extra round trip; for lightweight tasks the overhead can exceed the work." |

### Anthropic, "Strict tool use"

https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use

| Claim | Quote |
|---|---|
| Without it, types can be wrong | "Without strict mode, Claude might return incompatible types (`"2"` instead of `2`) or omit required fields, breaking your functions and causing runtime errors." |
| What it guarantees | "**Guarantees when the stop reason is `tool_use`:** Tool `input` strictly follows the `input_schema` / Tool `name` is always valid (from provided tools or server tools)" |
| When to run the calls | "Run the tool calls in a response only if the stream ends with `message_stop` and the stop reason is `tool_use`." |
| It can still fail | "In rare cases, it stops with `schema_enforcement_failed`. Discard such a response, and don’t run its calls." |

The lesson gives strict mode three sentences and points to 8-building/structured-output for how it works.

### OpenAI, "Function calling"

https://developers.openai.com/api/docs/guides/function-calling (undated; read in the browser at the `.md` address, 2026-12-25)

| Claim | Quote |
|---|---|
| The fields of a request | "The response `output` array contains an entry with the `type` having a value of `function_call`. Each entry with a `call_id` (used later to submit the function result), `name`, and JSON-encoded `arguments`." |
| Zero, one or several | "A response can include zero, one, or multiple function calls. Check your task limits before running each function. If you continue the conversation, return a result for each call." |
| The three-call sample | Under "Sample response with multiple function calls": ids `fc_12345xyz`/`call_12345xyz`, `fc_67890abc`/`call_67890abc`, `fc_99999def`/`call_99999def`; arguments `"{\"location\":\"Paris, France\"}"`, `"{\"location\":\"Bogotá, Colombia\"}"`, `"{\"to\":\"bob@email.com\",\"body\":\"Hi bob\"}"`. |
| The page's own loop | `args = json.loads(tool_call.arguments)` and the appended item `{"type": "function_call_output", "call_id": tool_call.call_id, "output": json.dumps(result)}`; and `raise ValueError(f"Unknown function: {name}")` in its `call_function`. |
| The result is a string you choose | "The result you pass in the `function_call_output` message should typically be a string, where the format is up to you (JSON, error codes, plain text, etc.). The model will interpret that string as needed." |
| No return value | "If your function has no return value (for example, `send_email`), return a string that indicates success or failure, such as `"success"`." |
| Tool choice | "**Auto:** (_Default_) Call zero, one, or multiple functions. `tool_choice: "auto"`" / "**Required:** Call one or more functions. `tool_choice: "required"`" / "**Forced Function:** Call exactly one specific function. `tool_choice: {"type": "function", "name": "get_weather"}`" / "**Allowed tools:** Restrict the tool calls the model can make to a subset of the tools available to the model." / "You can also set `tool_choice` to `"none"` to imitate the behavior of passing no functions." |
| Why allowed tools exists | "…but not modify the list of tools you pass in, so you can maximize savings from prompt caching." |
| Parallel switch | "The model may choose to call multiple functions in a single turn. You can prevent this by setting `parallel_tool_calls` to `false`, which ensures exactly zero or one tool is called." |
| Strict mode | "Setting `strict` to `true` will ensure function calls reliably adhere to the function schema, instead of being best effort. We recommend always enabling strict mode." |
| Definitions are billed | "Under the hood, functions are injected into the system message in a syntax the model has been trained on. This means callable function definitions count against the model's context limit and are billed as input tokens." |
| How many tools | "**Aim for fewer than 20 functions available at the start of a turn** at any one time, though this is just a soft suggestion." |
| Do not ask for what you know | "**Don't make the model fill arguments you already know.** For example, if you already have an `order_id` based on a previous menu, don't include an `order_id` parameter. Instead, define `submit_refund()` with no parameters and pass the `order_id` in your code." |
| The intern test | "**Pass the intern test.** Can an intern/human correctly use the function given nothing but what you gave the model?" |
| Enums | "**Use enums** and object structure to prevent invalid states. For example, `toggle_light(on: bool, off: bool)` allows for invalid calls." |
| Limits are yours | "Set a deadline and a maximum number of function calls for the whole task. A single response can request several calls. Count each call before you run it. Set a timeout for each call that fits within the remaining time." and "Your application enforces the limits for custom functions across turns." |
| Test it | "Check whether the model calls the expected functions with the right arguments. Include requests that need no function calls." |

**Inferred, and labelled so in the lesson:** that `function_call_output` has no error flag. The guide shows only `type`, `call_id` and `output` on it and says error codes go in the string. The API reference was not opened for this lesson.

### OpenAI, GPT-6 Luna

https://developers.openai.com/api/docs/models/gpt-6-luna : "Input | $0.1 | 1M tokens" and "Output | $0.5 | 1M tokens", "Standard rates for `gpt-6-luna` (short context)".

### Anthropic, "Writing effective tools for agents — with agents"

https://www.anthropic.com/engineering/writing-tools-for-agents (redirects to `/research/…`; "Published Sep 11, 2025")

- "When writing tool descriptions and specs, think of how you would describe your tool to a new hire on your team."
- "In particular, input parameters should be unambiguously named: instead of a parameter named `user`, try a parameter named `user_id`."
- "Even small refinements to tool descriptions can yield dramatic improvements."
- "if a tool call raises an error (for example, during input validation), you can prompt-engineer your error responses to clearly communicate specific and actionable improvements, rather than opaque error codes or tracebacks."
- "For Claude Code, we restrict tool responses to 25,000 tokens by default."

### In the wild

**Anthropic, "How we built our multi-agent research system"**, https://www.anthropic.com/engineering/multi-agent-research-system (redirects to `/research/…`), "Published Jun 13, 2025". Read in the browser.

- "Bad tool descriptions can send agents down completely wrong paths, so each tool needs a distinct purpose and a clear description."
- "We even created a tool-testing agent—when given a flawed MCP tool, it attempts to use the tool and then rewrites the tool description to avoid failures. By testing the tool dozens of times, this agent found key nuances and bugs. This process for improving tool ergonomics resulted in a 40% decrease in task completion time for future agents using the new description, because they were able to avoid most mistakes."
- "With MCP servers that give the model access to external tools, this problem compounds, as agents encounter unseen tools with descriptions of wildly varying quality."
- The post gives no baseline time, no number of tasks and no model for the 40%. The card says so. It is the company's own number.

**Block, "Block's Playbook for Designing MCP Servers"**, https://engineering.block.xyz/blog/blocks-playbook-for-designing-mcp-servers , "June 16, 2025", authors Salman Mohammed and Kalvin Chau. Read in the browser.

- "At Block, we have developed more than 60 MCP servers"
- "Tool names, descriptions, and parameters are treated as prompts for the LLM, so it's really important to have clear instructions."
- "Goose tools support three permission levels: Always Allow, Allow Once, and Denied. To help users make safe choices, each tool should stick to a single risk level—read-only (low risk) or non-read (higher risk). Tools that mix both make it harder for users to judge the risk accurately."
- "There's always a trade off between the number of tools and how simple permission management stays."
- "The most recent version of the Linear MCP consolidated even further, exposing two tools `execute_readonly_query` and `execute_mutation_query`, where each tool would directly take in a GraphQL query."
- The first version: "# all 30+ tools", and a question about one person's issues "would require anywhere from 4-6 tool calls".
- "Prefer actionable error messages that enable recovery by the agent, instead of vague prompt instructions like: "Don't return large files!"." and "In Goose's file reading tool, files over 400kB in size raise a tool execution error."
- The post gives no success-rate numbers. The card says "used in 2025".

## What's new entry (for the orchestrator to add after the claim check)

```json
{"date": "2026-12-25",
 "title": "Forcing a tool call is refused on the newest Claude models",
 "what": "Anthropic's tool docs, read on 25 December 2026, say that tool_choice of type any or tool returns a 400 error on Claude Fable 5.1 and 5.2, Mythos 5.1 and 5.2, Opus 5.5 and 5.6, and Sonnet 5.5 and 5.6. Older models and Claude Haiku 5.5 still accept it. The documented alternative is to leave tool_choice on auto, ask for the tool in the message, and check the reply.",
 "why": "Code that forces a tool to get structured output breaks when the model is upgraded. Use strict tool use or structured outputs for the shape, and check for a tool request in code.",
 "solidity": "Shipped",
 "lessons": ["8-building/tool-calling"],
 "source": {"title": "Anthropic: Define tools", "url": "https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools", "date": "opened 2026-12-25"}}
```

Whether Claude Haiku 5.5 accepts forced tool use is read from two places: it is not in the list of models that refuse, and the pricing table gives it a token count for "any, tool" (406). The page does not name it as accepting.

## Widget and flow spec

File: `widgets/tool-calling.js`. Two things: the custom element `<tool-wire>` and the flow `tool-round-trip`. The lesson uses them as:

```html
<tool-wire id="wire"></tool-wire>
<flow-player flow="tool-round-trip" input-from="#wire" title="One reply, call by call"></flow-player>
```

Everything is computed in the browser from the reader's choices. No model runs. The two starting replies are the vendors' documented examples and must be labelled on screen, above the JSON, exactly: **"Example from Anthropic's docs. Not a run of a model."** and **"Example from OpenAI's docs. Not a run of a model."** Once the reader has edited any arguments, the label changes to **"Edited by you."** until Reset.

### Data (the same as `code/_lib/tool_calls.py`; copy the values, do not retype them from memory)

- `ANTHROPIC_RESPONSE` and `OPENAI_OUTPUT`, exactly as in that file.
- Tools: `get_weather(location, unit = "celsius")` over `{"Paris, France": 15, "Bogotá, Colombia": 18, "San Francisco, CA": 15}`. Returns `"15 degrees celsius"`; with `unit: "fahrenheit"` it returns `round(c * 9 / 5 + 32)` and the word fahrenheit (Paris: `"59 degrees fahrenheit"`). An unknown location is an error: `no weather for "Paris". did you mean "Paris, France"?` when the text is a case-insensitive substring of exactly one or more known names (first match), else `no weather for "Oslo". Known locations: Paris, France; Bogotá, Colombia; San Francisco, CA.`
- `send_email(to, body)`: an error `"Hi bob" is not an email address. Pass an address such as bob@email.com.` when `to` has no `@`; otherwise it adds one to the "emails sent" counter and returns `Email sent to bob@email.com.`
- Schemas: `SCHEMAS` in that file. Validation is `problems(args, schema)` from that file: missing required, unknown argument, wrong type, value not in enum. Port it line for line so the messages match the Python cells.
- A result is `{id, content, is_error}`. Error contents start with `Error: ` except the denied one.

### `<tool-wire>` elements, top to bottom

1. **Vendor switch**: two buttons, `OpenAI: three requests` (selected at start) and `Anthropic: one request`.
2. **The reply on the wire**: the JSON, pretty-printed and read-only, with the label described above and a `Reset` button. It is rebuilt whenever the reader edits a request's arguments below (for OpenAI the arguments are written back as a string of JSON, as in the original).
3. **The parsed requests**: one row per request with its id (the `call_id` for OpenAI, the block `id` for Anthropic), the tool name, **the arguments as plain JSON in an editable one-line field** (at the start `{"to": "bob@email.com", "body": "Hi bob"}` for the last request, with a space after each colon and comma), a small tag `reads` or `changes something` (`send_email` is the only one that changes something), and a select **"What happens"** with three options: `the tool works` (default), `the tool is down`, `your code refuses it`.
   - `the tool is down` gives the result content `Error: ConnectionError: the weather service API is not available (HTTP 500)` for `get_weather` (the text is Anthropic's documented example) and `Error: ConnectionError: the mail server is not available` for `send_email`, with `is_error: true`. No email is sent.
   - `your code refuses it` gives `Not executed: <name> changes something and needs a person's approval.` for `send_email` and `Not executed: your code refused this call.` for `get_weather`, with `is_error: true`.
   - Arguments that fail validation always give `Error: <problems joined with "; ">`, whatever the select says, and the tool does not run.
   - Arguments that are not valid JSON, or not a JSON object, show one plain line under the field ("This is not valid JSON.") and the request keeps its last valid arguments.
   - A tool name that is not one of the two (possible only through a later change to the data; the name is not editable) gives `Error: no tool named '<name>'. The tools are: get_weather, send_email.`
4. **Two switches**: `Finished first: the first request / the last request` (default the first) and `Match results to requests by: id / position` (default id). With "the last request" the finishing order is the reverse of the request order. With "position", result number k in finishing order is given the id of request number k.
5. **Button `Run the requests`**. Before it is pressed the output panel shows "Nothing has run. Emails sent: 0."
6. **Output panel**, after a press, recomputed on every later change:
   - `Emails sent: n`.
   - **The message your code sends back**, as JSON in the vendor's shape. Anthropic: one object `{"role": "user", "content": [{"type": "tool_result", "tool_use_id", "content", "is_error"} …]}`. OpenAI: a list of `{"type": "function_call_output", "call_id", "output"}`. Results are listed in the order of the requests.
   - **Three rule lines**, each with a tick or a cross: "one result for every request", "no result for an id nobody asked for", "no id answered twice". These are `broken_rules` from the Python file.
   - **A fourth line, set apart**: "each request got its own result", a tick when the content sent for each id equals what matching by id gives, else a cross and the sentence "The rules above cannot see this."
7. `el.value` is a JSON string of the whole state: `{vendor, calls: [{id, name, args}], outcomes: [...], finishedFirst, matchBy, ran}`. The element fires `input` on every change, so the flow player redraws.

Narrow screens: rows stack, each request becomes a small card, and the JSON areas scroll sideways inside their own box.

### Expected values, for the builder to verify

| State | Emails sent | Results (in request order) | Rule lines | Fourth line |
|---|---|---|---|---|
| OpenAI, defaults, Run | 1 | `15 degrees celsius` · `18 degrees celsius` · `Email sent to bob@email.com.` | 3 ticks | tick |
| Anthropic, defaults, Run | 0 | `15 degrees celsius` (one `tool_result`, `tool_use_id` `toolu_01A09q90qw90lq917835lq9`, `is_error` false) | 3 ticks | tick |
| OpenAI, second request set to "the tool is down" | 1 | `15 degrees celsius` · `Error: ConnectionError: the weather service API is not available (HTTP 500)` · `Email sent to bob@email.com.` | 3 ticks | tick |
| OpenAI, `"to": "bob@email.com",` deleted from the third request's arguments | 0 | … · … · `Error: missing required argument 'to'` | 3 ticks | tick |
| OpenAI, "the last request" finished first, match by position | 1 | `Email sent to bob@email.com.` · `18 degrees celsius` · `15 degrees celsius` | 3 ticks | **cross** |
| OpenAI, "the last request" finished first, match by id | 1 | same as the first row | 3 ticks | tick |
| OpenAI, first request's location edited to `Paris` | 1 | `Error: no weather for "Paris". did you mean "Paris, France"?` · … · … | 3 ticks | tick |
| OpenAI, third request set to "your code refuses it" | 0 | … · … · `Not executed: send_email changes something and needs a person's approval.` | 3 ticks | tick |

### Flow `tool-round-trip`

Input: `el.value` of `<tool-wire>`. If `ran` is false, throw the `notReady` error with the text "Press Run the requests above first." Lanes, left to right (top to bottom when narrow): **the model** · **your code** · **your functions**. With n requests the flow has n + 5 steps.

| Step | Caption | What is drawn | Clickable data |
|---|---|---|---|
| 1 | "Your request carried two tool definitions. They are text the model reads." | An arrow from your code to the model, labelled `tools` | `tools`: the two definitions; `estimate`: "about 188 tokens (JSON text ÷ 4, our estimate)" |
| 2 | "The reply is a request. It is text." | An arrow from the model to your code carrying a box "n requests" | `reply`: the JSON on the wire |
| 3 | "Parse: n requests, each with an id, a name and arguments." Why line for OpenAI: "arguments arrived as a string and was parsed with JSON." | n small boxes in the your-code lane, each labelled with the tool name and the last 6 characters of its id | `calls`: the parsed list |
| 4 … n + 3 | One step per request, in finishing order. Caption by outcome: "get_weather: arguments fit, the function ran." / "send_email: arguments do not fit. The function did not run." / "get_weather: the function raised. The error is the result." / "send_email: your code refused it. It still gets a result." | The request's box moves to the functions lane and back when it ran, or stays in your code and turns the error colour when it did not | `call`, `problems` (a list, may be empty) and `result` |
| n + 4 | "n results, each carrying its request's id." With match by position and a mismatch, the caption is "n results. Each has an id, and two of them have the wrong one." (use the real count of wrong ones) | Result boxes line up under their requests, with a line from each result to the request whose id it carries | `results` |
| n + 5 | "One message back to the model. Only now can it write an answer." | An arrow from your code to the model carrying the message | `message`: the JSON sent back |

Pause-and-ask:

- Before step 3: "How many of your functions have run so far?" kind number, accept `0`, reveal "None. The reply is only text. Nothing runs until your code runs it."
- Before step n + 4: "How many results must go back to the model?" kind number, accept n (the number of requests), reveal "One for every request, the failed and refused ones too. With fewer, the next request is rejected."

Do not put `results` or the count in the data of the step before a question.

For the default OpenAI state the flow has 8 steps, the first question's answer is 0 and the second is 3. For the default Anthropic state it has 6 steps and the second answer is 1.

## Numbers and outputs quoted in the prose

All from one run of `code/8-building/tool-calling.py` on 2026-12-25 (Python 3, a terminal on a laptop). The builder should compare each with the cells.

| Where | Quoted | Source |
|---|---|---|
| Predict | ids `fc_12345xyz` and `call_12345xyz`; the right one is `call_12345xyz` | OpenAI's sample |
| Step 1 | 1 request from Anthropic's example, 3 from OpenAI's; `type(OPENAI_OUTPUT[0]["arguments"])` is `str` | script, step 1 |
| Step 2 | `{"unit": "celsius"}` → `missing required argument 'location'`; `{"location": 75001}` → `'location' must be a string, got 75001`; `unit: "kelvin"` → `'unit' must be one of ['celsius', 'fahrenheit'], got "kelvin"`; extra key `city` → `unknown argument 'city'` | script, step 2 |
| Step 3 | four outcomes: ok `15 degrees celsius`; `Error: no weather for "Paris". did you mean "Paris, France"?`; `Error: missing required argument 'body'`; `Error: no tool named 'delete_everything'. The tools are: get_weather, send_email.`; emails sent 0 | script, step 3 |
| Step 4 | three results `15 degrees celsius`, `18 degrees celsius`, `Email sent to bob@email.com.`; 1 email | script, step 4 |
| Experiment 1 | rules broken: `[]`; Paris is told `Email sent to bob@email.com.`; the email request is told `15 degrees celsius`; Bogotá keeps `18 degrees celsius` | script, step 5 |
| Experiment 2 | 2 emails with plain `run_call`; 1 email and 3 tool runs with `run_once` | script, step 6 |
| Live loop, stand-in | Paris: 3 model calls, first request `{'location': 'Paris'}`, error with the hint, second request `{'location': 'Paris, France'}`, answer `get_weather(Paris, France): 15 degrees celsius`. Oslo: 2 model calls, the stand-in stops. Email: the stand-in sends `{'to': 'Hi bob', 'body': 'Hi bob'}`, the tool refuses, 0 emails, 2 model calls | script, step 7f |
| Stand-in token estimates for the Paris run | 206, 287, 358 tokens in (the stand-in's estimate, 4 characters to a token) | scratch run of the same loop |
| Cost of definitions | our two tools about 188 tokens; poor description 47; good description 155; 188 + 286 = 474; a million requests at $0.10 per million is $47.40 | script, step 7e. The 188, 47 and 155 are our estimate (JSON text ÷ 4). The 286 is Anthropic's documented figure for Claude Haiku 5.5 |
| Lint | poor: 2 warnings (`description has 1 sentence(s); aim for at least 3`, `parameter 'ticker' has no description`); good: none | script, step 7c |
| Reads together | the second request finishes first and the results still come back in request order | script, step 7d. The sleeps are 0.06 s and 0 s; no time is quoted |

## Could not confirm

- **No real call was made.** Every statement about what Claude or GPT does with a tool comes from the vendors' pages. The optional live cell had not been run with a key.
- **Whether a real API rejects results that are paired with the wrong ids.** The lesson says only that every documented rule is satisfied, so nothing in those rules can catch it. Not tested.
- **Order of results inside one message.** Not stated by either vendor (see above). Labelled inferred.
- **That OpenAI's `function_call_output` has no error field.** Read from the guide's examples, not from the API reference. Labelled inferred.
- **That Claude Haiku 5.5 accepts forced tool use.** Read from the list of models that refuse (it is not in it) and from the pricing table. Labelled inferred in the Right now box.
- **The 40% in the first case study** has no baseline, task count or model in the post.
- OpenAI's guide is inconsistent about the weather tool: its definition example has a required `units` argument, and its sample response sends only `location`. The lesson uses Anthropic's definition (where `unit` is optional) and does not mention OpenAI's `units`.

## Notes for later stages

- **Shared library.** `code/_lib/tool_calls.py` is new. Cells load it with `uses="tool_calls"`. It holds the two documented examples, the two tools, and working versions of everything the lesson builds, so that the experiments and Go deeper cells do not depend on the reader's code.
- **Cells that share state.** `LOG` and `OUTBOX` are module-level lists. Every cell that counts emails calls `reset()` first, because a `needs` chain runs earlier cells' code in the same interpreter.
- **Checks were not run in the browser by the author.** The solutions are the same code as the script, which was run once and passes its asserts. The builder should try, for each step, the wrong answers the assert messages name: step 1 `item["id"]` and `item["arguments"]` unparsed; step 2 `name in args` (inverted) and a missing enum branch; step 3 raising instead of returning, and running the function before validating; step 4 a list of messages instead of one, and `r["content"]` where the id belongs.
- **The live cell** is the only `llm` cell. It uses `chat()` in its own unified format, so it needs neither `parse_anthropic` nor `parse_openai`. With the stand-in its output is the "Live loop" row above.
- **`asyncio.run`** is used in one Go deeper cell (`d4-together`). AUTHORING.md says it works in the browser. If the finishing order is not stable there, raise the first sleep.
- **Glossary entries added** with `tools/add.py`: `dispatcher`, `tool-choice`, `parallel-tool-calls`, `idempotency-key`, `tool-definition`. Their `lesson` fields point at this lesson's sections, so they link to a draft until it is published (as the entries for `prompting-reasoning` do).
- **Resources added**: `anthropic-define-tools`, `anthropic-parallel-tool-use`, `anthropic-strict-tool-use`, `anthropic-multi-agent-research-system`, `block-mcp-playbook`. Three existing entries (`anthropic-handle-tool-calls`, `openai-function-calling-guide`, `anthropic-writing-tools-for-agents`) are reused unchanged; their `lessons` lists do not name this lesson, and the author did not edit them.
- **Wild cards added**: `anthropic-tool-testing-agent`, `block-one-risk-level-per-tool`.
- **Boundaries kept.** Constrained argument JSON is pointed to 8-building/structured-output. Agents, stop conditions and tool design at length are pointed to module 10. Injection through tool results is pointed to 8-building/prompt-attacks, with Anthropic's one warning quoted.
- **Overlap with 0-start.** The agent-loop lesson has a two-vendor table and short Go deeper notes on parallel requests, errors as results and an idempotent wrapper keyed on arguments. This lesson does not repeat the loop. It works on one reply: both wire shapes parsed by the reader, validation before running, pairing by id, a wrapper keyed on the call id with its limits, a gate, tool choice, and cost.
- **Sample email addresses.** `bob@email.com` is in OpenAI's documented sample and is quoted exactly in the lesson, the library and the script. `eve@example.com` appears once, in a check, and is made up. Neither is a real person's address as far as we know; say if the publishing rules want them changed.
- **Honest time for the core:** about 20 minutes, and 22 for a reader who tries all three Play suggestions and reads every check message. Core prose is about 1,750 words including hints. If the walk-through finds it long, move the second hand note (the two vendors' field names) and the `stop-reason` card's second sentence to Go deeper first.
