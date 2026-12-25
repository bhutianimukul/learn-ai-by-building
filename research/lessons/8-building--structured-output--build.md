# Build report: 8-building/structured-output

Stage 2, 2026-12-25. File built: `widgets/structured-output.js` (`<json-lab>` with two views, and the flow `constrained-steps`). No other project file changed.

**Part A: done** (everything that needs no browser). **Part B: not started.** The site server was not running.

**Tested in the browser before the stop: nothing.** No tab was opened and the widget was never loaded in a page. Nothing below says how anything looks or behaves in the page.

## Mismatches between the prose and the data (4)

Every count, call number, token figure and quoted reply not listed here matches. Checked against the cells' output, `json_runs.py`, the claims sheet and the stored job results.

1. **Play: "It stops twice to ask you something."** True only with the grammar on and a limit of 4 or more. The box starts with the grammar off, and then the flow has one question, before its last step. With the grammar on and a limit of 1 to 3 it also has one. Suggest: "With the grammar on, it stops twice to ask you something."
2. **Predict, the reveal, compares two machines without saying so.** "A model more than ten times larger, recorded further down, got 32 of 100 right" stands right after the small model's 9 and 7. The small model ran in a desktop browser, the larger one on a runner's CPU. Suggest: "…recorded further down on another machine, got 32 of 100…".
3. **Go deeper, "One decoder, twice, and another decoder": "In three of them the order number changed".** It changed in four of the five. Three are `K2210` against `null` (`bug4d`, `ship3d`, `bug4e`). The fourth, `ship5b`, is `W3411` from the first decoder and `null` from the recorded one. The fifth, `bug4b`, differs in a missing `urgent` key. Suggest: "In four of them the order number changed, three times between `K2210` and `null`."
   - Worth a sentence: on the same `turns` requests the first decoder counts 4 invalid, 88 wrong, 8 right. The page's row is 3, 90, 7.
4. **Go deeper, "Tokens are not characters": "After `sh` the grammar still allows only `ipping`."** It allows only those letters. By the lesson's own rule, shorter tokens such as `i` also fit. Suggest: "After `sh` the only letters the grammar allows are `ipping`. The model took them as one token."

### The retry paragraph ("The larger model could not settle it either")

It matches the stored result: one invalid reply in 200, message `ship3e`, category `"urgent"`, one retry, the quoted reply, valid with the wrong category, and two runners with different CPUs (EPYC 9V45, then 9V74). It says the second runner was a different one. No sentence in the lesson, summary note or exam still says the retry was not recorded.

- The claims sheet still has the old sentence, under "Retry job": "does not yet state what the retry returned".
- The retry reply is in no file that the page loads, so no cell can print it. The paragraph is its only place.
- "We wrote that rule down before the replies came back" is supported: the author's plan for the runner says "If fewer than 10 first replies are invalid: too few to say."

### Smaller points, not counted

- "with 0.1% of its probability behind that token" (run 5, `hip`): 0.001 is the share of all allowed tokens together, so `hip` had at most that.
- "What runs on this page" describes only the 135M recording. The 1.7B recording, on another machine, is first named in The idea. One line there would label it.
- "If a gap is left, Python stops with `name '____' is not defined`": true of Python. By its code, the page puts its own heading above that, "Fill the ____ gap first". See Part B.
- No table mixes the two models. Both tables, the runs view and `d2c-runner` name the model and the machine.

## Checks to fix

**Four checks accept a wrong answer.** Each assertion below was run: the solution still passes and the wrong answer then fails.

| Cell | Wrong answer that passes | Assertion to add |
|---|---|---|
| `d1-step` | `lit(node[1][1:]) if ch in node[1] else None`: accepts any letter of the word, not only the first. The most likely mistake here | `assert step(lit("true"), "r") is None, "…"` |
| `s4-count` | `"correct" if reply == json.dumps(gold) else "wrong"`: compares text, so other spacing or key order is "wrong" | `assert verdict('{"urgent":false,"category":"bug","order_id":null}', _g) == "correct", "…"` |
| `d3-repair` | `dict(list(data.items())[:3])`: keeps the first three keys, whatever they are | `assert repair('{"note": "x", "category": "bug", "order_id": null, "urgent": false}') == '{"category": "bug", "order_id": null, "urgent": false}', "…"` |
| `d2-forced` | `share <= threshold`: the docstring says "less than" | `assert forced(_r, _r["kept"][0]) == [x for x in forced(_r) if _r["kept"][x[0]] < _r["kept"][0]], "…"` |

**Raw Python errors on likely answers**, with no hint that decodes them:

- `s4-count`, second gap `json.loads(reply) == gold`: `KeyError` on line 9, "False". Likely, because the comment does not stress that a word must come back. A hint would do.
- `d1-step`, second gap `ch in node[1]`: `TypeError`, "'bool' object is not subscriptable".
- `s2-mask`, `p if p in ok else 0.0`: `ZeroDivisionError` on line 4.
- Less likely: `s1-allowed` with `fits(text, tok)`; `s2-mask` with `else None` or without `else`; `s3-loop` with `tokens < max_tokens`; `d1-step` with `("lit", …)` in place of `lit(…)`; `d3-repair` with a set.

**Messages that name the wrong cause or none:**

- `s1-allowed`: `True` or `TOY_VALID` in the gap gives "You tested the text alone: fits(text)."
- `s2-mask`: `1 / total` in the second gap is told to repair `kept`, the first gap.
- `s3-loop`: `len(text) < max_tokens` gets the expected and actual text only. It does not say that characters were counted.
- `d1-step`: one assertion (`feed(_v, "true") == EPS and …`) has no message. No answer tried reached it.
- `d2-forced`: `share < 1` and similar print a list of over 20 items in the message.

## Layout, from the source only

Long lines that may scroll sideways in a cell: the solutions of `d3-repair` (150 characters), `s4-count` (148), `d1-step` (145) and `s2-mask` (123), all from a comment pushed far right by the filled gap; and the code of `b2-cell` (143) and `d2b-retry` (133).

## Differences from the spec

- **The recording is not embedded.** The widget fetches `code/_lib/json_runs.py`, the file the cells use, and reads `INPUTS` and `RUNS` from its text. There is no second copy to drift. The page starts no Python for it. If the layout of those two literals changes, the box says that the recording could not be loaded and offers "Try again".
- The recording loads when the reader is near the box, not with the page.
- The result of the toy stays hidden until the first Generate. After that, each change runs it again.
- The flow follows the settings also before Generate is pressed.
- Question 3 carries the text itself, and its answer text adapts when the limit cut the text before ` yes`.
- With the grammar off and a limit that cuts, the last caption is "Stopped by the limit. This is not JSON.", because no token was checked.
- In the masked step, a dashed outline keeps the model's own bar visible.
- Bars are horizontal at both widths.

## What was tested in Part A

**Widget file.** `node --check` passes.

**Data, by script** (widget code run in Node with a stub page, against values printed by Python from `json_runs.py`). All equal:

- `VOCAB`, `TOY` and `TOY_VALID`, the only copied data.
- `INPUTS` and `RUNS` as the widget parses them.
- The validator and the verdict on every stored reply, every retry attempt included, and the validator on 14 hand-made replies.
- `generate` for both models, grammar on and off, every limit from 1 to 12: text, stop, tokens, share kept and the masked probabilities.

**Flow, by script.** All 48 settings build, and all 640 steps draw into the stub at 720 and 360 units with nothing placed outside the drawing, by estimated text widths. Captions, questions and accepted answers were read for limits 4, 5 and 12. Values out of range are refused with "Set the model, the grammar and the limit in the box above."

**Cells, in plain Python 3.14, not in the page.**

| Cell | Untouched starter | Solution | Other answers tried |
|---|---|---|---|
| `s1-allowed` | NameError, line 3 | passes | 11: 8 fail in the check, 1 raw error, 2 pass and are right |
| `s2-mask` | NameError, line 2 | passes | 15: 11 fail in the check, 3 raw, 1 passes and is right |
| `s3-loop` | NameError, line 3 | passes | 13: 11 fail in the check, 1 raw, 1 passes and is right |
| `s4-count` | NameError, line 2 | passes | 16: 12 fail in the check, 2 raw, 1 passes and is right, **1 wrongly passes** |
| `d1-step` | NameError, line 6 | passes | 16: 11 fail in the check, 3 raw, 1 passes and is right, **1 wrongly passes** |
| `d2-forced` | NameError, line 3 | passes | 11: 10 fail in the check, **1 wrongly passes** |
| `d3-repair` | NameError, line 11 | passes | 11: 7 fail in the check, 2 raw, 1 passes and is right, **1 wrongly passes** |
| `b1-cell`, `b2-cell`, `m1-off`, `d1b-tokens`, `d2b-retry`, `d2c-runner`, `d4-again` | run cleanly, no check; output as quoted | | |

There is no `expect-error` cell, no cell that needs a key and no button that loads a model. `code/8-building/structured-output.py` ends with "All checks passed."

## Part B: to test in the browser

At 1280 px and 390 px, by real interaction, in a new tab of the preview browser. Refetch the widget and the lesson with `cache: 'reload'` first.

1. **Load.** No console errors. Both boxes and the flow appear. Both labels ("A toy model…", "Recording: SmolLM2-135M-Instruct…") are visible without a click.
2. **Toy box.** Before Generate: "Press Generate…". Then these six:

   | Setting | Text | Stopped by | Fits |
   |---|---|---|---|
   | chatty, off, 12 | `Sure!{"urgent": yes}` | end | no |
   | chatty, on, 12 | `{"urgent": true}` | end | yes |
   | chatty, on, 4 | `{"urgent": true` | the token limit | no |
   | chatty, on, 5 | `{"urgent": true}` | the token limit | yes |
   | unwilling, off, 12 | `Sorry.` | end | no |
   | unwilling, on, 12 | `{"urgent": false}` | end | yes |

   Also limits of 0, 13, 2.5 and an empty field: the message appears and nothing breaks. The share column shows only with the grammar on.
3. **Recording box.** It loads near the viewport. The counts line for all six rows (invalid, wrong, right, calls): plain 100/0/0/100, 100/0/0/300, 0/97/3/100; turns 3/90/7/100, 3/90/7/106, 0/91/9/100. Open messages 6, 81 and 82 in each way. Message 6 with turns and constrain: `hip` and `ping` are marked, with the tokens the model wanted. A plain reply with line breaks shows `↵`. Arrow keys move, and the squares have labels. Block the file once to see "Try again".
4. **Flow.** It follows each change of the box, also before Generate, and shows the error text for a bad limit. Walk every step for the six settings above and for a limit of 1. Each question right and wrong, "Show me", Play stopping at a question, still frames, reduced motion. Bars: do masked bars shrink and the rest grow, does the dashed outline sit right, does ` true` keep its leading space, is a bar clickable, does its data hide the answer before the question?
5. **All 13 cells.** Starter ("Fill the ____ gap first" expected from the code), solution at both widths, and the wrong answers above, with the message as the page shows it. `s3-loop` needs steps 1 and 2: try it with them unsolved. Compare the output of the unchecked cells with the prose. The Python there is Pyodide, not 3.14 on this Mac.
6. **Questions.** `p-right`, `b1-p`, `b2-p`, right and wrong, and both "why" texts. The four catch-ups, the wild cards, and the recall set.
7. **Layout.** No sideways scroll of the page. The long code lines listed above. The vendor table and the bug table at 390 px. Three hand notes and the summary note: no text outside, no overlap. The margin note in The idea.
8. **Links** to the three other lessons, and the resource list.
9. **Clean up:** remove this lesson's stored keys and close the tab.

Not planned: a screen reader, a real phone, another browser, print.
