# Beginner walk-through: "Just enough Python"

Done 25 December 2026 in the built-in browser at 1280 and 390 px, by real interaction, as a senior engineer who knows another language and opened this lesson second. Python in the page: 3.14.2 (Pyodide 314.0.8).

## Result

- The core now takes **about 20 minutes** (was about 29). It has five Code along steps, two Break it experiments, and something to do at least every 150 words or so.
- All 3 builder mismatches, both "Must fix" and all 9 "Should fix" items are applied.
- All 19 cells were re-run from a clean state at both widths: 10 starters fail, 10 solutions pass, 8 plain cells run, the `expect-error` cell raises `KeyError`.
- Console clean at both widths. No sideways page scroll at 390 px, with Go deeper open.
- The exam needs no change (see "Exam" below).

## How the time was measured

Reading at 200 words a minute for all prose in the core (questions, reveals and "why" texts included, code not included), plus a time for doing each activity. The same method gives the reference lesson 19.6 minutes, so it is a fair scale.

| | Words | Reading | Doing | Total |
|---|---|---|---|---|
| Draft as received | 2,474 | 12.4 | 16.9 | **29.3** |
| Reference lesson (tokenization) | 1,577 | 7.9 | 11.7 | 19.6 |
| This lesson now | 1,896 | 9.5 | 10.6 | **20.0** |

Doing times now, in minutes: opening question 0.4; slice explorer with its three tasks 1.2; four questions in The idea 1.25; five steps 1.1, 1.1, 1.1, 1.2, 1.0; the "your own text" cell 0.6; two experiments 0.8 each. A quick reader finishes in about 17 minutes, a careful one in about 23.

The author's estimate of 22 to 25 minutes was low because it did not count the time to do things: the draft had 21 activities in the core.

## What moved out of the core, and why

Moving "Empty means false" and the `i-zip` cell (the author's candidates) saved under 2 minutes, so more had to go. Nothing was deleted: everything below is now in Go deeper.

| Moved to Go deeper | Where it is now | Why this one |
|---|---|---|
| Flow `slice-steps` and the slices scratch cell | "How a slice is worked out", with its own explorer (`<slice-play id="slice-deep" slice="-2:">`) | After the explorer in Play, a third and fourth activity on slices is where this reader drifts off. Step 1 has them type slices anyway. |
| "Names are labels": text, hand note, flow `py-names` | New section "Names, copies and one row twice" | The lesson says it covers what Python does differently. Aliasing is the same in JavaScript and Java. |
| Break it experiment 2 (the grid of zeros) | Same new section, as a plain cell `d-grid` | It repeats aliasing. The two experiments kept are the Python-only trap (shared default) and the skill every later lesson needs (reading a traceback). |
| Code along step 5 (class `Value`) | New section "A class with dunder methods", before "More dunder methods" | It was the one step outside the word-pair counter, and no later step needs it. Classes are first needed in the neural-network module, which has the catch-up card. |
| `i-zip` and `i-unroll` cells | New section "Loops: unpacking, and a comprehension unrolled" | Replaced in the core by two 20-second questions. |
| "Empty means false" | Start of "None, zero and "or"" | Not used by any core step. |
| The slices table | Dropped from The idea | The explorer shows the JavaScript form of every slice typed, and Go deeper's big table has the rows. |

Changes inside the core to save time without losing content:

- Step 5 (was 6): the `assert` line is now written for the reader, with one sentence on why it allows a tiny gap. Only the two format fields are gaps. The check still explains what is wrong if the reader changes the assert to `==`.
- Step 1: `split()` and "two values as one tuple" are explained in code comments at the line that uses them, not in a paragraph afterwards.
- Two new questions: `i-pairs` (enumerate, zip and unpacking in one loop) and `i-comp` (what a comprehension returns).

## Findings as the beginner, and the fix for each

**Too long without something to do, or boring**

- Four activities on slices before the first new idea (explorer, flow, scratch cell, then a table and a question). Fixed as above.
- The idea had 826 words. Now 645, with a question at the end of each of its four parts.
- Step 6 asked for three things at once (an assert condition with a float trap, and two format fields) and took nearly twice as long as any other step. Fixed as above.
- The "why" of experiment 1 was 190 words. Now 130.

**Instructions that did not match the screen**

- Builder 1, grid cell: "Uncomment it and run again" changed nothing. The fix line now sits directly under the first `grid = …` line. Uncommented, the cell prints `[[1, 0, 0], [0, 0, 0]]` and `False`, and the text says so.
- Experiment 1 had the same flaw: the commented fix sat below the two calls. The cell now defines `remember` and `remember_fixed` above the calls, and the reader changes the two calls. Second run: `['the']`, then `['cat']`.
- Builder 2, `RecursionError`: fixed in shared code (below). An `__add__` that returns `self + other` now shows "RecursionError on line 9 · maximum recursion depth exceeded". So do `other + self` in `__radd__` and `self * other` in `__mul__`.
- Builder 3: "the last line is shown as the heading of the error" now reads "the kind of error and its line number are the heading".
- Step 4 asked for `k=____` without saying what the default should be. The lead-in now says a caller who leaves `k` out gets the single best word.
- Play said "Type" for values that are also buttons. It now says "Type them, or press the buttons under the slice".

**Terms used before they were explained**

- `list(...)` around `zip` in the opening question: the reveal now says it collects the pairs.
- `split()` and returning two values: now explained where they appear in step 1.
- `None` and `is None` appeared in experiment 1 with their explanation in a later section. The "why" now explains both.
- `"\n".join(rows)` in step 5 now has a comment.
- Nested unpacking, `for i, (left, right) in …`, was shown without a word about the brackets. The new question's reveal explains them.

**Looked cheap or broken**

- The summary note was unreadable at 390 px: a 720-wide drawing scaled to 350 px gave text about 8 px high. Redrawn 480 wide, like the reference note, with no text below 17 units. Every line was measured in the browser and ends before the right edge.
- Nothing else. Hand notes, the explorer, both flows and all cells look right at both widths. Margin notes overlap nothing at 1280 px.

**Check messages**

All read clearly. About twenty wrong answers beyond the builder's were tried, for example `tokens[0, -1]`, a hard-coded `-3:`, `counts.get(cur, 0)`, `words.entries()`, a two-argument comparator as `key=`, `{w:6}`, `{p:2f}`. Each gave either a check message that names the mistake or Python's own error on the right line.

**Numbers**

No output differs from the prose. New outputs quoted in the lesson were run in the page: the `i-pairs` loop prints `0 ada bo` and `1 bo cy`; `i-comp` is `[60, 60, 70]`.

## Claim check applied

| Item | Change |
|---|---|
| Must 1 | Reveal now says "JavaScript only gained `Iterator.zip` in late 2026, so most JavaScript you have read uses an index loop". The MDN page was opened today and says "Baseline 2026 Newly available. Since December 2026". |
| Must 2 | Go deeper table: "`Iterator.zip([a, b])` in new JavaScript; otherwise an index loop". MDN page added to the front-matter sources and to the claims sheet. |
| Should 1 | "a list, dict or set comprehension" in the right-now box and in "Reading a traceback", with a note that the round-bracket form still gets an entry. |
| Should 2 | Interview answer on dict keys now says a key must be hashable and that built-in containers that can change are not allowed. |
| Should 3 | "as long as what is inside them cannot change either" added. |
| Should 4 | "the whole server process". |
| Should 5 | "Both examples from Anthropic's library above work this way." |
| Should 6, 7 | Resources: "nearly every line" and "Under 70 lines", through `tools/add.py`. |
| Should 8 | Links now point to `docs.python.org/3.14/builtins/…` and `blog.github.com/…`. All five open with 200, and the anchors `#mapping-types-dict` and `#zip` exist. |
| Should 9 | "(the last line of a file may have none)". |

Also softened, from the check's "claims with no source": "Open any well-known piece of it and you find the same ten constructs" is now a statement about the pieces quoted; "Python code for AI is full of one-liners like this" and "AI libraries use keyword arguments everywhere" are gone. "The ten constructs" no longer appears in the intro or the `build:` line.

## Shared code

**`js/py/worker.js`: recursion limit.** `sys.setrecursionlimit(200)` at the start of every run, so a cell that changes it does not affect the next cell. Highest limit that still raised `RecursionError` cleanly in this browser:

| Recursion through | Raises up to | Crashes from |
|---|---|---|
| a plain function | 1000 | not reached |
| `__add__` returning `self + other` | 460 | 480 |
| `__radd__` returning `other + self` | 400 | 500 |
| `__repr__` returning `f"V({self})"` | 300 | 305 to 310 |
| the same with `.format`, printed inside a list | 200 | 220 |

400 was the highest of 200, 400, 600 that passed for `__add__`, but a `__repr__` that formats `self` crashed there, and that is a mistake a reader can easily make. So the value is 200. A real recursion can go about 195 calls deep: a recursive sum to 150 works. The one recursive cell found in another lesson (`all_stories` in `run-a-tiny-model`) goes 21 calls deep and still passes. The comment in the file and one line in `AUTHORING.md` record this.

Two limits of this fix:

- Measured in Chromium only. Other browsers have other stack sizes.
- No limit catches everything. A `__repr__` that formats a dict holding a list holding `self` still overflows at 200, and so does `json.dumps` of a list nested 5,000 deep, because built-in code does not count against the limit. For those cases the crash message now adds "That usually means a function or method calls itself without end."

**`js/components/py-cell.js`:** the heading for that crash is now "Python stopped", not "Python did not run" (the cell had already printed output).

**Widget:** `<slice-play>` takes an optional `slice` attribute for its starting slice.

**For later lessons:** a recursive walk over a deep graph (for example a topological sort in the lesson that builds `Value` further) will hit `RecursionError` at about 195 levels in the browser, while CI allows 1000. Such a cell can call `sys.setrecursionlimit` itself, or use a loop.

## Cells

Ids changed: `s5-class` → `d-class`, `s6-show` → `s5-show`, `s7-yours` → `s6-yours`, `b3` → `b2`, old `b2-cell` → `d-grid`, `play-scratch` → `d-slices`, `i-zip` → `d-unpack`, `i-unroll` → `d-unroll`.

| Cell | Untouched starter | Solution (Show solution, Copy into editor, Run) |
|---|---|---|
| `s1-slice` | fails, gap on line 4 | passes |
| `s2-count` | fails, gap on line 3 | passes |
| `s3-vocab` | fails, gap on line 3 | passes |
| `s4-next` | fails, gap on line 1 | passes |
| `s5-show` | fails, gap on line 9 | passes |
| `d1-batches` | fails, gap on line 2 | passes |
| `d2-file` | fails, gap on line 9 | passes |
| `d3-none` | fails, gap on line 3 | passes |
| `d-class` | fails, gap on line 3 | passes |
| `d4-dunder` | fails, gap on line 14 | passes |
| `s6-yours`, `b1-cell`, `d-slices`, `d-grid`, `d-unpack`, `d-unroll`, `d-args`, `d-hints` | run cleanly | no check |
| `b2-cell` (`expect-error`) | prints `2 ids`, then `KeyError on line 4`, `'dog' is not a key in that dict` | no check |

Also checked by interaction: all seven questions with wrong and right answers; the explorer with nine typed values, a button and an own list; both flows to the last step with their questions, inside Go deeper; Step through on `d-unroll` (19 steps); each "why" opens only after the question is answered and the cell has run; `s6-yours` with an own sentence and `"dog"` gives "These probabilities add up to 0, not 1."; a link to `~a-class-with-dunder-methods` opens Go deeper and scrolls to the heading. The full script runs in the page's Python and ends with "All checks passed."

## Other files changed

- `code/0-start/just-enough-python.py`: sections reordered and renamed to match the five steps. No line of code changed.
- `content/catchups/python-assert.md` and `python-classes-dunder.md`: the `lesson:` anchors now point to `~step-5-f-strings-and-assert` and `~a-class-with-dunder-methods`.
- `content/notes/0-start/just-enough-python.html`: redrawn for phones.
- `research/lessons/0-start--just-enough-python.md`: the MDN claim, and a "Notes for later stages" section.

## Exam

`exams/0-start/just-enough-python.md` is unchanged. The learner reads the whole lesson file, and every rubric answer is still in it: truthiness (Q3), the grid (Q7) and the class with `__radd__` (Q9) are in Go deeper; insertion order (Q6) is in The idea, the big table and the right-now box; "two values as one tuple" (Q1) is now a code comment in step 1. No rubric names a section or a step number.

## Left for the orchestrator

- `build:` in the front matter changed, so `tools/index.py` will copy new text into `curriculum.json`.
- The recursion limit is untested outside Chromium.
- The claim check should run again on the new text: the two new questions, the reworded experiment 1 and the new Go deeper sections contain no new sourced facts, but the MDN `Iterator.zip` source is new.
