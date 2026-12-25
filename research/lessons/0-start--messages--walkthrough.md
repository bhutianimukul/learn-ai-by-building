# Beginner walk-through: "Messages" (`0-start/messages`)

Stage 3, 25 December 2026. Done in the browser against the local server, stand-in only. No API key was used or looked for, so a real-model reply is still untested.

## Result

- **Core time: about 20 minutes**, at the limit. It was about 24 before the cuts. Details under "Time".
- All 4 Must fix and all 16 Should fix from the check file are applied (two Should fix items fell away with the Cursor card).
- All three wording points from the build report are fixed.
- The Cursor card is gone from the lesson, the exam and `content/wild.json`.
- `moving: true`, `review_after: 2027-01-24`.
- Every cell behaves: starters stop, solutions pass, console clean, no sideways scroll at 390 px.

## The main change: what "stateless" claims

The draft said in many places that the other side keeps nothing. That is false for two of the three APIs in its own Right now box. Every absolute statement now agrees with one idea:

> The model starts from nothing on every request. Someone has to hand it the whole conversation. That is your list, or a list the provider keeps for you. Either way the model reads all of it.

Where it was changed:

| Place | Before | Now |
|---|---|---|
| Opening paragraph | "Your program keeps a list" as the only case | The model starts from nothing; usually your program holds the list |
| Predict | "You open a chat with a model" (in a chat app the browser does not resend) | "Your program calls a model's API the plain way" |
| The idea | "There is no session on the other side" | "The model keeps nothing from one request to the next", plus two lines saying some APIs keep the list and what that changes |
| System prompt | "travels in every request", "not a setting stored on a server" | "not a switch inside the model"; "By default you send it with every request" |
| Break it 1 | "This is what 'the model forgot' always means" | "check this first. Usually the message is not in the request"; if it is there, the model read it and missed it |
| `p-desk` reveal, In real models | memory works "the only way that exists" / "There is no other way in" | stated as our reasoning |
| In real models | Google billing "do not say either way" | quotes the page on context caching, and says it states no per-token rule |
| Right now box | | Anthropic threads take `system` once (400 if sent again); OpenAI Zero Data Retention and "until deleted" for Conversations; Google 55 days is the default, 7, 14 or 28 can be set; tool-call sources added; Google and OpenAI Help links updated |
| Go deeper | "no conversation 42 anywhere but in your list"; "Closed models do not publish their templates"; "Switch model or provider: not possible" | qualified; template claim tagged Not public; the table row is split into provider and model, and a row for the system prompt is added |
| Recall 1, two interview answers, the retry paragraph, the pure-function paragraph | absolute | qualified |
| `content/catchups/stateless-api.md` | title "The API keeps nothing between requests" | title "The model starts from nothing on every request"; body says some APIs store the list; "usually" trimmed or never sent |
| `content/catchups/system-prompt.md` | "travels with every request" | "By default you send it with every request"; check question says "By default" |
| Summary note | "3. the other side keeps nothing" | "3. the model keeps nothing", and one quiet line: an API may store the list, it is still read in full |
| Glossary | `system-prompt`, `prefill`, `input-tokens` | "by default"; "refuse a prefill"; the 64 and 15 are named as the stand-in's count |
| Exam rubric | 1, 5, 8, 12, 13 | see "Exam" below |

The widget's captions ("The model holds nothing", "keeps nothing") are about the model, so they were already true. `widgets/messages.js` was not changed.

## Found as the reader, and fixed

1. **"On the left / on the right"** is wrong on a phone. Now "Beside it (below it on a phone)" and the pane is called by its label, **The next request**.
2. **"The exact request"** left out `model` and `max_tokens`. Now "the list that will be sent". The widget's own line and step 1 show the full request.
3. **"It stops once to ask you a question"** did not match the screen. After the Play steps the reader's requests carry 1, 3 and 3 messages, and the flow asks nothing. The prose now says only the example asks.
4. **"Token" was used before it was explained.** The two counters under the Play box are in tokens, and the definition came later in a reveal. It is now at the counters.
5. **Play and Break it repeated each other.** Play step 3 (edit a reply, ask what it said) was the same experiment as Break it 2. Play now has two steps, and Break it 2 keeps its surprise. Break it 1 says "You did it by hand in Play. Here the code does it."
6. **`reply["message"]` against `reply["text"]`** was not explained before the gap that needs it. One sentence added in step 2. With `reply["text"]` the cell's own lines raise a library `ValueError` before the check runs (build point 4). The message is understandable but does not name the fix, so the hints in steps 2 and 3 now do.
7. **`system` printed last** while the prose says it goes in front (build point 3). One sentence now says key order means nothing. It sits in Go deeper with the cell.
8. **"Go deeper says what each company documents"**: it covers two. Reworded.
9. **The cost box** was 190 words before the first cell. Now about 105. "A normal run costs well under one cent" is gone: the claims sheet lists it under Could not confirm. The source for "thinking is billed as output" is added.
10. **Cookie comparison** was a section of its own in the core. One line stays ("a cookie that holds the whole session instead of an id") and the rest is merged into Go deeper, "The same idea in other systems", with the limit of the comparison.
11. **ProjectDiscovery card**: periods added (84% is the last 10 days, 69% overall; 59% is overall, 70% in the last 10 days), "cache hit rate" as the post says, "with Opus 4.5", and the unsourced country removed.

## Structure change to fit the time

**Old step 4 (system prompt, one instruction in two places) moved to Go deeper**, at the top of "How much weight a role carries". Code along now has four steps: one message, append and resend, the `Chat` class, the bill for ten turns. Reasons: the lesson has one concept, and the system prompt is the second one; it was the least connected step. The idea keeps its short section on the system prompt (the catch-up card links there) and now carries the "one request" sketch.

Cell ids changed with it: `s4-system` is now `d4-system`, and `s5-cost` is now `s4-cost`. The claims sheet and the build report still use the old names.

## Time

Core prose is 1,923 words (it was about 2,300 by the author's count, 2,120 by my counter). That counts questions, reveals, the "why" texts and the cost box, and leaves out code, hints and sketches.

| | Minutes |
|---|---|
| Reading, 1,923 words at about 200 a minute | 9.6 |
| Play: two tasks and the replay | 2.5 |
| Five prediction questions | 1.3 |
| Four cells, with one mistake somewhere | 4.8 |
| Two Break it runs, each run twice | 1.5 |
| **Total** | **19.7** |

A reader with no key skips the cost box, which saves half a minute. If the lesson still feels long, the next things to move are `p-desk` with its catch-up, then the HTTP line.

Longest stretch without something to do: the intro to Code along plus the cost box, about 175 words when the box is read in full. The box has to sit before the first cell that can use a key. Everything else is under 150.

## Cells

Run from a clean state at 1280 px after the fixes. "Gap message" is the shared "Fill the ____ gap first" with the right line number.

| Cell | Untouched starter | Solution | Output against the prose |
|---|---|---|---|
| `s1-one` | gap message, line 2 | Passed | 15 / 20 and the JSON |
| `s2-append` | gap message, line 5 | Passed | 15 then 64 |
| `s3-chat` | gap message, line 8 | Passed | 6 messages kept |
| `s4-cost` (was `s5-cost`) | gap message, line 7 | Passed | 21 … 418, 2191, 5.2 |
| `b1-cell` | runs | no check | does not know; with `del` commented out, Ada |
| `b2-cell` | runs | no check | $500; second run $5,000 |
| `d1-flatten` | gap message, line 8 | Passed | the template text |
| `d2-trim` | gap message, line 8 | Passed | True, False, False |
| `d0-shape` | runs | no check | refused (400), accepted, accepted |
| `d4-system` (was `s4-system`) | gap message, line 4 | Passed | capitals twice; 22 22 15 |
| `d3-memory` | gap message, line 4 | Passed | 0 messages; name from the system prompt |

Wrong answers tried, before the edits (the cell code did not change): role `"me"`, a bare string and `hello` in step 1; `reply["text"]`, role `user` for the reply and the two appends swapped in step 2; only the last message, `reply["text"]` and no append in step 3; the instruction missing, `"instruction"` as a string and a system prompt on request b in the system-prompt cell; `len(bot.messages)`, `10 * conversation` and first plus last in the cost cell. Each got a message that names the mistake, or the library's own error (now covered by the hints).

Also checked: the Play sequence gives 15, 56, 39 and 110 sent, as the prose says ("the first number fell"); the flow replays 8 steps with no question; all five predict questions accept an answer and open the reveal; both "why" texts open; Predict, Play, The idea, Code along, Break it and Summary note tick.

## Looks

- 390 px: document width equals the viewport, and no element sticks out. One screenshot: the summary note with its new line reads well.
- 1280 px: no hand note overlaps another note, a cell, the chat box or a table. One screenshot: the moved "one request" sketch sits in the margin beside the system prompt section.
- Console: no errors or warnings from the lesson. The browser's "ResizeObserver loop completed with undelivered notifications" notice appeared twice while I changed the window width by script. It did not appear in normal use.

## Exam

- Allowed reading: the Cursor card is removed.
- Question 1 now asks what the model "is given to read". Rubric 1 no longer says "the API keeps nothing", and it marks wrong only "the model remembers" or "the model is given only the new message".
- Rubric 5: Google's 55 days is "by default", and an answer that says Google's page states no per-token rule is accepted.
- Rubric 8: "by default sent with every request"; a stored system prompt is still input, not a security boundary.
- Question 12 was "Two teams". It is now "One team" (ProjectDiscovery only), with the corrected numbers in the rubric.
- Rubric 13: the 59% and 70% in the case study are a team's saving on its bill, not the price of a cached token.
- Questions 3, 4, 9 and 10 were checked against the lesson and need no change. The pass mark is unchanged.

## Files changed

- `lessons/0-start/messages.md`
- `content/catchups/stateless-api.md`, `content/catchups/system-prompt.md` (`messages-list.md` was correct and is unchanged)
- `content/notes/0-start/messages.html`
- `exams/0-start/messages.md`
- `content/wild.json`: one entry deleted, one of this lesson's updated. `content/glossary.json`: three of this lesson's entries. `content/resources.json`: two of this lesson's entries (Google link and "by default"; the SmolLM2 file date). Each was read again and written under the same file lock that `tools/add.py` uses.

Not changed: `widgets/messages.js`, `code/0-start/messages.py`, `code/_lib/llm.py`, `js/`.

## Open points

- **No real key.** Nothing here was run against Claude or GPT.
- **`code/0-start/messages.py` was not run again.** It was not edited. The builder ran it in the page's Python, not from a terminal.
- **Second pass at 390 px was for layout only.** The cells and the widget were driven at 1280 px in this pass. The builder ran them at both widths.
- **The claims sheet and the build report use the old cell ids** (`s4-system`, `s5-cost`) and still list the Cursor card.
- **Claims the check file lists as unsourced and that remain**: "about four characters of English" per token; "the serving code stops the loop" at `<|im_end|>`; "a request that timed out on your side may have completed on theirs, and you pay for both"; the 55 calls and 4,500 / 700 tokens of the cost box (the stand-in's count, not re-measured after the step moved; the number of cells is the same).
- New facts came only from the claims sheet and the check file. The redirected Google and OpenAI Help addresses are the ones the check file gives. I did not open them myself.
