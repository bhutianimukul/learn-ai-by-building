# Build report: "Just enough Python"

Built and checked 25 December 2026 in the built-in browser. Python in the page: Pyodide, `sys.version` 3.14.2.

File built: `widgets/just-enough-python.js` (`<slice-play>`, flows `slice-steps` and `py-names`).

## Must fix in the lesson (3 mismatches)

1. **Break it, experiment 2 (`b2-cell`): "Uncomment it and run again" changes nothing.** The commented fix is the last line of the cell, after both `print` calls. With it uncommented the output is still `[[1, 0, 0], [1, 0, 0]]` and `True`. Put the fix where it takes effect, for example directly under the first `grid = …` line. Run that way, the real output is `[[1, 0, 0], [0, 0, 0]]` and `False`.
2. **`RecursionError` is not what the reader sees when `__add__` or `__radd__` calls itself through `+`.** The page says "Python did not run: Python itself stopped (Maximum call stack size exceeded). Press Run to start it again." The prose promises `RecursionError` in the third hint of `s5-class` and in the "Common bugs" table (the row on `__add__` and `__radd__`). The second hint of `d4-dunder` warns about the same loop without naming the error. The better fix is in shared code, below; otherwise reword the hint and the table row.
3. **Go deeper, "Reading a traceback, in full": "the last line is shown as the heading of the error".** Not word for word. For `b3-cell` the heading is `KeyError on line 4` and the text under it is `'dog' is not a key in that dict`. `KeyError: 'dog'` appears only inside **Full traceback**. Suggested wording: "the kind of error and its line number are the heading".

Worth a look, not a mismatch: in `b1-cell` the prose says to *replace* the first function with the commented one, which works (`['the']`, `['cat']`). A reader who only uncomments it in place sees no change, because it sits below the two calls.

## Shared code

- **`js/py/worker.js`: endless recursion through an operator crashes Python instead of raising.** Repeat: a class whose `__add__` returns `self + other`, then `V(1) + V(2)`. Result: `Crash`, "Maximum call stack size exceeded". A plain recursive function `def f(n): return f(n+1)` does raise `RecursionError` at the default limit of 1000. With `sys.setrecursionlimit(200)` set first, the `__add__` case also raises `RecursionError: maximum recursion depth exceeded`, on the right line. Only 200 was tried, so a suitable higher limit needs testing.
- **`js/components/py-cell.js`: the title "Python did not run" is wrong for that crash.** The cell had already printed output (`Value(2.0)`) before it stopped.
- The next run after a crash works.

## Widget `<slice-play>`

All 15 rows of the spec's table match, at 1280 px: values, positions, result, lit boxes and order numbers. At 390 px the eight chips were pressed and all eight results are right.

Also checked:

- `0`, `-9`, `:`, `::`, `a[ 1 : 3 ]`, `-0`, and step 0 (`ValueError: slice step cannot be zero`).
- `x`, `1:2:3:4`, `01` and an empty field show the help sentence.
- 14 items: the first 12 are used and a note says so. At 390 px they wrap into two rows of six.
- No sideways page scroll at 390 px. Chips are 44 px high there.

## Flow `slice-steps`

- `-2:` gives 6 steps; the answers are 4 and 2. As the spec says.
- At 1280 px, every step read for `-2:`, `1:`, `2:99`, `::2`, `::-1`, `::-2`, `4:1:-1`, `:-1:2`, `-99:2`, `3:1`, `-2`, `99`, `-9`, `2`, `99:-99:-1`. Every final result matches the spec table where it has a row (`:-1`, `1:-1` and `-1` were not walked in the flow).
- At 390 px, every step read for `-2:`, `::-1`, `-9`, and `:` on a 12-item list (8 walk steps, the last one folds 5 items).
- `::0` and `x` show a plain message in place of the drawing.

## Flow `py-names`

- `[1, 2, 3]` ends with `a` and `b` as `[1, 2, 3, 99]` and `c` as `[1, 2, 3, 99, 100]`. The answers are 4 and No. As the spec says, at both widths.
- Six words, a list holding 100, seven items and an empty field were also tried. The last two show "Write a short list such as [1, 2, 3]."

Both flows: step buttons (1280 px), arrow keys and Home (390 px), right and wrong answers, and the inspector on every clickable item of the last step. Play was tried on `slice-steps` at 390 px: it stops at a question and carries on after the answer. "Show me" was tried on `py-names`. No text runs outside the drawing at 390 px. No console errors or warnings in the final 390 px pass over both flows.

## Choices where the spec was silent or did not fit

- A negative number that lands before the start (`-9`, `-99:2`) gets no "which position" question, since the answer would not be a position. The step shows the sum instead.
- The "from the right" number is left out of the inspector on the step just before that question.
- "How many items" is asked before the second-to-last walk step, or before the only one.
- If the reader's list already contains 100, `py-names` asks "Does a grow too?", because "Is 100 now in a?" would be true.
- `a is b` and `a is c` read `True` and `False`, as Python writes them.
- For an out-of-range negative position the last sentence reads "A slice would have moved to the start instead."

## Cells

All 19 were run with the Run button at both widths. The 10 checked cells were solved through Show solution, Copy into editor, Run.

| Cell | Untouched starter | Solution |
|---|---|---|
| `s1-slice` | fails, gap on line 4 | passes |
| `s2-count` | fails, gap on line 3 | passes |
| `s3-vocab` | fails, gap on line 3 | passes |
| `s4-next` | fails, gap on line 1 | passes |
| `s5-class` | fails, gap on line 3 | passes |
| `s6-show` | fails, gap on line 8 | passes |
| `d1-batches` | fails, gap on line 2 | passes |
| `d2-file` | fails, gap on line 9 | passes |
| `d3-none` | fails, gap on line 3 | passes |
| `d4-dunder` | fails, gap on line 14 | passes |
| `play-scratch`, `i-zip`, `i-unroll`, `s7-yours`, `b1-cell`, `b2-cell`, `d-args`, `d-hints` | run cleanly | no check |
| `b3-cell` | prints `2 ids`, then `KeyError: 'dog'` on line 4, as intended | no check |

- The failure message is "Fill the ____ gap first. It is on line N. Replace ____ with your own code, then run again."
- `i-unroll`, Step through: 19 steps; `out` goes `[]`, `[60]`, `[60, 60]`, `[60, 60, 70]`; `same` is `[60, 60, 70]`.
- Each "why" in Break it stays closed until the question is answered and the cell has run (1280 px).

### Wrong answers tried (1280 px)

These reach a check message that names the mistake:

- `s1`: `tokens[-1]`, `tokens[1:]` for inputs, `tokens[:1]` for targets, `tokens[-n]`, `tokens[:n]`
- `s2`: zipping the list with itself; always starting from 0
- `s3`: keeping `w` instead of its id
- `s4`: `k=3`; no real `key`
- `s5`: returning a plain number; no `__repr__`
- `s6`: `==`, no `abs`, `{p}`, `{p:.2}`, `{w}`
- `d1`: `return`. `d2`: `line` kept as it is; `if line`. `d3`: `not temperature`. `d4`: `+` for `*`

These stop with Python's own error before the check, which is reasonable:

- `s2` with `counts[(cur, nxt)]`: `KeyError`
- `s3` without `enumerate`: `ValueError: too many values to unpack (expected 2)`
- `s4` with `after.get()`: `TypeError`

## Outputs quoted in the prose

The claims sheet has no "Numbers and outputs quoted in the prose" section (nor "Notes for later stages"), so this list was made from the lesson itself. All of these match what the page prints:

- The slice table, `ids[3:99]`, `ids[1:-1]`, the `zip` pairs, the `counts` dict, `max` with and without `key=`, both comprehensions.
- Step 2: seven pairs, `('the', 'cat')` twice. Step 6: `cat 0.67`, `mat 0.33`. Adding `"dog"`: "These probabilities add up to 0, not 1."
- Step 5 without `__repr__`: `<__main__.Value object at 0x…>`.
- Break it: `['the', 'cat']`; `[[1, 0, 0], [1, 0, 0]]` and `True`; the whole traceback, line for line.
- Go deeper: `7 / 2`, `7 // 2`, `0 or 5`, `==` against `is` on two lists, `"tokenizer"[:5]`, `tokens[-0:]`, `a[5:99]` on six items, `0.1 + 0.2`, the `f(1)`, `f(2)` interview question, and the text `'NoneType' object is not subscriptable`.
- Recall answers 1 and 3.

Not run: the quoted code from other projects, the harder exercises, and most of the JavaScript column (only `slice`, `at`, `ids[-1]` and `filter().map()` were run). The predict question's `2` was not run on its own.

Full script `code/0-start/just-enough-python.py`: runs in the page's Python and ends with "All checks passed."

Saved progress for this lesson was cleared from the shared browser profile afterwards.
