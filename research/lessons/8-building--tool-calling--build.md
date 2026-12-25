# Build report: 8-building/tool-calling

Stage 2, 2026-12-25. File built: `widgets/tool-calling.js` (`<tool-wire>` and the flow `tool-round-trip`). No other project file changed.

## Mismatches between the prose and the page (2)

Every id, result text, error text, count and token figure in the prose matches what the cells and the widget print. Two sentences do not hold as written:

1. **"The next call to the API is rejected" is said of both vendors. The claims sheet supports it for Anthropic only** (the error "tool_use ids were found without tool_result blocks immediately after"). The sheet's OpenAI quote is "return a result for each call", with no word about what happens otherwise. Places:
   - The idea, the table, row Report.
   - Go deeper, interview answer 2: "Both vendors require it: the next request is rejected when a request has no result."
   - Common bugs, first row ("The API answers 400"), which names no vendor.
   - Fix: name Anthropic for the rejection, or find an OpenAI source.
2. **Cost of the live cell.** "At most about $0.0035". 6 × (600 × $0.10 + 1,024 × $0.50) ÷ 1,000,000 = $0.00343, so $0.0034, or "under $0.004".

## Tool requests without a label

- **After step 2:** `{"location": "Atlantis"}` has no source. Add "ours" or "made up".
- **Catch-up card `tool-calling-basics`** (shared file, shown open in The idea): the request `{"id": "call_1", "name": "get_order", …}` is neither a vendor's example nor the stand-in's, and the lesson's opening says the page's tool requests are copied from the vendors' docs. Say "a made-up example" in the lesson's part of the card. The card also says "Only then can the model use the total", and no total was mentioned.
- **Weak, not missing:** the text of both experiments, `d2-gate` and `d4-together` says "the three requests" or "the two weather lookups". Only the code (`OPENAI_OUTPUT`) names OpenAI's example.
- `d2-gate`'s hidden check adds a request of ours to `eve@example.com`. A reader who approves by tool name sees that address in the message, with no word on where it came from.

All others are labelled: Predict, the widget, the flow (step 2), steps 1 to 4, the New York example, and the live loop.

## Checks to fix

- **`s3-run` accepts code that runs the function before validating.** The message "send_email ran with a missing body" cannot fire: without `body`, Python refuses the call before the tool's first line, so `LOG` stays empty. Add a request that the function would accept and the schema does not, such as `{"to": "bob@email.com", "body": 5}`, and assert that `OUTBOX` and `LOG` stay empty. With the solution, that request gives `Error: 'body' must be a string, got 5` and an empty `LOG` (run).
- **`s3-run` accepts content that is not text:** `"content": found` (a list) and `"content": error` (an exception object) both pass. The second cannot be written as JSON. Assert `isinstance(content, str)`.
- **`s3-run`, raw errors before the check can speak.** All come from the reader's own demo line 22 or from the function, and no hint decodes them:
  - Returning a string, `found` or `None` in the first gap: `TypeError on line 22`, "string indices must be integers, not 'str'" and similar.
  - `str(error)` or `error` in the second gap: the same.
  - `raise` in the second gap: "LookupError on line 10, no weather for "Paris"…". The check's message for this mistake ("It must never raise") never shows.
  - A hint such as "`TypeError` on the print line means `run_call` returned something that is not a dictionary" would cover most.
- **`d1-lint` accepts `len(sentences) < 2`.** Assert that the lesson's `send_email` definition (2 sentences) gets a warning.
- **`d1-lint`, `len(text) < 3`**: the message talks about `spec.get`, which is not the mistake.
- **`s2-validate`, enum gap left as `False`**: "kelvin is not an allowed unit. Yours gave []." True, but it does not say what to test.
- Other raw errors on less likely answers: `s1-parse` with `block["args"]` (KeyError) or `dict(item["arguments"])` (ValueError); `s2-validate` with `args[name] is None` (KeyError: 'location'); `s4-answer` with `r["tool_use_id"]` or `r["call_id"]` (KeyError); `d1-lint` with `sentences < 3`; `d2-gate` with `call in WRITES`, or with `gate(call, approved)` alone; `d3-choice` with `body["tool_choice"]["parallel_tool_calls"]`.

## Layout

- **First hand note (The idea), 1280 px and up:** the curved arrow runs through the words "a failure at any step is a report too". Move the three text lines right or the curve left.
- **The same note leaves an empty area** about 250 px high to its left, because the wide table after it starts below it. Placing the figure before the paragraph "You already know how…", or removing `data-side="margin"`, would close it.
- **Catch-up `stop-reason`:** its table breaks `stop_reason` and `max_tokens` in the middle of the word, at 1280 px. Shared CSS or card, not this lesson.
- **Starters and solutions with a far-right comment** scroll sideways at 1280 px. The solution of `s3-run` is worst, 432 px too wide, then `d2-gate`, 255 px. Put those comments on their own line.
- No sideways scroll of the page at 390 or 1280 px, and no text leaves a hand note or the summary note.

## Differences from the spec

- **Reveal of the flow's second question:** "One for every request, the failed and refused ones too. Both vendors' docs ask for it." The spec's "With fewer, the next request is rejected" has the problem in mismatch 1.
- The arguments field wraps to two lines on a phone, so that `"to": "bob@email.com",` can be seen and deleted without scrolling inside the field.
- `el.value` also has `edited`, so the flow can show the same source label as the box.
- Switching vendor or pressing Reset goes back to "Nothing has run."
- A line under the output says "Each change above runs the requests again, from an empty outbox." Without it, "Emails sent" would look like a running total.
- In the flow, each result stands beside the request that made it (under it on a phone), and its line goes to the request whose id it carries. With matching by position the lines cross.
- With one request, captions are in the singular ("1 result, carrying its request's id.").
- The last step adds a small line: Anthropic takes one user message, OpenAI takes n items in the input list.
- The claims sheet gives the flow's title as "call by call". The lesson says "request by request", and the page shows that.

## What was tested

"By script" means that a script in the page set the field or pressed the button.

**Widget.** All eight rows of the spec's table give the expected emails, results, rule lines and fourth line. The two replies are character for character the JSON that Python prints from `tool_calls.py`.
- By real clicks and typing at 1280 px: Run, the select, the edited email arguments. At 390 px: Run and the select. The rest by script.
- Also: Oslo, a number as location, kelvin with an unknown argument, fahrenheit (59), a refused weather request, the mail server down, "Hi bob" as address, broken JSON, a JSON list, Reset, and the label changing to "Edited by you."

**Flow.** Before Run it says "Press Run the requests above first." OpenAI has 8 steps, Anthropic 6. Both questions with right and wrong answers. Outcomes seen: ran, raised, arguments do not fit, refused. Matching by position gives "two of them have the wrong one". Two steps forward, one answer and one opened box by real input, the rest by script. Play moves on by itself; that it stops at a question was not confirmed. All steps were looked at as still frames at both widths. The 720 px and 360 px layouts have no text outside its box.

**Cells.** Code put in and run by script, except one Run at 390 px. Starters and wrong answers at 1280 px, solutions at both widths.

| Cell | Untouched starter | Solution | Wrong answers tried |
|---|---|---|---|
| `s1-parse` | "Fill the ____ gap first", line 5 | passes | 9: six useful; three raw errors, one of them decoded by the hint |
| `s2-validate` | same, line 6 | passes | 9: seven useful, one thin, one raw |
| `s3-run` | same, line 8 | passes | 15: six useful, six raw, **three wrongly pass** |
| `s4-answer` | same, line 4 | passes | 10: eight useful, two raw |
| `d1-lint` | same, line 5 | passes | 7: three useful, one misleading, two raw, **one wrongly passes** |
| `d2-gate` | same, line 3 | passes | 10: seven useful, three raw |
| `d3-choice` | same, line 7 | passes | 8: seven useful, one raw |
| `b1-cell`, `b2-cell`, `d4-together`, `d5-cost` | run cleanly, no check; output as quoted | | |
| `m1-live` | runs cleanly without a key. Paris 3 calls, Oslo 2, email 2 with 0 sent, as quoted | | not run with a key |

There is no `expect-error` cell. Harder exercise 5 works as written: with `try "bob@email.com"` in the error, the stand-in asks again and the email is sent.

**The rest.** The four questions outside the flow were answered at 390 px, three wrong and one right on purpose, with the right verdicts, and both "why" texts opened. Quotations in the prose were compared with the claims sheet. Three were not in it and were found on Anthropic's pages today: "Strict tool use guarantees type-safe parameters…" (Strict tool use), "return `is_error: true` for any call you didn't run" (Parallel tool use) and "Use the tools to investigate before responding." (overview). Add them to the sheet.

## Not tested

- `m1-live` and the script's `--real` with a real key.
- The full script was not run. Its steps are the same code as the cells.
- Whether the two documented examples match the vendors' pages today: compared with `tool_calls.py` only. The claims sheet says they were copied exactly.
- Reduced motion, print, a screen reader, a real phone, another browser.
- Recall answers and the links.

## State left in the browser

This lesson's stored keys, its entry in `la:progress` and `la:last` were removed. The tab was closed.
