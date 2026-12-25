# Build findings: "Your first API call" (`8-building/first-api-call`)

Stage 2, 25 December 2026. Tested in the built-in browser at 1280 × 900 and 390 × 844, and with local `python3`. No real key was used. Most interaction was scripted in the page (real clicks and input events on the real controls); one field name was also clicked with the pointer.

## For the walk-through to do in the lesson

1. **Use `llm="anthropic"` on six cells**: `s1-body`, `s2-read`, `s3-ask`, `s4-log`, `b1-cell`, `b2-cell`. They still say plain `llm`, so a reader with only an OpenAI key still sees "GPT via your key" on them until this is changed. `d1-openai` and `d2-budget` call no model.
2. **With a real key, the dict is not quite the whole request.** Two sentences are untrue in that case:
   - Step 1: "That dict, written as JSON, is the whole request body." `send()` goes through `chat()`, which adds `"output_config": {"effort": "low"}` for Claude Haiku 5.5.
   - Go deeper, "Inside send()": "`send()` in the cells is this, with the stand-in added". The cells' `send()` also adds that field, sends the browser-access header, and replaces `model` with Haiku.
   The request builder does show `output_config` when an Anthropic key is present, and explains it.
3. **Hand note 1** (key in the code, crossed out): the last line, "code reads the name, never holds the value", is wider than its 300-unit drawing and runs out of it at 390 px. Shorten it, for example "code reads only the name". No other hand note overlaps or runs out at 390 px.
4. Break it 1 says the text is `The refund is approved.`; the cell prints `'The refund is approved. '` with a trailing space (24 characters, as the prose says).

## Numbers

Every other number the prose quotes matches: 19 in and 7 out, `Tokens are the u`, the `AskError` line, 24 characters, limit 60 gives both sentences and `end_turn`, three calls sent and the fourth refused, $0.00057, $0.000552, $0.00019. The cost sums in the first Right now box and the catch-up card were recomputed and hold.

## `<request-builder>` (`widgets/first-api-call.js`)

Calls `chat()` through `LA.py.run`, as `widgets/messages.js` does. Results with the stand-in, all as the spec expects (the full table was run at 1280 px; the defaults and the lowered limit were repeated at 390 px):

| Action | Text | Stop reason | In / out | Verdict |
|---|---|---|---|---|
| Defaults | whole sentence | `end_turn` | 29 / 17 | Finished |
| Limit 5 | `A model is an HTTP e` | `max_tokens` | 29 / 5 | Cut off |
| Limit 200, UPPERCASE system prompt | upper case | `end_turn` | 35 / 17 | Finished |
| Limit 16 | ends `JSON back` | `max_tokens` | 29 / 16 | Cut off |
| Limit 17 | whole sentence | `end_turn` | 29 / 17 | Finished |
| `What is 17 * 23?` | `17 * 23 = 391` | `end_turn` | 15 / 4 | Finished |
| Same, limit 2 | `17 * 23 ` | `max_tokens` | 15 / 2 | Cut off |
| `hello`, limit 10 | `Hello. I am the stand-in: a few hundred ` | `max_tokens` | 12 / 10 | Cut off |
| Each other model, no key | unchanged | `end_turn` | 29 / 17 | Finished |

Also checked: cost for the defaults $0.000102 (₹0.0095); limits empty, 0, 1025, 2.5, `abc` and -3 disable Send with the message; 1024 is accepted; an empty message disables Send; Cmd+Enter sends; Reset; quotes, a backslash, `é` and an emoji survive the round trip, and a single quote is escaped in the command; every field of the stand-in's reply has its explanation; the preview never differed from the body `llm.py` used with the stand-in; no sideways scrolling at 390 px.

**Not tested:** a successful reply from a real model. The panel and the flow were driven with hand-written replies in both vendors' shapes (finished, cut off, refused, unknown stop reason). The Copy button was not pressed.

**Where it differs from the spec, and why**

- `gpt-6-luna` with no OpenAI key: the JSON is Anthropic's format (what the stand-in reads), but the command goes to OpenAI in OpenAI's format. The spec's version would have posted a GPT model id to Anthropic. A line under each says so. Below 16 tokens it adds that OpenAI would refuse the command.
- `usage.output_tokens`: the spec's "When it equals your limit, the reply was cut off" is false at limit 17, where the reply just fits. It now says "almost certainly cut off: stop_reason says so".
- After a change in the form, the response is marked as belonging to the last request.
- An error with no HTTP status says "No reply came back, and no status (network)."
- Play ticks on the first click on any control in the section, not only on Send. That is the shell's rule for every lesson.

## Flow `round-trip`

- Before a send: "Press Send in the request builder first.", in the quiet style.
- Defaults: 8 steps, 179 bytes, about 29 tokens, limit 200 and written 17, second answer `end_turn`, last step "end_turn: finished. Now the text can be used."
- Limit 5: 177 bytes, bar full at 5 with "stopped here", second answer `max_tokens`, last step "max_tokens: cut off. This text is not an answer."
- A failed send (401 from both vendors, made-up keys): three steps, ending at the key station.
- A new send starts the flow again at step 1. No text overlaps in any step at either width.
- The 429 example shows only the fields the claims sheet documents. The message text and `request_id` are left out, and the box says so.
- Station tags carry two labels each, for example "401: Documented" and "order: Inferred".
- With Anthropic, step 2 says that this page adds one more header for browser calls.

## Cells

| Cell | Starter, both widths | Solution, both widths |
|---|---|---|
| `s1-body`, `s2-read`, `s3-ask`, `s4-log`, `d1-openai`, `d2-budget` | Fails: "Fill the ____ gap first", with the line number | Passes |
| `b1-cell` | Runs cleanly; second run (60) gives `end_turn`, 18 tokens out (1280 px) | no check |
| `b2-cell` | Runs cleanly: status 400, `bad_request`; second run gives `hello`, finished (1280 px) | no check |

Two wrong answers were tried in the browser: the limit as a string in `s1-body` and `"length"` in `s2-read`. Both gave the message meant for them. The author's other wrong answers were not repeated.

## Shared changes

- **`js/components/py-cell.js`**: `llm="anthropic"` or `llm="openai"` passes that provider's key only. The line says "stand-in (no Anthropic key)" when it is missing, and the link goes to that provider's key box, or to Settings. Plain `llm` is as before. A cell without the attribute takes the providers of the cells it `needs`. `js/py/client.js` and `js/py/worker.js` did not need changes. Checked with an OpenAI key only: the `anthropic` cell received no key, answered with the stand-in and said so.
- **`tools/check_lessons.py`** (read, not run) tests only whether the attribute is present, so a value changes nothing.
- **`AUTHORING.md`**: one sentence in "The `llm` attribute".
- **`code/_lib/llm.py`**: the two-line `max_tokens` check. `"5"`, -1, `True`, 2.5 and `None` now raise `LLMError` 400 `bad_request`; 0 still works. The cells (starters and solutions) and scripts of `0-start/messages`, `0-start/agent-loop-in-40-lines` and `0-start/tokens-and-cost` print exactly the same as before. The solutions of `0-start/context-window-and-limits` and this lesson's script still pass.

The status lines of `<chat-list>` and `<agent-loop-play>` needed no change: both really use whichever key is present.

## Keys

Made-up keys for both vendors were set (Anthropic's through the key box) and sent once each; both vendors answered 401. Neither key appeared in the page's HTML, any field, `localStorage`, `sessionStorage`, the element's `value`, the address or the page's console output. Printing the key from a cell shows `[key hidden]`. Console output inside the Python worker was not captured separately. The command shows `$ANTHROPIC_API_KEY` or `$OPENAI_API_KEY` in every state.

## Other

- `### Before you spend anything` has its anchor (`s-before-you-spend-anything`) and does not appear in the part rail.
- My test progress and saved cells for this lesson were removed from the shared browser profile.
