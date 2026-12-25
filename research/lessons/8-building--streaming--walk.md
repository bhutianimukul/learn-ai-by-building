# Walk-through: 8-building/streaming

Stage 3, 2026-12-25. **Half done.** The local site was not running, so this pass did everything that needs no browser. Nothing below was checked in the browser. The browser part is listed at the end and is still owed.

## Core time

About **19 minutes**, estimated, not timed in the page. Core prose (Predict to Break it) is about 1,625 words, plus about 200 words of introduction: 9 minutes of reading. Doing: one prediction, three presses in the box, the flow with two questions, two runs of the meter, one question in The idea, three cells (two, three and three gaps), two experiments: about 10 minutes.

**Step 4 was moved, whole, to Go deeper**, under "Two clocks, and what hides in the first one", as "Exercise: measure both clocks". The cell keeps its id `s4-measure`, its hints and its check. Nothing was deleted. Code along now says "Three steps" and ends with one line that points to the exercise. The idea gained one sentence ("Count to the first text, not the first byte") so that recall question 3 no longer needs the 600 ms of the moved cell.

## Checks that accepted wrong answers: now fixed, proved in plain Python

A script took every cell out of the lesson file and ran library, `needs` solutions, code and check in CPython. All six solutions pass. `b1-cell` and `b2-cell` print what the prose quotes (504 / 1,540 / 55 / 5; 2,104 right; `Total: ₹.` at 1610).

| Cell | Wrong answer | Before | Now |
|---|---|---|---|
| `s3-reply` | `if self.stop_reason is None:` in `finish()` | passed | fails: "This stream lost its connection after message_delta and just before message_stop … finish() must test self.done, not self.stop_reason." |
| `d2-tool` | `if stop_reason != "tool_use":` | passed | fails: "This stream has the stop reason tool_use, and then lost its connection before message_stop … Both must hold" |
| `d2-tool` | `json.loads(block["json"])` | passed | fails: "A simulated call to a tool with no arguments: its only piece is the empty string … Parse `block["json"] or "{}"`" |
| `s4-measure` | `writing_ms = 600` | passed | fails: "With every arrival twice as late … the writing took 1200 ms. You returned 600." |
| `d2-tool` | `if not done:` | failed | still fails, with the max_tokens message |

Raw Python errors that arrive before a check can speak cannot be caught by a check. Hints now decode them: `s1-lines` (list in `self.tail`), `s2-events` (`return value`), `s4-measure` (`first_text_ms` still `None`). The starters were not proved to fail in plain Python in the page's way: there `____` is a NameError, and the page gives its own "fill the gap" message (the builder saw that).

## Builder's findings

- Predict's reveal now says `dat` and `a: {…}`, the cut at byte 1610 that the box and experiment 1 use.
- Experiment 1: "… or inside the `data: ` of an event that carries no text."
- Claims sheet: "every 1 byte" is "crash: half a character".
- Exercise 7 says that this page reads the whole text again for every token (the widget's own sentence).
- Play: "Press **Middle of é** in the box first" before the player.
- The New York City quotation is in the claims sheet now, as two samples.
- Timeline hand note: "first text: no streaming" starts at x = 262 (it ended at 477 of 460; estimated end now about 440). **Not seen in the browser.**
- Summary note: the two cut lines were shortened or split in two; the note is 12 units taller. **Not seen in the browser.**
- The four checks: above.

## Claim check

All six must fixes applied as suggested (M1 to M6), and rubric 11 of the exam. Should fixes:

- S1: took the one-sentence option, under the events table in In real models, with the documented numbers 2679 and 10682. The code is unchanged, so the "cumulative: replace, do not add" gap stays.
- S2 to S10, S13: applied. S3 also in the bug table ("not a documented refund") and the summary note ("a stop button may not save money").
- S11, S12: `content/glossary.json` (`partial-json`) and `content/resources.json` (`nginx-proxy-buffering`), through `tools/add.py`.
- None declined.

## Beginner wording

- Predict used "event" and "read" before either was explained. It now says what an event is in two sentences.
- The idea was about 420 words with nothing to do. A choice question on the first-colon rule was added after the rules table (`i-colon`). **Not seen in the browser.**
- Terms now linked or explained at first use: refused, `max_tokens`, strict tools, reasoning model, percentiles, schema, structured output, reverse proxy, idempotent, HTTP chunking, byte order mark, `utf-8-sig`. "A sampled model" became "A model picks each token with some randomness".

## Kept consistent

- `code/8-building/streaming.py`: docstring only (steps 1 to 3 in Code along; 4, 6, 7 in Go deeper). Not run.
- `exams/8-building/streaming.md`: rubrics 5, 10, 11, 12.
- `content/catchups/streaming-events.md`: "the final count of output tokens".
- Glossary: `tokens-per-second` now points to `~two-clocks-and-what-hides-in-the-first-one`. **The anchor was not opened.**
- Claims sheet: a section "Added at Stage 3" with the passages the check file supplied.
- `widgets/streaming.js`, `code/_lib/sse_stream.py`: not changed.

## What's new

No candidate. The claims sheet proposes none, and nothing was added.

## Still to do in the browser (none of it done)

1. Load the lesson at 1280 and 390 px; no sideways scroll; both edited hand notes and the summary note inside their frames.
2. Predict with a real click; the new question `i-colon` in The idea renders its four options and reveal.
3. The box: the three numbered presses by real click; "Middle of é" then the flow's **Play** button pressed for real, both questions answered (one wrong, one right).
4. The meter: Load, Generate in both modes (17 MB cached model only).
5. Cells in the page: solutions pass; the four wrong answers above fail with their messages in Pyodide; the three new hints show; `s4-measure` runs in its new place with its `needs`.
6. Code along ticks with three cells; Break it's two "why" texts open.
7. Recall: answer and mark all three.
8. Links to lessons not written yet (`errors-and-retries`, `ux-correction-and-undo`, `testing-code-that-calls-a-model`, `7-inference/prefill-and-decode`, `12-production/measuring-latency`, `12-production/streaming-and-background-jobs`) show as the site intends.
9. Term popovers for the new links (`refusal`, `reasoning-model`, `json-schema`, `structured-output`, `idempotent`); the glossary entry `partial-json` shows its quotes cleanly.
10. Clear the stored lesson state; close the tab.
