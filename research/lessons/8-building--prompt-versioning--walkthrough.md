# Walk-through: 8-building/prompt-versioning

Stage 3, 2026-12-25. Done in the preview browser at 1280 and 390 px, as a senior engineer who knows no machine learning. Files changed: the lesson, `widgets/prompt-versioning.js`, `code/8-building/prompt-versioning.py`, the exam rubric, and this lesson's entries in `content/glossary.json`, `content/wild.json` and `content/resources.json` (through `tools/add.py`). Not changed: `code/_lib/prompt_registry.py`, `code/_lib/prompt_runs.py` (`INSTRUCTIONS` untouched), the summary note, the two catch-up cards, and all shared code in `js/` and `css/`. No model was loaded.

## Core reading time

**About 19.5 minutes (19 to 20).** Before: about 22.5 by the same count.

| Part | Words read | Doing |
|---|---|---|
| Opening and "What runs on this page" | 180 | nothing |
| Predict | 130 | one answer, 0.5 min |
| Play | 210 | four tasks in the box, 2.5 min; the flow, 9 steps with two questions, 1.5 min |
| The idea | 420 | nothing |
| Code along | 400 | three cells, two gaps each: 1.5, 2 and 1.5 min |
| Break it | 430 | two predictions and three runs, 2 min |

That is about 1,770 words (7.7 minutes at 230 words a minute) and about 11.5 minutes of doing. Not counted: 105 words of hints, and the two catch-up cards, which open for a reader who skipped the lessons they point to. The gate cell is the slowest step and can take 2.5 minutes, which is the top of the range.

How it got there:

1. **`register` moved from Code along to Go deeper**, as the first section there, "Register, and never change", with the same cell and check. Code along is now three steps: fingerprint, gate, stamp. Cell ids did not change (`s1-fingerprint`, `s3-gate`, `s4-serve`, `s2-register`), only titles and headings. The Code along intro says in three sentences what the supplied `register` does. The gate cell now prints the changelog at its end, so the core still shows one.
2. **The choice question about the space in "The idea" (`i-space`) became prose.** Task 1 in Play had already shown the answer. This is also what the author suggested. "The idea" now has nothing to do in about 420 words, with two drawings and a table.
3. **"What runs on this page" went from four bullets to three.** The sentence about the optional key cell moved to that cell.

## Builder's findings

| Item | What was done |
|---|---|
| Mismatch 1, sentence under step 1 | "The first and the last line show the same id. That is the reason for `sort_keys`…" |
| Mismatch 2, Break it 1 | "no new version and no new eval. The list of moves gains one line, from #3 to #3, that does not mention the new model." |
| `s3-gate`, `["passed"] == 0` | The check catches the `TypeError` and says: "Your first condition reads inside candidate["eval"]. For a version nobody ran, "eval" holds None, so there is nothing inside to read, and Python stops with a TypeError. Test the value itself: candidate["eval"] is None." Seen in the browser. |
| `d3-first-bad`, returning the id | A second hint decodes "string indices must be integers". The raw error itself still shows, because it comes from the cell's own last line. |
| Preset names and version numbers | Task 2 in Play ends with "Keep this order: a version's number is the order in which it was registered." |
| Empty area beside the first hand note | The note now comes first in "The idea", beside the opening paragraph and point 1. A smaller gap remains above the table. On a phone the note now opens the section, before any text. |
| Play is long on a phone | Not changed. The box is about 1,730 px at 390 px with six versions. |
| `s4-serve`, `reg["versions"][label]` | Left: the first hint answers it. |

## Claim check: every Must fix and Should fix

| Item | What was done |
|---|---|
| M1 cache write counted twice | Suggested wording in "A new version starts with a cold cache", with "for prompts up to 100,000 tokens". Exam rubric 12(v) follows. |
| M2 rollback and the cache | Interview answer: "If the old version's cache entry has expired (Anthropic's default is at least five minutes from the last use), the cache is cold again too." Exam rubric 8(b): "may be cold again". |
| S1 "adding" | "saying it will add … for changes that could trade off against intelligence"; "a team that said it would add exactly these"; the card says "they say they will add". |
| S2 cache bullet | Suggested wording. |
| S3 "decided by three things" | "What you send that decides a reply is three things together". |
| S4 MLflow | One sentence after the table in "In real models", quoting "can be changed after creation". |
| S5 Langfuse quote | The overview page is in the front matter and linked beside the quote. |
| S6 glossary `fingerprint` | Suggested wording. |
| S7 xAI card and resource | Suggested wording in both. |
| S8 "as much" | "changed behaviour too". |
| S9 three overstatements | All three suggested wordings, also in recall r1 and the script's docstring. |
| S10 Huyen resource | Sentence on chapter 5 added, and this lesson added to its `lessons`. |

None was skipped. The four "claims with no source" in the check were not Must or Should and were left.

## The Anthropic postmortem card

Kept. `anthropic-three-changes-one-symptom` tells the release side: three changes with their release and rollback dates, and why the sum was hard to read. It does not retell the word-limit line or the ablation, which is the live lesson's card. `happened` now also says that all three were resolved "as of April 20 (v2.1.116)", two by a revert and one by a fix, 4 to 34 days after release (our count from their dates; the quote is in the claims sheet).

## The copy of the recording in the widget

`code/8-building/prompt-versioning.py` now reads `widgets/prompt-versioning.js` and asserts that every input text, note, recorded reply (six versions and the two smaller models) and every sentence of the six instructions is in it as a JavaScript string, and that the six input ids and their `bug` flags match. It is skipped when the widget file is not there. The script ran once from a terminal: all asserts hold. A changed reply in a copy of the widget text was detected. Limits: it checks sentences, not whole templates, and it does not check the `about` word lists or the JavaScript checks.

## Other things found as the reader, and fixed

- **Keyboard only.** Play works: Tab reaches every control, Register without a note says so and moves focus to the note, version rows open and keep focus, the flow steps with the arrow keys and puts focus on the first choice of a question. One gap: Enter in the note field did nothing. It now registers.
- **Flow verdicts read "Not quite. No. The registry holds…" and "Right. Yes. …".** The four reveals no longer start with Yes or No.
- **Recall r1 had an `answer` attribute for a two-part question**, so any real answer got "Your wording differs". The attribute is gone.
- **The request log shows five check names that this lesson never names.** Task 4 now says what a log line holds.
- **Step 3 used `history`, `rollback` and `REPLAY` with only code comments to explain them.** One sentence before the cell now does.
- Glossary anchors for `release-gate`, `rollback` and `prompt-registry` follow the new headings.

## Cells, at 1280

| Cell | Untouched starter | Solution | Wrong answers tried |
|---|---|---|---|
| `s1-fingerprint` | "Fill the ____ gap first", line 4 | passes | `sort_keys=False`: own message |
| `s3-gate` (Step 2) | same, line 3 | passes | `["passed"] == 0`: the new message; `"eval" not in candidate`; `i in was_failing`: own messages |
| `s4-serve` (Step 3) | same, line 2 | passes | `versions[label]`: KeyError, hint answers it; number as stamp: own message |
| `s2-register` (Go deeper) | fails | passes | `vid in reg`: own message |
| `d1-rollout` | fails | passes | `<=`: fails |
| `d3-first-bad` | fails | passes | returning the id: raw TypeError, new hint |
| `b1-cell` | runs; `"text"` gives #3, 5/6, open; `"all"` gives #4, 0/6, five inputs | | |
| `b2-cell`, `d2-prefix` | run; 4/6 and the cats title; 214, 11, 20 | | |
| `m1-real` | no key: stand-in, 0 of 6, blocked | | not run with a key |

Predict and both Break it questions were answered wrong first (and empty, and with a word): the messages and verdicts are right, and both "why" texts open after the prediction and the run. The first story card asks for an answer before it opens.

At 390 px: no sideways scroll with every section open; register by Enter, promote, the blocked #5, and the flow to step 9 with both questions.

## Left open or untested

- **How the edits were made.** The first batch of lesson edits, the move of the `register` cell and the JSON entry changes were made with scripts of exact replacements, each asserted to match once, not with the Edit tool. Later edits used the Edit tool.
- **Not seen in the browser after the change:** the moved hand note at 1280 px (seen at 390 px only), the three changed cards and resources as rendered, and the Recall set after its attribute was removed. The Recall questions were read, not marked.
- `m1-real` and `--real` with a key. Reduced motion, "Show all steps", print, a screen reader, a real phone.
- CI has not run the new assert or the changed cells.
- The claims sheet still describes four Code along steps and the `i-space` question.
- `la:last` in the shared profile points at this lesson. Its earlier value was not recorded. All other state of this lesson was removed, the earlier progress entry was put back, and the tab is closed.
