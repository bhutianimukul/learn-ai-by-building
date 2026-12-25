# Claims sheet: 0-start/project-tiny-assistant

Stage 1 (Author), 25 December 2026. Every page below was opened on that day unless a date is given. Quotations were checked word for word against the downloaded page text with a script, not only read.

## 1. What this lesson is

A project lesson. It teaches no new theory. It joins `messages`, `agent-loop-in-40-lines`, `context-window-and-limits` and `tokens-and-cost` into one program, and says in one line where `sampling` went. The program exists in three places with the same core text (checked by a script: `count`, `fit` and `money` are identical; `Ledger` and `Assistant` differ only in docstrings and default arguments):

- `code/_lib/tiny_assistant.py`: the supplied version, loaded with `uses="tiny_assistant"`. New file. It needs `llm.py`, `agent_tools.py` and `agent_loop.py`, which are unchanged.
- `code/0-start/project-tiny-assistant/assistant.py`: the terminal chat (reads input). 124 lines of code and docstring, 157 lines with blank lines and comments. With `test_assistant.py` (9 tests, standard library, no model) and `README.md`.
- `code/0-start/project-tiny-assistant.py`: the lesson's script. No input, asserts its own results. CI runs it (`tools/check_lessons.py` globs `code/*/*.py`). CI does not run the files in the sub-folder.

## 2. Claims and their sources

### Prices and the exchange rate

- **Claude Haiku 5.5: $0.10 per million tokens in, $0.50 out.** Anthropic, Pricing, https://platform.claude.com/docs/en/about-claude/pricing : "Claude Haiku 5.5 (for prompts up to 100,000 tokens) | $0.10 / MTok | $0.125 / MTok | $0.20 / MTok | $0.01 / MTok | $0.50 / MTok". The assistant's budget keeps every request far under 100,000 tokens.
- **GPT-6 Luna: the same.** OpenAI, https://developers.openai.com/api/docs/models/gpt-6-luna : "Input | $0.1 | 1M tokens", "Output | $0.5 | 1M tokens".
- **"a hidden tool-use instruction on each request (286 tokens on Claude Haiku 5.5)".** Same Anthropic page, Tool use pricing: "When you use `tools`, the API also automatically includes a special system prompt for the model that enables tool use." Table row: "Claude Haiku 5.5 | 286 tokens | 406 tokens" (auto/none | any/tool).
- **₹92.83 to the dollar, Reserve Bank of India reference rate for 24 December 2026.** Not re-opened by this stage: the archive is a form. Taken from the claims sheet of `0-start/tokens-and-cost` (`research/lessons/0-start--tokens-and-cost.md`), whose author searched the archive on 25 December 2026 and recorded "24/12/2026 92.8311". Listed again under Could not confirm.
- **"about ₹4.64"** for the 5-cent default limit (README): 0.05 × 92.83 = 4.6415. Computed here.

### The rule about tool requests and results

- "Tool result blocks must immediately follow their corresponding tool use blocks in the message history." Anthropic, Handle tool calls, https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls . Used in In real models.
- "a real API answers with status 400" (Go deeper, "Why the cut is at a user message"): the sibling lesson `agent-loop-in-40-lines` states the same from the same page. This stage did not send a request to a real API.

### Sampling settings

- "Current Claude models refuse a request that sets them." From the published lesson `0-start/sampling`, In real models, which quotes Anthropic's thinking configuration page: in API version `2026-10-21`, "The `temperature`, `top_p`, and `top_k` request parameters are removed. A request that sends any of them returns a 400 error on every model." `code/_lib/llm.py` sends `anthropic-version: 2026-10-21` and raises `LLMError` when `temperature` is passed. This stage did not re-open the Anthropic page: the claim rests on the sibling lesson's checked claim. The lesson links to that section.

### Codex CLI (In real models box)

**"Unrolling the Codex agent loop"**, https://openai.com/index/unrolling-the-codex-agent-loop/ , "January 23, 2026", "By Michael Bolin, Member of Technical Staff".

- "This process repeats until the model stops emitting tool calls and instead produces a message for the user (referred to as an assistant message in OpenAI models)."
- "As you might imagine, an agent could decide to make hundreds of tool calls in a single turn, potentially exhausting the context window. For this reason, context window management is one of the agent’s many responsibilities." Basis of: OpenAI's engineers call it "context window management" and list it among their agent's responsibilities.
- "Now, Codex automatically uses this endpoint to compact the conversation when the `auto_compact_limit` is exceeded." The endpoint is `/responses/compact`. The post gives no number for the limit.

**Codex: Developer commands**, https://learn.chatgpt.com/docs/developer-commands?surface=cli (the old address `https://developers.openai.com/codex/cli/slash-commands` redirects here with status 308).

- `/status`: "Display session configuration and token usage." Second column: "Confirm the active model, approval policy, writable roots, and remaining context capacity."
- `/compact`: "Summarize the visible chat to free tokens."
- `codex resume`: "Continue a previous interactive session by ID or resume the most recent chat."
- Not used but seen: `/permissions`: "Set what Codex can do without asking first." `/usage`: "View account token usage or use a rate-limit reset."
- The lesson says: "The Codex page we opened shows token counts for a session and no dollar figure." A text search of the page for a cost or dollar figure next to `/status` or `/usage` found none. Labelled Inferred, with "Whether another Codex screen shows money was not checked."

**Codex: Agent approvals & security**, https://learn.chatgpt.com/docs/agent-approvals-security (old address `https://developers.openai.com/codex/security` redirects to a different page, "Codex Security", which points here).

- "By default, the agent runs with network access turned off."
- "On launch, Codex detects whether the folder is version-controlled and recommends: Version-controlled folders: `Auto` (workspace write + on-request approvals) Non-version-controlled folders: `read-only`".
- "In the Auto preset (for example, `--sandbox workspace-write --ask-for-approval on-request`), Codex can read files, make edits, and run commands in the working directory automatically. Codex asks for approval to edit files outside the workspace or to run commands that require network access."

**openai/codex**, https://github.com/openai/codex : description "Coding agent that runs in your terminal"; "This repository is licensed under the Apache-2.0 License."; README: "**Codex CLI** is a coding agent from OpenAI that runs locally on your computer." Basis of "Codex CLI is open source (Apache-2.0), so its side can be checked in the code." This stage read no source file of the repository.

### Claude Code (In real models box)

**How Claude Code works**, https://code.claude.com/docs/en/how-claude-code-works

- "When you give Claude a task, it works through three phases: **gather context**, **take action**, and **verify results**."
- "Claude Code is the layer around the model that provides the tools and manages the context the model sees."
- "It compacts the conversation into a summary. The summary keeps your requests and key code snippets, but detailed instructions from early in the conversation may be lost."
- "Claude Code saves your conversation locally as you work. Each message, tool use, and result is written to a plaintext JSONL file under `~/.claude/projects/`, which enables rewinding, resuming, and forking sessions."

**Manage costs effectively**, https://code.claude.com/docs/en/costs

- "Claude Code computes the dollar figure locally from token counts at list price, unless a `modelPricing` table is in effect." The lesson quotes up to "list price".
- "The figure is an estimate, so for authoritative billing see Manage costs for your organization." The lesson quotes "The figure is an estimate".
- "the multiplied figure also counts toward `--max-budget-usd`". Basis of "its pages mention a command-line flag, `--max-budget-usd`". The flag's own description (the CLI reference) was not opened, so the lesson says only that the pages mention it and that it was not tested.

**Configure permissions**, https://code.claude.com/docs/en/permissions

- Table, for Manual mode: "Read-only | File reads, Grep | No, within the working directory and additional directories"; "Bash commands | Shell execution | Yes, except a built-in set of read-only commands"; "File modification | Edit/write files | Yes, except files such as Claude Code's own plan and auto memory files". The lesson's sentence: "In Manual mode, reading files needs no approval, and shell commands and file edits do, with listed exceptions."
- "Rules are evaluated in order: deny, then ask, then allow."

### Labels in the box

- Documented: every quotation in the table; that Claude Code's page says details can be lost.
- Inferred: that the five rows are "the same five parts" as the reader's program (the lesson's own mapping); that Codex shows tokens and no money on the page opened.
- Not public: "The words Claude Code uses to ask a model for the summary are not on the pages we opened." Worded as a statement about the pages opened. A later stage with more time could search the Claude Code documentation for it and downgrade the label.

### Claims with no outside source (the lesson's own reasoning, or measured here)

- "A check before the call overshoots by at most one call": arithmetic, shown by the Predict question and by test 3 of the step 4 check.
- "Summarising keeps the gist at the price of one more model call, and loses details that nobody chose": from `context-window-and-limits` (published), and Claude Code's own sentence above for the loss.
- The middleware comparison and the two places it stops: the lesson's own.
- "a real tokenizer … makes more tokens than the estimate" on code, JSON and other languages: from the published `tokens-and-cost` lesson (measured there with `o200k_base`). The lesson links to it.
- "Thinking from earlier turns can stay in the conversation and be billed as input": from the published `tokens-and-cost` and `context-window-and-limits` lessons (Anthropic documentation quoted there).

## 3. Widget and flow spec

File: `widgets/project-tiny-assistant.js` (front matter `widget: project-tiny-assistant`). One element and one flow. Both run the supplied program in the page's Python through `LA.py.run`, as `widgets/agent-loop.js` does. Nothing is made up in JavaScript: every message, count and amount comes from the Python run.

### `<tiny-assistant-play id="ta">`

A working chat with the finished `Assistant`, and a panel that shows its inside.

**Python side.** Load `llm`, `agent_tools`, `agent_loop`, `tiny_assistant` from `code/_lib/` (the supplied versions always, not "mine"). Each **Send** is one `LA.py.run`. State lives in JavaScript between runs as the JSON that `Assistant.save` writes (`{"system", "messages", "usd"}`), and goes back in on the next run, so every send is a real load, `send`, save. A harness like the one in `agent-loop.js` wraps three module-level names that `Assistant.send` looks up at call time, `fit`, `chat` and `run_tool`, plus `Ledger.over` and `Ledger.add`, and records events in order:

- `{"part": "ledger", "check": true, "usd": …, "limit": …, "over": bool}` for each `over()` call
- `{"part": "budget", "record": n_messages, "sent": n_messages, "dropped": turns, "fixed": count([system, tools]), "estimate": fixed + count(kept), "budget": …, "kept_from": index}` for each `fit`
- `{"part": "model", "request": reply["request"], "tokens_in": …, "tokens_out": …, "stop_reason": …, "text": …, "tool_calls": […], "model": …, "provider": …}` for each `chat`
- `{"part": "tool", "name": …, "input": …, "result": …, "error": bool}` for each `run_tool`
- `{"part": "ledger", "add": true, "cost": …, "usd": …}` for each `add`
- then the returned `turn`, the new state JSON, and per-message token sizes (`count([m])` is fine) for the list view.

Construct with `Assistant(SYSTEM, TOOLS[:2], FUNCTIONS, budget=<budget>, limit_usd=<limit>)`, where `SYSTEM = "You are the help desk assistant of a small shop. Keep answers short."`. Keys: pass the reader's keys as `agent-loop.js` does, and show the same model line ("Model: stand-in (no key)" / "Claude via your key" / "GPT via your key"). An `LLMError` is shown as a plain message and the state is kept.

**Elements.**

1. A message input (max 300 characters), a **Send** button, and preset buttons that only fill the input: `My name is Ada.` · `Look up the total of order 17, then multiply it by 1.18.` · `What is 17 * 23?` · `What is my name?` · `hello`.
2. The transcript: user lines and assistant text. Under each turn, the status line, built from the returned `turn`: model calls, old turns not sent, cost of the turn in dollars and rupees (`USD_INR` from the Python module), and the label from `WHY` when `why` is not `end`.
3. **The list** (the record): one row per message, with role, a short excerpt (for a tool request: `name(input)`; for a tool result: the content) and its size in tokens. Rows of turns that the last request did not carry are dimmed and marked **not sent**. A thin rule between turns. This is the same list the file would hold.
4. **The budget bar**: one bar the width of the budget. Segments: system prompt and tools (fixed), then the messages sent in the last request. Text under it: "Last request: 416 of 420 tokens (estimate). 1 old turn not sent." If the newest turn alone is over the budget, the bar overflows in the error colour and says so.
5. **The bill**: this turn and the chat, in dollars and rupees, against the limit, as a second bar. With the stand-in, a line: "The stand-in is free. This bill prices its estimated token counts as claude-haiku-5-5."
6. Two number inputs: **Budget** (tokens, default 420, min 150, max 4000) and **Spending limit** (dollars, default 0.0004). Changing either applies from the next send.
7. Buttons **Save**, **New chat**, **Load**. Save copies the current state JSON into a slot kept in the element (and shows it in a `<details>` as pretty JSON: this is the file). New chat clears the list and the bill. Load restores the slot. Load is disabled until something was saved.
8. `el.value` is the text of the last message sent, and the element fires `flow:input` (as `agent-loop-play` does) after each completed send, so the flow redraws. Typing must not trigger the flow.

At 390 px the transcript, the list, the bar and the bill stack in that order.

**Expected numbers with the stand-in, budget 420, limit $0.0004**, sending these in order (run locally by this stage with `code/_lib/tiny_assistant.py`):

| # | Message | Calls | Reply text | Old turns not sent | This turn | Chat total | Record |
|---|---|---|---|---|---|---|---|
| 1 | `My name is Ada.` | 1 | `Hello, Ada. I can use your name as long as this message is in the list you send.` | 0 | $0.000025 | $0.000025 | 2 |
| 2 | `Look up the total of order 17, then multiply it by 1.18.` | 3 | `get_order(17): total: 1250` / `1250 * 1.18 = 1475` | 0 | $0.000106 | $0.000132 | 8 |
| 3 | `What is 17 * 23?` | 2 | `17 * 23 = 391` | 1 | $0.000091 | $0.000223 | 12 |
| 4 | `What is my name?` | 1 | `I do not know. Your name is not in the messages you sent.` | 2 | $0.000033 | $0.000255 | 14 |
| 5 | `hello` | 1 | `Hello. I am the stand-in: …` | 2 | $0.000059 | $0.000314 | 16 |
| 6 | `What is the status of order 42?` | 2 | `get_order(42): status: packed` | 3 | $0.000085 | $0.000399 | 20 |
| 7 | `Say: thank you` | 1 | `thank you` | 3 | $0.000041 | $0.000440 | 22 |
| 8 | `hello` | 0 | (none) `[stopped: the spending limit is reached]` | 0 | $0.000000 | $0.000440 | 22 |

Per call, for the first three messages (fixed part 141 tokens; "estimate" is `141 + count(kept)`, "in/out" is the reply's usage):

- Message 1: estimate 153, sent 1 of 1; usage 153 in, 20 out; stop `end`.
- Message 2, call 1: estimate 212, sent 3 of 3; 212 in, 13 out; `tool_use` `get_order({"order_id": "17"})` → `{"total": 1250, "items": 3, "status": "shipped"}`. Call 2: estimate 290, sent 5 of 5; 290 in, 16 out; `tool_use` `calculator({"expression": "1250 * 1.18"})` → `1475`. Call 3: estimate 358, sent 7 of 7; 357 in, 12 out; `end`.
- Message 3, call 1: estimate 398, sent 9 of 9, 0 turns dropped; 398 in, 15 out; `tool_use` `calculator({"expression": "17 * 23"})` → `391`. Call 2: the record has 11 messages, 9 are sent, 1 turn dropped; estimate 416; 416 in, 4 out; `end`.
- Message 4: record 13, sent 5, 2 turns dropped; estimate 252; 252 in, 15 out.

Note that the trim in message 3 happens between its two calls. The turn's `dropped` is the value from the last `fit` of the turn.

### Flow `assistant-turn` (`<flow-player flow="assistant-turn" input-from="#ta">`)

One turn through the whole program, from the events of the reader's last completed send. Before any send, throw `Object.assign(new Error('Send a message in the box above first.'), { notReady: true })`.

**Layout (wide).** Six boxes that stay in place for every step, each lighting up (`on: true`) when it acts: **You** · **The list** (record, with its message count) · **Budget** (`fit`) · **Ledger** · **Model** · **Tools**. Below the six boxes, a strip that shows the record as small role chips (u, a, t); chips not sent in the current request are dimmed. A message token travels along arrows between the boxes. Narrow layout: the boxes stack top to bottom in the order above.

**Code beside the flow.** The body of `Assistant.send` from `code/_lib/tiny_assistant.py` (it is wider than 34 characters, so it goes under the drawing). Highlight these lines of `send` per step: the two `over()` checks, the `append` of the user message, the `fit` line, the `chat` line, `self.messages.append(reply["message"])`, the `ledger.add` line, the stop-reason test, the `run_tool` and `tool_result` lines, and the two returns.

**Steps**, generated from the events (so a turn with two tool calls has more steps than `hello`):

1. *You → the list.* Caption: `Your message is appended. The list now holds N messages.` (If the turn was refused at the limit, the only steps are: the ledger check, with caption `The chat has cost $X and the limit is $Y. Nothing is appended and nothing is sent.`, then the end step.) Data: the message.
2. *Ledger check.* `Before the call: $X spent of $Y. Carry on.` Data: the event.
3. *Budget.* `fit picks what is sent: K of N messages, D old turns left out. About E of B tokens.` The strip dims the dropped chips. Data: `{record, sent, dropped, fixed, estimate, budget}`.
4. *List → model.* `One request: the system prompt, 2 tool descriptions and K messages.` Clickable: the request JSON (`reply["request"]`).
5. *Model → list.* `The reply: stop reason <reason>. Appended to the list.` with the text or the tool request. Clickable: the reply.
6. *Ledger add.* `usage: I tokens in, O out → $C. The chat has cost $T.` Data: the event.
7. If `tool_use`: *List → tools → list.* `Your code runs get_order("17"). The result is appended.` Clickable: the call and the result. Then back to step 2 for the next call.
8. End: `The turn is over: <why>. S model calls, $C for the turn.` plus `The file is written.` (the widget keeps the state JSON: say "saved" only if that is true in the widget).

**Pause-and-ask steps (two, as the lesson says).**

- Before the first step 5 of the turn: "The request has gone. Which of these does the model keep for your next message?" choices: `Nothing` (correct) · `The system prompt` · `The whole list`. Reveal: "Nothing. The list lives in your program, which is why it can be saved and loaded."
- If the turn had a tool request, before the first step 7: "The reply's stop reason is `tool_use`. What does your program do next?" choices: `Run the function and append the result` (correct) · `Show the reply to the user` · `Wait: the provider runs the tool`. Reveal uses the real call. If the turn had no tool request, ask instead before step 6: "Which numbers set the price of this call?" choices: `The usage in the reply` (correct) · `count(), the estimate made before sending` · `The length of the answer in characters`.
- Never put an answer in the previous step's `data`.

**Numbers to verify the flow**, for message 2 of the table above sent after message 1 (budget 420, limit $0.0004, stand-in): 3 model calls; requests carry 3, 5 and 7 messages; estimates 212, 290 and 358 of 420; usage 212/13, 290/16, 357/12; costs $0.000028, $0.000037 and $0.000042 (sum $0.000106, by the unrounded values: 0.0000277 + 0.000037 + 0.0000417); ledger before the turn $0.000025 and after it $0.000132; tools `get_order` then `calculator`; final text `get_order(17): total: 1250\n1250 * 1.18 = 1475`; `why` is `end`.

## 4. Numbers and outputs quoted in the prose

All from local runs with `python3` 3.14 and no key (the stand-in), and one run of the supplied library in the page's Pyodide, which printed the same step 4 numbers.

| Where | Quoted | Source |
|---|---|---|
| Play, item 1 | the order question "makes three calls to the model, and the list grows by six" | step 1 output: list 2 → 8 |
| Play, item 2 | after `What is 17 * 23?` the first turn is "not sent"; `What is my name?` is then not known | table above, messages 3 and 4 (needs budget 420) |
| The idea, catch-up | the order question takes three calls: `get_order`, `calculator`, answer | step 1 |
| The idea, predict | limit $0.15, $0.10 a call: 2 calls, $0.20 | arithmetic; step 4 check test 3; script part 4 |
| Cost box | about 70 calls, 16,000 tokens in, 900 out, $0.0016 + $0.00045, ₹0.19 | counted by wrapping `chat` in every cell: c1 5 calls, c2 8 (with its prelude), c3 4, c4 21 (with its prelude), b1 7 then 4 on the second run, b2 6 twice, d0 5, d1 1 = 67 calls, about 16,300 tokens in and 910 out. 0.00205 × 92.83 = ₹0.19 |
| Step 1 | list holds 2, 8, 10 messages; third answer names Ada | cell output |
| Step 2 | "always sent: 141 tokens", four turns 298 tokens; budget 500: 0 dropped, 11 sent, name known; 400: 1 dropped, 9 sent, not known; 100: 3 dropped, 1 sent | cell output |
| Step 3, card | 300 in and 20 out = $0.00004 | (300 × 0.10 + 20 × 0.50) ÷ 1,000,000 |
| Step 3 | four calls made (18, 54, 91, 127 tokens in; 6 out each), total $0.000041, fifth not made at a limit of $0.00003 | cell output |
| Step 4 | turns: 1, 3, 2, 1 calls; old turns not sent 0, 0, 1, 2; chat $0.000255 when saved; "loaded 14 messages"; after two more turns $0.000324, over $0.0003; `hello` gets the spending-limit line with 0 calls | cell output |
| Experiment 1 | 6 runs of `check_stock`, turn $0.000220, list ends with `tool`, `hello` answered; second run: 4 calls, $0.000069 after three and $0.000110 after four, `hello` refused | cell output and a per-call print |
| Experiment 2 | 141 of the 260 tokens are fixed; old turns not sent 0, 0, 2, 3, 3; last answer "I do not know…"; record True, next request False; second run: "Your name is Ada. It is in the system prompt you sent." | cell output; `count([SYSTEM, TOOLS[:2]])` is 141 (147 with the added sentence) |
| Go deeper, naive trimmer | roles `['tool', 'assistant', 'tool', 'assistant', 'user', 'assistant']`, then `LLMError` "Every tool call needs exactly one tool result, in the very next message." | cell output |
| Go deeper, estimate | 157 and 157 | cell output |
| Extension 1 | `fit` dropped 3, starts with `Say: step three is done`; `fit_pinned` dropped 3, starts with the task | cell output |
| Extension 2 | `({'total': 480, 'items': 1, 'status': 'packed'}, False)`, the declined tuple, `asked about: ['cancel_order'] \| cancelled: []` | cell output |
| README | 5 cents is about ₹4.64 | 0.05 × 92.83 |

Cells: for each of the six cells with a check, the solution passes and the untouched starter fails. Wrong answers tried against the checks (57 variants; each either fails with a message that names the mistake, or is a correct alternative): step 1: sending only the newest message, `chat(text)`, appending `reply["text"]`, `reply` or a hand-built message, testing `== "end"`, testing the text, the reversed condition (`not reply["tool_calls"]` passes: it is equivalent). Step 2: `count(system)` alone, `count(tools)` alone, `len(...)`, `count(system, tools)`, `count(system) - count(tools)` (passes: equivalent), and five wrong conditions for `starts`. Step 3: no division, ÷ 1,000, misplaced brackets, one price for both lines, swapped prices, input only, wrong keys, four wrong `over` comparisons (`>` passes: equivalent away from equality). Step 4: reversed or missing ledger check, wrong argument order, no trimming, cumulative total added to the turn, tokens added as money, nothing added. Extensions: five and five.

Three wrong answers stop the reader's own demonstration lines with a raw Python or `LLMError` before the check can speak. Each is decoded in a hint: `LLMError` "Every tool call needs exactly one tool result" (step 1 hint 1, step 2 hint 3), "each message needs a role" (step 1 hint 2), "The last message must come from the user or a tool" (step 1 hint 3), `TypeError` from `count(system, tools)` (step 2 hint 1), `TypeError` about `-` (step 4 hint 2).

## 5. Could not confirm

- The RBI reference rate was not re-opened today by this stage (see section 2). It is the figure the published `tokens-and-cost` lesson uses.
- Anthropic's page on removed sampling parameters was not re-opened. The lesson's one line rests on the published `sampling` lesson and on `llm.py`.
- Nothing in this lesson was run with a real key. The lesson and the README say so. In particular: whether a real model's `reply["model"]` starts with `claude-haiku-5-5` or `gpt-6-luna` (the ledger matches by prefix, and raises `KeyError` with a clear message otherwise), and whether a saved chat with a real model's `original` blocks reloads and continues, are untested.
- `--max-budget-usd`: only its mention on the costs page was read.
- No source file of `openai/codex` was read.
- The link targets in "What is missing" are lessons that are planned, not written. Their ids were checked against `content/curriculum.json`.
- `0-start/kinds-of-models` and `0-start/follow-an-ai-conversation` are still drafts. This lesson does not link to them and uses none of their catch-up cards.

## 6. Notes for later stages

- **`needs` has thirteen cards**, more than any other lesson, because the brief asks for a card at every point of use and the exam is the module's exam. Ten are in the core or Go deeper where the part is used; `stateless-api`, `next-token-prediction`, `generate-loop` and `temperature` sit in the Go deeper section "From `hello` to the reply", which carries the cumulative trace. If "Before you start" looks too long with thirteen, the walkthrough stage may prefer to keep the cards in the text and shorten the list at the top: that needs a shell change, not a lesson change.
- **Length.** The core is about 2,240 words by a script count, of which about 270 are the eight "In this project" notes inside catch-up cards. Without them it is the length of `messages`. My honest estimate is 21 to 22 minutes. First candidates to move to Go deeper: the middleware comparison at the end of The idea, and the second run of Experiment 1.
- **Hand notes:** four (five parts, the crossed-out "delete old messages", five reasons a turn ends, where a cut is safe).
- **`saves="tiny_assistant"` on step 4.** The saved version is the whole prelude plus the cell: `llm.py`, the two supplied libraries and the reader's steps 1 to 4, demonstration lines included. When a reader ticks "use mine" in a later cell, those demonstration lines run again before it (about 21 model calls with the stand-in; their output is prelude output). The same is true of the other lessons that use `saves`, but here the prelude calls a model. If that is unwanted, the cheapest fix is in `py-cell`: save only the cell's own code for cells with `llm`.
- **`b2-cell` and the Go deeper cells** use the supplied `tiny_assistant`, and redefine nothing from it.
- **`d0-naive` is `expect-error`**: it must fail with the `LLMError` quoted in the prose.
- **The stand-in and "times".** `What is the total of order 17 times 1.18?` makes the stand-in compute 17 × 1.18 = 20.06: it matches words, not meaning. The README, the terminal prompt and the Play presets therefore use `Look up the total of order 17, then multiply it by 1.18.`
- **`get_order` in `agent_tools.py` appends to `LOG`**; Experiment 1 counts on `LOG` being empty at the start of the cell, which it is, because the library is loaded fresh for each run.
- **No glossary entries were added.** Every term used is already there: `turn`, `harness`, `spend-limit`, `compaction`, `stop-reason`, `usage`, `stand-in`, `temperature`. The lesson defines "turn" and "step" for itself in The idea; the glossary's `turn` entry was written for the agent lesson, where a turn is one trip round the loop. A later stage may want to add the second meaning to that entry's `loose` field.
- **Resources.** Five entries added with `tools/add.py` (`claude-code-costs`, `claude-code-permissions`, `codex-developer-commands`, `codex-approvals-security`, `openai-codex-repo`), and this lesson's id added to the `lessons` list of five existing ones. No In the wild card, as briefed. No What's new entry is proposed.
- **`code/0-start/README.md`** (the module project file that `AUTHORING.md` mentions) does not exist for any module, and was not created. The project's README is in the project folder, as the brief asks.
- **The test file** was run locally once with `python3 test_assistant.py` (9 tests, about 2 ms, no network), as the brief asked. CI does not run it.
- **Exam.** Fourteen questions. The learner reads this lesson and its thirteen cards only. Questions 1, 2 and 14 are the ones that must not be wrong: the cumulative trace, the trim by hand, and the trap. Question 13 needs the In real models box, so the learner must be given the whole lesson file, not only the core.
