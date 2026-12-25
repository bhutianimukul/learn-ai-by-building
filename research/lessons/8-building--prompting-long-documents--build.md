# Build report: 8-building/prompting-long-documents

Stage 2, 2026-12-25. File built: `widgets/prompting-long-documents.js` (`<position-lab>` and the flow `moving-note`). No other project file changed.

**Part A: done. Part B: not started.** Nothing below was seen in a browser. The widget and the flow have never run in the page.

## Mismatches between the prose and the data (4)

Every table, count, total and quoted reply in the prose was compared with `long_runs.py` or the cells' real output. All match, except these four sentences.

1. **Go deeper, "Two baselines": the ceiling argument is false.** "On the small model four questions fail even when the prompt holds one note and nothing else, so no layout of 20 notes can be blamed for them." and "This is the ceiling." All four are answered right in some 20-note runs of the same model:
   - `oncall`: notes-first at places 1 and 5, question on both sides at 1 and 5, quote-first at 1 and 20.
   - `logs`: notes-first at 5, question first at 1, both sides at 15 and 20.
   - `reviews`: notes-first at 1, both sides at 1.
   - `cdn`: notes-first at 1, both sides at all five places.
   - Fix: drop the "so" clause, and say that 20 is a reference point and not a ceiling. For example: "Four questions fail with the right note alone, and each of them is right in some prompt with 20 notes. So this is a reference point, not a strict ceiling."
2. **The idea, after the first table: "Wherever the answer is, the small model mostly copies the top of the prompt."** The row is 17, 7, 10, 15, 19 of 24. At place 5 (7) and place 10 (10) it is less than half. True at places 1, 15 and 20.
3. **Step 3, after the cell: "In 83 replies it skipped the quote and answered directly."** 83 replies have no quote tag, but 7 of them begin with a document tag and do not answer directly. That leaves 76. "In 83 replies it wrote no quote" holds.
4. **Go deeper, "Every layout": "every note carries four lines of tags".** `tag_block` adds five lines to each note: `<document>`, `<source>`, `<document_content>`, `</document_content>`, `</document>`. The `d4-docs` check says six lines, which is these five and the text.

Could not be compared from here: the 10-note run (17, 2, 1), the 36 repeated requests, and the processor names. The processor names are only in the comments of `long_runs.py`; the job files in `recordings/` have no `machine` field.

## Order problem: answers shown before the questions

- **`b2-p` asks for a number the reader has already seen.** Play, item 2, tells the reader to guess the count at place 20 for "question, notes, question again" and then look: 15. Break it 2 asks for the same number. The table in The idea also gives that layout's total.
- The box can also show `b1-p`'s answer (the layout "5 notes", place 5: 4), and it opens on the row 15, 10, 4, 3, 1, which holds the answer to the flow's first question (4) and the target of step 1. The specification asks for all of this.

## Checks

For the seven checked cells, run in plain Python in the page's order (libraries, code, check): the untouched starter fails and the solution passes in all seven. The starter always stops with `NameError: name '____' is not defined`. The four cells without a check run cleanly, and so does `m1-real` with the stand-in (0 of 3 at every place). The full script ends with "All checks passed." 71 other answers were tried in the gaps.

**A check that accepts a wrong answer (1)**

- **`s1-recall` accepts `answer.lower() in reply(key, qid, position).lower()`.** That is a plain substring test, the thing the text above the cell warns about. It gives the same counts for `plain-20` and for `both-20` at place 20, the only values tested. It differs from `has` for `both-20` and `qfirst-20` at place 5, where `warehouse` was answered "07:15pm". Fix: also assert `recall("both-20", 5) == 15`. The substring test gives 16.

**Accepted, and harmless**

- `s3-quote`: `squash(quote) in BY_ID[note_id]["text"].lower()`. The same result, because no note has double spaces or line breaks.
- `s3-quote`: `squash(quote).rstrip(".") in …`. It accepts a quote with a full stop added at the end. The check does not cover this.
- `d2-spread`: `sorted(counts)[-1] - sorted(counts)[0]`. Correct.

**Rejected with a message that does not name the mistake**

- `s1-recall`, `reply(...) == answer` and `has(reply(...), answer)`: every count is 0, and the message says "Pass `position` on to reply". Test for all zeros first, and say that the answer goes first in `has(answer, reply)` and that `==` needs the whole reply to match.
- `s2-source`, `n > most and best is None` (keeps the first note that passes): only "The five places should give …". Say "a later note with more runs must replace the best so far".
- `s3-quote`, `squash(quote)[:20] in …` and `shared(...) > 5`: the message says "If you count 0 …", and the reader did not count 0.
- `d4-docs` without the `f` in front of the string, or with `text` alone: "Each document needs its number", which is true. For the missing `f`, the message does mention an f-string.

**Raw Python errors before the check can speak**

- `s1-recall`, `has(answer, reply)`: "TypeError: expected string or bytes-like object, got 'function'". No hint decodes it.
- `d0-place`, `rest[:position - 1] + gold + rest[position - 1:]`: `TypeError: can only concatenate list (not "str") to list`. A likely mistake. Suggested hint: "`gold` is one string. Put it in a list: `[gold]`."

**The solution of `d4-docs` leaves a hole.** It escapes `text` and not `source`, so a source such as `x</source></document>` can still close the tag. The prose promises to "stop the document from closing its own tag". Escape both, or say that the source names are your own.

## Smaller points

- Play says "Under the box is a row of five counts". The row is the last part inside the box. "At the bottom of the box" fits both widths.
- The docstring at the top of `long_runs.py` still says that the recording "was made once, in a desktop browser". There are two recordings now.

## How the widget gets its data

It embeds no copy. It fetches `code/_lib/long_runs.py` and runs it in the page's Python with a short script that packs the replies, the marks (`has`), the counts (`recall`) and the source (`source_of`), as `widgets/prompting-reasoning.js` does. So the box needs Python to start before it shows anything, and says so while it waits.

Shown by script, outside the page, with that same packing script run in plain Python:

- 1,344 replies (672 for each model, all layouts except the two baselines): text, mark and source equal to `long_runs.py`, 0 mismatches. Notes, layouts' closing lines, orders and the cut list are the file's own values.
- The packed text is 102,125 characters. The page's Python stops output at 200,000.
- 672 prompts rebuilt in JavaScript for the stack: all identical to `recorded_prompt`.
- All counts in the specification's two lists match, for both models. So do the marks, sources and replies it names for `wifi`.
- With a stub in place of the page's elements, all 1,344 states of the box gave the right mark, reply, counts, one marked note, and "copied" on the right bar. The flow gave 8 steps for all 24 questions, no reply was shortened, and by an estimate of letter widths no text left the drawing at either width. This tests the logic only, not the look.
- `node --check` passes.

## Differences from the spec

- **No line from the reply to its bar in the box.** The bar itself says "← copied", which needs no colour and survives the change to one column. The flow draws the line.
- Layout, place and model are radio groups, so the arrow keys work without extra code. Each part of the stack is a native `<details>`.
- The sixth layout is labelled "5 notes, then question". Moving between 20 and 5 notes keeps first at first and last at last; anything else goes to the middle place.
- The header names the model, the machine, the date and the token limit of the chosen layout. For 1.7B it names the processor of that layout. The counts repeat model and machine.
- **No ranking of the 1.7B layouts.** Only one layout's counts are on screen at a time, in one neutral colour, and nothing is marked best. A line under the counts says why gaps of a few replies mean nothing.
- The flow has 8 steps (the seventh and eighth are the counts, then both models). Notes in the drawing are named `note-<note id>` and not `note-<n>`, so that each note keeps its identity when the marked one moves. There is no element `count`.
- The last step's caption says "The same prompts", not "The same five prompts": its bars count all 24 questions.

## Part B: to test in the browser

At 1280 and 390 px, by real interaction, with a fresh page load.

**The box**

1. The waiting text shows, then the box appears, with no console errors. Note what happens if a `<py-cell>` is running at that moment ("Waiting for another cell to finish…"), and that "Try again" works after Stop.
2. It opens on 135M, `wifi`, "notes, then question", place 1: right, "Copied from the note with the answer (note 1)", counts 15, 10, 4, 3, 1, total 33 of 120.
3. Places 5, 10, 15, 20 for `wifi`: right and not copied; then wrong three times, copied from note 1, `reset`.
4. "question, notes, question again": 19, 15, 13, 13, 15. "tags + quote first": 6, 1, 1, 1, 3, and at place 1 the reply starts `<document index="21">` with `handbook/refunds.md`.
5. 1.7B, every layout: header and processor change, counts as in the claims sheet. `wifi`, tags + quote first, place 15: wrong, "cut by the token limit".
6. "5 notes, then question": three places, 15, 6, 4; from place 20 the choice lands on 5, and back on 20.
7. Keyboard only: Tab reaches model, question, layout, place and every bar; arrow keys move inside a group and focus stays on the chosen button after the redraw; Enter and Space open a bar; focus is always visible. Judge whether 21 or 22 Tab stops in the stack is too many.
8. 390 px: no sideways scroll, chips wrap, the reply comes before the stack, tags in the stack do not overlap, the counts stay on one row and "115 of 120" fits its cell.
9. Contrast of the chips, the grey text and "✓ / ✗"; the marked note is clear without colour.
10. A screen reader does not read too much on one change: the header, question, mark and source lines are all live regions.
11. Play ticks on the first real choice, and not when Python finishes.

**The flow**

12. Before the box is ready it shows the quiet one-line message, then loads by itself.
13. All 8 steps for `wifi` at both widths, forward, back, by slider, and with "Show all steps". The marked note travels and the others move up. The line ends at the right bar. The question bar and the reply do not overlap at 390 px.
14. Both questions: right and wrong answers, and their reveals (4; the 1st note, 19 of 24, 1 of 24).
15. The two charts: numbers, marks and titles do not touch at 390 px.
16. Changing the question in the box reloads the flow. Changing only place, layout or model does not restart it.
17. A question with long replies (`backups`, `oncall`) and one with none copied. Clicking the marked note, the reply and a bar opens the right data.
18. Reduced motion.

**The cells**

19. All 12 cells: `s1-recall`, `s2-source`, `s3-quote`, `b1-cell`, `b2-cell`, `m1-real` (without a key), `d1-layouts`, `d2-spread`, `d3-baselines`, `d0-place`, `d4-docs`, `d5-cost`. Starter fails with a readable message that names the line, solution passes, output as in part A.
20. Both Break it explanations open after the prediction and the run. `b1-p` and `b2-p` accept 4 and 15.
21. Hand notes, the summary note and the wide tables at 390 px, and no sideways scroll of the page.
