# Build report: 8-building/streaming

Stage 2, 2026-12-25. File built: `widgets/streaming.js` (`<sse-lab>`, `<ttft-meter>` and the flow `sse-pipeline`). No other project file changed. Nothing blocks the next stage.

## Mismatches between the prose and the page (2)

Every count, byte offset, output and invented time quoted in the prose matches what the cells and the widget print, apart from these:

1. **Predict's reveal and the box cut `data` in different places.** The reveal says "The first read ends with `da`, the second starts with `ta: {…}`." The box opens at byte 1610, which experiment 1 also uses. That cut gives `dat` and `a: {…}`. The cut described in Predict is byte 1609. Fix: write `dat` and `a: {…}`. The other way is to use 1609 everywhere: lesson, script, claims sheet and widget.
2. **Experiment 1, "The naive parser survives a cut only where it happens to fall between lines or inside an `event:` line".** That covers 474 of the 504. The other 30 are inside the `data: ` of the six events that carry no text (6 × 5): the event is lost there too, but nothing in it was needed. Harder exercise 1 hints at this ("and where else?"). Suggested: "… or inside the `data: ` of an event that carries no text."

## Mistake in the claims sheet

- "every 1 byte: crash: half a JSON object" is wrong. It is **crash: half a character**, in Python and in the widget: no one-byte read starts with `data: `, so nothing is parsed until byte 195 fails to decode. The lesson does not quote this row. Reads of 3 or 5 bytes give an empty reply with no error.

## Prose to look at again

- **Exercise 7, the meter and "Prefill and decode".** The page's generate loop has no cache: it reads the whole text again for every token. A long prompt therefore slows every token. On this machine, with 11 against 172 prompt tokens, the first token came at about 70 against 180 ms, and the pace after it fell from about 14 to 6 tokens per second. A reader who goes on to "why the tokens after it come faster" will not have seen that here. The widget says so under its table. The exercise should too.
- **The flow follows the box.** The reader's last numbered step in Play is "Between events", so the flow then has one clean cut and the tail stays empty: the least interesting case. Suggest a line before the player: "Press **Middle of é** first."
- **A quotation that is not in the claims sheet:** the delta ` the current weather in New York City for you` (Go deeper, Rendering pieces). Stage 4 should find it on Anthropic's page.

All other text in double quotes in the prose was found in the claims sheet by script. The `input_json_delta` lines are the same as in `DOC_TOOL_STREAM`. The vendors' pages were not opened.

## Checks to fix

Four answers pass that should not:

- **`s3-reply` accepts `if self.stop_reason is None:`** in `finish()`. A stream that dies between `message_delta` and `message_stop` would count as finished, which is the point of the lesson. Add a test on `WIRE` without its last event: `read_stream([WIRE[:2053]])` must raise.
- **`d2-tool` accepts `stop_reason != "tool_use"` alone.** Same gap. Add a test on `DOC_TOOL_STREAM` cut before `event: message_stop`.
- **`d2-tool` accepts `json.loads(block["json"])`** without `or "{}"`. The hint explains the empty string and no test uses it. Add a tool call with no arguments.
- **`s4-measure` accepts `600`** as the second gap. Minor. A second list of arrivals would catch it.

Python errors that arrive before the check can speak, with no hint that decodes them:

- `s1-lines`: `self.tail = pieces` or `pieces[:-1]` gives "TypeError on line 6, can only concatenate list (not "bytes") to list". The mistake is on line 8.
- `s2-events`: `return value` gives "TypeError on line 27, string indices must be integers".
- `s3-reply`: `data["text"]`, `data["delta"]`, `data["output_tokens"]`. The first hint shows the right paths, so this is mild.
- `s4-measure`: `data["type"] == "text_delta"` or `"text" in data` gives "TypeError on line 19, unsupported operand type(s) for -: 'int' and 'NoneType'". Suggested hint: "`first_text_ms` is still `None`: your condition was never true."
- `d1-endings`: `"\r"` without the `b` gives a TypeError that does explain itself.
- `d2-tool`: `data["delta"]["text"]` and `data["partial_json"]` (KeyError), and parsing each piece (JSONDecodeError). The first hint covers them.

## Layout

- **Hand note with the timeline (The idea):** "first text: no streaming" ends at 477 in a drawing 460 wide. It is not clipped, but it leaves the note. Start it at x = 280.
- **Summary note, two lines are cut off** (the SVG hides what leaves it, width 480): "first colon splits name and value · drop one space · ignore the unknown" ends at 526, and "invented numbers. streaming moves the start of reading, not the total." at 492.
- No sideways scroll of the page at 1280 or 390 px. In the 390 px layout of the flow no text leaves its box; the same at 1280 px.

## Differences from the spec

- **Bytes of a broken character are shown as decimal numbers**, `‹195›`, not hex, because the lesson speaks of `195 169`.
- **Crash messages always say "chunk k ends with …".** "Starts with half a character" cannot happen: the chunk before it has already crashed.
- **The flow always asks two questions, as the lesson promises.** When every cut falls at the end of a line, the first becomes "This chunk ends with a line feed. How many bytes must wait in the tail?" (0).
- The flow says in step 1 whether the cuts are the reader's or ours. With the default cuts it has 16 steps.
- The first question's reveal names the lines it counted: "1: the event: line. A line feed ended it. The 11 bytes after that wait in the tail."
- The meter's column "First thing you saw at" is second, so that it is on screen on a phone. The rest of the table scrolls sideways there.
- The stream scrolls inside its own box and moves to the first cut when a control changes it.

## What was tested

"By script" means that a script in the page set the field or pressed the button.

**The bytes.** The SHA-256 of the widget's stream equals that of Python's `WIRE`.

**`<sse-lab>`.** By real click: "Middle of é" at 1280 px; "Middle of a line" and a cut added in the stream itself at 390 px. By script at 1280 px: all presets, Clear, the number fields, 0 (refused with a message).

| Cut | Naive | Buffered |
|---|---|---|
| none; between events; 450 (inside `event:`); 459 (end of a line); 558 (between the two line feeds); reads of 2,104 bytes | right | right |
| 460, 1610 (inside `data: `) | wrong text, no error | right |
| 470, 500 (inside the JSON); reads of 7 and 64 bytes | crash: half a JSON object | right |
| 682 (inside é), 1193 (inside ☕); reads of 1 and 2 bytes | crash: half a character | right |
| reads of 3 and 5 bytes | wrong text, no error (empty) | right |
| all 2,104 positions | 504 / 1,540 / 55 / 5 | 2,104 right |

The button for all positions took about 0.1 s.

**Flow.** At 1280 px: one step forward and the first answer (wrong on purpose) by real input; the rest, the second question (wrong) and one opened box by script. It ends on `Your café`. The steps were also computed for nine other sets of cuts. All steps drawn as still frames at both widths. Play itself was not pressed.

**`<ttft-meter>`.** The 17 MB model was already in this browser's cache, so it was loaded, with about 340 MB of disk free. By real click: Load and Generate at both widths, and "only when it is finished" at 1280 px. By script: long prompt, 20/40/80 tokens (40 and 80 run), Stop in both modes, an empty prompt (plain message). "First thing you saw at" equals time to first token in the first mode and total time in the second. One pair of runs here: 70 against 2,570 ms. Do not quote these numbers.

**Cells.** One Run of `s1-lines` by real click; the rest by script. Starters and wrong answers at 1280 px, solutions and unchecked cells at both widths.

| Cell | Untouched starter | Solution | Wrong answers tried |
|---|---|---|---|
| `s1-lines` | "Fill the ____ gap first", line 6 | passes; 10/11, 3/14, 0/96, 38/0 as the sheet says | 8: three useful, three raw but decoded by the first hint, two raw |
| `s2-events` | same, line 14 | passes | 12: eleven useful, one raw |
| `s3-reply` | same, line 16 | passes | 11: five useful, five raw (all covered by hints), **one wrongly passes** |
| `s4-measure` | same, line 13 | passes | 9: five useful, three raw (one decoded by a hint), **one wrongly passes** |
| `d1-endings` | same, line 12 | passes | 7: two useful, three raw but decoded by the second hint, two raw |
| `d2-tool` | same, line 17 | passes | 12: four useful, six raw, **two wrongly pass** |
| `b1-cell`, `b2-cell` | run cleanly, no check; output as quoted | | |

`b1-cell` takes about 0.2 s in the page. There is no `expect-error` cell.

**Line endings.** With the solution of `d1-endings`, one cut at every position gives the right reply: LF 2,104 of 2,104, CRLF 2,155 of 2,155, CR 2,104 of 2,104. Step 1's own buffer on a CRLF stream ends in `StreamError: ended without message_stop`: it fails loudly, as it should.

**The rest.** The three questions outside the flow were answered at 390 px, and both "why" texts opened only after the answer and the run. Catch-up cards, the In the wild card, the summary note, the recall questions and the resources all render.

## Not tested

- The script's `--real` with a key. No cell on the page needs a key.
- The first download of the model (it was cached), and other browsers.
- The recall questions were seen but not answered.
- The full script was not run. The cells hold the same logic.

The state this test stored for the lesson was cleared, and the tab closed.
