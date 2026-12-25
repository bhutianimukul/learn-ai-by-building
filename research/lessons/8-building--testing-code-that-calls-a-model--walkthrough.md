# Walk-through: 8-building/testing-code-that-calls-a-model

Stage 3, part A, 2026-12-25. **Nothing in this file was seen in a page.** The site server was not running and the widget file does not exist, so this part covers what needs no browser: the text was read from top to bottom as the reader would meet it, and every cell was run in plain Python 3 (the library, then the cell's code, then its check, in one namespace, as the page orders them). Part B, the browser, is the list at the end.

No model was loaded, nothing was installed, nothing was committed. The widget file was not created.

## The five mismatches from the build report

| # | Where | Was | Now |
|---|---|---|---|
| 1 | Go deeper, tools | "Delete the first two lines of `dispatch`'s body" (removes the docstring, ends in `IndentationError`) | "In `dispatch`, delete the line `if response["stop_reason"] != "tool_use":` and the `return []` under it". Run: one test of three goes red, `test_a_cut_reply_runs_nothing` |
| 2 | Play | "It stops twice to ask you a question." | "It stops once or twice to ask you a question." |
| 3 | After Step 3 | "the new ticket is an error that says what to do" | "The new ticket gets an error that says a recording is missing, and no call is made for it." |
| 4 | Go deeper, secrets | the ticket quoted without its second sentence | 'for the ticket "Please change the email address on my account. This is urgent.", with the prompt in one message' |
| 5 | What runs on this page | "answered 20 support messages … once each" | "Each answered every message once under each of two prompts" |

The two machines: Experiment 1's model swap moved to Go deeper and says "recorded on another machine" there. The reveal of `p-exact` and Experiment 2 already said it.

## Checks tightened

Each row was run. "Before" is the build report's finding.

| Cell | Answer | Before | Now |
|---|---|---|---|
| `s3-replay` | `str(request)`, `list(request.items())` | passes | fails: "The same request with its fields in another order got a different key, so a harmless refactor would make every replay miss. …" |
| `s3-replay` | model, limit, number of messages and the last message | passes | fails: "This check added two words to the instructions, in the first message, and the key stayed the same. …" |
| `s3-replay` | `[request["model"], request["max_tokens"], request["messages"]]` | passes | fails: "This check added a field your key does not name (tools), and the key stayed the same. A key that lists fields goes stale the day the request gets a new one. …" |
| `d4-stream` | `ran`, `ran != []`, `ran[0]["name"] == "get_weather"` | passes | fails: "This check tried a calls_to_run that returns every call twice, and your second test is green on it. …" |
| `d4-stream` | `len(ran) == 1` | passes | fails: "This check tried a calls_to_run that renames the call to send_email, and your second test is green on it. …" |
| `s2-mutants` | `len(sent) >= len(text)` | passes | fails: "This check tried a broken triage that sends 97 letters x in place of the ticket … The length is not the text. …" |
| `s2-mutants` | `ticket["why"] != "not_json"` | passes | fails: "This check tried a broken triage that sends a cut-off reply to a person with the reason 'other' … Assert the one right reason: ticket['why'] == 'cut_off'" |
| `s2-mutants` | `ticket["queue"] != "suspension"` | passes | fails if a reader rewrites the first test that way: "… Saying where the ticket must NOT go leaves every other wrong queue open. …" |
| `s1-fake` | `self.requests.append(item)` | "Replace both ____" | "Your first gap reads a name that is set further down (…). At that point only `request` exists. Keep it: self.requests.append(request)" |
| `s1-fake` | `self.requests = [request]` | "Keep the request on the first line" | "After two calls fake.requests holds only the second request, so each call threw the earlier ones away. …" |
| `s1-fake` | a misspelt name | "Replace both ____" | "name 'reqest' is not defined. Inside __call__ the names you have are self, request and, after the pop, item." |

Still a raw Python error before the check, each now decoded in a hint: `s3-replay` with `request.items()` (`TypeError: Object of type dict_items is not JSON serializable`, first hint) and `d2-scrub` with the response body replaced or deleted (second hint says to mask it and keep it).

## Each cell, in plain Python

| Cell | Untouched starter | Solution | Other answers tried |
|---|---|---|---|
| `s1-fake` | fails in the check: "Replace both ____ …" | passes | 8: 7 fail with their own message, `self.requests += [request]` passes and is right |
| `s2-mutants` | fails in the check: "Replace the two ____ …". It prints "RED, 2 of 5 failed", the two `NameError` lines and "No verdict on the mutants yet" | passes, 4 of 4 killed | 13: 11 fail, 2 pass and are right (`ticket == human("cut_off")` with `sent.endswith(text)`; `sent == "Message: " + text`) |
| `s3-replay` | `NameError: name '____' is not defined`, raised by the cell's own code | passes, key `3ec68e035892` | 13: 10 fail in the check, 1 raw (`request.items()`), 2 pass and are right (`raise CassetteMiss` with or without a message) |
| `d2-scrub` | `NameError`, raised by the cell's own code | passes | 5: 3 fail in the check, 1 raw, 1 passes and is right (masking the whole entry) |
| `d4-stream` | fails in the check: "Replace the two ____ …" | passes | 9: 7 fail, 2 pass and are right |
| `b1-cell` | runs: ticket-only key 19 of 20, whole request MISS, the model today 0 of 20 and `human cut_off` | | with the model swap: 19 of 20, MISS, 19 of 20 and `account` |
| `b2-cell` | runs: 5 of 5 green, routed 19, right 0, queues `['human', 'shipping']` | | |
| `d1-exact` | runs: 0 of 20 equal, usable 19 and 19 | | |
| `d3-tools` | runs: 3 of 3 green | | with the two lines deleted: 1 of 3 red |

The full script still ends with "All checks passed." (one sentence was added to its docstring).

## What the reader would trip on, and what changed

**The central message came late.** The first screen said that each tool "tells you less than it did before" and did not say what. Now three lines sit under the opening paragraph: a fake tests your code; a recording tests your code against the model as it answered on recording day; neither says whether the answers are right, only an eval does. Then: "So a green suite can sit on a broken product." The same point returns in a new question in The idea (`p-which`: after a prompt edit, which check can say whether answers got better?), after Step 3 ("your code handles the 20 replies the model gave on recording day. It has not asked the model anything since") and at the end of Experiment 1.

**Terms used before they were explained** (the reader has skipped every earlier lesson):

| Term | Where it first appears | Now |
|---|---|---|
| token | What runs on this page | glossary link and "(a word or a piece of one)" |
| 135M, 1.7B | Predict reveal | named in What runs on this page, with a link to parameter |
| prompt, `max_tokens`, the four parts of the request | Play, before the catch-up card | one sentence in Play names the four parts and what each is |
| stop reason | The idea, one section before its catch-up card | link and "(the field of the reply that says why the model stopped: it finished, or it hit the length limit)" |
| `style="plain"`, `NETWORK` | in the code of Steps 2 and 3 | one sentence each in the text above the cell |
| "routed" | Step 3 | "which means they did not go to a person" |
| LLM, weights | quotations in the Right now box | a link and a few words after each quotation |
| agent | One team's four layers | link and a short meaning |
| temperature, structured output, system prompt | Go deeper | link, and a few words for the first two |

**Other points.**

- Step 2 printed "killed by" for all four mutants while the gaps were still unfilled, because an unfilled test fails on everything. The cell now prints that table only when the suite is green on the correct code.
- Step 2's hint now says that `ticket` is what `triage` returned and names its keys (a reader who writes `ticket["stop_reason"]` got a bare `KeyError`).
- Experiment 1 asked "what does replay say" for a number field. It now asks "how many of the 20 does replay say are routed".
- Experiment 1 said "the test on the new recording fails honestly". No test in the lesson asserts the count. Now: "the replay shows what the model does now."
- "Keep that number in mind for the next ten minutes" is now "for Break it".

## Core reading time

The core was over the limit by this count once the mistakes of a real reader are included, so three things moved to Go deeper. Nothing was deleted.

| Moved | To |
|---|---|
| The question `p-exact` and its reveal | "Exact text is a trap", before the cell that counts it. The core keeps one sentence with the 0 of 20 and the 19 and 19, and the crossed-out hand note |
| The hand note about the key | "What goes in the key, and what stays out" |
| The second run of Experiment 1 (model swapped) | "What a recording freezes, and when it goes stale", as "Try the first row" |

Step 2 has two gaps now: `test_unknown_category` is given as the worked example.

Estimate for a reader who opens no catch-up card: **about 19 to 20 minutes**. About 1,980 words (tables, reveals and catch-up examples included, hints not), 9 minutes of reading. Doing: Predict half a minute, Play 2 to 3, the question in The idea under half, Step 1 one and a half, Step 2 two to two and a half, Step 3 two, the two experiments one and a half. Play is a guess: the widget does not exist. Three catch-up cards open by themselves for a reader who skipped the earlier lessons and add about two minutes; the author's 19 did not count them either. If part B finds Play slower than 3 minutes, the next thing to move is the third instruction of Play.

## Claim checks

- First check: all 2 "must fix" and 8 "should fix" items are in the lesson, the card and the exam. Confirmed by reading each place and by a search for the nine old wordings (none left).
- Second check (two "should fix"): applied. The Right now row says "Python page" before the `UnexpectedModelCall` quotation. The Go deeper table says its quotations and names are from the Python page. The sentence about the Rust mock's seam starts "Going by its module (`transport::mock`) and its example" and has an Inferred tag.

## Files changed

- `lessons/8-building/testing-code-that-calls-a-model.md`: all of the above.
- `code/8-building/testing-code-that-calls-a-model.py`: one sentence in the docstring.
- `research/lessons/8-building--testing-code-that-calls-a-model.md`: two rows corrected, and a section "After the walk-through, part A".

Not changed, and still consistent with the lesson: `code/_lib/model_tests.py`, the summary note, the exam (every question is still answered by the lesson; questions 4, 5 and 8 were read against the moved text), the catch-up card `fake-replay-eval`, the five glossary entries, the case-study card, the resources.

## Still to check in the browser (part B)

First: the widget file must exist. Then at 1280 and 390 px, by real interaction.

1. **The page loads** with no console error. Front matter, the three hand notes (two in the core, one in Go deeper), the summary note and both wide tables fit at 390 px with no sideways scroll of the page.
2. **New term links open a popover**: parameter, token, prompt, stop reason, LLM, weights, agent, structured output, system prompt, temperature. Two of them sit inside table cells (fake model and eval did already; LLM and weights are new).
3. **The widget and flow**, as in the build report's list (items 1 to 7). Also: the labels in the box match the words the Play text uses ("the ticket", "the prompt", "the model", `max_tokens`, "the prompt was put into one message", "the model was swapped"), and the flow asks one question for the defaults and for a miss, two for a hit after a change.
4. **`p-which`** (new, The idea): a wrong choice and the right one, and the reveal. **`p-exact`** now in Go deeper: it must not block anything in the core, and the Predict part must still tick from `p-green` alone.
5. **`s1-fake`**: starter, solution, and the three answers whose message changed (`self.requests.append(item)`, `self.requests = [request]`, a misspelt name). The message must read well as the page shows it.
6. **`s2-mutants`**: the untouched starter prints "RED, 2 of 5 failed" with two `NameError` lines, then "No verdict on the mutants yet", then the check's "Replace the two ____". Then one gap filled, both filled, and the wrong answers `ticket["queue"] == "human"`, `ticket["why"] != "not_json"`, `"W8357" in sent`, `len(sent) >= len(text)`, `sent == text`.
7. **`s3-replay`**: what the page shows for the untouched starter (the code suggests "Fill the ____ gap first"). The key `3ec68e035892` in Pyodide. Wrong answers `str(request)`, `request["messages"]`, `request.items()` (raw error, decoded in the first hint), `return real_reply(request)`, `pass`.
8. **`b1-cell`** and **`b2-cell`**: predict, run, and the why text opens. In `b1-cell` the swap described in Go deeper ("Try the first row") prints `account`.
9. **`d1-exact`**, **`d2-scrub`**, **`d3-tools`** with the two lines deleted as the text now says, **`d4-stream`** with `ran`, `len(ran) == 1` and the solution.
10. **Long lines**: `d3-tools` 129 characters, `b1-cell` 120, `d4-stream` 118, `s3-replay` 111, and the new long assert messages, at 390 px.
11. **Catch-up cards** (five), the wild card with `ask`, the recall set, the Right now box and its two claim tags per row where present, the new Inferred tag in Go deeper.
12. **Time**: walk the core once with a clock, with and without the catch-up cards.
13. **Clean up**: remove this lesson's stored state and close the tab.
