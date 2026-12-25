# Claim and link check: "Messages" (`0-start/messages`)

Checked 25 December 2026. Line numbers are in `lessons/0-start/messages.md` unless another file is named.

## Must fix

1. **`content/catchups/stateless-api.md`: "A chat API is stateless: the server keeps nothing from one request to the next."** False as a general statement, and the lesson's own Right now box says so: OpenAI stores responses by default (at least 30 days), Google stores interactions by default (55 days paid, 1 day free). Fix: "A chat API can be used statelessly (Anthropic's is by default): the model reads only what the request brings it. Some APIs can store the conversation for you and put it back." Also change the card's heading, "The API keeps nothing between requests".
2. **Line 201 and `content/catchups/system-prompt.md`: the system prompt "travels in every request" and "is not a setting stored on a server".** Anthropic's message threads page, a source of this lesson, lists `system` as "Create-only": "Send them on the create request only... Sending either one on a continue request, even as `null`, returns a 400 error." So the server holds it. Fix: "By default you send it with every request. It is still text the model reads each time." The same qualifier is needed in glossary `system-prompt` ("sent again with every request") and in the catch-up's check question.
3. **Line 542: "This is what 'the model forgot' always means. Either your code dropped the message, or ... something cut it."** Unsupported, and contradicted by the lesson itself: line 780 quotes context rot, and line 1073 says that if the statement is in the request, "it is a model quality problem". Fix: "Check this first. Usually the message is not in the request. If it is, the model read it and missed it." `stateless-api.md` ("look at the request: the message was trimmed or never sent") needs the same "usually".
4. **Line 933, table "Who holds the list": "Switch model or provider mid-chat ... not possible without your own copy."** Wrong for the model on at least one provider: Google's Interactions page says you can "mix and match Agent and Model interactions within a conversation" with `previous_interaction_id` "when switching models across turns". It is true for Anthropic threads ("A thread keeps one model"). Fix: "Switch provider: not possible without your own copy. Switch model: depends on the API (Anthropic threads cannot; Google's Interactions API can)."

## Should fix

1. **Line 614 and the Right now box, Google billing.** "The Google pages opened for this lesson do not say either way." The Interactions page does say something: server-side state "enables more efficient context caching across turns, reducing token costs for multi-turn conversations". Say that, and that it states no per-token rule for earlier turns.
2. **Line 635, `content/resources.json` (`gemini-interactions-api`): "55 days on the paid tier".** That is the default. Paid projects can set 7, 14, 28 or 55 days. Add "by default".
3. **Lines 103, 205, 538, 681 and `content/notes/0-start/messages.html` ("the other side keeps nothing").** "There is no session on the other side", "here there is no session to look up", "Nothing was ever stored on the other side", "There is no conversation 42 anywhere but in your list". All are true only for the stateless way of calling. OpenAI has Conversation objects with ids, and providers keep logs (OpenAI: abuse monitoring up to 30 days). Add "in the requests this lesson sends", and at 538 say "nothing from earlier requests was given to the model".
4. **Lines 194 and 615: memory works "the only way that exists" / "There is no other way in."** No source and no label. The box correctly tags this Inferred (line 647). Soften both or tag them.
5. **Line 634: "stores each response unless you send `store: false`".** OpenAI's data page: with Zero Data Retention, `store` is always treated as `false`. Also, `/v1/conversations` data is kept "Until deleted", which is worth saying next to the 30-day line.
6. **Box "All from each company's documentation" (lines 627, 629).** The tool-result row is supported by pages not in the box's source list or front matter. Add https://developers.openai.com/api/docs/guides/function-calling and the Anthropic handle-tool-calls page to the box. (Both support the shapes.)
7. **Box, "private thinking is billed as output" (line 217).** True, but no source in the box. Anthropic thinking page: "You pay for all thinking as output tokens" (https://platform.claude.com/docs/en/build-with-claude/thinking).
8. **Front matter and Sources: Google links.** Both `ai.google.dev/gemini-api/docs/...` links now redirect to `https://aistudio.google.com/docs/interactions-overview` and `https://aistudio.google.com/docs/text-generation`. They work. Update them here and in `resources.json`. The OpenAI memory link redirects to `.../8590148-memory-in-chatgpt`.
9. **SmolLM2 `tokenizer_config.json` dated 2024-10-31** (front matter line 31, `resources.json`). That is the repository's date and the day the template was added. The file was last changed 2025-01-07. The template itself matches character for character.
10. **ProjectDiscovery card (`content/wild.json`).** Every number is on the page, but the periods differ. The 84% is for "the last 10 days" ("Our 69% overall rate obscures the real story: 84% for the last 10 days"). The 59% is the overall saving; over the last 10 days the saving is 70%. Add "over the last 10 days" and the 69% overall rate. The page says "cache hit rate"; "share of input tokens served from cache" is our gloss. The 60 million tokens was "with Opus 4.5".
11. **Cursor card.** It has **no measured result** for its own technique, and says so correctly. The only number (46.9%) belongs to another technique. (a) Add the post's qualifier "with high variance based on the number of MCPs installed", and name MCP. (b) The post says "These improvements will be live for all users in the coming weeks", so on 6 January 2026 they were not all shipped. (c) "That is the opposite choice to ProjectDiscovery" is our reading; mark it.
12. **Line 653: "Two teams met the cost of resending".** Cursor's history-as-file section is about a full context window and lossy summaries, not the cost of resending. Say "Two teams met the problem of a long list".
13. **Line 752: "Closed models do not publish their templates, so you cannot print this text for Claude or GPT."** No source, no label. Say "Anthropic and OpenAI have not, as far as we found, published the template for Claude or GPT" and tag it Not public, or cut.
14. **Line 457: "Go deeper says what each company documents about it."** Go deeper covers OpenAI and Anthropic only, and the Anthropic quote says where a mid-conversation message ranks (system, not user), not that system beats user. Say "what OpenAI and Anthropic document".
15. **Glossary `prefill` ("Claude 4.6 and later models refuse a list that ends with an assistant message").** There is an exception: after `stop_reason: "pause_turn"` you "Send the assistant content back to continue". Say "refuse a prefill".
16. **Glossary `input-tokens` example (64 and 15 tokens).** These are the stand-in's counts. Say so.

## Could not open

None. All 22 links in the lesson returned 200 (two Google links and one OpenAI Help link after a redirect).

## Claims with no source

- "about four characters of English" per token (line 150). A common rule of thumb.
- "Real models are trained to give ... system prompt more weight" is sourced for OpenAI only.
- "the serving code stops the loop when it appears" (`<|im_end|>`). General knowledge; `eos_token` is documented.
- "a request that timed out on your side may have completed on theirs, and you pay for both" (line 1009).
- `wild.json`: `country: USA` for both companies. Neither post says it.
- "roughly 55 calls ... 4,500 input tokens ... 700 output tokens": from the stand-in, not re-run here. The arithmetic on top (under 3 cents) is right.

## Table

| Claim | Source checked | Verdict |
|---|---|---|
| Messages API stateless by default; keep the reply unchanged; earlier assistant messages need not come from Claude | working-with-messages | Word for word |
| Alternating turns; consecutive turns combined | messages/create | Word for word |
| No rule that the first message is from the user | messages/create, errors | None found |
| Prefill refused on 4.6 and later; "The conversation must end with a user message." | errors, working-with-messages | Supported (quote is the second sentence of the message) |
| Roles and shapes, Anthropic: `messages`, `user`/`assistant`, top-level `system`, `tool_result` in a `user` message | create, handle-tool-calls | Supported |
| Mid-conversation system message "still applied as a system instruction rather than as ordinary user text" | mid-conversation-system-messages | Word for word; newer models only |
| Threads: beta, rebuilds the conversation, "Plan for 5 minutes", deleted within 1 hour, source of truth, append-only, no pricing change | message-threads | Supported |
| "every turn uploads the whole conversation again..." | message-threads | Word for word |
| Context rot sentence | context-windows | Word for word |
| "Tool result blocks must immediately follow..." | handle-tool-calls | Word for word (async tools are an exception) |
| Haiku 5.5 $0.10/$0.50 (to 100k tokens); Opus 5.6 $4 input | model page, pricing | Correct |
| GPT-6 Luna $0.1/$0.5 short context | model page | Correct |
| OpenAI: `input`, `user`/`assistant`, `instructions` or `developer`, `function_call_output` | create, text, function-calling | Supported |
| "independent and stateless"; `previous_response_id`; "at least 30 days"; Conversations not subject to the 30 day TTL | conversation-state, create, your-data | Supported; see Should fix 5 |
| Earlier tokens in a chain are billed | conversation-state | Word for word |
| `assistant` messages "are presumed to have been generated by the model..." | create | Word for word |
| `developer`/`system` take precedence over `user` | create | Word for word |
| OpenAI states no alternation rule and describes no prefill | create, conversation-state, text | Nothing found; Not public is fair |
| Google: `input` steps, `user_input`, `model_output`, `function_result`, `system_instruction` | interactions, text-generation | Supported |
| Google: stored by default, 55/1 days, `previous_interaction_id`, `store=false` stateless mode | interactions, text-generation | Supported; see Should fix 2 |
| Alternation or prefill rule for Google | both pages | None found; the lesson claims none |
| HF: "The chat is still just a sequence of tokens, though!"; "Beneath all the chat abstractions..."; `continue_final_message` | chat_templating | Word for word |
| SmolLM2 template and markers; `eos_token` `<\|im_end\|>`; default system line | tokenizer_config.json (raw) | Identical (compared by script) |
| Flattened text block (lines 593-603) | follows the template | Correct by reading; Jinja not run |
| Claude memory: "individual topics"; "will appear as tool calls" | Claude Help | Word for word |
| ChatGPT memory, two quotes | OpenAI Help | Word for word |
| Which saved text goes into which request: Not public | both help pages | Fair. Claude Help says only that relevant memory is found and used |
| It must arrive as text: Inferred | n/a | Label fair |
| ProjectDiscovery title, date (10 April 2026), 26 steps, 40 tool calls, 20K tokens, both quotes, 60M, 7% to 84%, 59% | company post | Present; see Should fix 10 |
| Cursor title, date (6 January 2026), four quoted phrases, 46.9% | company post | Present; see Should fix 11 |
| "keys ... never saved" | `js/store.js` comment and code | Consistent |
| Long-chat arithmetic (11,600; 137,000; 2,685,000; $0.27; $10.74) | recomputed | Correct |
| Resources entries (8) | pages above | Accurate apart from Should fix 2 and 9 |
| Catch-up `messages-list` | lesson, create | Correct (1, 3, 5) |
