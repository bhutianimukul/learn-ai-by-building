# Build notes: 8-building/errors-and-retries

Stage 2, 2026-12-25.

**Part A: done** (everything that needs no browser). **Part B: not started.** The page has not been opened. Nothing below says how anything looks or behaves in the page.

## What was written

`widgets/errors-and-retries.js`: the element `<retry-storm>` and the flow `one-client`, from the spec in the claims sheet. The first line of the box reads: "Simulated: pretend clients, a pretend server, a virtual clock. No request is sent anywhere." The server in the flow is labelled "simulated server".

### Where it differs from the spec, and why

1. **Long runs group the bars.** One bar is a tenth of a second while the run fits in 160 bars (16 s). Longer runs use 0.2, 0.5, 1 or 2 s, and a line under the picture always says how long one bar is. All settings named in the lesson's Play section stay at a tenth. "Most retries in one tenth of a second" is always counted in tenths.
2. **Bars are read with one slider**, which visits only the bars that hold requests, plus pointing or tapping. Focusing each bar would have meant up to 160 tab stops.
3. **Comparison is off while Jitter is None** (the two pictures would be the same). The checkbox is then disabled.
4. **The dashed line** is the room gained in one bar. A bar of answers can rise above it, because the bucket saves up to one second's worth. A sentence under the picture says so.
5. **First wait, longest wait, server down and seed** are in a fold, "More settings", so a phone shows four settings first.
6. **Decorrelated jitter gets its own first question** in the flow. The spec's "base × 2^(k−1)" is not its rule. It asks for the longest possible wait: 3 times the last wait, capped.
7. **A refusal names its real cause**: other requests at the same moment, less than one request of room, or a server that is down. "N requests got here first" is false once jitter spreads the clients.
8. An invalid number is explained, and the results stay on the last valid settings. A Reset button was added.

## Checks run in part A

- `node --check`: no syntax error.
- **The port against `fault_server.py`.** 761 settings: every jitter; one attempt (zero retries); cap reached; cap below the first wait; outage of 5 and 30 s, including runs where nobody is answered; seeds 0 to 20 and 999999; the longest run; 600 random settings. Every event (time, client, attempt, accepted) was compared as raw 64-bit numbers, plus the five totals. **0 differ.** The generator: 5 seeds, 1,000 draws each, equal.
- **Not covered by the port, because it is not in it:** a deadline and `retry-after`. `storm()` has neither, the spec does not ask for them, and `FakeServer` and `call_with_retries` were not ported. Those two edges were run in Python only, through the checks of steps 2 and 3.
- **The spec's two tables** (12 settings, 6 stories) and the tenths `105, 12, 11, 6, 14, 8, 8, 15, 8, 12`: all equal.
- **The flow, called without a page** for the same 761 settings: 6,838 steps drawn against a stub at both widths. No missing values; nothing outside the drawing by an estimate of text width; two questions in every story with at least two attempts and none in the others; the right answer matches the settings; no answer in the data of the step before.

## Cells, in plain Python

Order as in `tools/check_lessons.py`: library, needed cells' solutions, the cell, the check. Run again after the author's claim-check edits: same output.

| Cell | Starter | Solution |
|---|---|---|
| `i-timeout` | runs: 3 requests, status None, 180 s, billed (6000, 18000). With 200: 1 request, 200, 120 s, (2000, 6000) | no check |
| `s1-classify`, `s2-wait`, `s3-loop`, `s4-key` | fails, `NameError` on `____` | passes |
| `b1-cell`, `b2-cell` | run | no check |
| `d1-expected`, `d2-jitters`, `d3-stream` | fails, `NameError` on `____` | passes |

`js/components/py-cell.js` turns that `NameError` into "Fill the ____ gap first". To be confirmed in part B.

108 likely answers, right and wrong, were tried.

### Checks that accept a wrong answer

| Cell | Wrong answer that passes | Suggested extra assert (tried: catches it, the solution still passes) |
|---|---|---|
| `s4-key` | second gap `DONE` (is anything stored?). With a second ticket it raises `KeyError`, so a real worker breaks | After `run_job(_a, …)`, run ticket 18 inside `try`; on `KeyError` say "Ask about this key: `key in DONE`". Then `len(NOTES) == 2` |
| `s2-wait` | `min(cap, float(told))`: cuts the server's `retry-after` down to 8 | `("rate_limit", 20)` must give 20.0. "The cap is for your own guess, not for the server's number" |
| `s2-wait` | the number 8 in place of `cap` | `wait_before(_busy, 6, _q, base=1.0, cap=2.0)` must be 0.5 |
| `s3-loop` | `failures >= 3` in place of `max_attempts` | `_run(["overloaded"] * 10, max_attempts=2)` must send 2 requests |
| `d2-jitters` | 1 or 8 in place of `base` or `cap` | `base=2.0, cap=2.5` with a draw of 0.25 must give 2.5, and `cap=50.0` must give 3.0 |

`int(told)` also passes in `s2-wait`. It is right for whole seconds, so it can stay.

### Messages that do not explain, or cannot appear

- **`s4-key`, a list or the whole job as the key.** The check has a good message for this, but the cell's own demo line raises `TypeError … unhashable type` first, so the reader never sees it. A hint should decode it. The same for `key not in DONE`, `True` and `DONE[key]`: a raw `KeyError`.
- **`d1-expected`**, `1 / (1 - p)` and `(1 - p ** n) / (1 - p)`: raw `ZeroDivisionError` from the demo line. A hint decodes the first. The second is the correct closed form except at p = 1, and the hint says it is the sum for unlimited attempts, which is not true of it.
- **`d2-jitters`**, `previous * 3`: raw `TypeError`, decoded by a hint.
- **`s1-classify`**, `retry` without quotes: raw `NameError`. No hint says "in quotes".
- **`s2-wait`**, `rng.uniform(base, ceiling)`: the message says "You returned the ceiling itself … no jitter". The reader did use jitter; the low end is wrong. `2 ^ (failures - 1)`: raw `TypeError`.
- **`d2-jitters`**, `base * 3` or `3 ** failures`: the message ends "The low end is `base`, not 0", but the low end was right. The top should use `previous`.

## Numbers in the prose against real output

Every simulation number in Predict, Play, The idea, Code along, Break it, Go deeper, Recall and the summary note equals the output. The full script runs and its own asserts pass. Two sentences do not fit the output:

1. **After step 3, "They changed nothing else."** Two other counts moved: **stop** goes from 5 to 6, and wrong answers in **use** from 7 to 9 (more calls got through). **handle** stays at 13. Suggested: "They did not fix the rest."
2. **Recall 3, "A deadline for the whole operation stops the loop after the first attempt."** True only when the deadline is 60 s or less. `call_with_retries` with the 120 s report and a 60 s timeout: deadline 30 or 60, 1 request; 100, 2 requests; 150 or 400, 3 requests. Suggested: "A deadline of 60 seconds or less stops the loop after the first attempt."

Also: the player "stops twice to ask you a question" is right for the start values. A story with one attempt (for example 10 clients) has no question.

## Part B: to test in the browser

At 1280 and 390 px, by real interaction. Console open: four `console.assert` lines run at load on localhost and must stay silent.

**The box**
1. It opens with no jitter: spikes at 0, 1 and 3 s; 60 answered, 40 gave up, 240 sent, 3.0 s, 80.
2. Full: 73, 27, 245, 2.9 s, 15, with "no jitter: …" beside each, and a second, quieter picture above on the same scale. SDK style 69/31/241/2.9 s/33. Equal 79/21/241/3.0 s/17. Decorrelated 100/0/201/9.3 s/7.
3. None with 5 attempts: 100, 0, 300, 15.0 s, 80, still in tenths of a second. At 390 px a bar is about 2 px wide: can the spikes be seen?
4. More settings: down for 5 s with 5 attempts gives 40 (none) and 86 (full). First wait 4, longest 60, 8 attempts, down for 30 s: the text under the picture names a longer bar.
5. Type an empty value, 9 clients, 0.3 as first wait: message, red border, results unchanged; correct it and they update. An invalid field inside a closed fold: is the message enough?
6. Next seed, Reset, the comparison checkbox (disabled at None).
7. Keyboard only: tab order, visible focus, jitter buttons, the slider and its spoken value. Pointing at and tapping the picture. Scrolling the page with a finger on the picture.
8. Striped and solid bars can be told apart without colour. Contrast of the quieter picture and of the axis labels. No sideways scrolling at 390 px. Resizing redraws the pictures.
9. The first change ticks Play.

**The flow**
1. Start values: client 59, attempts at 0, 1 and 3 s, answered on the third. First question: 2. Second: "Return the error to the caller".
2. Full: client 94, 0, 0.98 and 2.91 s. 5 attempts, no jitter: client 99, 15 s. 10 clients: one attempt, no question. Down for 30 s: client 0, ends in giving up. Decorrelated: the other first question, answer 8.
3. It redraws when the box changes, and not while a field is invalid.
4. Text does not overlap: the wait label and marks that are close together (5 attempts, Full: 0 and 0.13 s), the arrow labels, "client 499", both widths. Clicking a value shows its data. The step count reaches the end and marks the flow.
5. Reduced motion and "Show all steps".

**The cells**
1. Each checked cell: the untouched starter shows "Fill the ____ gap first", the solution passes. `i-timeout` with 60 and 200. `b1-cell`, `b2-cell`: output as above, and each "why" opens after the answer and the run.
2. The wrong answers named above, to see what the page makes of the raw errors.
3. `s3-loop` with and without steps 1 and 2 finished. Its output also carries what the needed cells print, in plain Python: does the page hide that?
4. Running time of `d1-expected` (2,000 calls) and `b1-cell` (24 storms) in Pyodide.

**The page**
1. Front matter, ten sections, three hand notes, the summary note.
2. The catch-up card `rate-limits` is used twice: do both open?
3. Both company cards, the first asking its question; ten or more resources; the terms. All ids used exist in the content files (checked in part A).
