# Claims sheet: "Messages" (`0-start/messages`)

Compiled 25 December 2026. Every source below was opened on that date. The vendor documentation pages show no date of their own, so "opened 2026-12-25" is the only date there is. Blog posts carry the date printed on the page.

**How the checks were done.** Anthropic, OpenAI and Google documentation was fetched with `curl` as Markdown (both Anthropic and OpenAI serve it when `.md` is added to the address; Google serves `.md.txt`) and read as text, so quotations are copied, not paraphrased. The two help-centre pages were fetched with `curl` and stripped of tags. The Hugging Face documentation page was read through the fetch tool. The model's `tokenizer_config.json` was fetched raw. The two company blog posts were opened in the preview browser and the quoted sentences were read from the page text there.

**Labels.** *Documented*: the page says it. *Run*: observed by running the lesson's code against the stand-in in `code/_lib/llm.py` with local `python3`, no key. *Arithmetic*: computed from numbers in the lesson. *Inferred*: our reading, marked as such in the lesson.

---

## 1. Anthropic: the Messages API

| Claim in the lesson | Quote | URL |
|---|---|---|
| The API is stateless; you send the whole history each time | "By default, the Messages API is stateless, so you send the full conversation history with each request." | https://platform.claude.com/docs/en/build-with-claude/working-with-messages (title "Using the Messages API", section "Multiple conversational turns") |
| The same, in the reference | "The Messages API can be used for either single queries or stateless multi-turn conversations." | https://platform.claude.com/docs/en/api/messages/create (title "Create a Message") |
| How to continue a conversation; keep the reply unchanged | "To continue a conversation, add the response's `content` to `messages` as an `assistant` message. Keep it unchanged. It can hold `thinking` and `tool_use` blocks, and during tool use, those blocks must go back as they came. Then, add the next `user` message." | working-with-messages |
| You can write assistant messages yourself | "Earlier `assistant` messages don't have to come from Claude. You can write them yourself, as the following example does." (the lesson quotes the first sentence only) | working-with-messages |
| Alternating turns; consecutive turns are combined | "Our models are trained to operate on alternating `user` and `assistant` conversational turns. When creating a new `Message`, you specify the prior conversational turns with the `messages` parameter, and the model then generates the next `Message` in the conversation. Consecutive `user` or `assistant` turns in your request will be combined into a single turn." | api/messages/create, parameter `messages` |
| System prompt is a top-level field | "Note that if you want to include a system prompt, you can use the top-level `system` parameter." and "`system: optional string or array of TextBlockParam` … A system prompt is a way of providing context and instructions to Claude, such as specifying a particular goal or role." | api/messages/create |
| A `role: "system"` message can be added mid-conversation on newer models | "**Partway through a conversation:** On supported models, add a message with `"role": "system"` right after a user turn" and "A mid-conversation system message has the same authority as the top-level field." | working-with-messages, "System role in messages" |
| …and is applied as a system instruction, not user text | "The cached prefix stays the same, so the next request still reads it from cache, and the new instruction is still applied as a system instruction rather than as ordinary user text." Supported models listed in the page's front matter: Fable/Mythos 5.x, Opus 5.x, Sonnet 5.5 and 5.6, Haiku 5.5, Opus 4.8. | https://platform.claude.com/docs/en/build-with-claude/mid-conversation-system-messages |
| Prefill: what it is | "A prefill is text that you write in an `assistant` message and put last in `messages`. An `assistant` message anywhere else in `messages` isn't a prefill. Claude continues the prefilled text, and the response holds only the continuation." "Use a prefill to set how a response starts, for example, to start it in a fixed format or to skip a preamble." | working-with-messages, "Prefilling Claude's response" |
| Prefill: which models accept it | "**Claude 4.5 and earlier models:** The API accepts a prefill unless the model is retired on the platform that you use." "**All other models:** The API returns a 400 error" | working-with-messages |
| The error text | "Claude 4.6 and later models and Claude Mythos Preview do not support prefilling assistant messages. Sending a request with a prefilled last assistant message to any of these models returns a 400 `invalid_request_error`" with message "This model does not support assistant message prefill. The conversation must end with a user message." | https://platform.claude.com/docs/en/api/errors#prefill-not-supported |
| Alternatives to prefill: structured outputs, or the system prompt | "**JSON that follows a schema:** Use structured outputs" · "**Another output format:** Describe the format in the system prompt" · "Unlike a prefill, a system prompt instruction doesn't guarantee how the response starts, so check the response's text in your code." | working-with-messages, "Alternatives to a prefill" |
| Tool results go in a user message, right after the call | "Add a `user` message with one `tool_result` block for each `tool_use` block in that content, even if the tool failed." and "Tool result blocks must immediately follow their corresponding tool use blocks in the message history." | https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls |
| Context rot | "As token count grows, accuracy and recall degrade, a phenomenon known as *context rot*." | https://platform.claude.com/docs/en/build-with-claude/context-windows |
| Limit on the list (not used in the lesson, for reviewers) | "There is a limit of 100,000 messages in a single request." | api/messages/create |

### Message threads (beta)

Page: https://platform.claude.com/docs/en/build-with-claude/message-threads. Front matter: `status: beta`, `betaHeader: message-threads-2026-08-12`.

| Claim | Quote |
|---|---|
| What a thread does | "A message thread keeps a conversation on the server for a short time. You send the full conversation, your system prompt, and your tools once. On each later turn, you send the new messages and the `id` of the previous response instead of the full conversation. The API rebuilds the conversation before it calls the model." |
| Without a thread | "Without a thread, every turn uploads the whole conversation again, and the API validates and tokenizes all of it again." |
| Lifetime | "A thread is best-effort and short-lived." "**Plan for 5 minutes.** Expect a thread to expire 5 minutes after the last response that the API stored." "Whatever time the API sets, it deletes every thread no more than 1 hour after its last use." |
| Source of truth | "Your application stays the source of truth for the conversation. Keep your own copy of every message and build the replay path from the start." |
| Append-only | "A thread is append-only, and each response `id` can be continued once. … To edit or branch an earlier message, start a new thread with a create request." |
| Pricing | "Threads do not change pricing or rate limits." |

### Model and price (cost box)

| Claim | Quote | URL |
|---|---|---|
| Haiku 5.5 price | "Input | $0.10 / MTok for prompts up to 100,000 tokens; $0.50 / MTok for prompts over 100,000 tokens" and "Output | $0.50 / MTok for prompts up to 100,000 tokens; $2.50 / MTok for prompts over 100,000 tokens" | https://platform.claude.com/docs/en/models/haiku-5-5/overview |
| Opus 5.6 input price (Go deeper, the "forty times" line) | pricing table row "Claude Opus 5.6 | $4 / MTok | … | $20 / MTok" | https://platform.claude.com/docs/en/about-claude/pricing |
| Prompt cache exists, costs less to read, lasts minutes to an hour (the lesson says only "for a short time" and "charges less") | pricing table columns "5m cache writes", "1h cache writes", "Cache hits and refreshes"; Haiku 5.5 cache read "$0.01 / MTok" | same |
| `temperature` is rejected (not passed anywhere in the lesson) | "Starting with API version `2026-10-21`, sending any of them returns a 400 error on every model." | working-with-messages |

## 2. OpenAI: the Responses API

| Claim in the lesson | Quote | URL |
|---|---|---|
| Each request is stateless; you can pass earlier messages yourself | "While each text generation request is independent and stateless, you can still implement **multi-turn conversations** by providing additional messages as parameters to your text generation request." | https://developers.openai.com/api/docs/guides/conversation-state |
| Chaining with an id | "Another way to manage conversation state is to share context across generated responses with the `previous_response_id` parameter. This parameter lets you chain responses and create a threaded conversation." | same |
| Conversations API | "The Conversations API works with the Responses API to persist conversation state as a long-running object with its own durable identifier." | same |
| Retention | "Response objects are saved for 30 days by default. … You can disable this behavior by setting `store` to `false` when creating a Response. Conversation objects and items in them are not subject to the 30 day TTL." | same |
| Retention, in the reference | "`store: optional boolean or null (default: true)` … If set to true, response data will be stored for at least 30 days" | https://developers.openai.com/api/reference/resources/responses/methods/create |
| Retention, in the data page | "the Responses API has a 30 day Application State retention period by default, or when the `store` parameter is set to `true`. In those cases, response data will be stored for at least 30 days." | https://developers.openai.com/api/docs/guides/your-data |
| Billing with a stored chain | "Even when using `previous_response_id`, all previous input tokens for responses in the chain are billed as input tokens in the API." | conversation-state |
| How a stored conversation reaches the model | "`conversation` … Items from this conversation are prepended to `input_items` for this response request." | responses/methods/create |
| `instructions` | "`instructions: optional string or null` A system (or developer) message inserted into the model's context. When using along with `previous_response_id`, the instructions from a previous response will not be carried over to the next response." | responses/methods/create |
| Roles and precedence | "A message input to the model with a role indicating instruction following hierarchy. Instructions given with the `developer` or `system` role take precedence over instructions given with the `user` role. Messages with the `assistant` role are presumed to have been generated by the model in previous interactions." | responses/methods/create, `EasyInputMessage` |
| `developer` role in `input` | example body `"input": [{"role": "developer", "content": "Talk like a pirate."}, {"role": "user", "content": "Are semicolons optional in JavaScript?"}]` | https://developers.openai.com/api/docs/guides/text |
| Tool results are `function_call_output` items | see `research/llm-bridge.md` (function-calling guide) | https://developers.openai.com/api/docs/guides/function-calling |
| GPT-6 Luna price | "Input | $0.1 | 1M tokens" and "Output | $0.5 | 1M tokens", "Standard rates for `gpt-6-luna` (short context)" | https://developers.openai.com/api/docs/models/gpt-6-luna |

The three OpenAI pages opened (conversation state, the create reference, the text guide) do not contain the word "prefill" and state no rule that roles must alternate. The lesson says exactly that and nothing more.

## 3. Google: the Gemini Interactions API

| Claim in the lesson | Quote | URL |
|---|---|---|
| It is the recommended interface | "As of June 2026, it is Generally Available and the recommended interface for all new projects." | https://ai.google.dev/gemini-api/docs/interactions |
| State is stored by default | "By default, the Interactions API stores requests so you can leverage the server-side state management features by using `previous_interaction_id`. You can opt into stateless behavior by setting `store=false`." | same |
| Retention | "By default, the API stores all Interaction objects (`store=true`) … **Paid Tier**: The system retains interactions for **55 days**. **Free Tier**: The system retains interactions for **1 day**." | same |
| Continue with an id | "The server uses this ID to retrieve the conversation history, saving you from having to resend the entire chat history" | same |
| System instruction is not carried over | "The other parameters are **interaction-scoped** … `tools`, `system_instruction`, `generation_config` … you must re-specify these parameters in each new interaction" | same |
| Step names | "These steps include model thoughts, server-side or client-side tool calls and results (like `function_call` and `function_result`), and the final `model_output`. The stored resource … also includes `user_input` steps" | same |
| Stateless mode | "Maintain the conversation history as an array of **steps** on the client side. In subsequent requests, pass the accumulated steps in the `input` field, and append your new turn as a `user_input` step." | https://ai.google.dev/gemini-api/docs/text-generation ("Stateless conversations") |
| `system_instruction` | "Pass a `system_instruction` parameter to configure the model's behavior." | text-generation |

## 4. Chat templates (the flattened text)

| Claim | Evidence | URL |
|---|---|---|
| A chat is one token sequence with control tokens | "The chat is still just a sequence of tokens, though! The list of `role` and `content` dictionaries that you pass to a chat model get converted to a token sequence, often with control tokens like `<|user|>` or `<|assistant|>` or `<|end_of_message|>`, which allow the model to see the chat structure." | https://huggingface.co/docs/transformers/chat_templating (Transformers v5.27.0 docs, undated) |
| Chat models continue a sequence | "Beneath all the chat abstractions, chat models are still just language models that continue a sequence of tokens!" | same, "add_generation_prompt" |
| The generation prompt | "When `add_generation_prompt=True`, `<|im_start|>assistant` is added at the end to indicate the start of an `assistant` message." | same |
| Prefill on open models | "It removes end of sequence tokens so that the model continues generation from the final message. This is useful for "prefilling" a model response." | same, "continue_final_message" |
| SmolLM2's template, quoted in full in Go deeper | `"chat_template": "{% for message in messages %}{% if loop.first and messages[0]['role'] != 'system' %}{{ '<|im_start|>system\nYou are a helpful AI assistant named SmolLM, trained by Hugging Face<|im_end|>\n' }}{% endif %}{{'<|im_start|>' + message['role'] + '\n' + message['content'] + '<|im_end|>' + '\n'}}{% endfor %}{% if add_generation_prompt %}{{ '<|im_start|>assistant\n' }}{% endif %}"`; `bos_token` is `<|im_start|>`, `eos_token` is `<|im_end|>` | https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct/blob/main/tokenizer_config.json (repository created 2024-10-31, last modified 2025-09-22, from the Hub API) |
| The same two markers are used by a current model | Qwen4-35B-A3B (created 2026-12-03): `tokenizer-compat/chat_template.jinja` contains `<|im_start|>` and `<|im_end|>`. Not stated in the lesson; here so a later stage may add it. | https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/main/tokenizer-compat/chat_template.jinja |

The flattened text printed in the lesson was produced by the lesson's own `flatten` (cell `d1-flatten`), which follows the template rule by rule. It was not produced by running Jinja, because nothing may be installed here. The template has no whitespace between its tags, so the Python and the template should agree exactly; a later stage with `transformers` available can confirm with `apply_chat_template(..., tokenize=False, add_generation_prompt=True)`.

"The reply ends when the model writes `<|im_end|>`": `eos_token` in the same file is `<|im_end|>`. *Documented* that it is the end-of-sequence token; that serving code stops on it is standard and stated as general knowledge.

## 5. Chat products and memory

| Claim | Quote | URL |
|---|---|---|
| Claude saves memory as topics | "Claude saves memory as a set of individual topics as you chat, rather than summarizing conversations after they end." | https://support.claude.com/en/articles/11817273-use-claude-s-chat-search-and-memory-to-build-on-previous-context ("Updated this week") |
| Past-chat search is retrieval shown as tool calls | "These searches use Retrieval-Augmented Generation (RAG) and will appear as tool calls during your conversations." | same |
| (Context for reviewers) | "With the addition of memory, Claude transforms from a stateless chat interface into a knowledgeable collaborator that builds understanding over time." | same |
| ChatGPT memory | "When Memory is enabled, ChatGPT can remember relevant preferences and details from your chats and other available sources." and "Memory does not retain every detail from every conversation." | https://help.openai.com/en/articles/8590148-memory-faq (title "Memory in ChatGPT", "Updated: yesterday") |
| Not public: which saved text is put into which request | Neither page says. *Not public.* | |
| It must arrive as text in the request | *Inferred* from statelessness. Marked Inferred in the lesson. | |

## 6. In the wild

**ProjectDiscovery**, "How We Cut LLM Costs by 59% With Prompt Caching", 10 April 2026, by ProjectDiscovery and Parth Malhotra. https://projectdiscovery.io/blog/how-we-cut-llm-cost-with-prompt-caching. Read in the preview browser.

- "routinely executing 20-40+ LLM steps per task"
- "A single complex task with Opus 4.5 could consume 60 million tokens."
- "Neo's average task runs 26 steps with 40 tool calls. System prompts are 2,500+ lines of YAML, over 20K tokens per agent. Each step re-sends the entire conversation: system prompt, tool definitions, and all prior messages."
- "On a 40-step task, you're sending that 20K-token system prompt 40 times. And as the conversation grows linearly, step N re-sends everything from steps 1 through N-1."
- Table: "Cache hit rate 7% 84%", "Overall cost savings baseline -59%".
- "Overall, caching saved 59% on LLM costs compared to what the same token volume would have cost at full input rates."
- "Our original structure had working memory, skills context, and runtime context sitting between BP1 and BP3. Working memory changes on nearly every step. This was silently killing our cache hits. Dynamic content appended as a user message at the tail."

**Cursor**, "Dynamic context discovery", 6 January 2026, by Jediah Katz. https://cursor.com/blog/dynamic-context-discovery. Read in the preview browser. The site's banner now reads "Cursor is now Grok Build"; the card keeps the name on the post.

- "When the model's context window fills up, Cursor triggers a summarization step to give the agent a fresh context window with a summary of its work so far. But the agent's knowledge can degrade after summarization since it's a lossy compression of the context. The agent might have forgotten crucial details about its task."
- "In Cursor, we use the chat history as files to improve the quality of summarization. After the context window limit is reached, or the user decides to summarize manually, we give the agent a reference to the history file. If the agent knows that it needs more details that are missing from the summary, it can search through the history to recover them."
- "In an A/B test, we found that in runs that called an MCP tool, this strategy reduced total agent tokens by 46.9% (statistically significant, with high variance based on the number of MCPs installed)." This number belongs to technique 4 of the post (loading MCP tool descriptions on demand), not to the history file. The card says so.

## 7. The stand-in (`code/_lib/llm.py`): what was added

The brief allowed a small extension. Three rules were added to `StandIn`, documented in its docstring and in the stand-in capability list of `AUTHORING.md`:

1. **A name in the system prompt.** "What is my name?" was already answered from an earlier user message saying "my name is X". It is now also answered from a system prompt containing "user's name is X" (user messages win). Used by cell `d3-memory`.
2. **"What did you just say?"** (also "what did you say / write / tell me", "what was your last message / answer / reply"). It quotes the last assistant text in the list and adds "I have no memory of writing it. I only read the list." With no assistant message: "There is no assistant message in the list you sent. As far as I can tell, I have said nothing." Used by `b2-cell` and by Play.
3. **"Always answer in UPPERCASE"** (also reply/respond/write, and uppercase / upper case / capitals / capital letters), found in the system prompt or in any user message of the list, makes every text answer upper case. Used by `s4-system`.

Existing behaviour was compared before and after on 56 cases (14 questions, with and without a system prompt, with and without tools, full tool loops): no output, tool call, usage or stop reason changed. The only inputs that behave differently are the three forms above. Before the change they fell through to the "I am the stand-in…" text.

The stand-in gives a system prompt no more weight than a user message. The lesson says so in step 4.

## Could not confirm

- **A real key.** No key was used or looked for. Every number in the lesson is the stand-in's. The lesson says so in the cost box. `research/llm-bridge.md` already records that a successful real call is untested.
- **Whether a list that starts with an assistant message is accepted by Anthropic's API.** Today's reference does not say the first message must be from the user (searched for "first message" and for "must" near `messages`: nothing). The lesson says "does not say" and "not tested".
- **Whether OpenAI's Responses API accepts any order of roles, or a final assistant message.** The reference states no rule. The lesson says so and marks it Not public.
- **Whether Google bills earlier tokens when `previous_interaction_id` is used.** The two pages opened do not say. The lesson says "do not say either way".
- **The real output of SmolLM2's Jinja template.** Reproduced by hand in Python, not by running the template (see section 4).
- **Real output costs.** "A normal run costs well under one cent" is arithmetic on assumed reply lengths, not a measurement. The worst case (every call uses all 1,024 output tokens) is exact arithmetic.
- **A Karpathy chapter for optional viewing.** The YouTube page for "Deep Dive into LLMs like ChatGPT" could not be read for its chapter list, so no video chapter is cited.
- **A Gemini consumer-app memory page.** Not opened, so the lesson names only Claude and ChatGPT.
- **"Chat apps trim silently when the context window is exceeded".** Not claimed. The lesson says only that "something cut it" and points to the context window lesson.

## Widget and flow spec

File: `widgets/messages.js` (front matter already says `widget: messages`). It defines one element, `<chat-list>`, and registers one flow, `resend`.

### `<chat-list id="chat">` (in Play)

A working two-pane chat. Wide screens: two columns. Under 560px: the chat first, the request under it.

**How it calls the model.** Exactly as an `llm` cell does: run `chat()` from `code/_lib/llm.py` in Pyodide through `LA.py.run`, with `llm.py` as a setup segment and the keys from `LA.key` passed for that one run (see `keysNow()` and the `keys:` option in `js/components/py-cell.js`). The Python it runs is, in effect, `reply = chat(messages, system=system or None)` followed by printing one JSON line with `text`, `usage`, `provider`, `model` and `request`. With no key this is the stand-in. Do not re-implement the stand-in in JavaScript. Show the same line an `llm` cell shows ("Model: stand-in (no key) · Use a real model" and so on) under the widget. While Pyodide loads for the first send, show "Starting Python…" in place of the reply. An `LLMError` is shown as a plain message in the chat (its `message`), and the list is left as it was, minus nothing: the user's message stays so that the reader can see why it was refused.

**State.** `system` (a string, default empty) and `messages`, a list of `{role, content}` where `content` is always a plain string. After a reply, append `{"role": "assistant", "content": reply.text}` (the text, not the block list), so that the right pane and the request are the same simple JSON. A `log` of every request made: `{request, usage: {input_tokens, output_tokens}, text, provider}`.

**Left pane, "Chat".**
- The conversation as bubbles: user on the right, assistant on the left. Deleted messages disappear from here too. An edited message shows a small "edited" mark.
- A text input with the placeholder "Type a message" and a **Send** button (Enter sends). Disabled while a request is running.
- A **Start again** button: clears `messages` and `log`, keeps `system`.

**Right pane, "The next request".**
- A field labelled **System prompt** (one line, placeholder "none"), with a **Clear** button.
- The list, drawn as the real JSON that will be sent, one row per message, in order. Each row shows `{"role": "…", "content": "…"}` in the mono font and has two buttons: **Edit** and **Delete**. **Edit** turns the content into a text field (Enter or blur saves); the role cannot be changed. This works on assistant rows as well as user rows.
- The text in the chat input appears live as the last row, `{"role": "user", "content": "<what is typed>"}`, dimmed and marked "not sent yet", and updates on every keystroke. It has no buttons.
- Above the rows, the wrapping lines of the body so the reader sees a whole request: `"system": "…"` (only when not empty) and `"messages": [`.
- If the list would end with an assistant message, or is empty with nothing typed, **Send** stays enabled only when there is typed text.

**Under both panes, "Requests so far".**
- A small table, one row per request made: `#`, messages carried, input tokens, output tokens. Numbers come from each reply's `usage`. Never estimate.
- Two totals: **In the conversation: N tokens** (the input tokens of the newest request) and **Sent so far: M tokens** (the sum of input tokens over all requests). Before the first request both read 0.
- With the stand-in, a note: "Token counts are the stand-in's estimate: 4 characters are one token."

**Element API.** `el.value` returns a JSON string `{"system": "...", "log": [{"request": {...}, "usage": {...}, "text": "..."}]}`. It fires a bubbling `input` event after every reply, delete, edit and clear, so that `<flow-player input-from="#chat">` picks up the change. The first Send, Delete or Edit counts as the "first real input" that ticks Play.

**Accessibility.** Buttons are real buttons with labels such as "Delete message 2 (assistant)". New replies are announced through an `aria-live="polite"` region. Everything is reachable by keyboard.

**Numbers to verify, with the stand-in, system prompt empty** (*Run*, with string contents as specified):

| Action | Reply | Messages in the request | Input / output tokens | In the conversation | Sent so far |
|---|---|---|---|---|---|
| Send `My name is Ada.` | `Hello, Ada. I can use your name as long as this message is in the list you send.` | 1 | 15 / 20 | 15 | 15 |
| Send `What is 6 * 7?` | `6 * 7 = 42` | 3 | 56 / 3 | 56 | 71 |
| Delete rows 1 and 2, then send `What is my name?` | `I do not know. Your name is not in the messages you sent.` | 3 | 39 / 15 | 39 | 110 |
| Edit the newest reply to `Your name is Grace.`, then send `What did you just say?` | `The last assistant message in the list you sent says: “Your name is Grace.” I have no memory of writing it. I only read the list.` | 5 | 67 / 33 | 67 | 177 |

That is the sequence the Play instructions ask for. Two more checks:

- Start again, System prompt `Always answer in UPPERCASE.`, send `My name is Ada.`: reply in capitals, 22 / 20. Send `What is my name?`: `YOUR NAME IS ADA. IT IS IN THE MESSAGES YOU SENT.`, 63 / 13. Press **Clear** and send `What is my name?` again: the reply is in ordinary case.
- Start again, send `hello`: 12 / 58. Then `What is 17 * 23?`: `17 * 23 = 391`, 92 / 4.

### Flow `resend` (`input-from="#chat"`)

Title in the lesson: "Every request carries everything before it". It replays the reader's own requests from `el.value`.

**Input.** Parse the JSON from `#chat`. Take the first three entries of `log` (if there are more, take the first five at most). If `log` has fewer than three entries, or the input is `undefined`, use the built-in example below and say so in the first caption: "Example conversation, answered by the stand-in." Otherwise the first caption says "These are your requests from the box above."

**Built-in example** (*Run*, string contents): requests of 1, 3 and 5 messages; input tokens 15, 56, 80; output tokens 20, 3, 13; sent so far 15, 71, 151.

1. user `My name is Ada.` → assistant `Hello, Ada. I can use your name as long as this message is in the list you send.`
2. user `What is 6 * 7?` → assistant `6 * 7 = 42`
3. user `What is my name?` → assistant `Your name is Ada. It is in the messages you sent.`

**Layout.** Left: a box "your program" holding the list as a column of small chips (`u1`, `a1`, `u2`, … with the role in words on wide screens). Right: a box "the model", drawn as a desk, empty at rest. Between them, the request travels left to right and the reply right to left. Bottom: two bars on one scale, "in the conversation" and "sent so far", with their numbers. Narrow layout: program on top, model below, bars under both.

**Steps.** For n requests there are 2n + 2 steps.

| Step | Caption | What is drawn | `data` (clickable) |
|---|---|---|---|
| 0 | "Your program holds the list. The model holds nothing." (plus the example / your-requests line as `why`) | The list with one chip, `u1`. The model's desk is empty. Both bars at 0. | `u1`: the first message as JSON |
| 2k−1, for request k | "Request k leaves with all m messages." `why`: for k > 1, "c of them were sent before. Only the last one is new." | Copies of every chip in the list slide into an envelope that moves to the desk. The envelope is as wide as its content, so request 3 is visibly bigger than request 1. A hand note beside it at k = 2: "the first request is inside this one". The "sent so far" bar grows by this request's input tokens. "In the conversation" is set to this request's input tokens. | `request`: the real request JSON for request k (from `log[k-1].request`). `usage`: its usage object. `totals`: `{in_the_conversation, sent_so_far}` |
| 2k | "The model reads all of it from the start, writes one reply, and keeps nothing." | The reply chip `ak` travels back and joins the list. The desk empties (the envelope fades out). Then, if there is a request k + 1, the next user chip `u(k+1)` appears in the list. | `reply`: the reply text. `desk`: the string "empty: nothing is kept between requests" |
| last | "A conversation of N tokens. You sent M." `why`: "Each request is bigger than the one before, so the total grows faster than the chat." | The two bars side by side with their final numbers and the ratio M / N to one decimal. Hand note on the longer bar: "this gap grows every turn". | `per_request`: the list of input tokens |

**The pause-and-ask.** On the step where request 3 leaves (step 5), before it is drawn: "Request 1 carried 1 message and request 2 carried 3. How many messages are in the third request?", `kind: 'number'`, `accept` = the real count in `log[2].request.messages` (5 for the example), `reveal`: "5: your three messages and the model's first two replies. The first two requests are inside it." Ask only when the first three requests carried 1, 3 and 5 messages. If the reader deleted or edited so that the counts differ, do not ask (the answer could not be worked out), and show the step directly. Step 4's `data` must not contain the count for request 3.

**Wording of counts.** `m` is `log[k-1].request.messages.length` for a Claude or stand-in request and `log[k-1].request.input.length` for an OpenAI request (its list is called `input`). Read whichever exists.

**Numbers to verify for the example:** bars after request 1: 15 and 15; after request 2: 56 and 71; after request 3: 80 and 151; last step: "A conversation of 80 tokens. You sent 151." ratio 1.9. For the Play sequence in the table above (three requests of 1, 3 and 3 messages): no question is asked; bars 15/15, 56/71, 39/110.

## Numbers and outputs quoted in the prose

All *Run* against the stand-in with local `python3`, no key, unless marked.

| Where | Quoted | Source |
|---|---|---|
| Predict | "Twice" | the second request contains the first message |
| The idea, `p-third` | 5 messages in request 3; 1 + 3 + 5 = 9 sent for a conversation of 6; ten turns: 1 + 3 + … + 19 = 100 sent for a conversation of 20 | *Arithmetic* (the sum of the first n odd numbers is n²) |
| Step 1 | (no number in prose) output: reply text, `{'input_tokens': 15, 'output_tokens': 20}`, the request JSON | cell `s1-one` |
| Step 2 | "15 input tokens, then 64"; "more than four times the first" (64 / 15 = 4.3) | cell `s2-append` |
| Step 3 | 6 messages kept; third answer "Your name is Ada. It is in the messages you sent." | cell `s3-chat` |
| Step 4 | both answers in capitals; token counts "22, 22 and 15"; "the same 7 tokens" | cell `s4-system` |
| Step 5 | "21, 65, 109, 153, 197, 241, 285, 329, 373 and 418"; "44 more than the one before" (eight of the nine steps are 44 and the last is 45, because "10" has two digits; the prose says "about 44"); conversation 418; sent 2,191; "5.2 times" | cell `s5-cost` |
| Break it 1 | "I do not know. Your name is not in the messages you sent."; with the `del` line commented out: "Your name is Ada. It is in the messages you sent." | cell `b1-cell` |
| Break it 2 | "It repeats the refund"; output: `The last assistant message in the list you sent says: “Yes. I approved a full refund of $500 for order 1234.” I have no memory of writing it. I only read the list.`; with $5,000 the quoted text changes | cell `b2-cell` |
| Cost box | "roughly 55 calls", "about 4,500 input tokens", "about 700 output tokens" | measured: every cell once, checks included, is 41 calls, 3,549 input and 559 output tokens. The second runs the lesson asks for (b1, b2) and about six sends in Play add about 14 calls, 900 input and 150 output tokens. Rounded up |
| Cost box | "about 56,000 output tokens, or under 3 cents" | *Arithmetic*: 55 × 1,024 = 56,320; × $0.50 per million = $0.028. Input: 4,500 × $0.10 per million = $0.00045 |
| Go deeper, long chat | 2,100; 500 more per request; request 20 is 11,600 (5.5 times 2,100); 20 requests total 137,000; conversation 12,000 ("more than 11 times": 11.4); 100 turns 2,685,000 for a conversation of 52,000 | *Arithmetic*, also asserted in `code/0-start/messages.py` |
| Go deeper, money | 1.4 cents (137,000 × $0.10/M = $0.0137); 27 cents (2,685,000 × $0.10/M = $0.2685); output 40,000 tokens = 2 cents; Opus 5.6 at $4/M: $10.74 | *Arithmetic* on documented prices |
| Go deeper, trim | prints `100 tokens: [5 roles] name still there: True`, `40 tokens: ['user'] name still there: False`, `10 tokens: ['user'] name still there: False` | cell `d2-trim` |
| Go deeper, shape rules | refused (400) "The last message must come from the user or a tool."; two user messages: accepted, "Your name is Ada…"; starts with assistant: accepted, "Hello, Ada…" | cell `d0-shape` |
| Go deeper, memory | "0 messages in the new chat", "Your name is Ada. It is in the system prompt you sent." | cell `d3-memory` |

**Cells run locally** (solution + check passes, starter + check fails): `s1-one`, `s2-append`, `s3-chat`, `s4-system`, `s5-cost`, `d1-flatten`, `d2-trim`, `d3-memory`. Plain cells that run cleanly: `b1-cell`, `b2-cell`, `d0-shape`. 39 likely wrong answers were fed to the checks; each gets a message that names the mistake, or the library's own error for a list item that is not a message. `code/0-start/messages.py` runs and passes its asserts with the stand-in.

## Notes for later stages

- **Shared files changed outside the lesson's own.** `code/_lib/llm.py` (three stand-in rules, section 7) and `AUTHORING.md` (the stand-in capability list). The brief allowed both. The author of `0-start/agent-loop-in-40-lines` should know that the stand-in now reacts to "Always answer in UPPERCASE", "the user's name is X" in a system prompt and "what did you just say". Nothing else changed.
- **Catch-up `training-vs-inference`** was written by another author while this lesson was in progress. It exists now and its check question fits. The lesson's "In this lesson" line under it assumes the card says that inference does not change the model's numbers, which it does.
- **Glossary `input-tokens`.** `0-start/tokens-and-cost` (in progress by another author) links to `[[Input tokens|input-tokens]]`, `[[Output tokens|output-tokens]]` and `[[usage]]`. This lesson added an `input-tokens` entry because none existed yet. If that author adds one, theirs replaces it, which is fine.
- **Real key.** With an OpenAI key the request body has `input` and `instructions` in place of `messages` and `system`. Checks read either. The prose under step 1 says so. `b1`, `b2` and `d0-shape` assert nothing, so they cannot fail on a real model's wording. The checks that look at a real model's words do so only for a fact that is in the request ("Ada" is in the answer) or its absence.
- **`d0-shape` with a real key.** With Claude Haiku 5.5 the first list should be refused with the documented 400. The second and third are untested. With an OpenAI key all three are untested. The cell catches `LLMError`, so it cannot crash.
- **`needs="s3-chat"`** re-runs step 3's three demo calls before `s5-cost`, `b1-cell` and `d3-memory`. With a key that is nine extra small requests. They are counted in the cost box.
- **Time.** Core prose is about 2,300 words, between the tokenization lesson (1,650) and Run a tiny model (2,600). Honest estimate for the core: 20 to 22 minutes. If the walk-through finds it long, the first thing to move to Go deeper is "Like a cookie, and where that stops" (Go deeper already has "The same idea in other systems"), then the second paragraph after step 4.
- **Break it has two experiments, not the four in the brief.** The odd-shaped lists moved to Go deeper as the plain cell `d0-shape` with a table of documented rules. "Send only the last message to save tokens" is a check message in step 3 and a line in Break it 1's explanation.
- **`moving: false`**, as in `PLAN.md`. The Right now box holds everything that will age: thread lifetimes, retention days, prefill status, model names and prices. The review date is 180 days out. Stateful APIs are changing fast enough that an earlier review would be reasonable.
- **Hand notes** were checked as well-formed XML only, not seen in a browser. The nested-boxes note (The idea) is the one to look at for overlap at 390px.
- **In the wild.** `cursor-history-as-file` carries no result number for its technique, because the post gives none. If a stricter rule is wanted (a number in every card), drop it and keep ProjectDiscovery alone.
- **Exam.** Question 13 is the one the lesson cannot answer (prompt cache discount and lifetime). The lesson deliberately says only "for a short time" and "charges less". If a later edit adds cache numbers to this lesson, change that question.
