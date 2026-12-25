# Beginner walk-through: "Your first API call" (`8-building/first-api-call`)

Stage 3, 25 December 2026. Done in the built-in browser at 1280 × 800 and 390 × 844, with no key. Cells, the request builder, the flow, the predict questions and both Break it experiments were driven by script on the real controls (typing into the editor, pressing Run, Send, Check). Two screenshots were looked at (the flow at 1280 px, the first hand note at 390 px). No real key was looked for or used.

## Time for the core

About 20 minutes (Predict to Break it), after one cut. Before the cut it was about 24.

- Prose: about 1,520 words (Predict 150, Play 170, The idea 480, Code along 340, Break it 380, reveals included), 7 to 8 minutes.
- Activities: one prediction, three sends and an eight-step flow with two questions, one more prediction, three cells with ten gaps in all, two experiments with a second run each: 12 to 13 minutes.
- A reader who skipped every earlier lesson and opens all three catch-up cards reads about 540 words more: 22 to 23 minutes.

**The cut:** Step 4 (the log line, cell `s4-log`) moved from Code along to Go deeper, as "Exercise: one log line per call", in front of "What to log, and what not to". The cell id is unchanged. Code along is now three steps and ends with two sentences on logging that point to the exercise.

## Check file: what was applied

| Item | Change |
|---|---|
| M1 buy credits, $5 | New paragraph "You pay before the first call" with both vendors' quotations; a buy-credits step first in both lists; "Neither page says…" deleted; says $5 is more than the module estimate; the $5 is repeated outside the box. Pricing, Workspaces and OpenAI rate-limits pages added to the box's sources and the front matter |
| M2 cells call only Haiku | "The cells call Claude Haiku 5.5 only, and only with an Anthropic key. An OpenAI key is used only by the request builder." Repeated above Step 1. `llm="anthropic"` on all six cells |
| M3 token count is an estimate | "an endpoint that estimates it before you send", with the documentation's words |
| M4 `max_tokens` 20 | Rewritten: room for thinking, the two quotations, "a limit of 20 … is a trap", "a few hundred" marked as our advice |
| M5 costly example models | Bold paragraph above block 1: 20 to 80 times the price, the four prices, no limit in the OpenAI examples, which model ids to use instead |
| M6 cap and leaked key | Recall `r3`, the catch-up card `api-key-safety`, the engineer's list and a new paragraph in the box: about that much in a month, not an exact stop, delete the key. Anthropic steps say to set the organization's limit first, with the workspace quotation. Exam rubric 6 says the same |
| S1 `max_tokens` 0 | `send()` no longer claims the real API refuses 0 |
| S2 "Inside send()" | Says "does the same job as", and lists the four differences |
| S3 429 | "a request over a rate limit gets a 429" (lesson and exam rubric 1) |
| S4 | "transforms requests into a format suitable for the model", quoted (lesson and exam rubric 1) |
| S5 | "Anthropic's and OpenAI's models are called this way" |
| S6 | "The API still accepts it, though old code may name models or parameters that have been retired" |
| S7 | Row `402 billing_error` added; OpenAI `credit_balance_exhausted` added |
| S8 | "useless for the tier's spend cap (a 429)" |
| S9 | **Somewhere else**, **Linked account** (named only; we say we did not look into it), **Adjust limit** or **Set limit** |
| S10 | "It can come before any text at all", and "We have not run this with a real key" |
| S11 | Input assumption stated; cells on Haiku 5.5; the request builder on Opus 5.6 at 1,024 is about $0.02 a call, marked as our sum |
| S12 | "The bill is higher than the estimate" |
| S13 | One paragraph in Go deeper, "Every stop reason": `chat()` writes `end_turn` as `end`, and the 40-line loop returns text for any reason that is not `tool_use`. The live lesson was not touched |
| S14 wild card | Four wordings changed in `content/wild.json` as the check gives them |
| S15 widget | Exists now; tested below |

## Builder's findings: what was applied

- `llm="anthropic"` on `s1-body`, `s2-read`, `s3-ask`, `s4-log`, `b1-cell`, `b2-cell`. The line under each now reads "Model: stand-in (no Anthropic key)".
- Step 1: "the whole request body" is now "the request body", with one sentence on `output_config` and the model. "Inside send()" corrected (S2). The script's two comments were corrected the same way.
- Hand note 1: last line is now "code reads only the name". No text leaves any drawing at 390 px (measured with `getBBox` against each viewBox, hand notes and summary note).
- Break it 1: the why text now mentions the space after the full stop.

## What the walk-through found and changed

| Found | Change |
|---|---|
| The cost box stood open in front of Predict: 744 words, 3,838 px tall at 390 px, for a reader told to skip it | The box is inside a closed `<details>`, "A real key: what it costs, and how to cap it". The text above it says to leave it closed with no key |
| Nowhere said that the makers had not tested the real-key path | Said twice: in "Before you spend anything" (visible to everyone) and in the box ("Not tested by us"). Also one line in the script's docstring |
| "token" used in the first Predict question and never explained for a reader who skipped module 0 | One clause and a glossary link in the opening paragraph |
| "system prompt" unexplained | Glossary link and four words |
| "private thinking" unexplained in Break it 1 | One sentence: Haiku 5.5 thinks by default, reasoning written before the answer |
| `LLMError` appears in step 3 with no introduction | One sentence above the cell |
| Step 3, likely mistake `{reason}`: raw `NameError` | Decoded in hint 1 |
| Log exercise, likely mistake `result["input_tokens"]`: raw `KeyError` | Decoded in hint 1 |
| Budget exercise, likely mistake `max_tokens` in `record()`: raw `NameError` | Decoded in hint 2 |
| Break it 2 says "status 400", but the page also says the stand-in cannot show a status code | One sentence: with no key the stand-in's own check plays the API; Anthropic documents a 400 for this request |
| The key box looked like a required step | "The box below is optional." |

Not changed, noted: after a wrong choice, a predict question shows the right answer at once, also inside Break it, so the reader knows the outcome before running the cell. That is the shared component's behaviour.

## Cells, both widths (1280 and 390 px), stand-in

| Cell | Untouched starter | Solution |
|---|---|---|
| `s1-body` | Fails: "Fill the ____ gap first", line 7 | Passes; 128 bytes, 19 in, 7 out |
| `s2-read` | Fails, line 6 | Passes; limit 4 gives `Tokens are the u` |
| `s3-ask` | Fails, line 16 | Passes; prints the `AskError` line the prose quotes |
| `s4-log` (now in Go deeper) | Fails, line 14 | Passes, also when steps 2 and 3 were never done (the supplied solutions load, and the cell says so) |
| `d1-openai` | Fails, line 5 | Passes |
| `d2-budget` | Fails, line 10 | Passes; three calls sent, the fourth refused, $0.000570 |
| `b1-cell` | Runs: `'The refund is approved. '`, `max_tokens`, 6 out. With 60: both sentences, `end_turn`, 18 out | no check |
| `b2-cell` | Runs: status 400, `bad_request`. With the line commented out: `hello`, finished | no check |

Wrong answers tried (1280 px), each with the message it got:

- `s1-body`: `"200"` (names the type), the message as a plain string (names the shape), role `"system"` (points to the `system` field), limit 0 (page's own message), limit 100 and `"question"` in quotes (check: "Set max_tokens to 200"), a missing brace (Python's SyntaxError with the line).
- `s2-read`: `"stop"` (KeyError, decoded in the hint), `"length"` and `"cut off"` (the max_tokens message), `text_of(response)` and `None` for a refusal (the partial-text message), `True` for an unknown reason (the pause_turn message).
- `s3-ask`: `result['text']` (the "cut off" message), `usage['output_tokens']` (whole usage object), `result['why']` as the stop reason, `reason` (NameError, now in the hint). `result["why"]` with double quotes passes.
- `s4-log`: counts one level too high (KeyError, now in the hint), swapped counts, `error` (not JSON serializable, in the hint), `str(error)` (the redact message).
- `d1-openai`: `"max_tokens"`. `d2-budget`: `max_tokens` in `record()`.

Predict questions `p-cut`, `p-refusal`, `b1-p`, `b2-p`: pressing Check with nothing chosen asks for a guess; a wrong choice shows the right one and the reveal. Each Break it "why" stayed closed after the prediction alone and opened after the run.

## Play and the flow

- Request builder, no key: Send (29 in, 17 out, Finished); the three field explanations the text asks for; limit 5 (`A model is an HTTP e`, Cut off); empty limit disables Send with "A whole number from 1 to 1024"; the UPPERCASE system prompt appears as `system` beside `messages` and the reply is upper case. The panel says that no network was used and that the stand-in answered.
- Flow `round-trip`: eight steps, both questions appear before their step, the last step reads "end_turn: finished". It says the request went to the stand-in.

## Sideways scrolling at 390 px

Checked by script with every `<details>` open, after a send and with the flow drawn: `document.documentElement.scrollWidth` 390, `body.scrollWidth` 390, `scrollTo(5000)` leaves `scrollX` at 0, and no element outside a scrolling wrapper reaches past the viewport. Tables sit in their own scrolling wrappers. Same check at 1280 px: 1280.

## A reader with no key

Can finish everything: all six checked cells pass, both experiments run, Play and the flow work, and every part of the page that uses a model says "stand-in". The page says what the stand-in cannot show, and where JSON is copied from documentation.

## Not tested

- Anything with a real key: a real reply in the cells or the request builder, the "Claude via your key" line, real stop reasons at limits 4 and 6, the 400 in Break it 2 from the real API, the curl and SDK examples.
- The console steps at either vendor (not clicked by anyone).
- The Copy button, keyboard-only use, a screen reader, reduced motion.
- Wrong answers were tried at 1280 px only; at 390 px only starters and solutions.
- The full script was not run (no local runs of scripts or checks; CI does that). Only its comments and docstring changed.
- Whether "Code along" in the part rail ticks from the three steps alone, now that `s4-log` sits in Go deeper beside `d1-openai` and `d2-budget`.
- The exam was not retaken. Rubric lines 1, 6 and 13 were edited to match corrected facts.

## For the orchestrator

- `content/wild.json` (shared) was edited by hand for the four wordings of this lesson's card. It still parses.
- The live lesson `0-start/agent-loop-in-40-lines` returns the text of a cut-off or refused reply as the answer (check file, Should fix 13). Not touched here.
- Test state for this lesson was removed from the shared browser profile, and the tab was closed.
