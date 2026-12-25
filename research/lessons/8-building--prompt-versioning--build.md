# Build report: 8-building/prompt-versioning

Stage 2, 2026-12-25. File built: `widgets/prompt-versioning.js` (`<prompt-registry>` and the flow `prompt-release`). No other file changed.

**The work was interrupted by a usage limit.** Before the interruption: reading, and the first version of the widget file. Nothing had been tested. Every check below was made after it, on the lesson as it stands now (the lesson text was the same before and after).

## Mismatches between the prose and the page (2)

1. **Step 1, the sentence under the cell.** "The last two lines of output are the reason for `sort_keys`." The last two lines are the smaller model (`725677f5ff`) and the reordered settings (`4cace8dd2b`), and only the last one is about `sort_keys`. Suggested: "The first and the last line show the same id. That is the reason for `sort_keys`: two engineers who mean the same settings must get the same id."
2. **Break it 1, why.** "No version, no eval, no entry in the list of moves." There is an entry. The gate opens and `promote` appends a move from #3 to #3 with the reason "save money" (four moves, the last with the same id in `from` and `to`). Suggested: "No new version and no new eval. The list of moves gains one line, from #3 to #3, that does not mention the new model."

**The change to `build_prompt` moved nothing.** This lesson does not use that function. All ids and numbers in the lesson, the claims sheet, the summary note, the glossary entries, the catch-up and the exam rubric still match: the eight recorded pairs, `7bbbec5648` for the added space, 4 of 6 in Break it 2, 105 of 1,000, 214, 11 and 20, and which input first fails where.

## Points for the walk-through

- **`s3-gate`, one likely wrong answer gives a raw error.** `candidate["eval"]["passed"] == 0` for the first gap ends in "TypeError on line 3, when the check called your code: 'NoneType' object is not subscriptable". Suggested: catch `TypeError` around that `promote` call in the check, and say "A version nobody ran has None in `eval`, so there is no `passed` to read. Test `candidate["eval"] is None` first."
- **`s4-serve`, `reg["versions"][label]`** gives "KeyError on line 2: 'production' is not a key in that dict". The first hint answers it. The whole version as the stamp gives "cannot use 'dict' as a dict key (unhashable type: 'dict')", which the second hint decodes.
- **`d3-first-bad`, returning the id** gives "string indices must be integers, not 'str'" from the cell's own last line, before the check can explain. A hint could decode it.
- **Preset names and version numbers can differ.** The buttons #0 to #5 are the six edits. A version's number is the order of registering. A reader who registers edit #5 before #4 gets it as #4. In the lesson's order they agree. Suggested for item 2 in Play: "Do this in order: a version's number is the order in which it was registered."
- **The Play section is long on a phone**: the box is about 2,400 px high at 390 px, after an open catch-up of about 1,200 px.
- At 1280 px, the first hand note in "The idea" leaves an empty area beside it, because the wide table that follows starts below it. Moving the figure above the paragraph would fill it.
- Claims sheet, "Data the widget needs": the sibling widget has no JavaScript copy of the checks. It runs the Python ones.

## Differences from the spec

- `el.value` also holds the list of registered versions. Without it, pressing Register would not change the value, and the flow would keep saying "not in the registry yet".
- The code beside the flow uses `t, m, s`. The spec's second line had 36 characters, and the limit is 34.
- The question at step 4 names the id ("Is the id 96a3725c23 already in the registry?"). With the same words for every candidate, the player would treat it as already answered.
- The gate's answer appears directly under the Promote button, not after the table, so it stays in view on a phone. The list of moves is under the versions.
- The versions are a list of buttons laid out as a table, so that they work from the keyboard and fold on a phone.
- When the candidate is already the production version, the flow skips step 6 and has eight steps, and Promote says "production already points at #n" and records no move.
- "Roll back" twice returns to where the label was, as in `prompt_registry.py`. It can therefore never run out in this widget.
- One extra line above the request log says which version production points at.

**The recording is copied into the widget**, as the spec asked. The copy was compared with the two Python files in the browser: inputs, templates, notes, the eight sets of replies, every failed check, every result and every id are equal. JavaScript and Python also gave the same id for 131 other templates (all lengths over two hash blocks, with quotes, emoji and control characters). If `prompt_runs.py` or `prompt_registry.py` changes, the copy must be changed and compared again. Nothing in CI does that today.

## What was tested

**Widget, 1280 px, by real clicks and typing.** The four "things to try", in order: the space typed and deleted (`8ce95e111b`, not evaluated, then `96a3725c23` and 5 of 6 again); Register without a note (asks for one); #4 registered and promoted; #5 registered and blocked with `['currency', 'search']`; #3 on 360M (`725677f5ff`, 0 of 6, not registered); send, roll back, send (12 lines, two ids, 5 of 6 each); Reset.

**Widget, 390 px, by real clicks and typing.** Blocked #5; registering the same content twice; a wrong hole (message, not registered, and the flow says the same); an unevaluated version ("has no eval result"); send; roll back; a version opened. No sideways scroll in the widget or anywhere in the lesson. Preset #4 and a promotion were done at 1280 px only.

**Flow, 1280 px, by clicks.** All nine steps for the starting state, one wrong and one right answer, the filled prompt opened. **390 px:** an unevaluated, registered candidate, eight steps, first by clicks and then with Play, which stopped at the question and went on after it. The captions, questions and answers of six cases were read by script: starting state, blocked by #5, a space added, already in production, 360M, already registered. Drawings looked at: the starting state and the blocked case at 1280 px (all steps), the blocked case at 390 px (steps 1 to 7).

**Cells.** Run pressed by script, code put into the editor by script. All ten at both widths.

| Cell | Untouched starter | Solution | Wrong answers tried at 1280 px |
|---|---|---|---|
| `s1-fingerprint` | "Fill the ____ gap first", line 4 | passes | model left out; `"model": BIG`; `sort_keys=False`; another key name: each a useful message |
| `s2-register` | same, line 3 | passes | `vid in reg`; nothing stored; stored under its number: useful. `.append`: plain AttributeError |
| `s3-gate` | same, line 3 | passes | `"eval" not in candidate`; `i in was_failing`; `True`: useful. `passed == 0`: raw TypeError, see above |
| `s4-serve` | same, line 2 | passes | label fixed to production; number as stamp; label as stamp: useful. `versions[label]`, whole version: raw errors, see above |
| `d1-rollout` | same, line 6 | passes | `<=`; `>`; random: useful. `hash()`: only "Yours: 96" |
| `d3-first-bad` | same, line 4 | passes | `not in`; `version["eval"]`: useful. Returning the id: raw TypeError, see above |
| `b1-cell` | runs cleanly, no check; `"all"` gives #4, 0 of 6, five inputs named | | |
| `b2-cell`, `d2-prefix` | run cleanly, no check | | |
| `m1-real` | runs cleanly without a key: stand-in, 0 of 6, blocked | | not run with a key |

There is no `expect-error` cell in this lesson. The four questions outside the flow were answered at 390 px, two wrong and two right, with the right verdicts, and both "why" texts opened after the prediction and the run. The terminal script ran to its end in the page's Python with all its asserts, without `--real`.

## Not tested

- `m1-real` and the script's `--real` with a real key.
- Reduced motion, "Show all steps", print, a screen reader, and keyboard-only use of the widget.
- A real phone, or another browser.
- The Recall questions, the two story cards, and the links.

The lesson state stored in the shared browser profile was removed. The one progress entry that was there before was put back as it was.
