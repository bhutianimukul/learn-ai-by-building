# Build report: "Messages" (`0-start/messages`)

Stage 2, 25 December 2026. Tested in the browser at 1280 and 390 px, against the local server. **Stand-in only. No API key was used, so a successful real-model reply is untested** in the widget and in the cells.

Built: `widgets/messages.js` (`<chat-list>` and the flow `resend`). No other file was changed.

How it was tested: the first send, the second send and two deletions at 1280 px used real mouse and keyboard input. The rest ran through a script that focuses fields, inserts text as typing does and clicks the real buttons. Animation was checked by its end states and two screenshots, not frame by frame.

## Needs attention

No number or output quoted in the prose is wrong. These are wording points:

1. **Play, "On the left you talk. On the right you see…"** and step 1 "read the right side", step 2 "On the right". Under 560 px the request is *below* the chat, as the spec asks. On a phone these directions are wrong. Suggest "beside the chat (below it on a phone)".
2. **Play, "you see the exact request".** The box shows `system` and `messages`. The real body also has `model` and `max_tokens`. The widget says so in one line under the list. The flow's `request` item shows the complete JSON.
3. **Step 4 and "it travels in front of the messages".** `parts of request a:` prints `['model', 'max_tokens', 'messages', 'system']`, so `system` comes last in the printed list. The order of JSON keys does not matter to the API, but a beginner may read this as a contradiction. One sentence would settle it. The Play box draws `system` above `messages`.
4. **Step 3, a check message that a reader will normally not see.** With `append(reply["text"])` the cell's own demo lines raise first: `ValueError on line 9`, "each message needs a "role"…". The check's friendlier message for that mistake ("Append reply["message"]…") only runs when the demo lines did not crash. Step 2 behaves the same way with `reply["text"]`. The library's message is understandable, but it does not name the fix.
5. **Untouched starters never reach the authored checks.** Every starter with a gap stops at "Fill the ____ gap first. It is on line N." That is the shared behaviour and it is helpful.

## Differences from the spec

- **Flow, `why` when a request leaves.** The spec says "c of them were sent before". That is not true: in request 2, `a1` came from the model and has never been sent by the reader. Built as "2 of them are from earlier turns. Only the last one is new."
- **Flow, first request:** "Request 1 leaves with its 1 message." instead of "all 1 messages".
- **Flow, last step.** The spec's `why` ("Each request is bigger than the one before") is false for the Play sequence, where 56 is followed by 39. When a request shrank, it says "Cutting the list made a request smaller. What you had already sent stays sent."
- **Flow, after a deletion or edit** the step says so, for example "Then you deleted 2 messages in the list, and typed the next message." A message keeps its name (`u2`, `a2`) from one request to the next.
- **Four requests, not three.** The Play instructions lead to four sends. Under the spec's rule (up to five) the reader's own replay then has 10 steps, not 8.
- **Two user messages in a row.** `llm.py` joins them into one for Claude and the stand-in, so the request holds fewer messages than the list shows. The box then says "Two user messages in a row are joined and travel as one message." The table counts the real request.
- **A reply with no text** (possible with a real model that hits its limit) is shown as a plain message and nothing is appended. Untested, because the stand-in cannot produce it.
- An edit to an empty text is ignored. Shift+Enter makes a new line, Esc cancels.

## Widget: `<chat-list>`

All expected values match at both widths.

| Action | Messages | Input / output | In the conversation | Sent so far | Widths |
|---|---|---|---|---|---|
| `My name is Ada.` | 1 | 15 / 20 | 15 | 15 | both |
| `What is 6 * 7?` | 3 | 56 / 3 | 56 | 71 | both |
| delete rows 1 and 2, `What is my name?` | 3 | 39 / 15 | 39 | 110 | both |
| edit the reply, `What did you just say?` | 5 | 67 / 33 | 67 | 177 | both |
| system prompt in capitals, `My name is Ada.` | 1 | 22 / 20 | 22 | 22 | 1280 |
| then `What is my name?` | 3 | 63 / 13 | 63 | 85 | 1280 |
| Clear, `What is my name?` | 5 | 91 / 13, ordinary case | 91 | 176 | 1280 |
| start again, `hello` | 1 | 12 / 58 | 12 | 12 | 1280 |
| then `What is 17 * 23?` | 3 | 92 / 4 | 92 | 104 | 1280 |

Reply texts are the ones in the spec. Also checked at 1280 px: the live "not sent yet" row, Send disabled when nothing is typed, Enter and click both send, Enter / Esc / blur in an edit, the "edited" mark, focus after send, delete and edit, text with quotes, HTML, a backslash and an emoji (shown as text, sent intact), Start again. At 390 px: one column, no horizontal overflow.

**Errors.** A deliberately malformed key (`a b`, rejected inside `llm.py` before any network call) shows "The Anthropic key has a space or a strange character in it. Copy it again." in the chat, keeps the user's message, and changes the model line to "Claude via your key · Change key". Removing it brings back "stand-in (no key) · Use a real model".

**Start again while a request is running** (390 px) drops it cleanly, and the next send works.

**Not tested:** a slow first download of Python, a screen reader.

## Flow: `resend`

- Example: 8 steps. Bars 15/15, 56/71, 80/151. Last step "A conversation of 80 tokens. You sent 151.", ratio 1.9. The question appears before step 6 (request 3), 5 is accepted, and the step before it does not hold the count in its data. (The drawn list does show five chips, as the spec asks.)
- Play sequence, three requests of 1, 3, 3: no question, bars 15/15, 56/71, 39/110, ratio 2.8.
- With the fourth send: 10 steps, 67/177, ratio 2.6.
- 390 px: vertical layout, no text outside the drawing. Clicking the envelope opens the request JSON.
- Five of six sent requests (390 px): 12 steps, "the first five" is stated, no clipped text. Autoplay continued after a wrong answer at the question, and stopped at the last step. The reduced-motion "Show all steps" view drew all 12 frames (count checked, not looked at).
- With more than five sends, the last step describes request 5, not the newest totals in the box.

## Cells

Every `llm` cell shows "Model: stand-in (no key) · Use a real model". The link scrolls to the key box and focuses its field (tested from `s1-one` and from the widget, 1280 px).

| Cell | Untouched starter | Solution | Output matches prose |
|---|---|---|---|
| `s1-one` | gap message, line 2 | Passed | 15 / 20 and the JSON |
| `s2-append` | gap message, line 5 | Passed | 15 then 64 |
| `s3-chat` | gap message, line 8 | Passed | 6 messages kept |
| `s4-system` | gap message, line 4 | Passed | 22 22 15 |
| `s5-cost` | gap message, line 7 | Passed | 21 … 418, 2191, 5.2 |
| `d1-flatten` | gap message, line 8 | Passed | the template text |
| `d2-trim` | gap message, line 8 | Passed | True, False, False |
| `d3-memory` | gap message, line 4 | Passed | 0 messages, "…in the system prompt you sent." |
| `b1-cell` | runs cleanly | no check | does not know; with `del` commented out, knows Ada |
| `b2-cell` | runs cleanly | no check | $500; second run $5,000 |
| `d0-shape` | runs cleanly | no check | refused (400), accepted, accepted |

Same results at 390 px (second runs of `b1` and `b2` at 1280 only). There is no `expect-error` cell in this lesson.

**Wrong answers tried (1280 px).** Named the mistake: wrong text in step 1; role `user` for the reply in step 2; only the last message sent in step 3; instruction missing in step 4; `10 * conversation` in step 5; `continue` in `d2-trim`; `str(saved)` in `d3-memory`. Library error instead of a check message: role `"me"` in step 1, `reply["text"]` in steps 2 and 3 (point 4 above).

**Predict and Break it (390 px).** All five questions accept the right answer. Both "why" texts open after the prediction and the run. The parts Predict, Play, The idea, Code along and Break it tick.

**Full script.** `code/0-start/messages.py` ran in the page's Python with `llm.py` loaded first and its two import lines (path and `from llm`) removed. It printed "All checks passed.", with 137000 and 2685000 for the long-chat arithmetic. It was not run from a terminal.

## Compared by reading only

The cost box (55 calls, 4,500 and 700 tokens, prices), the Claude Opus price and the vendor statements were not measured here.

## Shared code

No bugs found. `llm` cells work inside a real lesson page. The lesson's saved answers and progress were cleared from the browser afterwards.
