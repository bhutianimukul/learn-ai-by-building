# Build and browser check: `0-start/context-window-and-limits`

Tested 2026-12-25 in the built-in browser at 1280 and 390 px, with no key (the stand-in answered every `chat()` call). Most controls were operated from a script that clicks the page's own buttons. At 390 px these used real pointer and key input: typing a question, **Add a turn**, choosing a policy, moving to the next policy with an arrow key, and Space to play the flow.

## Result

- Widget and flow work at both widths. Every expected value in the spec matches, for the estimate and for `o200k_base`.
- Cells: 8 of 8 behave, at both widths.
- Numbers in the prose: **0 mismatches**.
- One check accepts a wrong answer (item 1 below). Nothing blocks.
- No bugs found in shared code.

## File

`widgets/context-window-and-limits.js` (new): `<window-fill>` and the flow `overflow`. Nothing else was touched.

## For Stage 3 to fix

1. **`d3-fixed` accepts a wrong second gap.** `self.used = tokens` (set, not add) passes, because the check never sends two requests that both fit in one minute. A check that catches it: after `_g = FixedWindow(600)`, `_g.allow(200, 1)` and `_g.allow(200, 2)`, `_g.used` must be 400.
2. **`d2-compact` accepts `history[:-len(kept)]`.** It gives the right slice except when `trim` keeps nothing: then it is `history[:0]`, so nothing counts as dropped and the whole history is returned. Accept it on purpose, or add a case where nothing fits.
3. **`s2-trim`, unhelpful messages for two wrong second gaps.**
   - `kept[0] != "user"` (forgot `["role"]`) gets "With a huge window nothing should be dropped. You kept []." It does not mention the `while` line.
   - `m["role"] != "user"` gets "You kept []. Check `room`…", which points at the wrong line.
4. **Raw Python errors before the check can explain.**
   - `s1-budget`, `input_tokens - window` or `window - input_tokens - max_output`: the function's own ValueError. Hint 1 covers it.
   - `s2-trim`, `window - reserve - system`: "unsupported operand type(s) for -: 'int' and 'str'". Hint 1 names `count(system)`.
   - `d2-compact`, `note + kept` and `[note, kept]`: a TypeError. Hint 2 covers it.
5. **Play text and the replay window.** The lesson says the player adds messages "until they no longer fit". With the default content everything fits in 300, so the flow uses 250 and says so in its first step. A reader who skips that line may wonder why the two windows differ.
6. **"It stops twice to ask you a question"** is true for the default content. When the system prompt, tools and last message alone do not fit, it stops once or not at all.
7. **"until the bar turns red"**: only the part past the window's edge turns red. This happens after two presses with the estimate and three with the real tokenizer.
8. **Summary note, "no burst on the minute"**, beside Go deeper's "A bucket still allows one burst, of its whole capacity, after a quiet period". Both are right, but a reader may see a contradiction.

## Widget

| State (window 300, reserve 60) | Input | Room left | Status |
|---|---|---|---|
| On load, estimate | 196 | 104 | Fits, 44 to spare |
| One added turn | 227 | 73 | Fits, 13 to spare |
| Two added turns | 254 | 46 | Over by 14 |
| … Drop the oldest | 220 | 80 | 2 messages, 34 tokens dropped |
| … Summarise | 236 | 64 | 34 tokens became 16, text as in the spec |
| … Shrink the answer | 254 | 46 | at most 46; 26 left after thinking |
| On load, `o200k_base` | 181 | 119 | Fits, 59 to spare |
| One, two, three added turns | 211, 239, 264 | 89, 61, 36 | 29 to spare, 1 to spare, over by 24 |

All per-block counts match the spec's two columns. The estimate rows were checked at both widths, the `o200k_base` rows at 1280 only.

Also checked: no tokenizer file is requested before the click, and two are after it (1280); the thinking slider is limited when the reserve shrinks, reserve 0, window 100 with each policy, tools off, empty system prompt, all history deleted (1280); no sideways scroll (both).

Not tested: a failed tokenizer download, a screen reader, touch input, browsers other than the built-in one.

## Flow

| Check | 1280 | 390 |
|---|---|---|
| Default content, all 11 steps, both questions | yes | yes |
| Captions, `data` and numbers equal the spec's table | yes | captions and numbers |
| `o200k_base`: window 240, over by 1, request 145 after dropping | yes | not run |
| Wrong answers get "Not quite" and the working | yes | not run |
| Drawing stays inside its frame | yes | yes |
| Dropping cannot help: 5 steps, ending in "Even with no history…" | yes | not run |
| No history: "Add a turn in the box above first." in quiet text | yes | not run |
| 12 turns: 14 steps, early turns folded into one | yes | not run |
| Space plays, and playback stops at the question | not run | yes |

The flow function was also called with 4,000 random conversations: no errors, no request above its limit after dropping or summarising, and at most 15 steps.

## Choices made beyond the spec, or against it

- **Order.** The question box, **Add a turn**, **Reset** and the overflow panel sit directly under the readout, above the sliders and the history. On a phone the bar and its result would otherwise be a long scroll apart.
- **The bar and readout show what the chosen policy sends.** After Drop, "Room left" is 80, not 46.
- **The legend** has one entry for the history ("History (8 messages) 122"). Each message's own count is in the history list and in the bar's accessible names.
- **Flow marker.** The line in the flow is what the *input* may use (window minus reserve). In the widget it is the window's edge.
- **Dropped messages** stand faintly outside the bar, labelled "no longer sent", instead of vanishing.
- **Phone layout.** The flow's bar is one vertical bar, top to bottom, not wrapped rows. Blocks too thin for text have no label, for example an 11-token message when the window is 300.
- **If the summary itself does not fit**, widget and flow say so and point to dropping. The spec did not cover this.
- The tokenizer button reads "Load the real tokenizer (about 0.9 MB)". The size is the one measured for `widgets/tokenization.js`. All other labels are exactly those in the lesson.

## Cells

The same result at 1280 and 390 px. Every starter with a check stops at "Fill the ____ gap first" and names the line.

| Cell | Starter | Solution or second run |
|---|---|---|
| `s1-budget` | fails, line 8 | passes; third line `'output': 500, 'answer': 50` |
| `s2-trim` | fails, line 3 | passes; the three lines quoted in the prose |
| `s3-bucket` | fails, line 10 | passes; refused with 13 s and 12 s, sent at 15 s |
| `b1-cell` | runs; ends at `so a l`, `max_tokens`, 39 in, 16 out | with 64: whole sentence, `end`, 27 out |
| `b2-cell` | runs; 1/1, 3/3, 3/5, 3/7, 5/9; does not know the name | with "error": ValueError at the third turn, "2 messages do not fit in 100 tokens" |
| `d1-which` | fails, line 4 | passes; six lines as listed |
| `d2-compact` | fails, line 4 | passes; `My name is Ada / Noted, Ada. Pune on` |
| `d3-fixed` | fails, line 12 | passes; True and True, then True and False |

- `needs` cells run silently: earlier cells' output does not appear above their own (the author's question).
- Both "why" texts stay closed after a run alone and open once the prediction is answered too (390).
- 42 wrong answers were tried at 1280. The ones the claims sheet lists get the message written for them. `kept[0]["role"] == "assistant"` passes, on purpose.
- `p-room` (300), `p-turn` (7) and `p-which` accept their answers (390).

## Numbers in the prose

Compared with real output: every number in the claims sheet's "Numbers and outputs quoted in the prose" that a cell prints, plus the cost box (9 calls, 520 in and 144 out, quoted as "about 500" and "about 150"). The arithmetic in Go deeper was redone by hand: 872,000; 837,000; 93 steps; 200 answers a minute; 133 in flight; 10,000,000. All match. Claims from sources were not checked; that is Stage 4.

The full script `code/0-start/context-window-and-limits.py` was run in the page's Python, with its `llm` import replaced by the supplied library. It ends with "All checks passed." It was not run from a terminal.
