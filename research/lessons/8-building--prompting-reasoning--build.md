# Build report: 8-building/prompting-reasoning

Stage 2, 2026-12-25. File built: `widgets/prompting-reasoning.js` (`<reason-lab>` and the flow `tokens-before-answer`). No other project file changed.

## Mismatches between the prose and the page (3, all small)

Every score, token count, percentage and price in the prose matches the real output. These sentences do not:

1. **`s1-answer`, first hint.** It decodes `TypeError: argument of type 'NoneType' is not iterable`. The page's Python says `argument of type 'NoneType' is not a container or iterable`. A reader who compares the two will not find the text.
2. **Go deeper, under `d1-told`.** "It obeyed on the short questions and the answers are wrong, lookups included … On three of the word problems it ignored the instruction, started writing its working, and was cut off at 60 tokens."
   - One big sum is right (`123456 divided by 8 is 15432.`), as the "1 of 20" says.
   - Four of the five big sums came as a whole equation or sentence, and `tank` came as a sentence ("The final number of litres left is 500."). None of these five obeys "Output only the final number".
   - The three that were cut are eggs, wages and rolls: that part is right.
   - Suggested: "On the lookups and most word problems it gave a bare number, and every one was wrong: `2` days in a week. On most of the big sums it wrote out the whole sum, and one was right. On three word problems it started writing its working and was cut off at 60 tokens."
3. **Play, the line above the flow.** "The player shows the same thing token by token." It shows three lanes (question, working, answer) and token counts, not single tokens. Suggested: "The player shows what stands before the answer in each way, for the problem you picked."

## Points for the walk-through

- **The question `i-zero` in The idea is already answered.** Play item 3 sends the reader to the totals to find the kind where thinking got nothing right. The idea then asks which way got none of the multi-step problems, "before you read the scores". Drop one of the two.
- **Raw Python errors on likely wrong answers**, all before the check can explain:
  - `s2-score`, `right += final_answer(run["reply"])` (the number, not a comparison): "TypeError on line 8, unsupported operand type(s) for +=: 'int' and 'NoneType'". The check has a message for this mistake ("more than the 20 problems"), and it did not fire. A hint could decode it.
  - `s2-score`, `RUNS` in place of the `runs` argument: "KeyError: 'months' is not a key in that dict". The check line about "any set of problems" does not get to speak.
  - `d4-held`, `table[problem["id"]]`: KeyError 'days'. `problem["kind"]` alone: KeyError 'lookup'. The hint answers both.
- **`d0-bill`**, `run["cut"]` or `… is None` as the condition gives "You got 3000" without the reason: runs that gave a wrong number were left out. The message could say so.
- **Layout at 1280 px.** The first hand note in The idea leaves an empty area of about 250 px beside it, because the wide table after it starts below it. Moving the figure above the paragraph "Anything a model works out…" would fill it. The note in step 1 sits well.
- **At 390 px** the code block with the tank problem in Predict scrolls sideways inside its box (its lines are about 550 px wide). Shorter lines would fix it. The widget is about 2,700 px high there, because the three replies stack.
- The full solution of a one-gap step keeps the comment far to the right of the code, so cells scroll sideways on every width. Cosmetic.
- The claim check (`…--check.md`) was finished while this stage ran. This report does not repeat it.

## The recording: read, not copied

The widget holds **no copy** of the recording. It fetches `code/_lib/reasoning_runs.py`, runs it in the page's own Python and prints the problems, the three sets of runs, each answer found and the totals as JSON. The answers and totals come from that file's `final_answer`, `is_right` and `score`, the functions the cells use. So the widget and the cells read one file and nothing has to be kept in step. If a name in that file changes, the widget shows "The recording could not be scored" with a Try again button (this message was not seen in a test). The cost: the box needs Python before it can show anything, a few seconds on a first visit. `prompting-clear-instructions.js` works the same way.

## Differences from the spec

- No JavaScript parser and no copied data, for the reason above.
- In each column, the answer found, the mark and the token bar come before the reply, not after it. The replies differ a lot in length, and this keeps the comparison on one line at 1280 px and near the top of each block on a phone.
- The words "thinking" and "working" stand in a working box when it is wide enough. The token count is under the box, because the box is drawn to scale and can be a few pixels wide.
- On a phone each lane still runs left to right, as in the hand note, and does not turn top to bottom. It fits in 390 px.
- The question at step 5 names the problem ("Did the thinking about “tank” end in time?"). Its right choice depends on the problem, and with the same words the player would treat it as already answered. The question at step 3 has one answer for all problems, so it is asked once per visit.
- The two reveals at step 5 do not start with "Yes" or "No": after the player's own "Right." or "Not quite." that read badly.
- As the spec says, step 4 prints the number of thinking tokens. For a cut run that is 1,000, so a careful reader can work out the answer to step 5.

## What was tested

"By script" means that a script in the page pressed the element's own button.

**Widget.** All 20 problems picked by script at 1280 px: every answer, mark and token count read, and all fifteen totals equal to the spec. The named cases agree: `tank` 125 / 240 / none, 9 / 198 / 1,000 tokens; `days` 8 / 15 / 102 with 99 thinking; `mul3x2` 10,193 / 9,963 / 10,063. At 390 px: one chip by a real click, then the right arrow key, which moved to the next problem; the "Show all the thinking" button by script. No sideways scroll in the widget or the page at 390 px.

**Flow.** `tank` at 1280 px: steps 1 to 3 by real clicks, the rest by script, one wrong and one right answer, a box opened. `days` at 390 px, all seven steps. `pencils` ("Right here: none."), `mul3x2`, `rolls` and `train`: questions, verdicts and last captions read by script, all right. Play moves by itself and skips a question that is already answered. That it stops at an unanswered one was not confirmed.

**Cells.** Code was put in and run by script, at both widths. Wrong answers at 1280 px.

| Cell | Untouched starter | Solution | Wrong answers tried |
|---|---|---|---|
| `s1-answer` | "Fill the ____ gap first", line 6 | passes | 7: six useful messages; `None` from `visible` gives the TypeError in mismatch 1 |
| `s2-score` | same, line 8 | passes | 8: six useful; two raw errors, see above |
| `s3-route` | same, line 5 | passes | 5, all useful |
| `d3-vote` | same, line 5 | passes | 4, all useful |
| `d4-held` | same, line 6 | passes | 4: two useful, two raw KeyErrors |
| `d0-bill` | same, line 6 | passes | 5: three useful, two thin ("You got 3000") |
| `b1-cell`, `b2-cell`, `d1-told`, `d2-both`, `d5-other` | run cleanly, no check | | |
| `m1-real` | runs cleanly without a key: stand-in, 3 of 8 and 304 tokens both ways | | not run with a key |

There is no `expect-error` cell. The 147 KB library does not slow the cells: after Python had started, each run took under 0.05 s here.

**The rest.** The five questions outside the flow were answered at 390 px, some wrong on purpose, with the right verdicts, and both "why" texts opened. The dollar signs and `$$ \boxed{240} $$` in the Go deeper table stay as text, and the only maths on the page is the cost formula. No text leaves its hand note or the summary note. The full script ran to its end in the page's Python with all its asserts, with its import lines replaced by the same two files and without `--real`.

## Not tested

- `m1-real` and the script's `--real` with a real key.
- The widget's error message and Try again button.
- Play stopping at an unanswered question.
- Reduced motion, "Show all steps", print, a screen reader.
- A real phone, or another browser.
- Answering the Recall questions, revealing the case card, and the links.

## State left in the browser

The keys stored for this lesson and its entry in `la:progress` were removed, and so was `la:wild:anthropic-effort-default` (the state of this lesson's case card). `la:last` was not reset. Three keys that this stage did not make are still in the shared profile's local storage for this site: `H.res`, `H.so` and `H.long`. They look like recordings from other stages or lessons, and were left alone in case somebody needs them.
