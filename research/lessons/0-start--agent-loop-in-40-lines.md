# Verified claims sheet: "An agent in 40 lines"

Lesson id `0-start/agent-loop-in-40-lines`. Written 2026-12-25. Every page below was opened that day in the preview browser (the docs pages through their `.md` form) and the quotes were copied from the page text. Docs pages carry no date, so "opened 2026-12-25" is the only date there is.

Files written by this stage:

- `lessons/0-start/agent-loop-in-40-lines.md`
- `code/0-start/agent-loop-in-40-lines.py`
- `code/_lib/agent_tools.py` (the three tools, their descriptions, `FUNCTIONS`, `LOG`, and a scripted model for checks: `fake_chat`, `fake_ask`, `fake_say`)
- `code/_lib/agent_loop.py` (the reference loop: `run_tool`, `run_agent`)
- `content/notes/0-start/agent-loop-in-40-lines.html`
- `content/catchups/agent-loop.md`, `content/catchups/tool-calling-basics.md`
- `exams/0-start/agent-loop-in-40-lines.md`
- Through `tools/add.py`: 11 glossary entries (`agent`, `agent-loop`, `tool`, `tool-call`, `tool-result`, `stop-reason`, `json-schema`, `harness`, `idempotent`, `side-effect`, `stand-in`), 2 wild cards (`github-copilot-fewer-tools`, `vercel-d0-one-tool`), 7 resources.

## 1. The main source

**Anthropic, "Building effective agents".** https://www.anthropic.com/engineering/building-effective-agents (redirects to https://www.anthropic.com/research/building-effective-agents). Page shows "Published Dec 19, 2024" and "Written by Erik S. and Barry Zhang". A note at the top reads: "Note: Much of the tooling landscape described in this post has changed since December 2024."

| Claim in the lesson | Quote from the page |
|---|---|
| Agents are models using tools in a loop | "Agents can handle sophisticated tasks, but their implementation is often straightforward. They are typically just LLMs using tools based on environmental feedback in a loop." |
| Stop conditions are common | "The task often terminates upon completion, but it's also common to include stopping conditions (such as a maximum number of iterations) to maintain control." |
| Workflows against agents | "Workflows are systems where LLMs and tools are orchestrated through predefined code paths." "Agents, on the other hand, are systems where LLMs dynamically direct their own processes and tool usage, maintaining control over how they accomplish tasks." |
| Simplest solution first | "we recommend finding the simplest solution possible, and only increasing complexity when needed." |
| Time spent on tools | "While building our agent for SWE-bench, we actually spent more time optimizing our tools than the overall prompt." |
| Not quoted, supports the engineer's list | "Tool definitions and specifications should be given just as much prompt engineering attention as your overall prompts." "The autonomous nature of agents means higher costs, and the potential for compounding errors." |

## 2. Anthropic API documentation

**How tool use works.** https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works

- "The model never runs anything on its own. It emits a structured request, your code (or Anthropic's servers) runs the operation, and the result flows back into the conversation."
- "The canonical shape is a `while` loop keyed on `stop_reason`", followed by the five steps. "The loop exits on any other stop reason, such as `"end_turn"`, `"max_tokens"`, `"stop_sequence"`, or `"refusal"`."
- Server tools: "For `web_search`, `web_fetch`, `code_execution`, and `tool_search`, Anthropic runs the code." This is the basis of the lesson's "one exception".
- "Claude never receives your implementation; it only receives the schema you provided and the result you returned." Basis of "the model never sees the code".

**Handle tool calls.** https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls

- A `tool_use` block has `id`, `name`, `input`. A `tool_result` block has `tool_use_id`, optional `content`, optional `is_error`.
- "Add a `user` message with one `tool_result` block for each `tool_use` block in that content, even if the tool failed."
- "Tool result blocks must immediately follow their corresponding tool use blocks in the message history."
- "If you receive an error such as "tool_use ids were found without tool_result blocks immediately after", check that your tool results are formatted correctly." Basis of the bug-table row "Status 400 that mentions `tool_use` and `tool_result`".
- "When a client tool fails or a call is invalid, send a `tool_result` block with `is_error` set to `true`. Claude might then call the tool again with a new `tool_use` block, so limit how many retries your loop allows."
- "Write instructive error messages. Instead of generic errors such as `"failed"`, include what went wrong and what Claude should try next (for example, `"Rate limit exceeded. Retry after 60 seconds."`)."
- Invalid call: "The best approach during development is to try the request again with more-detailed `description` values in your tool definitions." Strict mode: "use strict tool use with `strict: true` on your tool definitions."
- "Unlike APIs that separate tool use or use special roles like `tool` or `function`, the Claude API integrates tools directly into the `user` and `assistant` message structure." Basis of the remark under the "See the wire" cell.

**Parallel tool use.** https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use

- "By default, Claude may call multiple tools in a single response."
- "The API doesn't prescribe an execution order: you can run the calls concurrently (`Promise.all`, `asyncio.gather`), sequentially in the order they appear, or in any combination that suits your tools."
- "Independent, read-only operations are usually safe to run in parallel for lower latency. Tools with side effects, shared state, or ordering requirements might be better run sequentially."
- "return one `tool_result` for each `tool_use` block, all together in the next user message."

**Tool use overview, Pricing section.** https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview

- "When you use `tools`, the API also automatically includes a special system prompt for the model that enables tool use." Table row: "Claude Haiku 5.5 | 286 tokens | 406 tokens" (auto or none | any or tool).
- "The additional tokens from tool use come from: the `tools` parameter in API requests (tool names, descriptions, and schemas); `tool_use` content blocks …; `tool_result` content blocks".

**Pricing.** https://platform.claude.com/docs/en/about-claude/pricing

- "Claude Haiku 5.5 (for prompts up to 100,000 tokens) | $0.10 / MTok | … | $0.50 / MTok" (input | output).
- "Claude Opus 5.6 | $4 / MTok | … | $20 / MTok". Used only to check "a model that costs forty times as much per token" (4 ÷ 0.10 = 40). The lesson does not name the model there.

## 3. OpenAI documentation and post

**Function calling guide.** https://developers.openai.com/api/docs/guides/function-calling

- Five-step flow: "Make a request to the model with tools it could call", "Receive a tool call from the model", "Execute code on the application side with input from the tool call", "Make a second request to the model with the tool output", "Receive a final response from the model (or more tool calls)".
- "Set a deadline and a maximum number of function calls for the whole task." "Stop if you reach either limit, the model refuses the request, or the response is incomplete. Tell the caller why you stopped."
- "Under the hood, functions are injected into the system message in a syntax the model has been trained on. This means callable function definitions count against the model's context limit and are billed as input tokens."
- "The response `output` array contains an entry with the `type` having a value of `function_call`. Each entry with a `call_id` (used later to submit the function result), `name`, and JSON-encoded `arguments`."
- Result shape, from the page's code: `{"type": "function_call_output", "call_id": tool_call.call_id, "output": json.dumps(result)}`.
- "The model may choose to call multiple functions in a single turn."
- "Setting `strict` to `true` will ensure function calls reliably adhere to the function schema".
- Tool definition shape `{"type": "function", "name", "description", "parameters"}`: from the request example recorded in `research/llm-bridge.md` (API reference, opened the same day by the bridge's author) and the Codex post's tool list below.

**GPT-6 Luna model page.** https://developers.openai.com/api/docs/models/gpt-6-luna : "Input | $0.1 | 1M tokens", "Output | $0.5 | 1M tokens".

**"Unrolling the Codex agent loop".** https://openai.com/index/unrolling-the-codex-agent-loop/ . Page shows "January 23, 2026" and "By Michael Bolin, Member of Technical Staff".

- "As the result of the inference step, the model either (1) produces a final response to the user's original input, or (2) requests a tool call that the agent is expected to perform (e.g., "run ls and report the output"). In the case of (2), the agent executes the tool call and appends its output to the original prompt."
- "This process repeats until the model stops emitting tool calls and instead produces a message for the user (referred to as an assistant message in OpenAI models)."
- "You might be asking yourself, "Wait, isn't the agent loop quadratic in terms of the amount of JSON sent to the Responses API over the course of the conversation?" And you would be right."
- "When we get cache hits, sampling the model is linear rather than quadratic." "Cache hits are only possible for exact prefix matches within a prompt."
- "When possible, we handle configuration changes that happen mid-conversation by appending a new message to input to reflect the change rather than modifying an earlier message". Basis of "Codex only appends to the list".
- Open source: "check out our open source repository at https://github.com/openai/codex". Basis of "The code is open source, so this can be checked." The repository itself was not opened by this stage.
- The post uses "turn" for the whole journey from one user message to the final assistant message. The lesson uses "turn" for one trip round the loop. See Notes for later stages.

## 4. Claude Code documentation

**How Claude Code works.** https://code.claude.com/docs/en/how-claude-code-works

- "When you give Claude a task, it works through three phases: **gather context**, **take action**, and **verify results**."
- "The agentic loop is powered by two components: models that reason and tools that act. Claude Code is the layer around the model that provides the tools and manages the context the model sees. This surrounding layer is what the term agentic harness refers to."
- "Each tool use returns information that feeds back into the loop, informing Claude's next decision."

Label choices in the Right now box:

- Documented: both wire formats (except one cell, below), the Codex description, the Claude Code description.
- Inferred: that Claude Code's loop has the same mechanics as the lesson's. The page describes phases and tools and shows no loop code. The inference rests on the API contract for client tools (section 2).
- Inferred: "a failed tool: the failure is written in the `output` text" for OpenAI. The guide shows only `call_id` and `output` on a `function_call_output`. `research/llm-bridge.md` made the same reading.
- Not public: the wording of what a provider wraps around the tool list. Both vendors say it exists (quotes in sections 2 and 3); neither page gives the text.

## 5. Other sources

**Anthropic, "Writing effective tools for agents".** https://www.anthropic.com/engineering/writing-tools-for-agents (redirects to `/research/writing-tools-for-agents`). Page title "Writing effective tools for agents — with agents", "Published Sep 11, 2025". Used as a resource, and for: "non-deterministic systems—like agents—can generate varied responses even with the same starting conditions" (basis of "the choice is probabilistic"), and "Even small refinements to tool descriptions can yield dramatic improvements."

## 6. In the wild cards (re-opened in the browser, every number re-read)

**GitHub, "How we're making GitHub Copilot smarter with fewer tools".** https://github.blog/ai-and-ml/github-copilot/how-were-making-github-copilot-smarter-with-fewer-tools/ (served from blog.github.com). `<time>` on the page: 2025-11-19. Authors shown: Anisha Agarwal, Connor Peet.

- "we're rolling out a reduced toolset that trims the default 40 built-in tools down to 13 core ones. Across benchmarks like SWE-Lancer and SWEbench-Verified with both GPT-5 and Sonnet 4.5, these changes improve success rates by 2-5 percentage points. In online A/B testing, it reduces response latency by an average of 400 milliseconds."
- "The default toolset in VS Code consists of about 40 built-in tools … With MCP servers included, that number can grow into the hundreds."
- "we observed a 2–5 percentage point decrease in resolution rate on benchmarks including SWE-Lancer when the agent had access to the full built-in toolset. Behaviorally, the agent ends up ignoring explicit instructions, using tools incorrectly, and calling tools that are unnecessary to the task at hand."
- "we identified a core toolset of 13 essential tools. These tools encompass high-level repository structure parsing, file reading and editing, context searching, and terminal usage." "The remaining, non-core built-in tools are grouped into four virtual categories".
- "an average decrease of 190 milliseconds in TTFT (Time To First Token), and an average decrease of 400 milliseconds in TTFT (Time to Final Token, or time to complete model response)." The post uses the letters TTFT for both. The card says "the wait for the first token" and "the time to the end of the response".
- "the embedding-based approach achieved 94.5% Tool Use Coverage, outperforming both LLM-based selection (87.5%) and the default static tool list (69.0%)." "Tool Use Coverage, which measures how often the model already has the right tool visible when it needs it."

**Vercel, "We removed 80% of our agent's tools".** https://vercel.com/blog/we-removed-80-percent-of-our-agents-tools . `<time>`: 2025-12-22.

- "It worked… kind of. But it was fragile, slow, and required constant maintenance." "We deleted most of it and stripped the agent down to a single tool: execute arbitrary bash commands."
- The first code block lists 17 tool names. The second lists two: `ExecuteCommand` and `ExecuteSQL`. The card says so.
- Table: average execution time 274.8s → 77.4s ("3.5x faster"); success rate 4/5 (80%) → 5/5 (100%); average tokens ~102k → ~61k ("37% fewer tokens"); average steps ~12 → ~7 ("42% fewer steps"). "We benchmarked the old architecture against the new file system approach across 5 representative queries."
- "This only worked because our semantic layer was already good documentation."
- "Execution: Vercel Sandbox for context exploration". "d0 enables anyone to make data-driven decisions by asking it questions in Slack".
- Vercel sells the sandbox and SDK it used. The card does not say this; a later stage may add it.

The "our reading" sentences in the cards (that a tool list is sent with every request; that a command-running tool needs a sandbox where a lookup does not) are the lesson's own and are worded as such.

## 7. The stand-in's behaviour that the lesson relies on

From `code/_lib/llm.py` and the "Calling a model from a cell" section of `AUTHORING.md`, each one run locally with no key:

- Splits the question at "then" and "and", picks the tool that shares most words with each part, and uses the first number of the previous result for "multiply it by". So "Look up the total of order 17, then multiply it by 1.18." gives `get_order` then `calculator("1250 * 1.18")`.
- Stops after a tool error unless the error names something to try (`Try "…"`). Experiment 1 uses an error that always names a new value, so the stand-in retries on every turn.
- `reply["raw"]["why"]` holds the word-match scores. Experiment 2 prints them.
- Rejects a conversation where a tool call has no result or a result has no call, with `LLMError` status 400. Experiment 3 shows it.
- Token counts are characters ÷ 4.
- A natural question such as "What is the total of order 17 plus 18% tax?" goes wrong (it computes 17 + 18). The lesson uses this only as harder exercise 5.

## 8. Decisions

- The checks for steps 4 and 5 and for the budget exercise replace `chat` with a scripted model (`fake_chat` in `code/_lib/agent_tools.py`). The reader's loop is tested the same way with the stand-in or a real key, at no cost. The lesson says so in the check messages and in "How the checks tested your loop".
- Checks on the reader's own live run assert only tool-result facts ("contains 1250", "contains 1475", "get_order ran").
- Break it cells use `uses="agent_tools,agent_loop"` and not `needs="s5-limit"`, so they do not re-run step 5's model calls first.
- Step 5 has no `saves=`: the saved code would include the demonstration call at the bottom of the cell, which would call a model every time a later lesson loaded it.
- The unit converter is one-way (metric to US units) because the stand-in cannot tell "km to miles" from "miles to km".
- No Karpathy chapter is linked: none was found for a tool loop, and none was searched for beyond memory.
- `moving: false`, as in `PLAN.md`. The Right now box holds the parts that will age.

## Widget and flow spec

One file, `widgets/agent-loop.js`. It defines the element `<agent-loop-play>` and registers the flow `agent-loop`. The lesson has:

```html
<agent-loop-play id="agent-q"></agent-loop-play>
<flow-player flow="agent-loop" input-from="#agent-q" title="One question, hop by hop"></flow-player>
```

Rule that must hold: the flow's data comes from a real run of the reference loop in Pyodide, through the same `chat()`. Do not reimplement the stand-in or the loop in JavaScript.

### `<agent-loop-play id="agent-q">`

Contents, top to bottom:

1. A label "Your question" and a text input, 300 characters at most, starting value `Look up the total of order 17, then multiply it by 1.18.`
2. Five preset buttons that fill the input (they do not run): `Look up the total of order 17, then multiply it by 1.18.` · `hello` · `What is the total of order 99?` · `What is 17 * 23?` · `Convert 5 km to miles`
3. A button **Run the loop** (Enter in the input does the same). Disabled while a run is in progress.
4. A model line, same wording as `<py-cell llm>`: "Model: stand-in (no key)", "Claude via your key" or "GPT via your key".
5. A status line (`role="status"`), fed by `onStatus` while Python starts, then "Waiting for the model…".
6. A result panel, empty until the first run.

On Run:

1. Empty input: show "Type a question first." and stop.
2. Fetch `code/_lib/llm.py`, `code/_lib/agent_tools.py` and `code/_lib/agent_loop.py` (as `loadLib` in `js/components/py-cell.js` does), once per page.
3. Call `LA.py.run(HARNESS, {setup, keys, onStatus, onStdout})` with `setup = [{label: 'supplied llm.py', code}, {label: 'supplied agent_tools.py', code}, {label: 'supplied agent_loop.py', code}, {label: 'the question', code: 'import json\nQUESTION = json.loads(' + JSON.stringify(JSON.stringify(question)) + ')'}]` and `keys = {anthropic: LA.key.get('anthropic'), openai: LA.key.get('openai')}`, read at that moment and kept nowhere.
4. `HARNESS` is the Python below. It was run locally with no key and gives the numbers in the table further down.

```python
import json as _json

_events, _real_chat, _real_run_tool = [], chat, run_tool

def chat(messages, **options):
    _events.append({"hop": "loop>model", "sent": len(messages)})
    reply = _real_chat(messages, **options)
    _events[-1].update(request=reply["request"], tokens_in=reply["usage"]["input_tokens"])
    _events.append({"hop": "model>loop", "reply": reply["raw"], "stop_reason": reply["stop_reason"],
                    "text": reply["text"], "tool_calls": reply["tool_calls"],
                    "tokens_out": reply["usage"]["output_tokens"], "model": reply["model"], "provider": reply["provider"]})
    return reply

def run_tool(call, functions):
    _events.append({"hop": "loop>tool", "call": call})
    result, failed = _real_run_tool(call, functions)
    _events.append({"hop": "tool>loop", "id": call["id"], "name": call["name"], "result": result, "error": failed})
    return result, failed

_error = None
try:
    _answer, _messages = run_agent(QUESTION, TOOLS, FUNCTIONS, max_turns=8)
except LLMError as _e:
    _answer, _messages, _error = None, [], {"kind": _e.kind, "status": _e.status, "message": _e.message}
print("\x1eTRACE" + _json.dumps({
    "question": QUESTION, "answer": _answer, "error": _error, "events": _events,
    "messages": [{k: v for k, v in m.items() if k != "original"} for m in _messages],
    "tools": TOOLS}, ensure_ascii=False, default=str))
```

It works because `run_agent` in `agent_loop.py` looks up `chat` and `run_tool` in the globals each time it calls them, and every segment runs in the same globals.

5. Read stdout. Everything before the character `\x1e` followed by `TRACE` is the loop's own `turn N: …` lines. Everything after is one JSON object, the trace. If the marker is missing, show the Python error from `result.error` in plain words.
6. Result panel after a run:
   - the `turn N: sent … messages, … tokens in -> …` lines, in the mono font;
   - one line per tool run: `your loop ran get_order({"order_id": "17"}) → {"total": 1250, "items": 3, "status": "shipped"}`, with a failed run marked in the `--bad` colour;
   - **Answer:** the answer text, or `trace.error.message`;
   - a totals line: `3 model calls · 2 tool runs · 905 tokens in, 41 out`, followed by "(the stand-in's estimate)" when the provider is `standin`.
7. Dispatch `new CustomEvent('flow:input', {detail: trace, bubbles: true})` on the element, so the flow player rebuilds. The element needs no `value` property.

Keyboard: the input, the presets and the button are ordinary controls in tab order. Nothing animates in this element.

### Flow `agent-loop`

`LA.flows.register('agent-loop', (trace) => …)`. With no trace yet (`undefined`), throw `new Error('Press “Run the loop” above first. The steps here come from that run.')`. With `trace.error`, throw `new Error(trace.error.message)`.

`code`: the text of `code/_lib/agent_loop.py` from the line `def run_tool(call, functions):` to the end (the widget already fetched the file). Find each step's `line` by searching that text for the marker given below, so that a later edit to the file cannot shift the highlight.

Layout, wide (`W` = 720, `height` about 470):

- Box `you` at the left, label "You".
- Box `loop` in the centre, label "YOUR loop", sub "your code, your machine". It is `on` in every step in which your code acts (every step except the two where the packet sits at the model).
- Box `model` at the top right, label "Model", sub: "the stand-in" when `provider` is `standin`, else the `model` field of the first `model>loop` event.
- Box `tools` at the bottom right, label "Your functions", sub "get_order · calculator · convert_units".
- Three arrows, always drawn, dimmed except the one in use: `you`–`loop`, `loop`–`model`, `loop`–`tools`. Label the `loop`–`model` arrow "HTTP request" and the `loop`–`tools` arrow "a function call".
- One small box with the stable id `packet`. In each step it sits at the end of the hop it has just made, so it is seen travelling. Its label is short (below). It is clickable (`k: 'packet'`), and `data.packet` is the real JSON of that hop.
- A strip under the diagram headed "messages (your list)": one chip per message so far, ids `m1`, `m2`, …, each clickable with its own JSON in `data`. Chip text: `1 user`, `2 assistant → get_order`, `3 tool ← result` (or `3 tool ← error`), `6 assistant: text`. The newest chip is `on`.
- A counter line: `model calls 2 · tool runs 1 · tokens in so far 532`.
- Narrow (`api.narrow`): stack the boxes top to bottom in the order model, loop, functions, with "You" beside the loop, and put the strip below, three chips per row.

Steps, built from `trace.events` in order. `n` is the number of the model call, `k` the number of messages sent.

| When | Packet ends at, label | Caption | `why` | Line marker | `data.packet` |
|---|---|---|---|---|---|
| Start | `loop`, "question" | "You ask a question. Your loop puts it in a list." | "messages has 1 item." | `messages = [{"role": "user"` | `trace.messages[0]` |
| `loop>model` | `model`, "request n" | "Call n: your loop sends k message(s) and 3 tool descriptions to the model." | "t tokens in." plus " (the stand-in's estimate)" for the stand-in | `reply = chat(messages, tools=tools)` | `event.request` |
| `model>loop`, `stop_reason` is `tool_use` | `loop`, "reply: tool_use" | "The model replies. stop_reason: tool_use. It asks for NAME." (several names joined with "and") | "Nothing has run. The reply is a request." If `event.text` is not empty, add "It also said: “…”." | `messages.append(reply["message"])` | `event.reply` |
| `loop>tool` | `tools`, `NAME(…)` | "Your loop runs NAME(ARGS). This is ordinary Python, on this machine." | "The model is not involved in this step." | `result, failed = run_tool(call, functions)` | `event.call` |
| `tool>loop`, no error | `loop`, "result" | "The function returns. Your loop appends the result, tagged with the request's id." | the result, shortened to 80 characters | `messages.append(tool_result(` | the tool message from `trace.messages` |
| `tool>loop`, error | `loop`, "error" | "The function failed. Your loop sends the error back as the result." | the error text | `messages.append(tool_result(` | the tool message |
| `model>loop`, any other `stop_reason` | `loop`, "reply: STOP_REASON" | "The model replies with plain text. stop_reason: STOP_REASON." | "No tool request, so this is the last reply." | `messages.append(reply["message"])` | `event.reply` |
| End, after a plain-text reply | `you`, "answer" | "Not a tool request, so the loop stops and returns the text." | "C calls to the model, T tools run by your code, N tokens in." | the two lines from `if reply["stop_reason"] != "tool_use":` to `return reply["text"], messages` | `trace.answer` |
| End, when the last `model>loop` was `tool_use` (8 turns used) | `you`, "stopped" | "8 turns used and the model was still asking. Your loop gives up and says so." | the answer text | `return f"Stopped after` | `trace.answer` |

A chip is added to the strip at: Start (the user message), every `model>loop` (an assistant message) and every `tool>loop` (a tool message). Take the JSON for chip `i` from `trace.messages[i - 1]`.

Pause-and-ask steps (the question appears before the step is drawn):

1. On the first `loop>tool` step: `q`: "The reply's stop_reason is tool_use: it asks for NAME. What does your code do next?" `choices`: "Run NAME here, and append the result to messages" (accept) · "Wait: the model is running NAME" · "Return the reply's text to the user" · "Send the same request again". `reveal`: "The model only asked. Your loop finds NAME in its dictionary of functions and calls it, on this machine."
2. On the second `loop>model` step: `q`: "The model saw the question in call 1. Does call 2 send it again?" `choices`: "Yes: all K messages, and the tool descriptions too" (accept; K is that event's `sent`) · "No: only the new tool result" · "No: the model remembers call 1". `reveal`: "The model keeps nothing between calls. Your loop sends the whole list every time: T2 tokens now, up from T1."
3. Only when the run has no tool call at all: on the End step, `q`: "The reply's stop_reason is end, with no tool request. What does your loop do?" `choices`: "Return the text: the run is over" (accept) · "Call the model again to check" · "Run every tool once to be safe". `reveal`: "A reply that is not a tool request ends the loop."

### Numbers to verify (stand-in, no key)

| Question | Steps in the flow | Model calls | Messages sent per call | Tokens in per call | Tokens out per call | Tools run | Final answer |
|---|---|---|---|---|---|---|---|
| `Look up the total of order 17, then multiply it by 1.18.` | 12 | 3 | 1, 3, 5 | 227, 305, 373 (total 905) | 13, 16, 12 | `get_order({"order_id": "17"})` → `{"total": 1250, "items": 3, "status": "shipped"}`; `calculator({"expression": "1250 * 1.18"})` → `1475` | `get_order(17): total: 1250` then, on a new line, `1250 * 1.18 = 1475` |
| `hello` | 4 | 1 | 1 | 214 | 58 | none | starts "Hello. I am the stand-in: about 300 lines of rules, not a neural network." |
| `What is the total of order 99?` | 8 | 2 | 1, 3 | 221, 297 | 13, 23 | `get_order({"order_id": "99"})` → error `LookupError: no order with id 99. Known ids: 17, 42` | `The tool get_order failed: LookupError: no order with id 99. Known ids: 17, 42 I stop here.` |
| `What is 17 * 23?` | 8 | 2 | 1, 3 | 217, 284 | 15, 4 | `calculator({"expression": "17 * 23"})` → `391` | `17 * 23 = 391` |
| `Convert 5 km to miles` | 8 | 2 | 1, 3 | 218, 291 | 17, 11 | `convert_units({"value": 5, "to_unit": "miles"})` → `5 km = 3.11 miles` | `convert_units(5, miles): 5 km = 3.11 miles` |

Steps = 1 + 2 per model call + 2 per tool run + 1. The final list has 6, 2, 4, 4 and 4 messages. For the first question the asks appear before step 4 and before step 6.

With a real key the hops are the same and the JSON differs: the reply may hold thinking blocks and text beside a tool request, and one reply may ask for several tools, which then appear as several `loop>tool` and `tool>loop` pairs in a row. This path could not be tested (no key).

### Cells for the Builder to run by hand

All 13 cells were run locally with `python3` and no key, in the browser's order (llm.py, `uses`, `needs`, code, check). The 8 cells with a check: solution passes, untouched starter fails (with a `NameError` on `____`, as in the reference lesson). The 5 without a check run cleanly. Things only a browser can show:

- The step 3 cell `needs="s2-describe"`: its output must not repeat step 2's prints (setup output is muted).
- The checks of steps 4 and 5 and of `d3-budget` silence the reader's prints with `contextlib.redirect_stdout` (step 4 and 5) while they run the scripted model. `d3-budget`'s loop prints nothing.
- Second runs the prose asks for: step 5 with `max_turns=8`; Experiment 1 with 12; Experiment 2 with the `#` removed; Experiment 3 with the `#` removed from line B only (must fail with "Every tool call needs exactly one tool result, in the very next message."), then from both lines; `d3-budget` with `max_input_tokens=1000`.

## Numbers and outputs quoted in the prose

Measured by running the cells with the stand-in on 2026-12-25.

| Where | The prose says | Real output |
|---|---|---|
| Predict | no numbers | |
| The idea, hand note and two questions | 6 messages; 3 model calls; third call sends 5 | roles user, assistant, tool, assistant, tool, assistant; 3 calls; sent 1, 3, 5 |
| The idea, hand note line 6 | `assistant: "… 1475"` | the stand-in's real last message is `get_order(17): total: 1250\n1250 * 1.18 = 1475` |
| Cost box | 57 model calls; about 17,000 tokens in, 900 out; $0.0017 + $0.00045 ≈ $0.002 | cells and their second runs: 51 calls, 15,354 in, 750 out. Three Play runs (order 17, hello, order 99): 6 calls, 1,637 in, 135 out. Total 57 calls, 16,991 in, 885 out. 16,991 × 0.10 ÷ 1e6 = $0.0017; 885 × 0.50 ÷ 1e6 = $0.00044 |
| Cost box | 286 tokens; $0.10 and $0.50 per million | sections 2 and 3 above |
| `tools-by-hand` | not quoted | `{'total': 1250, 'items': 3, 'status': 'shipped'}`, `1475`, `5 km = 3.11 miles`, `tools run so far: 3` |
| Step 1 | answer contains 391; `stop_reason` `end` | `text: 17 * 23 = 391`, `stop_reason: end`, `usage: {'input_tokens': 15, 'output_tokens': 4}`, `tool_calls: []` |
| Step 2 | `text` empty, `stop_reason` `tool_use`, last line `[]` | `stop_reason: tool_use`, `text: ''`, `tool_calls: [{'id': 'standin_call_1', 'name': 'get_order', 'input': {'order_id': '17'}}]`, `tools run so far: []` |
| Step 3 | answer contains 1250 | `text: get_order(17): total: 1250`, `stop_reason: end` |
| Step 4 | three calls, two tools, each call larger | `turn 1: sent 1 messages, 227 tokens in -> tool_use ['get_order']`, `turn 2: sent 3 messages, 305 tokens in -> tool_use ['calculator']`, `turn 3: sent 5 messages, 373 tokens in -> end`, answer ends `1250 * 1.18 = 1475` |
| Step 5 | stops after 2 turns; with 8 it finishes with 1475 | `ANSWER: Stopped after 2 turns without a final answer.`; then as step 4 |
| After step 5 | `run_tool` and `run_agent` are 23 lines; about 40 with one tool | 9 + 14 lines in the listing; the block marked "the agent" in the script is 38 non-blank lines |
| Experiment 1 | runs 6 times; turn 1 sent 73, turn 6 sent 488; 6 turns cost 1,653; 12 turns cost 6,619 | tokens in per turn 73, 150, 230, 313, 399, 488 (sum 1,653); with 12: … 580, 675, 773, 874, 978, 1,086 (sum 6,619) |
| Experiment 2 | scores 1 and 4, then swapped; order cancelled, then `packed` | `{'get_order': 1, 'cancel_order': 4}`, `order 42 is now: cancelled`; after the fix `{'get_order': 4, 'cancel_order': 1}`, `order 42 is now: packed` |
| Experiment 3 | `get_order` runs 5 times; line B only gives status 400; both lines give one lookup | `get_order ran 5 times`; `LLMError: Every tool call needs exactly one tool result, in the very next message.` (status 400); `turn 2: sent 3 messages -> end []`, `get_order ran 1 times` |
| Go deeper, cost | 227, 305, 373; base 227, step about 73; 900; 50 turns = 11,350 + 89,425 = 100,775, 89% resent; one cent | `3 turns: 900`, `10 turns: 5555`, `50 turns: 100775 … $0.01008`; 89,425 ÷ 100,775 = 0.887 |
| Go deeper, budget exercise | stops on the second turn at 532 with a budget of 500; finishes with 1,000 | `ANSWER: Stopped: 532 input tokens used, the budget was 500.`; with 1,000 the answer ends `1250 * 1.18 = 1475` |
| Go deeper, idempotent exercise | one charge for two identical calls | `charges made: [('17', 1475)]` |
| Recall 2 | 3 tools: 4 calls, last call sends 7 | arithmetic: 1 + 2 × 3 |
| Full script | not quoted | prints token counts one or two lower than the cells (226, 304, 371), because its calculator description is a few characters shorter than the supplied one. Ends "All checks passed." |

## Could not confirm

- **Any real-key run.** No key was looked for or used. With a real key the lesson has not been run at all. Risks: a real model may answer the order question without the calculator (the checks allow this), may word answers so that "1475" or "1250" is absent (unlikely; the checks strip commas and spaces first), and in Experiments 1 and 2 it will behave differently from the stand-in. The prose says so in each place.
- **What the real APIs answer to Experiment 3's broken conversations.** The stand-in returns status 400. Anthropic documents the pairing rule and one error text for a missing result. No vendor page was found for a result without a request, or for a conversation that ends on an assistant tool request. The lesson states the rule and the stand-in's status, and does not quote a real API there.
- **That OpenAI's `function_call_output` has no error flag.** Absence in the guide only. Labelled Inferred.
- **That Claude Code's loop is this loop.** Labelled Inferred.
- **The Codex repository** was not opened. "The code is open source" rests on the post's own link.
- **A matching Karpathy chapter.** None is cited.
- **The Vercel post's author and GitHub's exact benchmark set** are not stated in the cards. The card quotes "SWE-Lancer and SWEbench-Verified" from the post's first paragraph.

## Notes for later stages

- **Time.** My honest estimate for the core is 21 to 22 minutes: about 2,100 words to read, 6 predictions, the Play box, 6 cells in Code along and 3 experiments. If Stage 3 measures over 20, the cheapest cut is to move Experiment 2 (swapped descriptions) to Go deeper, since module 10 has a full lesson on descriptions. The brief asked for three experiments, so I kept it.
- **The word "turn".** The glossary entry `turn` (from the messages lesson) says "One message from the user and the model's reply to it." This lesson uses "turn" for one trip round the loop, as `max_turns` does, and defines it in The idea without a glossary link. The Codex post uses a third sense. Someone should add this to the entry's `loose` field. I did not edit another lesson's entry.
- **`llm.py` messages that are unclear to a beginner** (not my file, not changed): `chat(messages, tools=order_tool)` with a dict gives `each tool needs "name", "description" and "input_schema"`; `tool_result(call, result)` with the whole call gives `TypeError: cannot use 'dict' as a set element` from inside the stand-in. Step 2's comment and hint, and step 3's hint, steer round both. A check for "tools must be a list" and "tool_call_id must be a string" in `_check` would fix them.
- **`code/_lib/agent_tools.py` uses two private names of `llm.py`** (`StandIn`, `_anthropic_request`) so that the scripted model refuses the same broken conversations the stand-in refuses. If `llm.py` renames them, `fake_chat` silently stops validating (it checks `"StandIn" in globals()`), and the step 4 check for a `== "end"` stop condition would then pass wrong code.
- **`code/_lib/agent_loop.py` prints one line per turn.** A later lesson that loads it with `uses="agent_loop"` gets those lines too.
- **Forward references are plain text.** Modules 8, 10, 11 and 13 are named, with lesson titles copied from `PLAN.md`, and not linked, because those lessons do not exist yet. If a title changes in `PLAN.md`, the table "What the 40 lines leave out" must follow.
- **Markdown worth a look in the browser:** the choice options in Experiment 2 have inline code inside `<span data-correct>`; the Right now table has JSON in code spans; dollar amounts in the cost box are all followed by a digit, so the maths rule should leave them alone.
- **The `<api-key>` box is in Code along**, above the first `llm` cell and below the cost box. The Play box is above it and uses the stand-in on a first visit. If a reader sets a key and scrolls back up, Play uses the key: its model line must say so.
- **Exam.** Thirteen questions. Question 1 is the cumulative trace. Question 13 is the one the lesson cannot answer (it must be met with "not taught" for part a and "not public" for part b). Question 12 needs the two wild cards, which the exam file lists as readable.
- **Re-run after `llm.py` changed.** The messages lesson added three rules to the stand-in later on 2026-12-25. All 13 cells, the 36 wrong-answer tests, the token measurement, the widget harness and the full script were run again against that file: every result and every number in this sheet is unchanged.
- **A first look in the browser** (1280 px, the draft opened by address): the ten sections, 13 cells, 6 predictions, 3 experiments, 3 hand notes, both wild cards, 7 resources, the summary note and 7 glossary links all render, and no dollar amount was turned into maths. Three cells were run there: `tools-by-hand` and `b1-cell` gave the output listed above, and the untouched step 3 starter gave the "Fill the ____ gap first" message with step 2's prints muted. Everything else in the browser is left to Stage 2. The widget does not exist yet, so Play shows nothing.
- Not run, by rule: `tools/index.py`, `tools/plan_to_curriculum.py`, `tools/check_lessons.py`. I used my own small runner in the scratch folder, which follows the same order as `check_lessons.py`.
