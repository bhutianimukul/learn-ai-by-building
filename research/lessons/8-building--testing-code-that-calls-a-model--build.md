# Build report: 8-building/testing-code-that-calls-a-model

Stage 2, 2026-12-25.

**Update, 2026-12-26. Part A: done.** The owner approved the widget file and it was written with the Write tool. `node --check` passes. By script, with a stub page: `triage` in the widget equals `model_tests.py` on 626 replies, and all 80 settings give the same hit or miss, replies and results in the box and the flow. All 768 drawn steps stay inside the drawing by estimated text widths. The labels match the lesson's Play text as edited in the walk-through. Nothing was seen in a browser. The section "Blocked", the mismatches and the checks below describe the lesson before the walk-through, which fixed them.

**As first written, 2026-12-25: Part A not done, the widget file does not exist.** The cells and the prose are checked (below). **Part B: not started.** The site server did not answer on port 8800, so nothing was seen in a browser.

## Blocked: `widgets/testing-code-that-calls-a-model.js`

The file was written in full, but the one shell command that would have saved it was denied, with no reason given. The command used a shell redirection, which PIPELINE.md rules out ("Create files with the Write tool"), and it also ran `node --check` and read other files. The same page says not to get a denied action done with another tool, so the file was not saved another way. The denied command left no file behind.

- **Needed:** a decision that the builder may create this file with the Write tool.
- **Until then:** Play shows an empty box and no flow. The widget code was never parsed, run or compared with `model_tests.py`.

The design, so that the decision can be made with it in view:

- The box and the flow read tickets, replies, model names and categories from the text of `code/_lib/model_tests.py`, as `widgets/structured-output.js` does with its recording. No reply is copied into the widget. Only the rules of `problem()` and `triage()` are repeated in JavaScript.
- The flow waits until that file has loaded, then draws.
- Each question in the flow names the ticked fields and the change. The player remembers an answered question by its text, so with the spec's fixed text a second setting with the same answer would not be asked again.
- When the model is swapped, the box says that the 1.7B reply came from a GitHub Actions runner and the 135M reply from a desktop browser, and that this is not a comparison.

## Mismatches between the prose and the output (5)

Every other count, key and quoted reply in the lesson and the summary note matches the real output. Vendor quotations are for the claim check.

1. **Go deeper, tools: "Delete the first two lines of `dispatch`'s body and run again."** The first line of the body is the docstring. Deleting the first two lines leaves `return []` indented on its own, and Python stops with `IndentationError`. Suggest: "Delete the `if response["stop_reason"]` line and the `return []` under it, and run again." With those two gone, one test of three goes red, `test_a_cut_reply_runs_nothing`, as the text says.
2. **Play: "It stops twice to ask you a question."** By the spec this is true only for a hit after a change. With the default settings, or on a miss, the flow has one question. Suggest: "It stops once or twice to ask you a question."
3. **After Step 3: "the new ticket is an error that says what to do."** The solution's message is "no recording under key 3ec68e035892. Something that is sent has changed." It does not say what to do. The library's own message does ("Look at the difference, then record again."). Suggest: "an error that says a recording is missing", or add the sentence to the solution.
4. **Go deeper, secrets: 'for the ticket "Please change the email address on my account"'.** The ticket is "Please change the email address on my account. This is urgent." (`acco2e`).
5. **What runs on this page: "answered 20 support messages … once each".** Each model answered them once under each of two prompts, 80 replies. `EXTRA` is one more, on a 21st message.

### The two machines

The claims sheet says that each mention of the pair says "recorded on another machine". Three places do not: the reveal of `p-exact`, the model swap in Break it 1, and `d1-exact` with its text. The opening section and Break it 2 do.

## Checks that accept a wrong answer (3 cells)

Each assertion below was run: the solution still passes and the wrong answer then fails.

| Cell | Wrong answer that passes | Assertion to add |
|---|---|---|
| `s3-replay` | `str(request)` and `list(request.items())`: two equal requests with keys in another order get different keys, which `sort_keys=True` is there to prevent | `assert _ka == request_key(dict(reversed(list(_a.items())))), "…"` |
| `s3-replay` | a key with the model, the limit, the ticket and only the number of messages: an edited instruction is not noticed | `_m = json.loads(json.dumps(_a)); _m["messages"][0]["content"] += " Be brief."` then `assert _ka != request_key(_m), "…"` |
| `d4-stream` | `ran`, `ran != []`, `len(ran) == 1`, `ran[0]["name"] == "get_weather"`: green when the call runs twice, or when another tool runs | `assert "test_whole_stream_runs_one" in dict(run_suite(_tests, lambda result: calls_to_run(result) * 2)), "…"` and the same with `[dict(c, name="send_email") for c in calls_to_run(result)]` |
| `s2-mutants` | `len(sent) >= len(text)`: any text of that length passes | `assert "test_sends_whole_ticket" in dict(run_suite(_tests, lambda text, call, build=build_request: triage("x" * len(text), call, build))), "…"` |
| `s2-mutants` | `ticket["why"] != "not_json"`: any other reason passes | the same, with a `triage` that turns `cut_off` into `human("other")`, and `test_cut_reply` |
| `s2-mutants` | `ticket["queue"] != "suspension"`: green when the ticket goes to `shipping`. The author accepted this one | the same, with a `triage` that returns `dict(t, queue="shipping", why=None)` when `why` is `bad_shape`, and `test_unknown_category` |

The `s3-replay` and `d4-stream` rows matter most: `ran` is a likely answer, and `str(request)` is a common habit.

**Messages that name the wrong cause**

- `s1-fake`, `self.requests.append(item)` in the first gap: `item` does not exist yet, and the reader is told "Replace both ____" although both were replaced.
- `s1-fake`, `self.requests = [request]`: told to "Keep the request on the first line". The real cause is that each call throws the earlier ones away.

**Raw Python errors before the check**: `s3-replay` with `request.items()` or `self.cassette`; `d2-scrub` with `entry["response"]["body"] = "<removed>"` or `del entry["response"]`. All less likely.

**Starter output of `s2-mutants`**: with the gaps unfilled, the table says that all four mutants are killed, because the unfilled tests fail on everything. The check's message, "Replace the three ____", comes after it.

## Cells, in plain Python 3.14, not in the page

| Cell | Untouched starter | Solution | Other answers tried |
|---|---|---|---|
| `s1-fake` | fails in the check, "Replace both ____…" | passes | 19: 17 fail in the check, 2 pass and are fine |
| `s2-mutants` | fails in the check, "Replace the three ____…" | passes | 32: 25 fail in the check, 7 pass, 3 of them wrong |
| `s3-replay` | `NameError`, line 5 | passes | 32: 24 fail in the check, 3 raw, 5 pass, 3 of them wrong |
| `d2-scrub` | `NameError`, line 7 | passes | 21: 11 fail in the check, 3 raw, 7 pass |
| `d4-stream` | fails in the check, "Replace the two ____…" | passes | 20: 14 fail in the check, 6 pass, 4 of them wrong |
| `b1-cell`, `b2-cell`, `d1-exact`, `d3-tools` | run cleanly, no check; output as quoted | | `b1-cell` with the model swap: routed 19 of 20, first ticket account |

The full script ends with "All checks passed." The copied replies equal `json_runs.py`, and the second run there equals the first on 100 of 100.

Longest code lines, which may scroll sideways: `d3-tools` 129 characters, `b1-cell` 120, `d4-stream` 118, `s3-replay` 111.

## Part B: to test in the browser

At 1280 and 390 px, by real interaction:

1. **Load.** No console errors. The box and the flow appear, and the word "Recording" is visible without a click. Block `model_tests.py` once: a message and "Try again".
2. **Box, Play step 1.** Only the ticket, prompt changed: HIT, stale. Replayed: shipping, no order. Today: cut off, a person.
3. **Box, Play step 2.** "Tick all", same change: MISS, honest.
4. **Box, Play step 3.** Untick the model, model swapped: HIT, stale. Replayed: shipping. Today: billing, H5623, urgent, with the note about the two machines.
5. **Box, the rest.** Nothing changed: a true hit. `max_tokens` at 96: no recording. Another ticket with the ticket unticked: a wrong hit. Nothing ticked: both keys "(nothing)".
6. **Keyboard.** Tab, Space and arrow keys reach and change every control. Focus is visible. Hit, miss and the verdict are readable without colour.
7. **Flow.** Every step for: the defaults (4 steps), a miss (4), and a hit with each of the four changes (6). Each question right and wrong, and "Show me". The data panel must not give away an answer early. Text stays inside its boxes at both widths. Still frames and reduced motion.
8. **All 9 cells.** Starter, solution and the wrong answers above, with the message as the page shows it. For `s3-replay` and `d2-scrub` the code suggests the page shows "Fill the ____ gap first". Step 3's key must be `3ec68e035892` in Pyodide too. The edits in `b1-cell` and `d3-tools`.
9. **Questions.** `p-green`, `p-exact`, `b1-p`, `b2-p`, right and wrong, and both "why" texts. Catch-ups, glossary popovers, the wild card, recall.
10. **Layout.** No sideways scroll of the page. The hand notes, the summary note and the wide tables at 390 px.
11. **Clean up.** Remove this lesson's stored state and close the tab.
